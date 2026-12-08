"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronLeft } from "lucide-react";
import { useScrolled } from "@/hooks/use-scrolled";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type AppHeaderProps = {
  title: string;
  largeTitle?: boolean;
  lodgeName?: string;
  back?: { href: string; label?: string };
  actions?: ReactNode;
};

export function AppHeader({ title, largeTitle = false, lodgeName, back, actions }: AppHeaderProps) {
  const scrolled = useScrolled(8);

  return (
    <header
      data-testid="app-header"
      className={cn(
        "bg-background/80 sticky top-0 z-30 md:hidden",
        "pt-safe backdrop-blur",
        scrolled && "border-border border-b shadow-xs",
      )}
    >
      <div className="flex h-14 items-center gap-1 px-2">
        {back ? (
          <Button
            render={<Link href={back.href} />}
            variant="ghost"
            size="icon"
            aria-label={back.label ?? "Back"}
            className="shrink-0"
          >
            <ChevronLeft className="size-5" />
          </Button>
        ) : (
          <div className="w-2 shrink-0" />
        )}
        {!largeTitle ? (
          <h1 className="min-w-0 flex-1 truncate text-base font-semibold tracking-tight">
            {title}
          </h1>
        ) : (
          <div className="flex-1" />
        )}
        <div className="flex shrink-0 items-center gap-1">{actions}</div>
      </div>
      {largeTitle ? (
        <div className="px-4 pb-3">
          {lodgeName ? (
            <p className="text-muted-foreground text-xs font-medium">{lodgeName}</p>
          ) : null}
          <h1 className="text-[30px] leading-tight font-semibold tracking-tight">{title}</h1>
        </div>
      ) : null}
    </header>
  );
}
