import type { Metadata } from "next"
import { Suspense } from "react"

import { RegisterForm } from "./register-form"

export const metadata: Metadata = {
  title: "Create account",
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="h-[520px] w-full max-w-sm" />}>
      <RegisterForm />
    </Suspense>
  )
}
