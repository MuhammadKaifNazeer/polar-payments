export const PLANS = ["free", "pro"] as const

export type Plan = (typeof PLANS)[number]

export const PAID_PLAN: Plan = "pro"

/**
 * Subscription statuses mirror Polar's subscription lifecycle, plus a local
 * `inactive` state for users who have never had a subscription.
 */
export const SUBSCRIPTION_STATUSES = [
  "inactive",
  "incomplete",
  "incomplete_expired",
  "trialing",
  "active",
  "past_due",
  "canceled",
  "unpaid",
  "paused",
  "trial_ended",
] as const

export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number]

export const ACTIVE_SUBSCRIPTION_STATUSES: readonly SubscriptionStatus[] = [
  "active",
  "trialing",
]

export function isActiveSubscriptionStatus(
  status: SubscriptionStatus,
): boolean {
  return ACTIVE_SUBSCRIPTION_STATUSES.includes(status)
}
