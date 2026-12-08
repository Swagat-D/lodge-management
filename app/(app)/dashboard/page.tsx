import { Suspense } from "react";
import { requirePagePermission } from "@/lib/auth/guards";
import { getSettings } from "@/lib/services/settings";
import { Page } from "@/components/shell/page";
import { Skeleton } from "@/components/ui/skeleton";

async function DashboardContent() {
  const user = await requirePagePermission("dashboard:read");
  const settings = await getSettings();

  return (
    <Page title="Dashboard" largeTitle lodgeName={settings.lodgeName}>
      <p className="text-muted-foreground text-sm md:text-base">
        Signed in as {user.name} ({user.role})
      </p>
      <p className="text-muted-foreground mt-2 text-sm">
        Welcome to {settings.lodgeName}. The full board arrives in a later sprint.
      </p>
    </Page>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="mt-4 h-4 w-64" />
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
