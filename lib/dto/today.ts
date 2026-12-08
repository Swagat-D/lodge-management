export type TodayRowFull = {
  stayId: string;
  roomId: string;
  roomNumber: string;
  primaryGuestName: string;
  guestCount: number;
  /** Expected check-out for overdue/due rows; check-in time for arrived rows. */
  at: string;
  checkInAt: string;
  expectedCheckOutAt: string;
};

export type TodayData =
  | {
      mode: "full";
      overdue: TodayRowFull[];
      dueToday: TodayRowFull[];
      arrivedToday: TodayRowFull[];
    }
  | {
      mode: "restricted";
      counts: { overdue: number; dueToday: number; arrivedToday: number };
    };
