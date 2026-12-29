import { CheckoutButton } from "@/components/billing/checkout-button"
import { CheckoutReturnSync } from "@/components/billing/checkout-return-sync"
import { RefreshPlanButton } from "@/components/billing/refresh-plan-button"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { logoutAction } from "@/lib/actions/auth"
import {
  getActiveSubscription,
  getCurrentUser,
  getEntitlements,
} from "@/lib/entitlements"
import { DEFAULT_CHECKOUT_PRODUCT_ID } from "@/lib/polar"

type DashboardSearchParams = Promise<{
  checkout?: string | string[]
}>

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
})

function formatStatus(status: string): string {
  return status.replaceAll("_", " ")
}

export async function DashboardContent({
  searchParams,
}: {
  searchParams: DashboardSearchParams
}) {
  const user = await getCurrentUser()

  if (!user) {
    return (
      <div className="mx-auto flex w-full max-w-md flex-1 items-center p-6">
        <Card className="w-full">
          <CardHeader>
            <CardTitle>Session not found</CardTitle>
            <CardDescription>
              We could not find an account for this session. Please sign out
              and sign in again.
            </CardDescription>
          </CardHeader>
          <CardFooter>
            <form action={logoutAction}>
              <Button type="submit" variant="outline">
                Sign out
              </Button>
            </form>
          </CardFooter>
        </Card>
      </div>
    )
  }

  const [entitlements, activeSubscription, params] = await Promise.all([
    getEntitlements(),
    getActiveSubscription(),
    searchParams,
  ])

  const checkoutParam = Array.isArray(params.checkout)
    ? params.checkout[0]
    : params.checkout
  const showCheckoutSuccess = checkoutParam === "success"

  return (
    <div className="mx-auto grid w-full max-w-5xl gap-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            Dashboard
          </h1>
          <p className="text-sm text-muted-foreground">
            Welcome back, {user.name}.
          </p>
        </div>
        <form action={logoutAction}>
          <Button type="submit" variant="outline" size="sm">
            Sign out
          </Button>
        </form>
      </div>

      {showCheckoutSuccess ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-600/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-300"
        >
          <CheckoutReturnSync />
          <span>
            {entitlements.isPro
              ? "Payment received. Your Pro plan is now active."
              : "Payment received. Confirming your subscription with Polar..."}
          </span>
        </div>
      ) : null}

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Account</CardTitle>
            <CardDescription>Signed in as @{user.username}</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-1 text-sm">
            <p>
              <span className="text-muted-foreground">Name:</span> {user.name}
            </p>
            <p>
              <span className="text-muted-foreground">Email:</span>{" "}
              {user.email}
            </p>
            <p>
              <span className="text-muted-foreground">User ID:</span>{" "}
              <code className="text-xs">{user.id}</code>
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Plan &amp; billing</CardTitle>
            <CardDescription>
              Manage your subscription and billing details.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 text-sm">
            <div className="flex items-center justify-between gap-4">
              <span className="text-muted-foreground">Current plan</span>
              <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium capitalize">
                {entitlements.plan}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-muted-foreground">
                Subscription status
              </span>
              <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium capitalize">
                {formatStatus(entitlements.subscriptionStatus)}
              </span>
            </div>
            {entitlements.isActive && activeSubscription ? (
              <>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-muted-foreground">
                    {activeSubscription.cancelAtPeriodEnd
                      ? "Access ends"
                      : "Renews"}
                  </span>
                  <span>
                    {activeSubscription.currentPeriodEnd
                      ? dateFormatter.format(
                          activeSubscription.currentPeriodEnd,
                        )
                      : "—"}
                  </span>
                </div>
                {activeSubscription.cancelAtPeriodEnd ? (
                  <p className="text-xs text-muted-foreground">
                    Your subscription is set to cancel at the end of the current
                    billing period. You can reactivate it from the billing
                    portal.
                  </p>
                ) : null}
              </>
            ) : null}
          </CardContent>
          <CardFooter>
            {entitlements.isPro ? (
              <a
                href="/api/polar/portal"
                className={buttonVariants({ size: "lg", className: "w-full" })}
              >
                Manage billing
              </a>
            ) : (
              <div className="grid w-full gap-1.5">
                <CheckoutButton productId={DEFAULT_CHECKOUT_PRODUCT_ID}>
                  Upgrade to Pro
                </CheckoutButton>
                <RefreshPlanButton />
              </div>
            )}
          </CardFooter>
        </Card>
      </div>
    </div>
  )
}
