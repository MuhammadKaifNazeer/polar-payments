import { CustomerPortal } from "@polar-sh/nextjs"
import { eq } from "drizzle-orm"
import { NextResponse, type NextRequest } from "next/server"

import { auth } from "@/auth"
import { db } from "@/db"
import { users } from "@/db/schema"
import { env } from "@/lib/env"

const portalHandler = CustomerPortal({
  accessToken: env.POLAR_ACCESS_TOKEN,
  environment: env.POLAR_SERVER,
  returnUrl: `${env.NEXT_PUBLIC_APP_URL}/dashboard`,
  getExternalCustomerId: async () => (await auth())?.user?.id ?? "",
})

export async function GET(request: NextRequest) {
  const session = await auth()

  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const [user] = await db
    .select({ polarCustomerId: users.polarCustomerId })
    .from(users)
    .where(eq(users.id, session.user.id))
    .limit(1)

  if (!user?.polarCustomerId) {
    return NextResponse.json(
      { error: "No billing account found. Subscribe first to manage billing." },
      { status: 404 },
    )
  }

  try {
    return await portalHandler(request)
  } catch (error) {
    console.error("Failed to create Polar customer portal session", error)
    return NextResponse.json(
      { error: "Unable to open the billing portal. Please try again." },
      { status: 502 },
    )
  }
}
