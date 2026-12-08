import { TZDate } from "@date-fns/tz";
import { format } from "date-fns";
import { connectDB } from "@/lib/db/connect";
import { Room } from "@/lib/db/models/room";
import { Stay } from "@/lib/db/models/stay";
import { toId, toIso } from "@/lib/db/serialize";
import type { TodayData, TodayRowFull } from "@/lib/dto/today";
import { getSettings } from "@/lib/services/settings";

type StayClock = {
  _id: unknown;
  roomId: unknown;
  status: string;
  checkInAt: Date;
  expectedCheckOutAt: Date;
  guests?: { fullName: string; isPrimary: boolean }[];
};

function lodgeDay(date: Date, timezone: string): string {
  return format(new TZDate(date, timezone), "yyyy-MM-dd");
}

function primaryName(guests: { fullName: string; isPrimary: boolean }[] | undefined): string {
  if (!guests || guests.length === 0) return "";
  return guests.find((guest) => guest.isPrimary)?.fullName ?? guests[0]?.fullName ?? "";
}

function byTime(a: TodayRowFull, b: TodayRowFull): number {
  return new Date(a.at).getTime() - new Date(b.at).getTime();
}

export async function getToday(opts: {
  mode: "full" | "restricted";
  now?: Date;
}): Promise<TodayData> {
  await connectDB();
  const now = opts.now ?? new Date();
  // Only stays that can land in a bucket: in-house now, or checked in within the last 2 days
  // (covers "arrived today" in any timezone). Previously scanned every stay ever recorded.
  const recentCutoff = new Date(now.getTime() - 48 * 60 * 60 * 1000);
  const relevant = {
    status: { $ne: "CANCELLED" as const },
    $or: [{ status: "ACTIVE" as const }, { checkInAt: { $gte: recentCutoff } }],
  };
  const settings = await getSettings();
  const timezone = settings.timezone;
  const todayKey = lodgeDay(now, timezone);

  if (opts.mode === "restricted") {
    const stays = await Stay.aggregate<StayClock>([
      { $match: relevant },
      {
        $project: {
          status: 1,
          checkInAt: 1,
          expectedCheckOutAt: 1,
        },
      },
    ]);

    let overdue = 0;
    let dueToday = 0;
    let arrivedToday = 0;
    for (const stay of stays) {
      if (lodgeDay(stay.checkInAt, timezone) === todayKey) arrivedToday += 1;
      if (stay.status !== "ACTIVE") continue;
      const outDay = lodgeDay(stay.expectedCheckOutAt, timezone);
      if (outDay < todayKey) overdue += 1;
      else if (outDay === todayKey) dueToday += 1;
    }

    return { mode: "restricted", counts: { overdue, dueToday, arrivedToday } };
  }

  const [stays, rooms] = await Promise.all([
    Stay.find(relevant)
      .select("roomId status checkInAt expectedCheckOutAt guests.fullName guests.isPrimary")
      .lean<StayClock[]>()
      .exec(),
    Room.find({ isArchived: false }).select("number").lean().exec(),
  ]);
  const numberById = new Map(rooms.map((room) => [toId(room._id), room.number] as const));

  const overdue: TodayRowFull[] = [];
  const dueToday: TodayRowFull[] = [];
  const arrivedToday: TodayRowFull[] = [];

  for (const stay of stays) {
    const roomNumber = numberById.get(toId(stay.roomId));
    if (!roomNumber) continue;
    const checkInAt = toIso(stay.checkInAt)!;
    const expectedCheckOutAt = toIso(stay.expectedCheckOutAt)!;
    const base = {
      stayId: toId(stay._id),
      roomId: toId(stay.roomId),
      roomNumber,
      primaryGuestName: primaryName(stay.guests),
      guestCount: stay.guests?.length ?? 0,
      checkInAt,
      expectedCheckOutAt,
    };

    if (lodgeDay(stay.checkInAt, timezone) === todayKey) {
      arrivedToday.push({ ...base, at: checkInAt });
    }
    if (stay.status !== "ACTIVE") continue;
    const outDay = lodgeDay(stay.expectedCheckOutAt, timezone);
    if (outDay < todayKey) overdue.push({ ...base, at: expectedCheckOutAt });
    else if (outDay === todayKey) dueToday.push({ ...base, at: expectedCheckOutAt });
  }

  overdue.sort(byTime);
  dueToday.sort(byTime);
  arrivedToday.sort(byTime);

  return { mode: "full", overdue, dueToday, arrivedToday };
}
