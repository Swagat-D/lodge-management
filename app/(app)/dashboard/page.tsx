import { Suspense } from "react";
import { getDashboardHomeData } from "@/lib/queries/onboarding";
import { DashboardHome } from "@/components/onboarding/dashboard-home";
import { Skeleton } from "@/components/ui/skeleton";

async function DashboardContent() {
  const data = await getDashboardHomeData();
  return <DashboardHome data={data} />;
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
