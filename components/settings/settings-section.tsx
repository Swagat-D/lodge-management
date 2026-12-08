import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type SettingsSectionProps = {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  "data-testid"?: string;
};

/** Label column on the left, content card on the right (stacks on mobile). */
export function SettingsSection({
  title,
  description,
  action,
  children,
  className,
  "data-testid": testId,
}: SettingsSectionProps) {
  return (
    <section
      data-testid={testId}
      className={cn("grid gap-3 md:grid-cols-[15rem_minmax(0,1fr)] md:gap-10", className)}
    >
      <div className="space-y-1 md:pt-1">
        <h2 className="font-display text-base font-semibold tracking-tight">{title}</h2>
        {description ? (
          <p className="text-muted-foreground text-sm text-pretty">{description}</p>
        ) : null}
        {action ? <div className="pt-2">{action}</div> : null}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}
