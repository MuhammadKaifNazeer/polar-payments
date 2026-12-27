import "dotenv/config"
import { defineConfig } from "drizzle-kit"

import { env } from "./lib/env"

export default defineConfig({
  schema: "./db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: env.DATABASE_URL_UNPOOLED,
  },
  strict: true,
  verbose: true,
})
