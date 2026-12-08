import { Suspense, type ReactNode } from "react";
import { requireUser } from "@/lib/auth/guards";
import { getSettings } from "@/lib/services/settings";
import { navForRole } from "@/components/shell/nav-config";
import { AppShell } from "@/components/shell/app-shell";
import { Skeleton } from "@/components/ui/skeleton";

async function AppShellFrame({ children }: { children: ReactNode }) {
  const user = await requireUser();
  const settings = await getSettings();
  const nav = navForRole(user.role);

  return (
    <AppShell
      lodgeName={settings.lodgeName}
      name={user.name}
      email={user.email}
      role={user.role}
      groups={nav.groups}
      tabs={nav.tabs}
      showFab={nav.showFab}
      timezone={settings.timezone}
      checkoutTime={settings.checkoutTime}
    >
      {children}
    </AppShell>
  );
}

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh flex-col gap-4 p-6">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-64 w-full" />
        </div>
      }
    >
      <AppShellFrame>{children}</AppShellFrame>
    </Suspense>
  );
}
