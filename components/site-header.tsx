import Link from "next/link"

import { ModeToggle } from "@/components/mode-toggle"

export function SiteHeader({ children }: { children?: React.ReactNode }) {
  return (
    <header className="border-b bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="font-heading text-sm font-semibold tracking-tight"
        >
          Polar Payments
        </Link>
        <div className="flex items-center gap-2">
          {children}
          <ModeToggle />
        </div>
      </div>
    </header>
  )
}
