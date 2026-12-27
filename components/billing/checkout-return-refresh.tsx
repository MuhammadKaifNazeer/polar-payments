"use client"

import { useRouter } from "next/navigation"
import { useEffect } from "react"

/**
 * Polar redirects back before its webhook may have updated our database.
 * Refresh the dashboard a couple of times so the new plan shows up without
 * requiring a manual reload.
 */
export function CheckoutReturnRefresh() {
  const router = useRouter()

  useEffect(() => {
    const timers = [1500, 4000].map((delay) =>
      window.setTimeout(() => router.refresh(), delay),
    )

    return () => timers.forEach((timer) => window.clearTimeout(timer))
  }, [router])

  return null
}
