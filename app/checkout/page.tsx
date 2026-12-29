import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"

import { SiteHeader } from "@/components/site-header"
import { buttonVariants } from "@/components/ui/button"

import { CheckoutContent } from "./checkout-content"

export const metadata: Metadata = {
  title: "Upgrade to Pro",
}

export default function CheckoutPage() {
  return (
    <>
      <SiteHeader>
        <Link
          href="/dashboard"
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          Dashboard
        </Link>
      </SiteHeader>
      <main className="flex flex-1 flex-col bg-muted/40">
        <Suspense
          fallback={
            <div className="mx-auto flex w-full max-w-lg flex-1 items-center justify-center p-6">
              <p className="text-sm text-muted-foreground">
                Loading checkout...
              </p>
            </div>
          }
        >
          <CheckoutContent />
        </Suspense>
      </main>
    </>
  )
}
