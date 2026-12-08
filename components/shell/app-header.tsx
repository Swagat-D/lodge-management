"use client";

import Link from "next/link";
import { useEffect, useRef, type ReactNode } from "react";
import { CaretLeft } from "@phosphor-icons/react";
import { useScrolled } from "@/hooks/use-scrolled";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type AppHeaderProps = {
  title: string;
  largeTitle?: boolean;
  lodgeName?: string;
  back?: { href: string; label?: string };
  actions?: ReactNode;
  belowTitle?: ReactNode;
  /** Replaces the standard bar entirely (phone dashboard's search-first header). */
  custom?: ReactNode;
};

export function AppHeader({
  title,
  largeTitle = false,
  lodgeName,
  back,
  actions,
  belowTitle,
  custom,
}: AppHeaderProps) {
  const scrolled = useScrolled(8);
  const ref = useRef<HTMLElement>(null);

  // Publish the header's height so sticky bars below it (e.g. the floor switcher) sit flush.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const root = document.documentElement;
    const sync = () => root.style.setProperty("--app-header-h", `${el.offsetHeight}px`);
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(el);
    return () => {
      observer.disconnect();
      root.style.removeProperty("--app-header-h");
    };
  }, [custom]);

  if (custom) {
    return (
      <header
        ref={ref}
        data-testid="app-header"
        className={cn(
          "bg-paper sticky top-0 z-30 md:hidden",
          "pt-safe",
          scrolled && "border-border border-b",
        )}
      >
        {custom}
      </header>
    );
  }

  return (
    <header
      ref={ref}
      data-testid="app-header"
      className={cn(
        "bg-paper sticky top-0 z-30 md:hidden",
        "pt-safe",
        scrolled && "border-border border-b",
      )}
    >
      <div className="flex h-14 items-center gap-1 px-2">
        {back ? (
          <Link
            href={back.href}
            aria-label={back.label ?? "Back"}
            className={cn(buttonVariants({ variant: "ghost", size: "icon" }), "shrink-0")}
          >
            <CaretLeft className="size-5" weight="regular" />
          </Link>
        ) : (
          <div className="w-2 shrink-0" />
        )}
        {!largeTitle ? (
          <h1 className="min-w-0 flex-1 truncate text-lg font-semibold tracking-tight">{title}</h1>
        ) : (
          <div className="flex-1" />
        )}
        <div className="flex shrink-0 items-center gap-1">{actions}</div>
      </div>
      {largeTitle ? (
        <div className="px-4 pb-3">
          {lodgeName ? (
            <p className="text-muted-foreground mb-1 text-xs font-medium">{lodgeName}</p>
          ) : null}
          <h1 className="text-[2rem] leading-none font-semibold tracking-tight">{title}</h1>
          {belowTitle ? <div className="mt-2">{belowTitle}</div> : null}
        </div>
      ) : null}
    </header>
  );
}
