/** @vitest-environment jsdom */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { RoomCard } from "@/components/dashboard/room-card";

const baseProps = {
  id: "room-101",
  number: "101",
  type: "DOUBLE" as const,
  capacity: 2,
  status: "OCCUPIED" as const,
  guestCount: 2,
  expectedCheckOutAt: "2026-12-12T05:30:00.000Z",
  timezone: "Asia/Kolkata",
};

describe("RoomCard", () => {
  it("shows guest name line only when primaryGuestName given", () => {
    render(<RoomCard {...baseProps} primaryGuestName="Aarav Sharma" />);
    expect(screen.getByText(/Aarav S\./)).toBeInTheDocument();
    expect(screen.getByText(/out 12 Dec/)).toBeInTheDocument();
  });

  it("restricted card shows 'Until <date>' and no guest name", () => {
    render(<RoomCard {...baseProps} restricted />);
    expect(screen.getByText("Until 12 Dec")).toBeInTheDocument();
    expect(screen.getByText(/2 guests/)).toBeInTheDocument();
    expect(screen.queryByText(/Aarav/)).not.toBeInTheDocument();
  });

  it("aria-label describes room, status and occupancy", () => {
    render(<RoomCard {...baseProps} />);
    expect(screen.getByRole("button", { name: "Room 101, Occupied, 2 of 2 guests" })).toBeVisible();
  });

  it("calls onSelect when clicked", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<RoomCard {...baseProps} onSelect={onSelect} />);
    await user.click(screen.getByTestId("room-card-101"));
    expect(onSelect).toHaveBeenCalledTimes(1);
  });
});
