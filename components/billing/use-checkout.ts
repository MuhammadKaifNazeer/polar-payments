"use client"

import { useRouter } from "next/navigation"
import { useCallback, useRef, useState } from "react"

import { getApiErrorMessage } from "@/lib/api-response"

function getCheckoutUrl(data: unknown): string | null {
  if (
    typeof data === "object" &&
    data !== null &&
    "url" in data &&
    typeof data.url === "string"
  ) {
    return data.url
  }
  return null
}

/**
 * Shared checkout starter for buttons and the post-auth `/checkout` page.
 * Creates the checkout server-side and hands the browser off to Polar.
 */
export function useCheckout(productId: string) {
  const router = useRouter()
  const [isPending, setIsPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const inFlightRef = useRef(false)

  const startCheckout = useCallback(async () => {
    if (inFlightRef.current) {
      return
    }

    inFlightRef.current = true
    setIsPending(true)
    setError(null)

    try {
      const response = await fetch("/api/polar/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId }),
      })

      if (response.status === 401) {
        // The session expired mid-checkout; resume checkout after signing in.
        router.push(`/login?callbackUrl=${encodeURIComponent("/checkout")}`)
        return
      }

      const data: unknown = await response.json().catch(() => null)
      const checkoutUrl = getCheckoutUrl(data)

      if (!response.ok || !checkoutUrl) {
        throw new Error(getApiErrorMessage(data) ?? "Unable to start checkout.")
      }

      const url = new URL(checkoutUrl)
      if (url.protocol !== "https:" && url.protocol !== "http:") {
        throw new Error("Received an invalid checkout URL.")
      }

      window.location.assign(url.toString())
    } catch (checkoutError) {
      inFlightRef.current = false
      setError(
        checkoutError instanceof Error
          ? checkoutError.message
          : "Unable to start checkout.",
      )
      setIsPending(false)
    }
  }, [productId, router])

  return { startCheckout, isPending, error }
}
