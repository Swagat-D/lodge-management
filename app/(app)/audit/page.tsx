import { Suspense } from "react";
import { getAuditPage } from "@/lib/queries/audit";
import { AuditScreen } from "@/components/audit/audit-screen";
import { Skeleton } from "@/components/ui/skeleton";

type AuditPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function AuditContent({ searchParams }: { searchParams: AuditPageProps["searchParams"] }) {
  const data = await getAuditPage(await searchParams);
  return <AuditScreen data={data} />;
}

export default function AuditPage({ searchParams }: AuditPageProps) {
  return (
    <Suspense
      fallback={
        <div className="p-6">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="mt-2 h-4 w-72" />
          <Skeleton className="mt-6 h-10 w-full max-w-xl" />
          <Skeleton className="mt-4 h-64 w-full" />
        </div>
      }
    >
      <AuditContent searchParams={searchParams} />
    </Suspense>
  );
}
