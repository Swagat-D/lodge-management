import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { DesignShowcase } from "@/app/design/design-showcase";
import { Skeleton } from "@/components/ui/skeleton";

async function DesignGate() {
  await connection();
  if (process.env.NODE_ENV === "production" && process.env.E2E !== "1") {
    notFound();
  }
  return <DesignShowcase />;
}

export default function DesignPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1600px] space-y-4 p-8">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-24 w-full" />
        </div>
      }
    >
      <DesignGate />
    </Suspense>
  );
}
