import type { ReactNode } from "react";
import { AppHeader } from "@/components/shell/app-header";
import { PageHeader } from "@/components/shell/page-header";
import { StickyActionBar } from "@/components/shell/sticky-action-bar";
import { cn } from "@/lib/utils";

type PageProps = {
  title: string;
  description?: string;
  largeTitle?: boolean;
  lodgeName?: string;
  back?: { href: string; label?: string };
  primaryAction?: ReactNode;
  mobileActions?: ReactNode;
  mobilePrimaryAction?: ReactNode;
  toolbar?: ReactNode;
  children: ReactNode;
  className?: string;
};

export function Page({
  title,
  description,
  largeTitle = false,
  lodgeName,
  back,
  primaryAction,
  mobileActions,
  mobilePrimaryAction,
  toolbar,
  children,
  className,
}: PageProps) {
  return (
    <div className={cn("flex min-h-0 flex-1 flex-col", className)}>
      <AppHeader
        title={title}
        largeTitle={largeTitle}
        lodgeName={lodgeName}
        back={back}
        actions={mobileActions}
      />
      <div className="mx-auto w-full max-w-[1600px] px-4 py-4 md:px-6 md:py-6 lg:px-8">
        <PageHeader
          title={title}
          description={description}
          actions={primaryAction}
          className="mb-6 hidden md:flex"
        />
        {toolbar}
        <div className={cn(toolbar ? "mt-4" : undefined)}>{children}</div>
      </div>
      {mobilePrimaryAction ? <StickyActionBar>{mobilePrimaryAction}</StickyActionBar> : null}
    </div>
  );
}
