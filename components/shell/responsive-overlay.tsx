"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { stickyBottomOffset } from "@/components/shell/nav-config";
import { useMediaQuery } from "@/hooks/use-media-query";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { cn } from "@/lib/utils";

function subscribeViewport(onStoreChange: () => void) {
  const vv = window.visualViewport;
  if (!vv) {
    window.addEventListener("resize", onStoreChange);
    return () => window.removeEventListener("resize", onStoreChange);
  }
  vv.addEventListener("resize", onStoreChange);
  vv.addEventListener("scroll", onStoreChange);
  return () => {
    vv.removeEventListener("resize", onStoreChange);
    vv.removeEventListener("scroll", onStoreChange);
  };
}

function useKeyboardLift(): number {
  return useSyncExternalStore(
    subscribeViewport,
    () => {
      const vv = window.visualViewport;
      if (!vv) return 0;
      return stickyBottomOffset(window.innerHeight, vv.height, vv.offsetTop);
    },
    () => 0,
  );
}

export type ResponsiveOverlayProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
};

type OverlayVariant = {
  /** Desktop dialog width. */
  width: "md" | "lg";
  /** Mobile sheet height: fit content, or full height for multi-step forms. */
  height: "fit" | "full";
};

const WIDTH = {
  md: "sm:max-w-lg",
  lg: "sm:max-w-2xl",
} as const;

/**
 * One overlay for the whole app.
 * ≥768px: a centered dialog (never a side panel). <768px: a bottom sheet with a grab handle.
 */
export function ResponsiveOverlay({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  width,
  height,
}: ResponsiveOverlayProps & OverlayVariant) {
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const keyboardLift = useKeyboardLift();

  if (isDesktop) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          className={cn(
            "flex max-h-[min(88dvh,56rem)] w-full flex-col gap-0 overflow-hidden p-0",
            WIDTH[width],
          )}
        >
          <DialogHeader className="border-border/70 shrink-0 border-b px-6 pt-5 pb-4">
            <DialogTitle>{title}</DialogTitle>
            {description ? <DialogDescription>{description}</DialogDescription> : null}
          </DialogHeader>
          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-6 py-5">
            {children}
          </div>
          {footer ? (
            <DialogFooter className="mx-0 mb-0 shrink-0 px-6 py-4">{footer}</DialogFooter>
          ) : null}
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange} showSwipeHandle>
      <DrawerContent
        className={cn(
          "flex flex-col rounded-t-2xl",
          height === "full" ? "h-[96dvh]" : "max-h-[92dvh]",
        )}
      >
        <DrawerHeader className="pb-1 text-left">
          <DrawerTitle>{title}</DrawerTitle>
          {description ? <DrawerDescription>{description}</DrawerDescription> : null}
        </DrawerHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-y-contain px-4 pt-3 pb-4">
          {children}
        </div>
        {footer ? (
          <DrawerFooter
            className="border-border bg-background sticky bottom-0 border-t pt-3 pb-[calc(env(safe-area-inset-bottom)+1.25rem)]"
            style={keyboardLift > 0 ? { bottom: keyboardLift } : undefined}
          >
            {footer}
          </DrawerFooter>
        ) : null}
      </DrawerContent>
    </Drawer>
  );
}
