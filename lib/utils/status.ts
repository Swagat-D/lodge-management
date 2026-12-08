import { TZDate } from "@date-fns/tz";
import { format } from "date-fns";
import type { RoomStatus } from "@/lib/types";

export function deriveRoomStatus(
  input: {
    isUnderMaintenance: boolean;
    activeStay: { expectedCheckOutAt: Date } | null;
  },
  now: Date,
  timezone: string,
): RoomStatus {
  if (input.isUnderMaintenance) return "MAINTENANCE";
  if (!input.activeStay) return "AVAILABLE";

  const today = format(new TZDate(now, timezone), "yyyy-MM-dd");
  const checkoutDay = format(
    new TZDate(input.activeStay.expectedCheckOutAt, timezone),
    "yyyy-MM-dd",
  );
  if (checkoutDay <= today) return "DUE_OUT";
  return "OCCUPIED";
}
