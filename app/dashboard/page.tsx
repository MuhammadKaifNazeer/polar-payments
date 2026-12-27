import type { Metadata } from "next"
import { Suspense } from "react"

import { DashboardContent } from "./dashboard-content"

export const metadata: Metadata = {
  title: "Dashboard",
}

export default function DashboardPage() {
  return (
    <main className="relative flex flex-1 flex-col items-center justify-center bg-muted/40 p-6">
      <Suspense
        fallback={
          <p className="text-sm text-muted-foreground">Loading dashboard...</p>
        }
      >
        <DashboardContent />
      </Suspense>
    </main>
  )
}
