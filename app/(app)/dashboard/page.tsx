import { Suspense } from "react";
import { can } from "@/lib/auth/permissions";
import { getDashboardForViewer } from "@/lib/queries/dashboard";
import { getDashboardHomeData } from "@/lib/queries/onboarding";
import { DashboardClient } from "@/components/dashboard/dashboard-client";
import { DashboardSkeleton } from "@/components/dashboard/dashboard-skeleton";
import { DashboardHome } from "@/components/onboarding/dashboard-home";

async function DashboardContent() {
  const home = await getDashboardHomeData();

  if (home.roomCount === 0) {
    return <DashboardHome data={home} board={null} />;
  }

  const data = await getDashboardForViewer();
  const canManageSetup = home.user.role === "SUPER_ADMIN" || home.user.role === "ADMIN";
  const canCheckIn = can(home.user.role, "stay:write");

  return (
    <DashboardClient
      data={data}
      checkoutTime={home.settings.checkoutTime}
      setup={home.setup}
      canManageSetup={canManageSetup}
      canCheckIn={canCheckIn}
    />
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}
