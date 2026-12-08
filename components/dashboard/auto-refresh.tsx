"use client";

import { ArrowClockwise } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useSyncExternalStore, useTransition } from "react";
import { useLastUpdatedSlot } from "@/components/layout/last-updated-slot";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type AutoRefreshProps = {
  generatedAt: string;
  paused?: boolean;
};

function formatUpdatedLabel(generatedAt: string, nowMs: number): string {
  const elapsedSec = Math.max(0, Math.floor((nowMs - new Date(generatedAt).getTime()) / 1000));
  if (elapsedSec < 5) return "Updated just now";
  if (elapsedSec < 60) return `Updated ${elapsedSec}s ago`;
  const mins = Math.floor(elapsedSec / 60);
  return `Updated ${mins}m ago`;
}

function subscribeClock(onStoreChange: () => void) {
  const id = window.setInterval(onStoreChange, 5000);
  return () => window.clearInterval(id);
}

function getClockSnapshot() {
  return Date.now();
}

function getServerClockSnapshot() {
  return 0;
}

export function AutoRefresh({ generatedAt, paused = false }: AutoRefreshProps) {
  const router = useRouter();
  const { setContent } = useLastUpdatedSlot();
  const nowMs = useSyncExternalStore(subscribeClock, getClockSnapshot, getServerClockSnapshot);
  const [isPending, startTransition] = useTransition();

  const refresh = useEffectEvent(() => {
    startTransition(() => {
      router.refresh();
    });
  });

  useEffect(() => {
    if (paused) return;

    const interval = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      refresh();
    }, 30_000);

    const onVisibility = () => {
      if (document.visibilityState === "visible") refresh();
    };
    const onFocus = () => refresh();

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("focus", onFocus);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("focus", onFocus);
    };
  }, [paused]);

  const label = formatUpdatedLabel(generatedAt, nowMs || Date.parse(generatedAt));

  useEffect(() => {
    setContent(
      <div className="flex items-center gap-1" data-testid="last-updated">
        <span className="text-muted-foreground text-sm tabular-nums">{label}</span>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-8"
          aria-label="Refresh dashboard"
          onClick={() => refresh()}
          disabled={isPending}
        >
          <ArrowClockwise
            className={cn("size-4", isPending && "motion-safe:animate-spin")}
            weight="regular"
          />
        </Button>
      </div>,
    );
    return () => setContent(null);
  }, [label, isPending, setContent]);

  return null;
}
