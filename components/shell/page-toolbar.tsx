import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type PageToolbarProps = {
  children: ReactNode;
  className?: string;
};

export function PageToolbar({ children, className }: PageToolbarProps) {
  return (
    <div
      className={cn(
        "border-border bg-background sticky top-[56px] z-10 border-b md:top-(--header-height)",
        className,
      )}
    >
      <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 py-3 md:flex-wrap md:overflow-visible md:px-0">
        {children}
      </div>
    </div>
  );
}
