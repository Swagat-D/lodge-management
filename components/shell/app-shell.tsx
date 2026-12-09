"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { useMediaQuery } from "@/hooks/use-media-query";
import { LastUpdatedSlotProvider } from "@/components/layout/last-updated-slot";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/shell/app-sidebar";
import { BottomTabBar } from "@/components/shell/bottom-tab-bar";
import { NavigationTracker } from "@/components/shell/back-button";
import { LodgeNameProvider } from "@/components/shell/lodge-context";
import { PagePrimaryProvider } from "@/components/shell/page-primary";
import { Topbar } from "@/components/shell/topbar";
import type { NavItem } from "@/components/shell/nav-config";
import type { Role } from "@/lib/types";

type AppShellProps = {
  children: ReactNode;
  lodgeName: string;
  name: string;
  email?: string;
  role: Role;
  groups: { label: string; items: NavItem[] }[];
  tabs: NavItem[];
  showFab: boolean;
  timezone: string;
  checkoutTime: string;
};

export function AppShell({
  children,
  lodgeName,
  name,
  email,
  role,
  groups,
  tabs,
  showFab,
  timezone,
  checkoutTime,
}: AppShellProps) {
  const isMdUp = useMediaQuery("(min-width: 768px)");
  const isLg = useMediaQuery("(min-width: 1024px)");
  const [sidebarOverride, setSidebarOverride] = useState<boolean | null>(null);
  const sidebarOpen = sidebarOverride ?? isLg;

  return (
    <LodgeNameProvider name={lodgeName}>
      <NavigationTracker />
      <PagePrimaryProvider>
        <LastUpdatedSlotProvider>
          <SidebarProvider
            open={sidebarOpen}
            onOpenChange={setSidebarOverride}
            className="min-h-dvh"
            style={
              {
                "--sidebar-width": "calc(var(--spacing) * 72)",
                "--header-height": "calc(var(--spacing) * 12)",
              } as CSSProperties
            }
          >
            {isMdUp ? (
              <AppSidebar
                lodgeName={lodgeName}
                groups={groups}
                name={name}
                email={email}
                role={role}
              />
            ) : null}
            <SidebarInset className="max-md:bg-paper min-w-0 overflow-x-hidden">
              {isMdUp ? <Topbar name={name} email={email} role={role} /> : null}
              <div id="page-root" className="pb-tabbar flex flex-1 flex-col md:pb-0">
                {children}
              </div>
            </SidebarInset>
            {!isMdUp ? (
              <BottomTabBar
                tabs={tabs}
                showFab={showFab}
                timezone={timezone}
                checkoutTime={checkoutTime}
              />
            ) : null}
          </SidebarProvider>
        </LastUpdatedSlotProvider>
      </PagePrimaryProvider>
    </LodgeNameProvider>
  );
}
