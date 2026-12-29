import type { NextAuthConfig } from "next-auth"

import { resolveSafeRedirectPath } from "@/lib/redirects"

/**
 * Edge/proxy-safe Auth.js configuration.
 *
 * This file must never import the database, bcrypt, or any Node-only module:
 * it is loaded by `proxy.ts` on every matched request.
 */
export const authConfig = {
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
  },
  providers: [],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id
        token.username = user.username
      }
      return token
    },
    session({ session, token }) {
      session.user.id = (token.id ?? token.sub) as string
      session.user.username = token.username as string
      return session
    },
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = Boolean(auth?.user)
      const { pathname } = nextUrl
      const requiresAuth =
        pathname.startsWith("/dashboard") ||
        pathname === "/checkout" ||
        pathname.startsWith("/checkout/")

      if (requiresAuth && !isLoggedIn) {
        const loginUrl = new URL("/login", nextUrl)
        loginUrl.searchParams.set("callbackUrl", pathname)
        return Response.redirect(loginUrl)
      }

      if ((pathname === "/login" || pathname === "/register") && isLoggedIn) {
        const callbackUrl = resolveSafeRedirectPath(
          nextUrl.searchParams.get("callbackUrl"),
        )
        return Response.redirect(new URL(callbackUrl, nextUrl))
      }

      return true
    },
  },
} satisfies NextAuthConfig
