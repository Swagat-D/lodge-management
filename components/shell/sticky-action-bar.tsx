"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { stickyBottomOffset } from "@/components/shell/nav-config";
import { useKeyboardOpen } from "@/hooks/use-keyboard-open";
import { cn } from "@/lib/utils";

type StickyActionBarProps = {
  children: ReactNode;
  aboveTabBar?: boolean;
  className?: string;
};

function subscribeViewport(onStoreChange: () => void) {
  const vv = window.visualViewport;
  if (!vv) {
    window.addEventListener("resize", onStoreChange);
    return () => window.removeEventListener("resize", onStoreChange);
  }
  vv.addEventListener("resize", onStoreChange);
  vv.addEventListener("scroll", onStoreChange);
  return () => {
    vv.removeEventListener("resize", onStoreChange);
    vv.removeEventListener("scroll", onStoreChange);
  };
}

function useKeyboardLift(): number {
  return useSyncExternalStore(
    subscribeViewport,
    () => {
      const vv = window.visualViewport;
      if (!vv) return 0;
      return stickyBottomOffset(window.innerHeight, vv.height, vv.offsetTop);
    },
    () => 0,
  );
}

export function StickyActionBar({ children, aboveTabBar = true, className }: StickyActionBarProps) {
  const keyboardOpen = useKeyboardOpen();
  const lift = useKeyboardLift();
  const showAboveTabs = aboveTabBar && !keyboardOpen;

  return (
    <>
      <div
        data-testid="sticky-action-bar"
        style={lift > 0 ? { bottom: lift } : undefined}
        className={cn(
          "border-border bg-card fixed inset-x-0 z-30 border-t p-3 md:static md:z-auto md:mt-6 md:flex md:justify-end md:border-0 md:bg-transparent md:p-0",
          lift > 0
            ? "md:bottom-auto"
            : showAboveTabs
              ? "bottom-[calc(64px+env(safe-area-inset-bottom))] md:bottom-auto"
              : "pb-safe bottom-0 md:bottom-auto md:pb-0",
          className,
        )}
      >
        <div className="flex w-full items-center gap-2 md:w-auto md:justify-end">{children}</div>
      </div>
      <div
        className={cn(
          "md:hidden",
          showAboveTabs ? "h-[calc(4.5rem+env(safe-area-inset-bottom))]" : "h-20",
        )}
        aria-hidden
      />
    </>
  );
}
