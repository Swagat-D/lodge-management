"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { CaretRight } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

type ListCardProps = {
  title: string;
  meta?: ReactNode;
  subtitle?: ReactNode;
  leading?: ReactNode;
  href?: string;
  onClick?: () => void;
  children?: ReactNode;
  className?: string;
  destructive?: boolean;
  "data-testid"?: string;
};

export function ListCard({
  title,
  meta,
  subtitle,
  leading,
  href,
  onClick,
  children,
  className,
  destructive,
  "data-testid": testId,
}: ListCardProps) {
  const navigates = Boolean(href);
  const content = (
    <>
      {leading ? <div className="shrink-0">{leading}</div> : null}
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <p className={cn("truncate text-sm font-medium", destructive && "text-destructive")}>
            {title}
          </p>
          {meta ? <div className="text-muted-foreground shrink-0 text-xs">{meta}</div> : null}
        </div>
        {subtitle ? (
          <div className="text-muted-foreground mt-0.5 truncate text-sm">{subtitle}</div>
        ) : null}
        {children}
      </div>
      {navigates ? (
        <CaretRight
          className="text-muted-foreground size-4 shrink-0"
          weight="regular"
          aria-hidden
        />
      ) : null}
    </>
  );

  const classes = cn(
    "border-border bg-card flex min-h-16 w-full items-center gap-3 rounded-xl border p-4 text-left transition-[transform,background-color] active:scale-[0.99] active:bg-paper",
    className,
  );

  if (href) {
    return (
      <Link href={href} className={classes} data-testid={testId}>
        {content}
      </Link>
    );
  }

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={classes} data-testid={testId}>
        {content}
      </button>
    );
  }

  return (
    <div className={classes} data-testid={testId}>
      {content}
    </div>
  );
}

/** Inset grouped list: one card, hairline dividers, rows flatten into it (Settings-app pattern). */
export function ListGroup({
  label,
  children,
  className,
  id,
}: {
  label?: string;
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section id={id} className={cn("space-y-1.5", className)}>
      {label ? <h2 className="text-muted-foreground px-1 text-xs font-medium">{label}</h2> : null}
      <div className="bg-card divide-border divide-y overflow-hidden rounded-xl border [&>*]:min-h-13 [&>*]:rounded-none [&>*]:border-0 [&>*]:py-3 [&>form>*]:rounded-none [&>form>*]:border-0">
        {children}
      </div>
    </section>
  );
}
