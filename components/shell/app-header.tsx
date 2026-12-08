"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { CaretLeft } from "@phosphor-icons/react";
import { useScrolled } from "@/hooks/use-scrolled";
import { BackButton } from "@/components/shell/back-button";
import { headerChip } from "@/components/shell/header-chip";
import { useLodgeName } from "@/components/shell/lodge-context";
import { LodgeSeal } from "@/components/shell/lodge-seal";
import { cn } from "@/lib/utils";

type AppHeaderProps = {
  title: string;
  /** Page name announced to screen readers when the visible title is something else (e.g. the lodge name on Home). */
  pageName?: string;
  /** Second line under the title. Defaults to the lodge name. */
  subtitle?: ReactNode;
  back?: { href: string; label?: string };
  actions?: ReactNode;
  /** Extra sticky row under the title (e.g. the dashboard search field). */
  below?: ReactNode;
};

/**
 * The one phone header used on every app screen: seal (or back chip), title in the
 * display face, a quiet second line, and round chips for actions.
 */
export function AppHeader({ title, pageName, subtitle, back, actions, below }: AppHeaderProps) {
  const scrolled = useScrolled(8);
  const lodgeName = useLodgeName();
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
  }, []);

  const second = subtitle ?? lodgeName;

  return (
    <header
      ref={ref}
      data-testid="app-header"
      className={cn(
        "bg-paper sticky top-0 z-30 space-y-2.5 px-4 pb-3 md:hidden",
        "pt-[calc(env(safe-area-inset-top)+0.875rem)]",
        scrolled && "border-border border-b",
      )}
    >
      <div className="flex items-center gap-2.5">
        {back ? (
          <BackButton href={back.href} label={back.label} className={headerChip()}>
            <CaretLeft className="size-5" weight="bold" />
          </BackButton>
        ) : lodgeName ? (
          <LodgeSeal name={lodgeName} className="size-9" />
        ) : null}
        <div className="min-w-0 flex-1">
          <h1 className="font-display truncate text-[1.1875rem] leading-tight font-semibold tracking-tight">
            {pageName && pageName !== title ? <span className="sr-only">{pageName}: </span> : null}
            {title}
          </h1>
          {second ? (
            <div className="text-muted-foreground flex min-w-0 items-center gap-1.5 truncate text-xs">
              {second}
            </div>
          ) : null}
        </div>
        {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
      </div>
      {below}
    </header>
  );
}
