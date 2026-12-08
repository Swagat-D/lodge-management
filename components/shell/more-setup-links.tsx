"use client";

import type { NavItem } from "@/components/shell/nav-config";
import { NAV_ICONS } from "@/components/shell/nav-icons";
import { ListCard } from "@/components/shell/list-card";

type MoreSetupLinksProps = {
  items: NavItem[];
};

export function MoreSetupLinks({ items }: MoreSetupLinksProps) {
  if (items.length === 0) return null;

  return (
    <section className="space-y-2">
      <h2 className="text-muted-foreground px-1 text-xs font-medium tracking-wide uppercase">
        Setup
      </h2>
      <div className="flex flex-col gap-2">
        {items.map((item) => {
          const Icon = NAV_ICONS[item.icon];
          return (
            <ListCard
              key={item.key}
              title={item.title}
              href={item.href}
              leading={<Icon className="size-4" weight="regular" />}
            />
          );
        })}
      </div>
    </section>
  );
}
