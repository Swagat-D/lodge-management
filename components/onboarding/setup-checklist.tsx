"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CaretDown, CaretUp, Check, CircleNotch } from "@phosphor-icons/react";
import { dismissSetupAction } from "@/lib/actions/settings";
import type { SetupStatus, SetupStepKey } from "@/lib/services/onboarding";
import { useAction } from "@/hooks/use-action";
import { ListCard } from "@/components/shell/list-card";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const STEP_COPY: Record<
  SetupStepKey,
  { title: string; description: string; cta: string; href: string }
> = {
  profile: {
    title: "Lodge profile",
    description: "Set the lodge name, timezone and checkout time.",
    cta: "Edit profile",
    href: "/settings?edit=details",
  },
  rooms: {
    title: "Floors and rooms",
    description: "Add floors and rooms so you can track occupancy.",
    cta: "Add rooms",
    href: "/layout-manager",
  },
  staff: {
    title: "Invite staff",
    description: "Staff can see availability without guest details.",
    cta: "Invite staff",
    href: "/users",
  },
  share: {
    title: "Share a live board",
    description: "Create a link for people who only need the board.",
    cta: "Create share link",
    href: "/settings#share",
  },
};

function skipKey(key: SetupStepKey) {
  return `setup:skipped:${key}`;
}

function ProgressRing({ completed, total }: { completed: number; total: number }) {
  const size = 32;
  const stroke = 3;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = total === 0 ? 0 : completed / total;
  const offset = circumference * (1 - progress);

  return (
    <div className="relative size-8 shrink-0" aria-hidden>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          className="stroke-muted"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          className="stroke-brand transition-[stroke-dashoffset] duration-500"
          strokeWidth={stroke}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

type SetupChecklistProps = {
  setup: SetupStatus;
  roomCount: number;
  className?: string;
};

function useHydrated() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

export function SetupChecklist({ setup, roomCount, className }: SetupChecklistProps) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [skipTick, setSkipTick] = useState(0);
  const [collapsed, setCollapsed] = useState(false);

  const skipped = useMemo(() => {
    if (!hydrated) return {} as Partial<Record<SetupStepKey, boolean>>;
    const next: Partial<Record<SetupStepKey, boolean>> = {};
    for (const step of setup.steps) {
      if (step.optional && window.localStorage.getItem(skipKey(step.key)) === "1") {
        next[step.key] = true;
      }
    }
    return next;
  }, [hydrated, setup.steps, skipTick]);

  const { run: dismiss, isPending } = useAction(async () => dismissSetupAction(), {
    successMessage: "Setup checklist dismissed",
    onSuccess: () => router.refresh(),
  });

  const requiredDone = setup.steps.filter((s) => !s.optional).every((s) => s.done);
  const optionalResolved = setup.steps
    .filter((s) => s.optional)
    .every((s) => s.done || Boolean(skipped[s.key]));

  const visible = hydrated && !setup.dismissed && !(requiredDone && optionalResolved);

  const completedDisplay = useMemo(() => {
    return setup.steps.filter((s) => s.done || Boolean(skipped[s.key])).length;
  }, [setup.steps, skipped]);

  if (!visible) return null;

  function skipStep(key: SetupStepKey) {
    window.localStorage.setItem(skipKey(key), "1");
    setSkipTick((tick) => tick + 1);
  }

  const emptyMode = roomCount === 0;
  const header = (
    <div className="flex items-start gap-3">
      <ProgressRing completed={completedDisplay} total={setup.total} />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold tracking-tight">
              {emptyMode ? "Let's set up your lodge" : "Finish setting up"}
            </h2>
            <p className="text-muted-foreground mt-0.5 text-xs">
              {emptyMode
                ? "Add floors and rooms to start tracking occupancy."
                : `${completedDisplay} of ${setup.total} done`}
            </p>
          </div>
          {!emptyMode ? (
            <div className="flex shrink-0 items-center gap-1">
              {requiredDone && !setup.dismissed ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={isPending}
                  data-testid="setup-dismiss"
                  onClick={() => void dismiss(undefined)}
                >
                  {isPending ? <CircleNotch className="size-4 animate-spin" aria-hidden /> : null}
                  Dismiss
                </Button>
              ) : null}
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="shrink-0"
                aria-label={collapsed ? "Expand setup checklist" : "Collapse setup checklist"}
                onClick={() => setCollapsed((value) => !value)}
              >
                {collapsed ? <CaretDown className="size-4" /> : <CaretUp className="size-4" />}
              </Button>
            </div>
          ) : null}
        </div>
        {emptyMode ? (
          <p className="text-muted-foreground mt-2 text-sm tabular-nums">
            {completedDisplay} of {setup.total} done
          </p>
        ) : null}
      </div>
    </div>
  );

  const steps = setup.steps.map((step, index) => {
    const copy = STEP_COPY[step.key];
    const done = step.done || Boolean(skipped[step.key]);
    const leading = done ? (
      <span className="bg-status-available/12 text-status-available flex size-7 shrink-0 items-center justify-center rounded-full">
        <Check className="size-3.5" weight="bold" aria-hidden />
      </span>
    ) : (
      <span className="border-brand/40 text-brand flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold tabular-nums">
        {index + 1}
      </span>
    );

    const actions = !done ? (
      <div className="mt-2 flex flex-wrap items-center gap-1">
        <Link href={copy.href} className={cn(buttonVariants({ size: "sm" }), "w-full sm:w-auto")}>
          {copy.cta}
        </Link>
        {step.optional ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            data-qa-inline
            onClick={() => skipStep(step.key)}
          >
            Skip
          </Button>
        ) : null}
      </div>
    ) : null;

    return (
      <div key={step.key} data-testid={`setup-step-${step.key}`} className="min-w-0">
        <div
          className={cn(
            "hidden items-start gap-3 md:flex",
            emptyMode && "border-b py-4 first:pt-0 last:border-b-0 last:pb-0",
          )}
        >
          {leading}
          <div className="min-w-0 flex-1">
            <p className={cn("text-sm font-medium", done && !emptyMode && "text-muted-foreground")}>
              {copy.title}
            </p>
            {emptyMode || !done ? (
              <p className="text-muted-foreground mt-0.5 text-xs">{copy.description}</p>
            ) : null}
            {actions}
          </div>
        </div>
        <div className="md:hidden">
          <ListCard
            title={copy.title}
            subtitle={copy.description}
            leading={leading}
            data-testid={`setup-step-card-${step.key}`}
          >
            {actions}
          </ListCard>
        </div>
      </div>
    );
  });

  const dismissRow =
    emptyMode && requiredDone && !setup.dismissed ? (
      <div className="mt-4 flex justify-end border-t pt-4">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={isPending}
          data-testid="setup-dismiss"
          onClick={() => void dismiss(undefined)}
        >
          {isPending ? <CircleNotch className="size-4 animate-spin" aria-hidden /> : null}
          Dismiss
        </Button>
      </div>
    ) : null;

  if (emptyMode) {
    return (
      <div data-testid="setup-checklist" className={cn("flex flex-col gap-4", className)}>
        {header}
        <div className="flex flex-col gap-3 md:gap-0 md:rounded-xl md:border md:p-4">{steps}</div>
        {dismissRow}
      </div>
    );
  }

  return (
    <Card data-testid="setup-checklist" size="sm" className={className}>
      <CardHeader className="pb-0">
        {header}
        {!collapsed ? (
          <CardDescription className="sr-only">Setup steps for your lodge</CardDescription>
        ) : null}
      </CardHeader>
      {!collapsed ? (
        <CardContent className="pt-1">
          <div className="flex flex-col gap-3 md:grid md:grid-cols-4 md:gap-4">{steps}</div>
          {dismissRow}
        </CardContent>
      ) : null}
    </Card>
  );
}
