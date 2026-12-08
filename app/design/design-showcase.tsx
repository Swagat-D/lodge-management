"use client";

import { useState } from "react";
import { Tray } from "@phosphor-icons/react";
import { toast } from "sonner";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { RoomCard } from "@/components/dashboard/room-card";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { PageHeader } from "@/components/shell/page-header";
import { ResponsiveSheet } from "@/components/shell/responsive-sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ROOM_STATUSES, type RoomStatus } from "@/lib/types";

const DEMO_ROOMS: Array<{
  id: string;
  number: string;
  type: "SINGLE" | "DOUBLE" | "TRIPLE";
  capacity: number;
  status: RoomStatus;
  guestCount: number;
  expectedCheckOutAt: string | null;
  primaryGuestName: string | null;
}> = [
  {
    id: "demo-101",
    number: "101",
    type: "SINGLE",
    capacity: 1,
    status: "AVAILABLE",
    guestCount: 0,
    expectedCheckOutAt: null,
    primaryGuestName: null,
  },
  {
    id: "demo-103",
    number: "103",
    type: "DOUBLE",
    capacity: 2,
    status: "OCCUPIED",
    guestCount: 2,
    expectedCheckOutAt: "2026-12-12T05:30:00.000Z",
    primaryGuestName: "Aarav Sharma",
  },
  {
    id: "demo-201",
    number: "201",
    type: "DOUBLE",
    capacity: 2,
    status: "DUE_OUT",
    guestCount: 1,
    expectedCheckOutAt: "2026-12-08T05:30:00.000Z",
    primaryGuestName: "Priya Nair",
  },
  {
    id: "demo-304",
    number: "304",
    type: "TRIPLE",
    capacity: 3,
    status: "MAINTENANCE",
    guestCount: 0,
    expectedCheckOutAt: null,
    primaryGuestName: null,
  },
];

export function DesignShowcase() {
  const [sheetOpen, setSheetOpen] = useState(false);

  return (
    <div className="mx-auto flex max-w-[1600px] flex-col gap-8 p-4 md:p-6 lg:p-8">
      <PageHeader
        title="Design system"
        description="Shared primitives for Lodge Manager"
        actions={
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button type="button" onClick={() => toast.success("Toast works")}>
              Show toast
            </Button>
          </div>
        }
      />

      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">Buttons</h2>
        <div className="flex flex-wrap gap-2">
          <Button type="button">Default</Button>
          <Button type="button" variant="secondary">
            Secondary
          </Button>
          <Button type="button" variant="outline">
            Outline
          </Button>
          <Button type="button" variant="ghost">
            Ghost
          </Button>
          <Button
            type="button"
            variant="outline"
            className="text-destructive border-destructive/40"
          >
            Destructive
          </Button>
          <Button type="button" variant="link">
            Link
          </Button>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">Inputs</h2>
        <div className="grid max-w-md gap-2">
          <Label htmlFor="design-name">Guest name</Label>
          <Input id="design-name" name="name" placeholder="Aarav Sharma" />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">Status badges</h2>
        <div className="flex flex-wrap gap-2">
          {ROOM_STATUSES.map((status) => (
            <StatusBadge key={status} status={status} />
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">Room cards · full</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {DEMO_ROOMS.map((room) => (
            <RoomCard
              key={`full-${room.number}`}
              {...room}
              timezone="Asia/Kolkata"
              onSelect={() => setSheetOpen(true)}
            />
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">Room cards · restricted</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {DEMO_ROOMS.map((room) => (
            <RoomCard
              key={`restricted-${room.number}`}
              id={room.id}
              number={room.number}
              type={room.type}
              capacity={room.capacity}
              status={room.status}
              guestCount={room.guestCount}
              expectedCheckOutAt={room.expectedCheckOutAt}
              restricted
              timezone="Asia/Kolkata"
            />
          ))}
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <EmptyState
          icon={Tray}
          title="No rooms yet"
          description="Add floors and rooms to start taking stays."
          action={
            <Button type="button" variant="outline">
              Add room
            </Button>
          }
        />
        <ErrorState
          title="Something went wrong"
          description="Could not load the design showcase data."
          onRetry={() => toast.message("Retry clicked")}
        />
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight">Responsive sheet</h2>
        <Button type="button" data-testid="open-sheet" onClick={() => setSheetOpen(true)}>
          Open sheet
        </Button>
        <ResponsiveSheet
          open={sheetOpen}
          onOpenChange={setSheetOpen}
          title="Room 103"
          description="Occupied · Double"
          footer={
            <Button type="button" className="w-full" onClick={() => setSheetOpen(false)}>
              Close
            </Button>
          }
        >
          <p className="text-muted-foreground text-sm">
            On mobile this opens as a bottom drawer with a grab handle. On desktop it is a right
            sheet.
          </p>
        </ResponsiveSheet>
      </section>
    </div>
  );
}
