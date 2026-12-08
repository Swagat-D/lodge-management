"use client";

import { usePathname } from "next/navigation";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { UserMenu } from "@/components/layout/user-menu";
import { titleForPath } from "@/components/shell/nav-config";
import { cn } from "@/lib/utils";
import type { Role } from "@/lib/types";

type TopbarProps = {
  name: string;
  role: Role;
  className?: string;
};

export function Topbar({ name, role, className }: TopbarProps) {
  const pathname = usePathname();
  const title = titleForPath(pathname);

  return (
    <header
      data-testid="topbar"
      className={cn(
        "border-border bg-background/80 sticky top-0 z-30 hidden h-14 items-center gap-3 border-b px-4 backdrop-blur md:flex",
        className,
      )}
    >
      <SidebarTrigger className="-ml-1" />
      <p className="min-w-0 flex-1 truncate text-sm font-medium">{title}</p>
      <UserMenu name={name} role={role} />
    </header>
  );
}
