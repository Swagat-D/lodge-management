import { cn } from "@/lib/utils";

const base =
  "border-border bg-card inline-flex h-11 shrink-0 items-center justify-center rounded-full border outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-70";

/** Round 44px icon chip used for every phone header action (back, search, menus). */
export function headerChip(className?: string) {
  return cn(base, "text-foreground hover:bg-muted w-11", className);
}

/** Pill chip with a short label and an icon, e.g. the dashboard's "5m ago ↻". */
export function headerPill(className?: string) {
  return cn(
    base,
    "text-muted-foreground hover:text-foreground gap-1.5 px-3 text-xs font-medium",
    className,
  );
}
