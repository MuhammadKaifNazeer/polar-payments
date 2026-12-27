import { Webhooks } from "@polar-sh/nextjs"

import { env } from "@/lib/env"
import { syncCustomerState } from "@/lib/polar-sync"

export const POST = Webhooks({
  webhookSecret: env.POLAR_WEBHOOK_SECRET,
  onCustomerStateChanged: async (payload) => {
    await syncCustomerState(payload.data)
  },
})
