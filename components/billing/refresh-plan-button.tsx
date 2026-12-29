"use client"

import { RefreshCw } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import {
  getApiErrorMessage,
  isActiveSyncResponse,
} from "@/lib/api-response"

type Feedback = {
  tone: "error" | "info"
  message: string
}

/**
 * Manual fallback for users who paid on Polar but whose plan has not been
 * synced yet (for example when a webhook delivery was missed).
 */
export function RefreshPlanButton() {
  const router = useRouter()
  const [isPending, setIsPending] = useState(false)
  const [feedback, setFeedback] = useState<Feedback | null>(null)

  async function handleRefresh() {
    if (isPending) {
      return
    }

    setIsPending(true)
    setFeedback(null)

    try {
      const response = await fetch("/api/polar/sync", { method: "POST" })

      if (response.status === 401) {
        router.push(
          `/login?callbackUrl=${encodeURIComponent(window.location.pathname)}`,
        )
        return
      }

      const data: unknown = await response.json().catch(() => null)

      if (!response.ok) {
        throw new Error(
          getApiErrorMessage(data) ??
            "Unable to refresh subscription status.",
        )
      }

      router.refresh()

      if (!isActiveSyncResponse(data)) {
        setFeedback({
          tone: "info",
          message:
            "No active subscription found yet. If you just paid, wait a moment and try again.",
        })
      }
    } catch (refreshError) {
      setFeedback({
        tone: "error",
        message:
          refreshError instanceof Error
            ? refreshError.message
            : "Unable to refresh subscription status.",
      })
    } finally {
      setIsPending(false)
    }
  }

  return (
    <div className="grid gap-1.5">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="w-full"
        onClick={handleRefresh}
        disabled={isPending}
      >
        <RefreshCw className={isPending ? "animate-spin" : undefined} />
        {isPending ? "Checking status..." : "Already subscribed? Refresh status"}
      </Button>
      {feedback ? (
        <p
          role={feedback.tone === "error" ? "alert" : "status"}
          className={
            feedback.tone === "error"
              ? "text-sm text-destructive"
              : "text-xs text-muted-foreground"
          }
        >
          {feedback.message}
        </p>
      ) : null}
    </div>
  )
}
