import type { Icon } from "@phosphor-icons/react";
import type { ReactNode } from "react";

type EmptyStateProps = {
  icon: Icon;
  title: string;
  description?: string;
  action?: ReactNode;
};

export function EmptyState({ icon: IconComponent, title, description, action }: EmptyStateProps) {
  return (
    <div
      data-empty-state
      className="border-border bg-card flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed px-6 py-12 text-center"
    >
      <IconComponent className="text-muted-foreground size-8" weight="regular" aria-hidden />
      <div className="space-y-1">
        <h2 className="text-base font-semibold tracking-tight">{title}</h2>
        {description ? (
          <p className="text-muted-foreground max-w-sm text-sm">{description}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}
