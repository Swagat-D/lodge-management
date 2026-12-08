import { TZDate } from "@date-fns/tz";
import { eachDayOfInterval, format } from "date-fns";
import type {
  DayRow,
  FloorBreakdown,
  OccupancyReport,
  RoomBreakdown,
} from "@/lib/dto/reports";
import { addDaysYmd, calendarDateInTz, parseYmd, todayYmd } from "@/lib/reports/ranges";
import type { StayStatus } from "@/lib/types";

export type ReportStay = {
  id: string;
  roomId: string;
  status: StayStatus;
  checkInAt: Date;
  checkOutAt: Date | null;
  guestCount: number;
};

export type ReportRoom = {
  id: string;
  number: string;
  floorId: string;
  floorName: string;
};

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

/** Inclusive nights of a stay as yyyy-MM-dd in lodge tz (checkIn ≤ D < checkOut; same-day → checkIn). */
export function nightsOfStay(
  stay: Pick<ReportStay, "status" | "checkInAt" | "checkOutAt">,
  now: Date,
  tz: string,
): string[] {
  if (stay.status === "CANCELLED") return [];

  const checkInDate = calendarDateInTz(stay.checkInAt, tz);
  let checkOutDate: string;
  if (stay.status === "ACTIVE" || stay.checkOutAt == null) {
    checkOutDate = addDaysYmd(todayYmd(now, tz), 1, tz);
  } else {
    checkOutDate = calendarDateInTz(stay.checkOutAt, tz);
  }

  if (checkOutDate === checkInDate) {
    return [checkInDate];
  }

  const start = parseYmd(checkInDate, tz);
  const endExclusive = parseYmd(checkOutDate, tz);
  if (endExclusive.getTime() <= start.getTime()) {
    return [checkInDate];
  }

  // eachDayOfInterval is inclusive on both ends; use day before checkOut
  const endInclusive = new TZDate(endExclusive.getTime() - 86_400_000, tz);
  if (endInclusive.getTime() < start.getTime()) {
    return [checkInDate];
  }

  return eachDayOfInterval({ start, end: endInclusive }).map((d) => format(d, "yyyy-MM-dd"));
}

export function computeOccupancy(input: {
  stays: ReportStay[];
  rooms: ReportRoom[];
  from: string;
  to: string;
  now: Date;
  tz: string;
}): OccupancyReport {
  const { stays, rooms, now, tz } = input;
  const today = todayYmd(now, tz);
  const clippedToToday = input.to > today;
  const to = clippedToToday ? today : input.to;
  const from = input.from;

  const windowStart = parseYmd(from, tz);
  const windowEndExclusive = parseYmd(addDaysYmd(to, 1, tz), tz);
  const windowDays =
    from <= to
      ? eachDayOfInterval({ start: windowStart, end: parseYmd(to, tz) }).map((d) =>
          format(d, "yyyy-MM-dd"),
        )
      : [];

  const totalRooms = rooms.length;

  const activeStays = stays.filter((stay) => stay.status !== "CANCELLED");

  type NightHit = { roomId: string; guestCount: number; stayId: string };
  const hitsByDay = new Map<string, NightHit[]>();
  for (const day of windowDays) hitsByDay.set(day, []);

  const totalNightsByStay = new Map<string, number>();

  for (const stay of activeStays) {
    const nights = nightsOfStay(stay, now, tz);
    totalNightsByStay.set(stay.id, nights.length);
    for (const day of nights) {
      if (day < from || day > to) continue;
      hitsByDay.get(day)?.push({
        roomId: stay.roomId,
        guestCount: stay.guestCount,
        stayId: stay.id,
      });
    }
  }

  const days: DayRow[] = windowDays.map((date) => {
    const hits = hitsByDay.get(date) ?? [];
    const roomsOnDay = new Set(hits.map((hit) => hit.roomId));
    const occupiedRooms = roomsOnDay.size;
    // Sum guests per stay once per day (one hit per stay-room night)
    const guestCount = hits.reduce((sum, hit) => sum + hit.guestCount, 0);
    const availableRooms = Math.max(0, totalRooms - occupiedRooms);
    const occupancyPct =
      totalRooms === 0 ? 0 : round1((occupiedRooms / totalRooms) * 100);
    return { date, occupiedRooms, availableRooms, guestCount, occupancyPct };
  });

  const roomNights = days.reduce((sum, day) => sum + day.occupiedRooms, 0);
  const guestNights = days.reduce((sum, day) => sum + day.guestCount, 0);
  const dayCount = days.length;
  const avgOccupancyPct =
    dayCount === 0 || totalRooms === 0
      ? 0
      : round1((roomNights / (dayCount * totalRooms)) * 100);

  let peakDay: string | null = null;
  let peakOcc = 0;
  for (const day of days) {
    if (day.occupiedRooms > peakOcc) {
      peakOcc = day.occupiedRooms;
      peakDay = day.date;
    }
  }
  if (peakOcc === 0) peakDay = null;

  const checkIns = activeStays.filter((stay) => {
    const t = stay.checkInAt.getTime();
    return t >= windowStart.getTime() && t < windowEndExclusive.getTime();
  }).length;

  const checkedOutInWindow = activeStays.filter((stay) => {
    if (stay.status !== "CHECKED_OUT" || !stay.checkOutAt) return false;
    const t = stay.checkOutAt.getTime();
    return t >= windowStart.getTime() && t < windowEndExclusive.getTime();
  });
  const checkOuts = checkedOutInWindow.length;

  const avgLengthOfStay =
    checkedOutInWindow.length === 0
      ? 0
      : round1(
          checkedOutInWindow.reduce(
            (sum, stay) => sum + (totalNightsByStay.get(stay.id) ?? 0),
            0,
          ) / checkedOutInWindow.length,
        );

  const nightsByRoom = new Map<string, number>();
  for (const room of rooms) nightsByRoom.set(room.id, 0);
  for (const day of days) {
    const roomsOnDay = new Set((hitsByDay.get(day.date) ?? []).map((hit) => hit.roomId));
    for (const roomId of roomsOnDay) {
      nightsByRoom.set(roomId, (nightsByRoom.get(roomId) ?? 0) + 1);
    }
  }

  const byRoom: RoomBreakdown[] = rooms
    .map((room) => {
      const nights = nightsByRoom.get(room.id) ?? 0;
      return {
        roomId: room.id,
        roomNumber: room.number,
        floorName: room.floorName,
        nights,
        utilisationPct: dayCount === 0 ? 0 : round1((nights / dayCount) * 100),
      };
    })
    .sort((a, b) => a.roomNumber.localeCompare(b.roomNumber, undefined, { numeric: true }));

  const floorMap = new Map<string, { floorId: string; floorName: string; roomNights: number }>();
  for (const room of rooms) {
    if (!floorMap.has(room.floorId)) {
      floorMap.set(room.floorId, {
        floorId: room.floorId,
        floorName: room.floorName,
        roomNights: 0,
      });
    }
    const entry = floorMap.get(room.floorId)!;
    entry.roomNights += nightsByRoom.get(room.id) ?? 0;
  }

  const roomsPerFloor = new Map<string, number>();
  for (const room of rooms) {
    roomsPerFloor.set(room.floorId, (roomsPerFloor.get(room.floorId) ?? 0) + 1);
  }

  const byFloor: FloorBreakdown[] = [...floorMap.values()]
    .map((floor) => {
      const floorRooms = roomsPerFloor.get(floor.floorId) ?? 0;
      const denom = dayCount * floorRooms;
      return {
        floorId: floor.floorId,
        floorName: floor.floorName,
        roomNights: floor.roomNights,
        occupancyPct: denom === 0 ? 0 : round1((floor.roomNights / denom) * 100),
      };
    })
    .sort((a, b) => a.floorName.localeCompare(b.floorName));

  return {
    from,
    to,
    clippedToToday,
    days,
    totals: {
      roomNights,
      guestNights,
      avgOccupancyPct,
      peakDay,
      checkIns,
      checkOuts,
      avgLengthOfStay,
      totalRooms,
      days: dayCount,
    },
    byFloor,
    byRoom,
  };
}
