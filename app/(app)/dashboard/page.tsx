import { Suspense } from "react";
import { getDashboardForViewer } from "@/lib/queries/dashboard";
import { getDashboardHomeData } from "@/lib/queries/onboarding";
import { DashboardHome } from "@/components/onboarding/dashboard-home";
import { Skeleton } from "@/components/ui/skeleton";

async function DashboardContent() {
  const data = await getDashboardHomeData();
  const board = data.roomCount > 0 ? await getDashboardForViewer() : null;
  return <DashboardHome data={data} board={board} />;
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="mt-4 h-4 w-64" />
          <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-xl" />
            ))}
          </div>
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
