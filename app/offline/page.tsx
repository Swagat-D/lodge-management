"use client";

import { useEffect } from "react";
import { WifiSlash } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";

export default function OfflinePage() {
  useEffect(() => {
    function onOnline() {
      window.location.reload();
    }
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, []);

  return (
    <main
      data-testid="offline-page"
      className="bg-paper text-foreground flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center"
    >
      <div data-empty-state className="flex flex-col items-center gap-4">
        <WifiSlash className="text-muted-foreground size-8" weight="regular" aria-hidden />
        <div className="space-y-1.5">
          <h1 className="font-display text-xl font-semibold tracking-tight">You&apos;re offline</h1>
          <p className="text-muted-foreground max-w-sm text-sm">
            Room data needs a connection. We&apos;ll reload when you&apos;re back.
          </p>
        </div>
        <Button type="button" variant="outline" onClick={() => window.location.reload()}>
          Try again
        </Button>
      </div>
    </main>
  );
}
