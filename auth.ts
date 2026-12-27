import "server-only"

import bcrypt from "bcryptjs"
import { eq } from "drizzle-orm"
import NextAuth from "next-auth"
import Credentials from "next-auth/providers/credentials"

import { authConfig } from "@/auth.config"
import { db } from "@/db"
import { users } from "@/db/schema"
import { loginSchema } from "@/lib/validations/auth"

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: {
        identifier: { label: "Email or username", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials)
        if (!parsed.success) {
          return null
        }

        const { identifier, password } = parsed.data

        const [user] = await db
          .select()
          .from(users)
          .where(
            identifier.includes("@")
              ? eq(users.email, identifier)
              : eq(users.username, identifier),
          )
          .limit(1)

        if (!user) {
          return null
        }

        const passwordMatches = await bcrypt.compare(
          password,
          user.passwordHash,
        )
        if (!passwordMatches) {
          return null
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          username: user.username,
        }
      },
    }),
  ],
})
