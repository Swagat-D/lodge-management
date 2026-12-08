export function RestrictedPill({ className }: { className?: string }) {
  return (
    <span
      data-testid="restricted-pill"
      className={
        className ??
        "border-border inline-flex w-fit items-center rounded-full border bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
      }
    >
      View only · Guest details hidden
    </span>
  );
}
