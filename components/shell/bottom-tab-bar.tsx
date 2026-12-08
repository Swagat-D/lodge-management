"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useKeyboardOpen } from "@/hooks/use-keyboard-open";
import { FabCheckIn } from "@/components/shell/fab-check-in";
import type { NavItem } from "@/components/shell/nav-config";
import { NAV_ICONS } from "@/components/shell/nav-icons";
import { cn } from "@/lib/utils";

type BottomTabBarProps = {
  tabs: NavItem[];
  showFab: boolean;
  timezone: string;
  checkoutTime: string;
  className?: string;
};

function tabTestId(key: NavItem["key"]): string {
  if (key === "dashboard") return "bottom-tab-home";
  return `bottom-tab-${key}`;
}

export function BottomTabBar({
  tabs,
  showFab,
  timezone,
  checkoutTime,
  className,
}: BottomTabBarProps) {
  const pathname = usePathname();
  const keyboardOpen = useKeyboardOpen();

  if (keyboardOpen) return null;

  const left = showFab ? tabs.slice(0, 2) : tabs.slice(0, Math.ceil(tabs.length / 2));
  const right = showFab ? tabs.slice(2) : tabs.slice(Math.ceil(tabs.length / 2));

  return (
    <nav
      data-testid="bottom-tab-bar"
      className={cn(
        "border-border bg-card fixed inset-x-0 bottom-0 z-40 border-t md:hidden",
        "pb-safe",
        className,
      )}
    >
      <div className="relative flex h-16 items-stretch">
        {(showFab ? [...left, null, ...right] : tabs).map((tab) => {
          if (tab === null) {
            return (
              <div key="fab-slot" className="relative flex flex-1 items-center justify-center">
                <FabCheckIn timezone={timezone} checkoutTime={checkoutTime} />
              </div>
            );
          }
          const active = pathname === tab.href || pathname.startsWith(`${tab.href}/`);
          const Icon = NAV_ICONS[tab.icon];
          const label = tab.mobileTitle ?? tab.title;
          return (
            <Link
              key={tab.key}
              href={tab.href}
              prefetch
              data-testid={tabTestId(tab.key)}
              aria-current={active ? "page" : undefined}
              className={cn(
                "text-muted-foreground relative flex min-h-12 flex-1 flex-col items-center justify-center gap-1 px-1 transition-colors active:scale-[0.97]",
                active && "text-foreground",
              )}
            >
              {active ? (
                <span
                  aria-hidden
                  className="bg-brand absolute top-0 left-1/2 h-0.75 w-6 -translate-x-1/2 rounded-b-full"
                />
              ) : null}
              <span className="flex h-6 items-center justify-center">
                <Icon className="size-5" weight={active ? "fill" : "regular"} aria-hidden />
              </span>
              <span className={cn("text-[11px]", active ? "font-semibold" : "font-medium")}>
                {label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
