import { toId, toIso } from "@/lib/db/serialize";
import type { Gender, IdType } from "@/lib/types";

export type GuestView = {
  id: string;
  fullName: string;
  phone: string;
  email: string | null;
  gender: Gender | null;
  age: number | null;
  idType: IdType;
  idNumber: string;
  address: string | null;
  nationality: string | null;
  isPrimary: boolean;
};

export type ActiveStayView = {
  id: string;
  checkInAt: string;
  expectedCheckOutAt: string;
  guests: GuestView[];
  primaryGuestName: string;
  purpose: string | null;
  notes: string | null;
};

type GuestSource = {
  _id: unknown;
  fullName: string;
  phone: string;
  email?: string;
  gender?: Gender;
  age?: number;
  idType: IdType;
  idNumber: string;
  address?: string;
  nationality?: string;
  isPrimary: boolean;
};

type StaySource = {
  _id: unknown;
  checkInAt: Date;
  expectedCheckOutAt: Date;
  guests: GuestSource[];
  purpose?: string;
  notes?: string;
};

export function toGuestView(guest: GuestSource): GuestView {
  return {
    id: toId(guest._id),
    fullName: guest.fullName,
    phone: guest.phone,
    email: guest.email ?? null,
    gender: guest.gender ?? null,
    age: guest.age ?? null,
    idType: guest.idType,
    idNumber: guest.idNumber,
    address: guest.address ?? null,
    nationality: guest.nationality ?? null,
    isPrimary: guest.isPrimary,
  };
}

export function toActiveStayView(stay: StaySource): ActiveStayView {
  const guests = stay.guests.map(toGuestView);
  const primary = guests.find((guest) => guest.isPrimary) ?? guests[0];
  return {
    id: toId(stay._id),
    checkInAt: toIso(stay.checkInAt)!,
    expectedCheckOutAt: toIso(stay.expectedCheckOutAt)!,
    guests,
    primaryGuestName: primary?.fullName ?? "",
    purpose: stay.purpose ?? null,
    notes: stay.notes ?? null,
  };
}

export type StayListBadgeStatus = "ACTIVE" | "DUE_OUT" | "CHECKED_OUT" | "CANCELLED";

export type StayListItem = {
  id: string;
  roomId: string;
  roomNumber: string;
  floorName: string;
  status: StayListBadgeStatus;
  checkInAt: string;
  expectedCheckOutAt: string;
  checkOutAt: string | null;
  primaryGuestName: string;
  primaryGuestPhone: string;
  guestCount: number;
  nights: number;
};

export type StayTimelineItem = {
  id: string;
  status: "ACTIVE" | "CHECKED_OUT" | "CANCELLED";
  checkInAt: string;
  expectedCheckOutAt: string;
  checkOutAt: string | null;
  primaryGuestName: string;
  guestCount: number;
};

export type FloorOption = {
  id: string;
  name: string;
  level: number;
};
