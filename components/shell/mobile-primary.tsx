"use client";

import type { ReactNode } from "react";
import { useRegisterStickyPrimary } from "@/components/shell/page-primary";
import { StickyActionBar } from "@/components/shell/sticky-action-bar";

export function MobilePrimary({ children }: { children: ReactNode }) {
  useRegisterStickyPrimary(true);

  return (
    <div className="md:hidden">
      <StickyActionBar>{children}</StickyActionBar>
    </div>
  );
}
