"use client"

import { Button } from "@/components/ui/button"

import { useCheckout } from "./use-checkout"

type CheckoutButtonProps = {
  productId: string
  children: React.ReactNode
}

export function CheckoutButton({ productId, children }: CheckoutButtonProps) {
  const { startCheckout, isPending, error } = useCheckout(productId)

  return (
    <div className="grid w-full gap-2">
      <Button
        type="button"
        size="lg"
        className="w-full"
        onClick={startCheckout}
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
