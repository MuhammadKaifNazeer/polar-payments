import { Check } from "lucide-react"
import Link from "next/link"
import { Suspense } from "react"

import { CheckoutButton } from "@/components/billing/checkout-button"
import { SiteHeader } from "@/components/site-header"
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

async function AccountNav() {
  const user = await getCurrentUser()

  if (!user) {
    return (
      <>
        <Link
          href="/login"
          className={buttonVariants({ variant: "ghost", size: "sm" })}
        >
          Sign in
        </Link>
        <Link href="/register" className={buttonVariants({ size: "sm" })}>
          Get started
        </Link>
      </>
    )
  }

  return (
    <Link
      href="/dashboard"
      className={buttonVariants({ variant: "outline", size: "sm" })}
    >
      Dashboard
    </Link>
  )
}

async function ProPlanAction() {
  const user = await getCurrentUser()

  if (!user) {
    return (
      <Link
        href={`/register?callbackUrl=${encodeURIComponent("/checkout")}`}
        className={buttonVariants({ size: "lg", className: "w-full" })}
      >
        Get started with Pro
      </Link>
    )
  }

  const { isPro } = await getEntitlements()

  if (isPro) {
    return (
      <Link
        href="/dashboard"
        className={buttonVariants({
          variant: "outline",
          size: "lg",
          className: "w-full",
        })}
      >
        Manage your plan
      </Link>
    )
  }

  return (
    <CheckoutButton productId={DEFAULT_CHECKOUT_PRODUCT_ID}>
      Upgrade to Pro
    </CheckoutButton>
  )
}

const freeFeatures = [
  "Email or username sign-in",
  "Personal dashboard",
  "Core app access",
]

const proFeatures = [
  "Everything in Free",
  "Full Pro access",
  "Self-serve billing portal",
  "Cancel or update anytime",
]

export default function Home() {
  return (
    <>
      <SiteHeader>
        <Suspense fallback={<div className="h-7 w-40" aria-hidden="true" />}>
          <AccountNav />
        </Suspense>
      </SiteHeader>

      <main className="flex-1 bg-muted/40">
        <section className="mx-auto grid w-full max-w-5xl gap-5 px-4 py-16 text-center sm:px-6 sm:py-24">
          <p className="mx-auto rounded-full border bg-background px-3 py-1 text-xs font-medium text-muted-foreground">
            Next.js + Auth.js + Polar.sh
          </p>
          <h1 className="font-heading text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
            Auth and payments, wired together.
          </h1>
          <p className="mx-auto max-w-2xl text-balance text-muted-foreground sm:text-lg">
            A production-ready starter with secure credentials login, Polar
            checkout, customer portal, and webhook-driven entitlements.
          </p>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/register"
              className={buttonVariants({ size: "lg", className: "px-4" })}
            >
              Get started
            </Link>
            <a
              href="#pricing"
              className={buttonVariants({
                variant: "outline",
                size: "lg",
                className: "px-4",
              })}
            >
              View pricing
            </a>
          </div>
        </section>

        <section
          id="pricing"
          className="mx-auto grid w-full max-w-5xl gap-6 px-4 pb-20 sm:px-6 md:grid-cols-2"
        >
          <Card>
            <CardHeader>
              <CardTitle className="text-2xl">Free</CardTitle>
              <CardDescription>
                Everything you need to create an account and explore the app.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex-1">
              <ul className="grid gap-2 text-sm">
                {freeFeatures.map((feature) => (
                  <li key={feature} className="flex items-center gap-2">
                    <Check className="size-4 text-muted-foreground" />
                    {feature}
                  </li>
                ))}
              </ul>
            </CardContent>
            <CardFooter>
              <Link
                href="/register"
                className={buttonVariants({
                  variant: "outline",
                  size: "lg",
                  className: "w-full",
                })}
              >
                Create free account
              </Link>
            </CardFooter>
          </Card>

          <Card className="ring-foreground/20">
            <CardHeader>
              <CardTitle className="text-2xl">Pro</CardTitle>
              <CardDescription>
                Unlock the paid tier with secure checkout and self-serve
                billing through Polar.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex-1">
              <ul className="grid gap-2 text-sm">
                {proFeatures.map((feature) => (
                  <li key={feature} className="flex items-center gap-2">
                    <Check className="size-4 text-muted-foreground" />
                    {feature}
                  </li>
                ))}
              </ul>
            </CardContent>
            <CardFooter>
              <Suspense
                fallback={
                  <div
                    className="h-9 w-full animate-pulse rounded-lg bg-muted"
                    aria-hidden="true"
                  />
                }
              >
                <ProPlanAction />
              </Suspense>
            </CardFooter>
          </Card>
        </section>
      </main>
    </>
  )
}
