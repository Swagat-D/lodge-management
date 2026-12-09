import type { ReactNode } from "react";
import { AppHeader } from "@/components/shell/app-header";
import { MobilePrimary } from "@/components/shell/mobile-primary";
import { PageHeader } from "@/components/shell/page-header";
import { cn } from "@/lib/utils";

type PageProps = {
  title: string;
  description?: ReactNode;
  /** Back chip. Always on phones; on desktop only with `desktop: true` (pages not in the sidebar). */
  back?: { href: string; label?: string; desktop?: boolean };
  belowTitle?: ReactNode;
  primaryAction?: ReactNode;
  /** Phone header: title override (defaults to `title`). */
  mobileTitle?: string;
  /** Phone header: second line (defaults to the lodge name). */
  mobileSubtitle?: ReactNode;
  /** Phone header: round chips on the right. */
  mobileActions?: ReactNode;
  /** Phone header: extra sticky row under the title. */
  mobileBelow?: ReactNode;
  mobilePrimaryAction?: ReactNode;
  toolbar?: ReactNode;
  children: ReactNode;
  className?: string;
};

export function Page({
  title,
  description,
  back,
  belowTitle,
  primaryAction,
  mobileTitle,
  mobileSubtitle,
  mobileActions,
  mobileBelow,
  mobilePrimaryAction,
  toolbar,
  children,
  className,
}: PageProps) {
  return (
    <div className={cn("flex min-h-0 flex-1 flex-col", className)}>
      <AppHeader
        title={mobileTitle ?? title}
        pageName={title}
        subtitle={mobileSubtitle}
        back={back}
        actions={mobileActions}
        below={mobileBelow}
      />
      <div className="mx-auto flex w-full max-w-[1600px] min-w-0 flex-1 flex-col gap-4 px-4 py-4 md:gap-6 md:py-6 lg:px-6">
        <div className="hidden md:block">
          <PageHeader
            title={title}
            description={description}
            belowTitle={belowTitle}
            actions={primaryAction}
            back={back?.desktop ? back : undefined}
          />
        </div>
        {belowTitle ? <div className="md:hidden">{belowTitle}</div> : null}
        {toolbar}
        <div className="min-w-0">{children}</div>
      </div>
      {mobilePrimaryAction ? <MobilePrimary>{mobilePrimaryAction}</MobilePrimary> : null}
    </div>
  );
}
