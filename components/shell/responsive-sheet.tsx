"use client";

import {
  ResponsiveOverlay,
  type ResponsiveOverlayProps,
} from "@/components/shell/responsive-overlay";

/** Details and pickers (room sheet, share link, user detail): centered dialog on desktop, bottom sheet on phones. */
export function ResponsiveSheet(props: ResponsiveOverlayProps) {
  return <ResponsiveOverlay {...props} width="md" height="fit" />;
}
