"use client";

import { ErrorState } from "@/components/common/error-state";

export default function ShareError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto flex min-h-[50vh] max-w-lg items-center justify-center p-6">
      <ErrorState title="Something went wrong" description="Please try again." onRetry={reset} />
    </div>
  );
}
