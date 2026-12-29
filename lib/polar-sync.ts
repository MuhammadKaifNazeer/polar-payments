import "server-only"

import type { webhooks } from "@polar-sh/sdk/2026-10"
import { and, eq, inArray, notInArray, or } from "drizzle-orm"
import { z } from "zod"

import { db } from "@/db"
import { subscriptions, users } from "@/db/schema"
import {
  ACTIVE_SUBSCRIPTION_STATUSES,
  isActiveSubscriptionStatus,
  type Plan,
  type SubscriptionStatus,
} from "@/lib/plans"
import { planForPolarProductId, polar } from "@/lib/polar"

type CustomerState = webhooks.WebhookCustomerStateChangedPayload["data"]

export type SyncedEntitlement = {
  plan: Plan
  subscriptionStatus: SubscriptionStatus
}

const uuidSchema = z.uuid()

function deriveEntitlement(
  activeSubscriptions: CustomerState["active_subscriptions"],
): SyncedEntitlement {
  let plan: Plan = "free"
  let hasActive = false
  let hasTrialing = false

  for (const subscription of activeSubscriptions) {
    if (!isActiveSubscriptionStatus(subscription.status)) {
      continue
    }

    const subscriptionPlan = planForPolarProductId(subscription.product_id)
    if (!subscriptionPlan) {
      continue
    }

    // Every configured product currently grants the same plan; when tiers are
    // added, pick the highest-ranked plan among the active subscriptions here.
    plan = subscriptionPlan
    if (subscription.status === "active") {
      hasActive = true
    } else if (subscription.status === "trialing") {
      hasTrialing = true
    }
  }

  const subscriptionStatus: SubscriptionStatus = hasActive
    ? "active"
    : hasTrialing
      ? "trialing"
      : "inactive"

  if (subscriptionStatus === "inactive") {
    plan = "free"
  }

  return { plan, subscriptionStatus }
}

/**
 * Reconciles our local mirror with Polar's authoritative customer state.
 *
 * Polar only includes active subscriptions in `active_subscriptions`, so any
 * local row that is still marked active but no longer appears in the payload
 * is closed out. All writes are idempotent so webhook retries are safe.
 */
export async function syncCustomerState(
  state: CustomerState,
): Promise<SyncedEntitlement | null> {
  const externalId = state.external_id
  const validExternalId =
    externalId && uuidSchema.safeParse(externalId).success ? externalId : null

  const [user] = await db
    .select({ id: users.id })
    .from(users)
    .where(
      validExternalId
        ? or(
            eq(users.id, validExternalId),
            eq(users.polarCustomerId, state.id),
          )
        : eq(users.polarCustomerId, state.id),
    )
    .limit(1)

  if (!user) {
    console.warn(
      `[polar] No local user found for customer ${state.id} (external id: ${externalId ?? "none"})`,
    )
    return null
  }

  const activeSubscriptions = state.active_subscriptions.filter((subscription) =>
    isActiveSubscriptionStatus(subscription.status),
  )
  const now = new Date()

  for (const subscription of activeSubscriptions) {
    const values = {
      userId: user.id,
      polarSubscriptionId: subscription.id,
      polarCustomerId: state.id,
      polarProductId: subscription.product_id,
      status: subscription.status as SubscriptionStatus,
      currentPeriodEnd: new Date(subscription.current_period_end),
      cancelAtPeriodEnd: subscription.cancel_at_period_end,
      updatedAt: now,
    }

    await db
      .insert(subscriptions)
      .values(values)
      .onConflictDoUpdate({
        target: subscriptions.polarSubscriptionId,
        set: {
          userId: values.userId,
          polarCustomerId: values.polarCustomerId,
          polarProductId: values.polarProductId,
          status: values.status,
          currentPeriodEnd: values.currentPeriodEnd,
          cancelAtPeriodEnd: values.cancelAtPeriodEnd,
          updatedAt: now,
        },
      })
  }

  const activeIds = activeSubscriptions.map((subscription) => subscription.id)

  await db
    .update(subscriptions)
    .set({ status: "canceled", updatedAt: now })
    .where(
      and(
        eq(subscriptions.userId, user.id),
        inArray(subscriptions.status, [...ACTIVE_SUBSCRIPTION_STATUSES]),
        activeIds.length > 0
          ? notInArray(subscriptions.polarSubscriptionId, activeIds)
          : undefined,
      ),
    )

  const entitlement = deriveEntitlement(activeSubscriptions)

  await db
    .update(users)
    .set({
      polarCustomerId: state.id,
      plan: entitlement.plan,
      subscriptionStatus: entitlement.subscriptionStatus,
      updatedAt: now,
    })
    .where(eq(users.id, user.id))

  return entitlement
}

function isNotFoundError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "statusCode" in error &&
    (error as { statusCode?: unknown }).statusCode === 404
  )
}

export type SyncCustomerResult =
  | ({ status: "synced" } & SyncedEntitlement)
  | { status: "not-found" }

/**
 * Pulls the customer's authoritative state from Polar instead of waiting for a
 * webhook. Used when checkout redirects back and by the manual refresh action,
 * so a delayed or missed delivery never leaves a paying user on the free plan.
 */
export async function syncCustomerFromPolar(
  externalCustomerId: string,
): Promise<SyncCustomerResult> {
  let state: CustomerState

  try {
    state = await polar.customers.getStateExternal(externalCustomerId)
  } catch (error) {
    if (isNotFoundError(error)) {
      return { status: "not-found" }
    }
    throw error
  }

  const entitlement = await syncCustomerState(state)
  if (!entitlement) {
    return { status: "not-found" }
  }

  return { status: "synced", ...entitlement }
}
