"use client";

import { Export, PlusSquare, SquaresFour } from "@phosphor-icons/react";
import { ResponsiveOverlay } from "@/components/shell/responsive-overlay";

type IosInstallSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

const STEPS = [
  {
    icon: Export,
    title: "Tap Share",
    body: "Open the Share menu in Safari (the square with an arrow).",
  },
  {
    icon: PlusSquare,
    title: "Add to Home Screen",
    body: "Scroll the share sheet and choose Add to Home Screen.",
  },
  {
    icon: SquaresFour,
    title: "Confirm Add",
    body: "Tap Add in the top right. Lodge opens full-screen from your home screen.",
  },
] as const;

export function IosInstallSheet({ open, onOpenChange }: IosInstallSheetProps) {
  return (
    <ResponsiveOverlay
      open={open}
      onOpenChange={onOpenChange}
      title="Add to Home Screen"
      description="Install Lodge on your iPhone in three steps."
      width="md"
      height="fit"
    >
      <ol className="space-y-4" data-testid="ios-install-sheet">
        {STEPS.map((step, index) => {
          const Icon = step.icon;
          return (
            <li key={step.title} className="flex gap-3">
              <span className="bg-brand/10 text-brand flex size-10 shrink-0 items-center justify-center rounded-full">
                <Icon className="size-5" weight="regular" aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-medium">
                  {index + 1}. {step.title}
                </p>
                <p className="text-muted-foreground mt-0.5 text-sm">{step.body}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </ResponsiveOverlay>
  );
}
