"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"

import { Button } from "@/components/ui/button"

type CheckoutButtonProps = {
  productId: string
  children: React.ReactNode
}

function getErrorMessage(data: unknown): string | null {
  if (
    typeof data === "object" &&
    data !== null &&
    "error" in data &&
    typeof data.error === "string"
  ) {
    return data.error
  }
  return null
}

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

export function CheckoutButton({ productId, children }: CheckoutButtonProps) {
  const router = useRouter()
  const [isPending, setIsPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleCheckout() {
    setIsPending(true)
    setError(null)

    try {
      const response = await fetch("/api/polar/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId }),
      })

      if (response.status === 401) {
        router.push(
          `/login?callbackUrl=${encodeURIComponent(window.location.pathname)}`,
        )
        return
      }

      const data: unknown = await response.json().catch(() => null)
      const checkoutUrl = getCheckoutUrl(data)

      if (!response.ok || !checkoutUrl) {
        throw new Error(getErrorMessage(data) ?? "Unable to start checkout.")
      }

      const url = new URL(checkoutUrl)
      if (url.protocol !== "https:" && url.protocol !== "http:") {
        throw new Error("Received an invalid checkout URL.")
      }

      window.location.assign(url.toString())
    } catch (checkoutError) {
      setError(
        checkoutError instanceof Error
          ? checkoutError.message
          : "Unable to start checkout.",
      )
      setIsPending(false)
    }
  }

  return (
    <div className="grid w-full gap-2">
      <Button
        type="button"
        size="lg"
        className="w-full"
        onClick={handleCheckout}
        disabled={isPending}
      >
        {isPending ? "Redirecting to checkout..." : children}
      </Button>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  )
}
