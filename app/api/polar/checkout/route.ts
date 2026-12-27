import { NextResponse } from "next/server"
import { z } from "zod"

import { auth } from "@/auth"
import { env } from "@/lib/env"
import { isAllowedPolarProductId, polar } from "@/lib/polar"

const checkoutRequestSchema = z.object({
  productId: z.string().trim().min(1, "productId is required"),
})

export async function POST(request: Request) {
  const session = await auth()

  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 })
  }

  const parsed = checkoutRequestSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: "A valid productId is required" },
      { status: 400 },
    )
  }

  const { productId } = parsed.data

  if (!isAllowedPolarProductId(productId)) {
    return NextResponse.json({ error: "Unknown product" }, { status: 400 })
  }

  try {
    const checkout = await polar.checkouts.create({
      products: [productId],
      external_customer_id: session.user.id,
      customer_email: session.user.email ?? undefined,
      success_url: `${env.NEXT_PUBLIC_APP_URL}/dashboard?checkout=success`,
      return_url: env.NEXT_PUBLIC_APP_URL,
    })

    return NextResponse.json({ url: checkout.url })
  } catch (error) {
    console.error("Failed to create Polar checkout", error)
    return NextResponse.json(
      { error: "Unable to start checkout. Please try again." },
      { status: 502 },
    )
  }
}
