"use client";

import { useOnline } from "@/hooks/use-online";

export function OfflineBanner() {
  const online = useOnline();
  if (online) return null;

  return (
    <div
      role="status"
      data-testid="offline-banner"
      className="bg-status-due/15 text-status-due border-status-due/30 border-b px-4 py-2 text-center text-sm font-medium"
    >
      You&apos;re offline. Showing the last loaded data.
    </div>
  );
}
