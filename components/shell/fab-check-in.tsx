"use client";

import Link from "next/link";
import { Plus } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

type FabCheckInProps = {
  className?: string;
};

export function FabCheckIn({ className }: FabCheckInProps) {
  return (
    <Link
      href="/dashboard?status=AVAILABLE"
      prefetch
      aria-label="Check in guest"
      data-testid="fab-check-in"
      data-primary-action
      className={cn(
        "bg-primary text-primary-foreground absolute left-1/2 flex size-14 -translate-x-1/2 -translate-y-4 items-center justify-center rounded-full shadow-md active:scale-[0.98] active:opacity-90",
        className,
      )}
    >
      <Plus className="size-6" weight="regular" aria-hidden />
    </Link>
  );
}
