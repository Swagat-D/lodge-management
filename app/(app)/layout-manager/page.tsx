import { Suspense } from "react";
import { LayoutManagerScreen } from "@/components/layout-manager/layout-manager-screen";
import { Skeleton } from "@/components/ui/skeleton";
import { getLayoutManagerData } from "@/lib/queries/layout";

async function LayoutManagerContent() {
  const data = await getLayoutManagerData();
  return <LayoutManagerScreen floors={data.floors} roomsByFloor={data.roomsByFloor} />;
}

export default function LayoutManagerPage() {
  return (
    <Suspense
      fallback={
        <div className="p-6">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="mt-2 h-4 w-72" />
          <Skeleton className="mt-6 h-40 w-full" />
          <Skeleton className="mt-4 h-40 w-full" />
        </div>
      }
    >
      <LayoutManagerContent />
    </Suspense>
  );
}
