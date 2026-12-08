import { Suspense } from "react";
import { logoutAction } from "@/lib/actions/auth";
import { requirePagePermission } from "@/lib/auth/guards";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

async function DashboardContent() {
  const user = await requirePagePermission("dashboard:read");

  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col gap-6 p-6 md:p-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground mt-2 text-sm">
          Signed in as {user.name} ({user.role})
        </p>
      </div>
      <form action={logoutAction}>
        <Button type="submit" variant="outline" data-testid="logout-button">
          Log out
        </Button>
      </form>
    </main>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <main className="p-6">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="mt-4 h-4 w-64" />
        </main>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
