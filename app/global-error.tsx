"use client";

import { ErrorState } from "@/components/common/error-state";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="bg-background text-foreground antialiased">
        <div className="mx-auto flex min-h-dvh max-w-lg items-center justify-center p-6">
          <ErrorState
            title="Something went wrong"
            description="Please try again."
            onRetry={reset}
          />
        </div>
      </body>
    </html>
  );
}
