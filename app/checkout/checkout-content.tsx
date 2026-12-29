import Link from "next/link"
import { redirect } from "next/navigation"

import { CheckoutAutoStart } from "@/components/billing/checkout-auto-start"
import { buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { getCurrentUser, getEntitlements } from "@/lib/entitlements"
import { DEFAULT_CHECKOUT_PRODUCT_ID } from "@/lib/polar"

export async function CheckoutContent() {
  const user = await getCurrentUser()

  if (!user) {
    return (
      <div className="mx-auto flex w-full max-w-lg flex-1 items-center p-6">
        <Card className="w-full">
          <CardHeader>
            <CardTitle>Sign in to upgrade</CardTitle>
            <CardDescription>
              Sign in to your account to continue to checkout.
            </CardDescription>
          </CardHeader>
          <CardFooter>
            <Link
              href={`/login?callbackUrl=${encodeURIComponent("/checkout")}`}
              className={buttonVariants({ size: "lg", className: "w-full" })}
            >
              Sign in
            </Link>
          </CardFooter>
        </Card>
      </div>
    )
  }

  const { isPro } = await getEntitlements()

  if (isPro) {
    redirect("/dashboard")
  }

  return (
    <div className="mx-auto flex w-full max-w-lg flex-1 items-center p-6">
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="text-2xl">Upgrade to Pro</CardTitle>
          <CardDescription>
            You&apos;re signed in as {user.email}. Continue to Polar&apos;s
            secure checkout to activate your Pro subscription.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          Billing is handled by Polar. You can update your payment method,
          cancel, or resume your subscription anytime from the customer portal.
        </CardContent>
        <CardFooter className="grid gap-2">
          <CheckoutAutoStart productId={DEFAULT_CHECKOUT_PRODUCT_ID} />
          <Link
            href="/dashboard"
            className={buttonVariants({
              variant: "ghost",
              size: "sm",
              className: "w-full",
            })}
          >
            Back to dashboard
          </Link>
        </CardFooter>
      </Card>
    </div>
  )
}
