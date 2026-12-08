"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import type { DashboardData } from "@/lib/dto/dashboard";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { STATUS_META } from "@/components/dashboard/status-meta";
import { StatusLegend } from "@/components/dashboard/status-legend";
import { LiveClock } from "@/components/share/live-clock";
import type { RoomStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

type ShareBoardProps = {
  data: Extract<DashboardData, { mode: "restricted" }>;
  tv?: boolean;
};

function ShareTile({
  number,
  status,
  guestCount,
  tv,
}: {
  number: string;
  status: RoomStatus;
  guestCount: number;
  tv?: boolean;
}) {
  const meta = STATUS_META[status];
  return (
    <div
      data-testid={`room-card-${number}`}
      data-status={status}
      className={cn(
        "border-border bg-card flex flex-col justify-between rounded-xl border border-l-4 p-3 shadow-xs",
        meta.cardClass,
        tv ? "min-h-28 p-4" : "min-h-20",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span
          className={cn(
            "font-mono font-semibold tracking-tight tabular-nums",
            tv ? "text-2xl" : "text-xl",
          )}
        >
          {number}
        </span>
        <StatusBadge status={status} size="sm" />
      </div>
      <p className={cn("text-muted-foreground tabular-nums", tv ? "text-base" : "text-sm")}>
        {guestCount}
      </p>
    </div>
  );
}

export function ShareBoard({ data, tv = false }: ShareBoardProps) {
  const router = useRouter();
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const id = window.setInterval(() => {
      router.refresh();
    }, 30_000);
    return () => window.clearInterval(id);
  }, [router]);

  useEffect(() => {
    if (!tv) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const el = scrollRef.current;
    if (!el) return;

    let cancelled = false;
    let direction: 1 | -1 = 1;
    let pauseUntil = 0;
    let raf = 0;

    function tick(now: number) {
      if (cancelled || !el) return;
      if (now < pauseUntil) {
        raf = requestAnimationFrame(tick);
        return;
      }

      const max = el.scrollHeight - el.clientHeight;
      if (max <= 0) {
        raf = requestAnimationFrame(tick);
        return;
      }

      el.scrollTop += direction * 0.6;
      if (el.scrollTop >= max - 1) {
        el.scrollTop = max;
        direction = -1;
        pauseUntil = now + 5000;
      } else if (el.scrollTop <= 0) {
        el.scrollTop = 0;
        direction = 1;
        pauseUntil = now + 5000;
      }
      raf = requestAnimationFrame(tick);
    }

    raf = requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, [tv]);

  const kpis = [
    { key: "available", label: "Available", value: data.kpis.available },
    { key: "occupied", label: "Occupied", value: data.kpis.occupied },
    { key: "dueOut", label: "Due out", value: data.kpis.dueOut },
    { key: "maintenance", label: "Maintenance", value: data.kpis.maintenance },
    { key: "occupancyPct", label: "Occupancy", value: `${data.kpis.occupancyPct}%` },
  ] as const;

  return (
    <div
      data-testid={tv ? "share-board-tv" : "share-board"}
      className={cn(
        "bg-background text-foreground flex min-h-dvh flex-col",
        tv ? "p-6" : "p-4 md:p-6",
      )}
    >
      {!tv ? (
        <header className="mb-4 flex flex-wrap items-end justify-between gap-3 md:mb-6">
          <div>
            <p className="text-muted-foreground text-sm font-medium">Live availability</p>
            <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">{data.lodgeName}</h1>
          </div>
          <LiveClock
            timezone={data.timezone}
            className="text-muted-foreground text-sm tabular-nums"
          />
        </header>
      ) : (
        <div className="mb-6 flex items-baseline justify-between gap-4">
          <h1 className="text-3xl font-semibold tracking-tight">{data.lodgeName}</h1>
          <LiveClock timezone={data.timezone} className="text-lg tabular-nums" />
        </div>
      )}

      {!tv ? <StatusLegend kpis={data.kpis} className="mb-4" /> : null}

      <div
        className={cn(
          "mb-6 grid gap-3",
          tv ? "grid-cols-5" : "grid-cols-2 sm:grid-cols-3 md:grid-cols-5",
        )}
      >
        {kpis.map((kpi) => (
          <div
            key={kpi.key}
            data-testid={`kpi-${kpi.key}`}
            className="border-border bg-card rounded-xl border p-4 shadow-xs"
          >
            <p className="text-muted-foreground text-xs font-medium md:text-sm">{kpi.label}</p>
            <p
              data-testid={`kpi-${kpi.key}-value`}
              className={cn(
                "mt-1 font-semibold tracking-tight tabular-nums",
                tv ? "text-4xl" : "text-2xl md:text-3xl",
              )}
            >
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      <div ref={scrollRef} className={cn("min-h-0 flex-1 space-y-8", tv && "overflow-y-auto")}>
        {data.floors.map((floor) => (
          <section
            key={floor.id}
            data-testid={`floor-section-${floor.level}`}
            className="space-y-3"
          >
            <h2 className={cn("font-semibold tracking-tight", tv ? "text-2xl" : "text-lg")}>
              {floor.name}
            </h2>
            <div
              className={cn(
                "grid gap-2",
                tv
                  ? "grid-cols-4 md:grid-cols-6 lg:grid-cols-8"
                  : "grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8",
              )}
            >
              {floor.rooms.map((room) => (
                <ShareTile
                  key={room.id}
                  number={room.number}
                  status={room.status}
                  guestCount={room.guestCount}
                  tv={tv}
                />
              ))}
            </div>
          </section>
        ))}
      </div>

      <footer className="text-muted-foreground mt-6 text-center text-sm">
        Live view · updates every 30 seconds
      </footer>
    </div>
  );
}
