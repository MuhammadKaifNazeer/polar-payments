import "server-only"

import { createPolar } from "@polar-sh/sdk/2026-10"

import { env } from "@/lib/env"
import { PAID_PLAN, type Plan } from "@/lib/plans"

export const polar = createPolar({
  accessToken: env.POLAR_ACCESS_TOKEN,
  environment: env.POLAR_SERVER,
})

/** Product used by the primary "Pro" call-to-action. */
export const DEFAULT_CHECKOUT_PRODUCT_ID = env.POLAR_PRODUCT_IDS[0]

/**
 * Only product IDs configured through `POLAR_PRODUCT_IDS` may be purchased,
 * so clients can never start a checkout for an arbitrary product.
 */
export function isAllowedPolarProductId(productId: string): boolean {
  return env.POLAR_PRODUCT_IDS.includes(productId)
}

/**
 * Map a Polar product ID to the local plan it grants. Every configured
 * product currently unlocks the single paid plan; when more tiers are added,
 * this is the one place that needs the product-to-plan mapping.
 */
export function planForPolarProductId(productId: string): Plan | null {
  return isAllowedPolarProductId(productId) ? PAID_PLAN : null
}
