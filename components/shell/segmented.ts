import { cn } from "@/lib/utils";

/** Track + pill classes shared by every in-page segmented filter (Stays tabs, Users roles). */
export const segmentTrack = "bg-muted inline-flex gap-0.5 rounded-lg p-0.5";

export function segmentItem(active: boolean, className?: string) {
  return cn(
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-3.5 text-sm transition-colors md:min-h-8",
    active
      ? "bg-card text-foreground font-semibold shadow-[0_1px_2px_oklch(0.2_0.03_275/0.12)]"
      : "text-foreground/75 hover:bg-card/60 hover:text-foreground font-medium",
    className,
  );
}
