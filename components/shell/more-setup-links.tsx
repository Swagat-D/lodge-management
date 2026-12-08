"use client";

import type { NavItem } from "@/components/shell/nav-config";
import { NAV_ICONS } from "@/components/shell/nav-icons";
import { ListCard, ListGroup } from "@/components/shell/list-card";

type MoreSetupLinksProps = {
  items: NavItem[];
};

export function MoreSetupLinks({ items }: MoreSetupLinksProps) {
  if (items.length === 0) return null;

  return (
    <ListGroup label="Setup">
      {items.map((item) => {
        const Icon = NAV_ICONS[item.icon];
        return (
          <ListCard
            key={item.key}
            title={item.title}
            href={item.href}
            leading={
              <span className="bg-paper flex size-8 items-center justify-center rounded-md border">
                <Icon className="size-4" weight="regular" />
              </span>
            }
          />
        );
      })}
    </ListGroup>
  );
}
