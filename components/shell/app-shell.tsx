"use client";

import type { ReactNode } from "react";
import { useMediaQuery } from "@/hooks/use-media-query";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/shell/app-sidebar";
import { BottomTabBar } from "@/components/shell/bottom-tab-bar";
import { Topbar } from "@/components/shell/topbar";
import type { NavItem } from "@/components/shell/nav-config";
import type { Role } from "@/lib/types";

type AppShellProps = {
  children: ReactNode;
  lodgeName: string;
  name: string;
  role: Role;
  groups: { label: string; items: NavItem[] }[];
  tabs: NavItem[];
  showFab: boolean;
};

export function AppShell({
  children,
  lodgeName,
  name,
  role,
  groups,
  tabs,
  showFab,
}: AppShellProps) {
  const isMdUp = useMediaQuery("(min-width: 768px)");
  const isLg = useMediaQuery("(min-width: 1024px)");

  return (
    <SidebarProvider key={isLg ? "lg" : "md"} defaultOpen={isLg} className="min-h-dvh">
      {isMdUp ? <AppSidebar lodgeName={lodgeName} groups={groups} name={name} role={role} /> : null}
      <SidebarInset>
        {isMdUp ? <Topbar name={name} role={role} /> : null}
        <div id="page-root" className="pb-tabbar flex flex-1 flex-col md:pb-0">
          {children}
        </div>
      </SidebarInset>
      {!isMdUp ? <BottomTabBar tabs={tabs} showFab={showFab} /> : null}
    </SidebarProvider>
  );
}
