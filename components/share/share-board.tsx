"use client";

import { User } from "@phosphor-icons/react";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import type { DashboardData } from "@/lib/dto/dashboard";
import { STATUS_META } from "@/components/dashboard/status-meta";
import { LiveClock } from "@/components/share/live-clock";
import { ShareThemeToggle } from "@/components/share/share-theme-toggle";
import { readShareTheme, subscribeShareTheme } from "@/lib/client/share-theme";
import { LodgeSeal } from "@/components/shell/lodge-seal";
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
        "flex flex-col justify-between rounded-xl border",
        meta.cardClass,
        tv ? "min-h-28 p-4" : "min-h-20 p-3",
      )}
    >
      <span
        data-room-number
        className={cn(
          "font-display leading-none font-semibold tracking-tight tabular-nums",
          tv ? "text-3xl" : "text-xl",
        )}
      >
        {number}
      </span>
      <span className={cn("flex items-center justify-between gap-2", tv ? "text-base" : "text-xs")}>
        <span className={cn("inline-flex items-center gap-1.5 font-medium", meta.textClass)}>
          <span className={cn("size-2 rounded-full", meta.dotClass)} aria-hidden />
          {meta.shortLabel}
        </span>
        {guestCount > 0 ? (
          <span className="text-muted-foreground inline-flex items-center gap-0.5 tabular-nums">
            <User className={tv ? "size-4" : "size-3"} weight="bold" aria-hidden />
            {guestCount}
            <span className="sr-only">{guestCount === 1 ? " guest" : " guests"}</span>
          </span>
        ) : null}
      </span>
    </div>
  );
}

export function ShareBoard({ data, tv = false }: ShareBoardProps) {
  const router = useRouter();
  const scrollRef = useRef<HTMLDivElement>(null);
  // The board's own light/dark choice, independent of the app's theme. Light by default.
  const theme = useSyncExternalStore(subscribeShareTheme, readShareTheme, () => "light" as const);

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
    {
      key: "available",
      label: "Available",
      value: data.kpis.available,
      dot: "bg-status-available",
    },
    { key: "occupied", label: "Occupied", value: data.kpis.occupied, dot: "bg-status-occupied" },
    { key: "dueOut", label: "Due out", value: data.kpis.dueOut, dot: "bg-status-due" },
    {
      key: "maintenance",
      label: "Maintenance",
      value: data.kpis.maintenance,
      dot: "bg-status-maintenance",
    },
    { key: "occupancyPct", label: "Occupancy", value: `${data.kpis.occupancyPct}%`, dot: "" },
  ] as const;

  return (
    <div
      data-testid={tv ? "share-board-tv" : "share-board"}
      style={{ colorScheme: theme }}
      className={cn(
        theme === "dark" ? "theme-dark" : "theme-light",
        "bg-paper text-foreground flex min-h-dvh flex-col",
        tv ? "h-dvh p-8" : "p-4 md:p-8",
      )}
    >
      <header
        className={cn(
          "flex flex-wrap items-center justify-between gap-x-6 gap-y-2",
          tv ? "mb-6" : "mb-5 md:mb-6",
        )}
      >
        <div className="flex min-w-0 items-center gap-3">
          <LodgeSeal name={data.lodgeName} className={tv ? "size-12 text-base" : "size-10"} />
          <div className="min-w-0">
            {!tv ? (
              <p className="text-muted-foreground text-xs font-medium">Live availability</p>
            ) : null}
            <h1
              className={cn(
                "font-display truncate font-semibold tracking-tight",
                tv ? "text-4xl" : "text-2xl md:text-3xl",
              )}
            >
              {data.lodgeName}
            </h1>
          </div>
        </div>
        <div
          className={cn(
            "text-muted-foreground flex items-center gap-2 tabular-nums [&>button]:ml-2",
            tv ? "text-xl" : "text-sm",
          )}
        >
          <span className="bg-status-available size-2 animate-pulse rounded-full motion-reduce:animate-none" />
          <LiveClock timezone={data.timezone} />
          {!tv ? <ShareThemeToggle /> : null}
        </div>
      </header>

      <div
        className={cn(
          "bg-card mb-6 grid overflow-hidden rounded-xl border",
          tv ? "grid-cols-5" : "grid-cols-2 sm:grid-cols-3 md:grid-cols-5",
          "divide-border [&>*]:border-border [&>*]:-mr-px [&>*]:-mb-px [&>*]:border-r [&>*]:border-b",
        )}
      >
        {kpis.map((kpi) => (
          <div
            key={kpi.key}
            data-testid={`kpi-${kpi.key}`}
            className={cn(tv ? "px-5 py-4" : "px-4 py-3")}
          >
            <p
              className={cn(
                "text-muted-foreground flex items-center gap-1.5 font-medium",
                tv ? "text-base" : "text-xs",
              )}
            >
              {kpi.dot ? <span className={cn("size-2 rounded-full", kpi.dot)} /> : null}
              {kpi.label}
            </p>
            <p
              data-testid={`kpi-${kpi.key}-value`}
              className={cn(
                "font-display mt-1 font-semibold tracking-tight tabular-nums",
                tv ? "text-5xl" : "text-2xl md:text-3xl",
              )}
            >
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      <div ref={scrollRef} className={cn("min-h-0 flex-1 space-y-7", tv && "overflow-y-auto")}>
        {data.floors.map((floor) => {
          const free = floor.rooms.filter((room) => room.status === "AVAILABLE").length;
          return (
            <section
              key={floor.id}
              data-testid={`floor-section-${floor.level}`}
              className="space-y-2.5"
            >
              <h2
                className={cn(
                  "flex items-baseline gap-2 font-semibold tracking-tight",
                  tv ? "text-2xl" : "text-base",
                )}
              >
                <span className="font-display">{floor.name}</span>
                <span
                  className={cn(
                    "text-muted-foreground font-normal tabular-nums",
                    tv ? "text-lg" : "text-sm",
                  )}
                >
                  {free} of {floor.rooms.length} free
                </span>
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
          );
        })}
      </div>

      <footer className="text-muted-foreground mt-8 text-center text-xs">
        Live view · updates every 30 seconds · no guest details
      </footer>
    </div>
  );
}
