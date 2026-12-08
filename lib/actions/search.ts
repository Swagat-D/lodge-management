"use server";

import { z } from "zod";
import { runAction } from "@/lib/actions/_run";
import { can } from "@/lib/auth/permissions";
import { requirePermission } from "@/lib/auth/guards";
import { NAV_GROUPS } from "@/components/shell/nav-config";
import { connectDB } from "@/lib/db/connect";
import { Room } from "@/lib/db/models/room";
import { Stay } from "@/lib/db/models/stay";
import { toId } from "@/lib/db/serialize";
import { getSettings } from "@/lib/services/settings";
import { deriveRoomStatus } from "@/lib/utils/status";

const searchSchema = z.object({
  q: z.string().trim().max(100),
});

export type SearchRoomHit = {
  id: string;
  number: string;
  status: string;
};

export type SearchGuestHit = {
  roomId: string;
  roomNumber: string;
  guestName: string;
};

export type SearchNavHit = {
  title: string;
  href: string;
};

export type SearchEverythingResult = {
  rooms: SearchRoomHit[];
  guests: SearchGuestHit[];
  navigation: SearchNavHit[];
};

const MAX_PER_GROUP = 8;

export async function searchEverythingAction(input: unknown) {
  return runAction(async () => {
    const user = await requirePermission("dashboard:read");
    const { q } = searchSchema.parse(input);
    const query = q.trim();
    if (!query) {
      return {
        rooms: [],
        guests: [],
        navigation: [],
      } satisfies SearchEverythingResult;
    }

    await connectDB();
    const settings = await getSettings();
    const now = new Date();
    const lower = query.toLowerCase();
    const canReadGuests = can(user.role, "guest:read");

    const rooms = await Room.find({ isArchived: false }).lean().exec();
    const activeStays = await Stay.find({ status: "ACTIVE" })
      .select(canReadGuests ? "roomId expectedCheckOutAt guests" : "roomId expectedCheckOutAt")
      .lean()
      .exec();
    const stayByRoom = new Map(activeStays.map((stay) => [toId(stay.roomId), stay] as const));

    const roomHits: SearchRoomHit[] = rooms
      .filter((room) => room.number.toLowerCase().startsWith(lower))
      .sort((a, b) => a.number.localeCompare(b.number, undefined, { numeric: true }))
      .slice(0, MAX_PER_GROUP)
      .map((room) => {
        const stay = stayByRoom.get(toId(room._id)) ?? null;
        const status = deriveRoomStatus(
          {
            isUnderMaintenance: room.isUnderMaintenance,
            activeStay: stay ? { expectedCheckOutAt: stay.expectedCheckOutAt } : null,
          },
          now,
          settings.timezone,
        );
        return {
          id: toId(room._id),
          number: room.number,
          status,
        };
      });

    let guests: SearchGuestHit[] = [];
    if (canReadGuests) {
      const hits: SearchGuestHit[] = [];
      for (const stay of activeStays) {
        const room = rooms.find((r) => toId(r._id) === toId(stay.roomId));
        if (!room) continue;
        for (const guest of stay.guests ?? []) {
          if (!guest.fullName.toLowerCase().includes(lower)) continue;
          hits.push({
            roomId: toId(room._id),
            roomNumber: room.number,
            guestName: guest.fullName,
          });
        }
      }
      guests = hits.slice(0, MAX_PER_GROUP);
    }

    const navigation: SearchNavHit[] = [];
    for (const group of NAV_GROUPS) {
      for (const item of group.items) {
        if (!item.ready || !can(user.role, item.permission)) continue;
        const label = item.title;
        if (!label.toLowerCase().includes(lower)) continue;
        navigation.push({ title: label, href: item.href });
        if (navigation.length >= MAX_PER_GROUP) break;
      }
      if (navigation.length >= MAX_PER_GROUP) break;
    }
    if (navigation.length < MAX_PER_GROUP && "more".includes(lower)) {
      navigation.push({ title: "More", href: "/more" });
    }

    return { rooms: roomHits, guests, navigation } satisfies SearchEverythingResult;
  });
}
