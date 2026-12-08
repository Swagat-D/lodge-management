import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type StickyActionBarProps = {
  children: ReactNode;
  aboveTabBar?: boolean;
  className?: string;
};

export function StickyActionBar({ children, aboveTabBar = true, className }: StickyActionBarProps) {
  return (
    <>
      <div
        data-testid="sticky-action-bar"
        className={cn(
          "border-border bg-background/95 fixed inset-x-0 z-30 border-t p-3 backdrop-blur md:static md:z-auto md:mt-6 md:flex md:justify-end md:border-0 md:bg-transparent md:p-0 md:backdrop-blur-none",
          aboveTabBar
            ? "bottom-[calc(64px+env(safe-area-inset-bottom))] md:bottom-auto"
            : "pb-safe bottom-0 md:bottom-auto md:pb-0",
          className,
        )}
      >
        <div className="flex w-full items-center gap-2 md:w-auto md:justify-end">{children}</div>
      </div>
      {/* Spacer so content isn't covered on mobile */}
      <div
        className={cn(
          "md:hidden",
          aboveTabBar ? "h-[calc(4.5rem+env(safe-area-inset-bottom))]" : "h-20",
        )}
        aria-hidden
      />
    </>
  );
}
