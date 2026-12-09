import type { ReactNode } from "react";
import { CaretLeft } from "@phosphor-icons/react/dist/ssr";
import { BackButton } from "@/components/shell/back-button";
import { cn } from "@/lib/utils";

type PageHeaderProps = {
  title: string;
  description?: ReactNode;
  belowTitle?: ReactNode;
  actions?: ReactNode;
  back?: { href: string; label?: string };
  className?: string;
};

export function PageHeader({
  title,
  description,
  belowTitle,
  actions,
  back,
  className,
}: PageHeaderProps) {
  return (
    <div
      className={cn("flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between", className)}
    >
      <div className="flex min-w-0 flex-1 items-start gap-3">
        {back ? (
          <BackButton
            href={back.href}
            label={back.label}
            className="border-border bg-card text-foreground hover:bg-muted focus-visible:ring-ring/50 mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-full border transition-colors outline-none focus-visible:ring-3"
          >
            <CaretLeft className="size-4" weight="bold" />
          </BackButton>
        ) : null}
        <div className="min-w-0 flex-1 space-y-1">
          <h1 className="text-[1.75rem] leading-tight font-semibold tracking-tight">{title}</h1>
          {description ? <p className="text-muted-foreground text-sm">{description}</p> : null}
          {belowTitle}
        </div>
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
