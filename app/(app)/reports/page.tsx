import { Suspense } from "react";
import { getReportsPageData } from "@/lib/queries/reports";
import { ReportsScreen } from "@/components/reports/reports-screen";
import { Skeleton } from "@/components/ui/skeleton";

type ReportsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function ReportsContent({
  searchParams,
}: {
  searchParams: ReportsPageProps["searchParams"];
}) {
  const data = await getReportsPageData(await searchParams);
  return <ReportsScreen data={data} />;
}

function ReportsFallback() {
  return (
    <div className="space-y-4 p-6">
      <Skeleton className="h-8 w-40" />
      <Skeleton className="h-4 w-56" />
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <Skeleton className="h-20" />
        <Skeleton className="h-20" />
        <Skeleton className="h-20" />
        <Skeleton className="h-20" />
      </div>
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

export default function ReportsPage({ searchParams }: ReportsPageProps) {
  return (
    <Suspense fallback={<ReportsFallback />}>
      <ReportsContent searchParams={searchParams} />
    </Suspense>
  );
}
