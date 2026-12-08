import type { ReactNode } from "react";
import { AppHeader } from "@/components/shell/app-header";
import { MobilePrimary } from "@/components/shell/mobile-primary";
import { PageHeader } from "@/components/shell/page-header";
import { cn } from "@/lib/utils";

type PageProps = {
  title: string;
  description?: ReactNode;
  largeTitle?: boolean;
  lodgeName?: string;
  back?: { href: string; label?: string };
  belowTitle?: ReactNode;
  primaryAction?: ReactNode;
  mobileActions?: ReactNode;
  /** Phone-only header that replaces the standard app bar. */
  mobileHeader?: ReactNode;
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
  belowTitle,
  primaryAction,
  mobileActions,
  mobileHeader,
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
        belowTitle={belowTitle}
        custom={mobileHeader}
      />
      <div className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-4 px-4 py-4 md:gap-6 md:py-6 lg:px-6">
        <div className="hidden md:block">
          <PageHeader
            title={title}
            description={description}
            belowTitle={belowTitle}
            actions={primaryAction}
          />
        </div>
        {toolbar}
        <div>{children}</div>
      </div>
      {mobilePrimaryAction ? <MobilePrimary>{mobilePrimaryAction}</MobilePrimary> : null}
    </div>
  );
}
