import { cn } from "@/lib/utils";

/** Two-letter lodge initials set like a rubber-stamp seal: the product's one logo mark. */
export function lodgeInitials(name: string): string {
  const words = name
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "LM";
  if (words.length === 1) return words[0]!.slice(0, 2).toUpperCase();
  return `${words[0]![0]}${words[1]![0]}`.toUpperCase();
}

export function LodgeSeal({ name, className }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "border-brand text-brand font-display flex size-8 shrink-0 -rotate-6 items-center justify-center rounded-full border-[1.5px] text-xs font-bold tracking-wide",
        className,
      )}
    >
      {lodgeInitials(name)}
    </span>
  );
}
