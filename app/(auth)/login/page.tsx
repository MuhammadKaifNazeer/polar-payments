import type { Metadata } from "next"
import { Suspense } from "react"

import { LoginForm } from "./login-form"

export const metadata: Metadata = {
  title: "Sign in",
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="h-[420px] w-full max-w-sm" />}>
      <LoginForm />
    </Suspense>
  )
}
