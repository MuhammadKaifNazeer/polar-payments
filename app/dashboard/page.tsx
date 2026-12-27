import type { Metadata } from "next"
import { Suspense } from "react"

import { SiteHeader } from "@/components/site-header"

import { DashboardContent } from "./dashboard-content"

export const metadata: Metadata = {
  title: "Dashboard",
}

type DashboardSearchParams = Promise<{
  checkout?: string | string[]
}>

export default function DashboardPage({
  searchParams,
}: {
  searchParams: DashboardSearchParams
}) {
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col bg-muted/40">
        <Suspense
          fallback={
            <div className="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center p-6">
              <p className="text-sm text-muted-foreground">
                Loading dashboard...
              </p>
            </div>
          }
        >
          <DashboardContent searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  )
}
