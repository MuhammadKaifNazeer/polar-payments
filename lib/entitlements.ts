import "server-only"

import { and, desc, eq, inArray } from "drizzle-orm"
import { io } from "next/cache"
import { cache } from "react"

import { auth } from "@/auth"
import { db } from "@/db"
import { subscriptions, users, type Subscription } from "@/db/schema"
import {
  ACTIVE_SUBSCRIPTION_STATUSES,
  isActiveSubscriptionStatus,
  PLANS,
  type Plan,
  type SubscriptionStatus,
} from "@/lib/plans"

export type CurrentUser = {
  id: string
  name: string
  username: string
  email: string
  plan: Plan
  subscriptionStatus: SubscriptionStatus
  polarCustomerId: string | null
  createdAt: Date
}

/**
 * Load the signed-in user from the database instead of trusting the JWT for
 * plan data, so entitlement changes made by webhooks are reflected right away.
 * Wrapped in React `cache` so multiple calls in one request hit the DB once.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  // With Cache Components and Partial Prefetching, headers()/cookies() can
  // resolve during runtime prerendering. Reading a session without a cookie
  // makes Auth.js generate a CSRF token via crypto.getRandomValues(), which is
  // rejected while prerendering. Suspend prerendering before touching auth().
  await io()

  const session = await auth()

  if (!session?.user?.id) {
    return null
  }

  const [user] = await db
    .select({
      id: users.id,
      name: users.name,
      username: users.username,
      email: users.email,
      plan: users.plan,
      subscriptionStatus: users.subscriptionStatus,
      polarCustomerId: users.polarCustomerId,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(eq(users.id, session.user.id))
    .limit(1)

  return user ?? null
})

export type Entitlements = {
  plan: Plan
  subscriptionStatus: SubscriptionStatus
  isActive: boolean
  isPro: boolean
}

function planRank(plan: Plan): number {
  return PLANS.indexOf(plan)
}

/**
 * Resolve the current user's effective entitlements. Only an active or
 * trialing subscription grants a paid plan; any other state falls back to
 * `free` even if the denormalized `users.plan` column is out of date.
 */
export const getEntitlements = cache(async (): Promise<Entitlements> => {
  const user = await getCurrentUser()

  if (!user) {
    return {
      plan: "free",
      subscriptionStatus: "inactive",
      isActive: false,
      isPro: false,
    }
  }

  const isActive = isActiveSubscriptionStatus(user.subscriptionStatus)
  const plan: Plan = isActive ? user.plan : "free"

  return {
    plan,
    subscriptionStatus: user.subscriptionStatus,
    isActive,
    isPro: plan === "pro",
  }
})

/** Check whether the current user's plan meets or exceeds `requiredPlan`. */
export async function hasPlan(requiredPlan: Plan): Promise<boolean> {
  const { plan } = await getEntitlements()
  return planRank(plan) >= planRank(requiredPlan)
}

/** The current user's most recently updated active subscription, if any. */
export const getActiveSubscription = cache(
  async (): Promise<Subscription | null> => {
    const user = await getCurrentUser()

    if (!user) {
      return null
    }

    const [subscription] = await db
      .select()
      .from(subscriptions)
      .where(
        and(
          eq(subscriptions.userId, user.id),
          inArray(subscriptions.status, [...ACTIVE_SUBSCRIPTION_STATUSES]),
        ),
      )
      .orderBy(desc(subscriptions.updatedAt))
      .limit(1)

    return subscription ?? null
  },
)
