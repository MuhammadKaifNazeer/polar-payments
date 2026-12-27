import { ModeToggle } from "@/components/mode-toggle"

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <main className="relative flex flex-1 flex-col items-center justify-center bg-muted/40 p-6">
      <div className="absolute top-4 right-4">
        <ModeToggle />
      </div>
      {children}
    </main>
  )
}
