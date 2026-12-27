import net from "node:net"

import { neon, neonConfig } from "@neondatabase/serverless"
import { drizzle } from "drizzle-orm/neon-http"

import { env } from "@/lib/env"
import * as schema from "./schema"

// Node 22's Happy Eyeballs aborts each connection attempt after 250ms by
// default. On high-latency links to Neon that is shorter than the TCP/TLS
// round trip, so requests fail with `ETIMEDOUT` even though the host is
// reachable. 1000ms still falls over quickly but tolerates slow networks.
net.setDefaultAutoSelectFamilyAttemptTimeout(1000)

// These errors only occur while establishing the TCP connection, before any
// request bytes reach Neon. Retrying them is safe for every statement,
// including non-idempotent writes, because the query was never sent.
const CONNECT_ERROR_CODES = new Set([
  "EAI_AGAIN",
  "ECONNREFUSED",
  "EHOSTUNREACH",
  "ENETUNREACH",
  "ETIMEDOUT",
  "UND_ERR_CONNECT_TIMEOUT",
])

const MAX_CONNECT_ATTEMPTS = 3

function isConnectError(error: unknown, depth = 0): boolean {
  if (!error || typeof error !== "object" || depth > 4) {
    return false
  }

  const candidate = error as {
    cause?: unknown
    code?: unknown
    errors?: unknown
  }

  if (
    typeof candidate.code === "string" &&
    CONNECT_ERROR_CODES.has(candidate.code)
  ) {
    return true
  }

  if (
    Array.isArray(candidate.errors) &&
    candidate.errors.some((inner) => isConnectError(inner, depth + 1))
  ) {
    return true
  }

  return isConnectError(candidate.cause, depth + 1)
}

const resilientFetch: typeof fetch = async (input, init) => {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fetch(input, init)
    } catch (error) {
      if (attempt >= MAX_CONNECT_ATTEMPTS || !isConnectError(error)) {
        throw error
      }

      await new Promise((resolve) => setTimeout(resolve, 100 * attempt))
    }
  }
}

// Every query from the Neon HTTP driver goes through this fetch, so retrying
// connection failures here protects pages, server actions, and route handlers.
neonConfig.fetchFunction = resilientFetch

const sql = neon(env.DATABASE_URL)

export const db = drizzle(sql, { schema })
