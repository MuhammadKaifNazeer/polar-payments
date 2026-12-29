import { NextResponse } from "next/server"

import { auth } from "@/auth"
import { isActiveSubscriptionStatus } from "@/lib/plans"
import { syncCustomerFromPolar } from "@/lib/polar-sync"

/**
 * Reconciles the signed-in user's plan with Polar on demand. This is a fallback
 * for delayed or missed webhooks (notably right after checkout redirects back),
 * so it only ever syncs the user identified by the session.
 */
export async function POST() {
  const session = await auth()

  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const result = await syncCustomerFromPolar(session.user.id)

    if (result.status === "not-found") {
      return NextResponse.json({
        synced: false,
        active: false,
        plan: "free",
        subscriptionStatus: "inactive",
      })
    }

    return NextResponse.json({
      synced: true,
      active: isActiveSubscriptionStatus(result.subscriptionStatus),
      plan: result.plan,
      subscriptionStatus: result.subscriptionStatus,
    })
  } catch (error) {
    console.error("Failed to sync customer state from Polar", error)
    return NextResponse.json(
      { error: "Unable to refresh subscription status. Please try again." },
      { status: 502 },
    )
  }
}
