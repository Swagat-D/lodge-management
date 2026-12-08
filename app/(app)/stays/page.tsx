import { Suspense } from "react";
import { getStaysPage } from "@/lib/queries/stays";
import { StaysScreen } from "@/components/stays/stays-screen";
import { Skeleton } from "@/components/ui/skeleton";

type StaysPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function StaysContent({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const data = await getStaysPage(searchParams);
  return <StaysScreen data={data} />;
}

export default async function StaysPage({ searchParams }: StaysPageProps) {
  const params = await searchParams;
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
      <StaysContent searchParams={params} />
    </Suspense>
  );
}
