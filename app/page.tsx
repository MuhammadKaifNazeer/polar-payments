import { ModeToggle } from "@/components/mode-toggle"
import { buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

export default function Home() {
  return (
    <main className="relative flex flex-1 flex-col items-center justify-center bg-muted/40 p-6">
      <div className="absolute top-4 right-4">
        <ModeToggle />
      </div>
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Polar Payments</CardTitle>
          <CardDescription>
            Project setup is complete: Next.js, shadcn/ui, and dark mode with
            next-themes. Polar.sh integration comes next.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Use the theme toggle in the top-right corner to switch between
            light, dark, and system mode.
          </p>
        </CardContent>
        <CardFooter className="gap-2">
          <a
            href="https://polar.sh/docs"
            target="_blank"
            rel="noreferrer"
            className={buttonVariants()}
          >
            Polar Docs
          </a>
          <a
            href="https://ui.shadcn.com/docs"
            target="_blank"
            rel="noreferrer"
            className={buttonVariants({ variant: "outline" })}
          >
            shadcn/ui Docs
          </a>
        </CardFooter>
      </Card>
    </main>
  )
}
