"use client";

import { usePathname } from "next/navigation";
import { CommandPaletteHost } from "@/components/layout/command-palette-host";
import { LastUpdatedSlot } from "@/components/layout/last-updated-slot";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { UserMenu } from "@/components/layout/user-menu";
import { titleForPath } from "@/components/shell/nav-config";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";
import type { Role } from "@/lib/types";

type TopbarProps = {
  name: string;
  email?: string;
  role: Role;
  className?: string;
};

export function Topbar({ name, email, role, className }: TopbarProps) {
  const pathname = usePathname();
  const title = titleForPath(pathname);

  return (
    <header
      data-testid="topbar"
      className={cn(
        "flex h-(--header-height) shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear",
        "group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height)",
        "bg-background/100 border-border/70 sticky top-0 z-30 hidden rounded-t-2xl md:flex",
        className,
      )}
    >
      <div className="flex w-full items-center gap-1 px-4 lg:gap-2 lg:px-6">
        <SidebarTrigger className="-ml-1" />
        <Separator
          orientation="vertical"
          className="mx-2 data-vertical:h-4 data-vertical:self-auto"
        />
        <p className="text-muted-foreground min-w-0 truncate text-sm font-medium">{title}</p>
        <div className="ml-auto flex items-center gap-2">
          <CommandPaletteHost />
          <LastUpdatedSlot />
          <ThemeToggle />
          <UserMenu name={name} email={email} role={role} />
        </div>
      </div>
    </header>
  );
}
