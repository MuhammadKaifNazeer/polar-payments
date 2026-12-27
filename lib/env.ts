import { z } from "zod"

const productIdsSchema = z
  .string()
  .transform((value) =>
    value
      .split(",")
      .map((id) => id.trim())
      .filter(Boolean),
  )
  .refine(
    (ids) => ids.length > 0,
    "POLAR_PRODUCT_IDS must contain at least one product ID",
  )

const booleanStringSchema = z
  .enum(["true", "false"])
  .transform((value) => value === "true")

const envSchema = z.object({
  DATABASE_URL: z.string().min(1),
  DATABASE_URL_UNPOOLED: z.string().min(1),

  AUTH_SECRET: z.string().min(32, "AUTH_SECRET must be at least 32 characters"),
  AUTH_URL: z.url(),
  AUTH_TRUST_HOST: booleanStringSchema,

  POLAR_ACCESS_TOKEN: z.string().min(1),
  POLAR_WEBHOOK_SECRET: z.string().min(1),
  POLAR_SERVER: z.enum(["sandbox", "production"]),
  POLAR_PRODUCT_IDS: productIdsSchema,

  NEXT_PUBLIC_APP_URL: z.url(),
})

function parseEnv(source: NodeJS.ProcessEnv) {
  const result = envSchema.safeParse(source)

  if (!result.success) {
    const details = result.error.issues
      .map(
        (issue) =>
          `  - ${issue.path.join(".") || "(root)"}: ${issue.message}`,
      )
      .join("\n")

    throw new Error(`Invalid environment variables:\n${details}`)
  }

  return result.data
}

export const env = Object.freeze(parseEnv(process.env))

export type Env = typeof env
