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
        "bg-background max-md:bg-paper sticky top-[56px] z-10 md:top-(--header-height)",
        className,
      )}
    >
      <div className="no-scrollbar flex items-center gap-2 overflow-x-auto px-4 py-2.5 md:flex-wrap md:overflow-visible md:px-0">
        {children}
      </div>
    </div>
  );
}
