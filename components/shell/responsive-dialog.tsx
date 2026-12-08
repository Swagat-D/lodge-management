"use client";

import {
  ResponsiveOverlay,
  type ResponsiveOverlayProps,
} from "@/components/shell/responsive-overlay";

/** Forms and wizards: wide centered dialog on desktop, full-height bottom sheet on phones. */
export function ResponsiveDialog(props: ResponsiveOverlayProps) {
  return <ResponsiveOverlay {...props} width="lg" height="full" />;
}
