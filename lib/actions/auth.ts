"use server"

import bcrypt from "bcryptjs"
import { z } from "zod"
import { eq, or } from "drizzle-orm"
import { AuthError } from "next-auth"

import { signIn, signOut } from "@/auth"
import { db } from "@/db"
import { users } from "@/db/schema"
import { loginSchema, registerSchema } from "@/lib/validations/auth"

export type AuthFormState = {
  error?: string
  fieldErrors?: Record<string, string[] | undefined>
}

const BCRYPT_ROUNDS = 12

function resolveRedirectTarget(value: FormDataEntryValue | null): string {
  if (typeof value !== "string") {
    return "/dashboard"
  }
  if (!value.startsWith("/") || value.startsWith("//")) {
    return "/dashboard"
  }
  return value
}

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "23505"
  )
}

export async function loginAction(
  _previousState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = loginSchema.safeParse({
    identifier: formData.get("identifier"),
    password: formData.get("password"),
  })

  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors }
  }

  const redirectTo = resolveRedirectTarget(formData.get("callbackUrl"))

  try {
    await signIn("credentials", {
      ...parsed.data,
      redirectTo,
    })
    return {}
  } catch (error) {
    if (error instanceof AuthError) {
      return {
        error:
          error.type === "CredentialsSignin"
            ? "Invalid email/username or password."
            : "Unable to sign in. Please try again.",
      }
    }
    throw error
  }
}

export async function registerAction(
  _previousState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = registerSchema.safeParse({
    name: formData.get("name"),
    username: formData.get("username"),
    email: formData.get("email"),
    password: formData.get("password"),
  })

  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors }
  }

  const { name, username, email, password } = parsed.data

  const existing = await db
    .select({ email: users.email, username: users.username })
    .from(users)
    .where(or(eq(users.email, email), eq(users.username, username)))

  if (existing.length > 0) {
    const fieldErrors: Record<string, string[]> = {}
    if (existing.some((row) => row.email === email)) {
      fieldErrors.email = ["This email is already registered"]
    }
    if (existing.some((row) => row.username === username)) {
      fieldErrors.username = ["This username is already taken"]
    }
    return { fieldErrors }
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS)

  try {
    await db.insert(users).values({
      name,
      username,
      email,
      passwordHash,
    })
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { error: "An account with this email or username already exists." }
    }
    throw error
  }

  try {
    await signIn("credentials", {
      identifier: email,
      password,
      redirectTo: "/dashboard",
    })
    return {}
  } catch (error) {
    if (error instanceof AuthError) {
      return {
        error:
          "Your account was created, but signing in failed. Please sign in manually.",
      }
    }
    throw error
  }
}

export async function logoutAction() {
  await signOut({ redirectTo: "/" })
}
