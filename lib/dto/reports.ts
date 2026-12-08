export type DayRow = {
  date: string;
  occupiedRooms: number;
  availableRooms: number;
  guestCount: number;
  occupancyPct: number;
};

export type OccupancyTotals = {
  roomNights: number;
  guestNights: number;
  avgOccupancyPct: number;
  peakDay: string | null;
  checkIns: number;
  checkOuts: number;
  avgLengthOfStay: number;
  totalRooms: number;
  days: number;
};

export type FloorBreakdown = {
  floorId: string;
  floorName: string;
  roomNights: number;
  occupancyPct: number;
};

export type RoomBreakdown = {
  roomId: string;
  roomNumber: string;
  floorName: string;
  nights: number;
  utilisationPct: number;
};

export type OccupancyReport = {
  from: string;
  to: string;
  clippedToToday: boolean;
  days: DayRow[];
  totals: OccupancyTotals;
  byFloor: FloorBreakdown[];
  byRoom: RoomBreakdown[];
};

export type GuestRegisterRow = {
  stayId: string;
  roomNumber: string;
  floorName: string;
  fullName: string;
  phone: string;
  gender: string | null;
  age: number | null;
  idType: string;
  idNumber: string;
  nationality: string | null;
  address: string | null;
  isPrimary: boolean;
  checkInAt: string;
  checkOutAt: string | null;
  status: string;
};

export type StayLedgerRow = {
  roomNumber: string;
  floorName: string;
  primaryGuestName: string;
  guestCount: number;
  checkInAt: string;
  checkOutAt: string | null;
  nights: number;
  status: string;
};
