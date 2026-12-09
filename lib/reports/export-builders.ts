import { TZDate } from "@date-fns/tz";
import { format } from "date-fns";
import type { GuestRegisterRow, OccupancyReport, StayLedgerRow } from "@/lib/dto/reports";

export type Cell = string | number | null;

export type ExportSheet = {
  name: string;
  headers: string[];
  rows: Cell[][];
};

export type ExportDoc = {
  sheets: ExportSheet[];
};

export type ExportMeta = {
  lodgeName: string;
  periodLabel: string;
  from: string;
  to: string;
  generatedAt: Date;
  timezone: string;
};

function formatInstant(iso: string | null | undefined, timezone: string): string {
  if (!iso) return "";
  return format(new TZDate(new Date(iso), timezone), "yyyy-MM-dd HH:mm");
}

function formatGeneratedAt(at: Date, timezone: string): string {
  return format(new TZDate(at, timezone), "yyyy-MM-dd HH:mm");
}

export function buildOccupancyExport(report: OccupancyReport, meta: ExportMeta): ExportDoc {
  const summary: ExportSheet = {
    name: "Summary",
    headers: ["Field", "Value"],
    rows: [
      ["Lodge", meta.lodgeName],
      ["Period", meta.periodLabel],
      ["Generated at", formatGeneratedAt(meta.generatedAt, meta.timezone)],
      ["Total rooms", report.totals.totalRooms],
      ["Avg occupancy %", report.totals.avgOccupancyPct],
      ["Room-nights", report.totals.roomNights],
      ["Guest-nights", report.totals.guestNights],
      ["Check-ins", report.totals.checkIns],
      ["Check-outs", report.totals.checkOuts],
      ["Avg stay (nights)", report.totals.avgLengthOfStay],
      ["Peak day", report.totals.peakDay],
    ],
  };

  const daily: ExportSheet = {
    name: "Daily",
    headers: ["Date", "Occupied rooms", "Available rooms", "Occupancy %", "Guests"],
    rows: report.days.map((day) => [
      day.date,
      day.occupiedRooms,
      day.availableRooms,
      day.occupancyPct,
      day.guestCount,
    ]),
  };

  const byFloor: ExportSheet = {
    name: "By floor",
    headers: ["Floor", "Room-nights", "Occupancy %"],
    rows: report.byFloor.map((floor) => [floor.floorName, floor.roomNights, floor.occupancyPct]),
  };

  const byRoom: ExportSheet = {
    name: "By room",
    headers: ["Room", "Floor", "Nights", "Utilisation %"],
    rows: report.byRoom.map((room) => [
      room.roomNumber,
      room.floorName,
      room.nights,
      room.utilisationPct,
    ]),
  };

  return { sheets: [summary, daily, byFloor, byRoom] };
}

export const GUEST_REGISTER_HEADERS = [
  "Check-in",
  "Check-out",
  "Room",
  "Floor",
  "Guest name",
  "Primary",
  "Phone",
  "Gender",
  "Age",
  "Nationality",
  "ID type",
  "ID number",
  "Address",
  "Status",
] as const;

export function buildGuestRegisterExport(rows: GuestRegisterRow[], meta: ExportMeta): ExportDoc {
  void meta;
  return {
    sheets: [
      {
        name: "Guest register",
        headers: [...GUEST_REGISTER_HEADERS],
        rows: rows.map((row) => [
          formatInstant(row.checkInAt, meta.timezone),
          formatInstant(row.checkOutAt, meta.timezone),
          row.roomNumber,
          row.floorName,
          row.fullName,
          row.isPrimary ? "Yes" : "No",
          row.phone,
          row.gender,
          row.age,
          row.nationality,
          row.idType,
          row.idNumber,
          row.address,
          row.status,
        ]),
      },
    ],
  };
}

export function buildStayLedgerExport(rows: StayLedgerRow[], meta: ExportMeta): ExportDoc {
  return {
    sheets: [
      {
        name: "Stays",
        headers: [
          "Check-in",
          "Check-out",
          "Room",
          "Floor",
          "Primary guest",
          "Guests",
          "Nights",
          "Status",
        ],
        rows: rows.map((row) => [
          formatInstant(row.checkInAt, meta.timezone),
          formatInstant(row.checkOutAt, meta.timezone),
          row.roomNumber,
          row.floorName,
          row.primaryGuestName,
          row.guestCount,
          row.nights,
          row.status,
        ]),
      },
    ],
  };
}
