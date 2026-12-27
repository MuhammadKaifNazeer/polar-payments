import net from "node:net"

import { neon } from "@neondatabase/serverless"
import { drizzle } from "drizzle-orm/neon-http"

import { env } from "@/lib/env"
import * as schema from "./schema"

// Node 22's Happy Eyeballs aborts each connection attempt after 250ms by
// default. On high-latency links to Neon that is shorter than the TCP/TLS
// round trip, so requests fail with `ETIMEDOUT` even though the host is
// reachable. 1000ms still falls over quickly but tolerates slow networks.
net.setDefaultAutoSelectFamilyAttemptTimeout(1000)

const sql = neon(env.DATABASE_URL)

export const db = drizzle(sql, { schema })
