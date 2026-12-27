import { redirect } from "next/navigation"

import { auth } from "@/auth"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { logoutAction } from "@/lib/actions/auth"

export async function DashboardContent() {
  const session = await auth()

  if (!session?.user) {
    redirect("/login")
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Dashboard</CardTitle>
        <CardDescription>
          Signed in as @{session.user.username}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-1 text-sm">
        <p>
          <span className="text-muted-foreground">Name:</span>{" "}
          {session.user.name}
        </p>
        <p>
          <span className="text-muted-foreground">Email:</span>{" "}
          {session.user.email}
        </p>
        <p>
          <span className="text-muted-foreground">User ID:</span>{" "}
          <code className="text-xs">{session.user.id}</code>
        </p>
      </CardContent>
      <CardFooter>
        <form action={logoutAction}>
          <Button type="submit" variant="outline">
            Sign out
          </Button>
        </form>
      </CardFooter>
    </Card>
  )
}
