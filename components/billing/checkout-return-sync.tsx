"use client"

import { useRouter } from "next/navigation"
import { useEffect } from "react"

import { isActiveSyncResponse } from "@/lib/api-response"

// First attempt runs immediately; later attempts only happen while Polar still
// reports no active subscription (e.g. the payment is still being processed).
const RETRY_DELAYS_MS = [0, 1500, 4000]

/**
 * Polar redirects back before its webhook may have updated our database.
 * Reconcile server-side from Polar right away instead of waiting for the
 * webhook, then refresh the dashboard once the plan is active.
 */
export function CheckoutReturnSync() {
  const router = useRouter()

  useEffect(() => {
    let cancelled = false
    const timers = new Set<number>()

    // Drop Polar's session token from the address bar; only `checkout=success`
    // is needed after the redirect.
    if (window.location.search !== "?checkout=success") {
      window.history.replaceState(
        null,
        "",
        `${window.location.pathname}?checkout=success`,
      )
    }

    async function sync(attempt: number) {
      let active = false

      try {
        const response = await fetch("/api/polar/sync", { method: "POST" })
        if (cancelled) {
          return
        }

        if (response.ok) {
          const data: unknown = await response.json().catch(() => null)
          active = isActiveSyncResponse(data)
          router.refresh()
        }
      } catch {
        // Network error: fall through and retry.
      }

      if (active || cancelled || attempt + 1 >= RETRY_DELAYS_MS.length) {
        return
      }

      const timer = window.setTimeout(() => {
        timers.delete(timer)
        void sync(attempt + 1)
      }, RETRY_DELAYS_MS[attempt + 1])
      timers.add(timer)
    }

    void sync(0)

    return () => {
      cancelled = true
      timers.forEach((timer) => window.clearTimeout(timer))
    }
  }, [router])

  return null
}
