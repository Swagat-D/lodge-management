/** @vitest-environment jsdom */
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { STATUS_META } from "@/components/dashboard/status-meta";
import { ROOM_STATUSES } from "@/lib/types";

describe("StatusBadge", () => {
  it("renders label and data-status for each status", () => {
    for (const status of ROOM_STATUSES) {
      const { unmount } = render(<StatusBadge status={status} />);
      const badge = screen.getByTestId("status-badge");
      expect(badge).toHaveAttribute("data-status", status);
      expect(badge).toHaveTextContent(STATUS_META[status].label);
      unmount();
    }
  });
});
