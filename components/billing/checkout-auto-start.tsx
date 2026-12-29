"use client"

import { useEffect, useRef } from "react"

import { Button } from "@/components/ui/button"

import { useCheckout } from "./use-checkout"

const AUTO_START_KEY = "polar-checkout-autostarted"

/**
 * Starts Polar checkout as soon as the user lands on `/checkout` (for example
 * right after signing in from the "Get started with Pro" call-to-action).
 * Auto-start only runs once per browser session, so heading back from Polar's
 * checkout leaves the user here with a manual button instead of redirecting
 * them straight back into checkout.
 */
export function CheckoutAutoStart({ productId }: { productId: string }) {
  const { startCheckout, isPending, error } = useCheckout(productId)
  const hasAutoStarted = useRef(false)

  useEffect(() => {
    if (hasAutoStarted.current) {
      return
    }
    hasAutoStarted.current = true

    try {
      if (window.sessionStorage.getItem(AUTO_START_KEY) === "1") {
        return
      }
      window.sessionStorage.setItem(AUTO_START_KEY, "1")
    } catch {
      // sessionStorage can be unavailable (e.g. strict privacy modes);
      // auto-start in that case.
    }

    void startCheckout()
  }, [startCheckout])

  return (
    <div className="grid w-full gap-2">
      <Button
        type="button"
        size="lg"
        className="w-full"
        onClick={startCheckout}
        disabled={isPending}
      >
        {isPending
          ? "Redirecting to secure checkout..."
          : "Continue to secure checkout"}
      </Button>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  )
}
