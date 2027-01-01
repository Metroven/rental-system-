export type Role = 'ADMIN' | 'OWNER' | 'CLIENT';
export type PropertyType = 'ROOM' | 'APARTMENT' | 'HOUSE' | 'HOSTEL' | 'HOTEL';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  avatarUrl: string | null;
  role: Role;
}

/** Minimum fields needed to draw a house card (home, saved, my houses). */
export type RentPeriod = 'MONTHLY' | 'NIGHTLY';

export interface CardProperty {
  id: string;
  title: string;
  type: PropertyType;
  rooms: number;
  rent: number;
  area: string;
  city: string;
  status?: string;
  rentPeriod?: RentPeriod;
  featuredUntil?: string | null;
  lat?: number;
  lng?: number;
  owner?: { id?: string; name?: string; verified?: boolean };
  images: { url: string }[];
}

export interface PropertySummary extends CardProperty {
  lat: number;
  lng: number;
}

export interface PropertyDetail extends PropertySummary {
  description: string;
  banReason?: string | null;
  bathrooms: number;
  address: string;
  water?: 'INCLUDED' | 'SEPARATE' | 'SHARED' | null;
  electricity?: 'INCLUDED' | 'OWN_METER' | 'SHARED' | null;
  images: { id: string; url: string; isCover: boolean }[];
  owner: { id: string; name: string; avatarUrl: string | null; phone: string | null; verified?: boolean };
}

export interface InquiryItem {
  id: string;
  message: string | null;
  channel: 'APP' | 'CALL' | 'WHATSAPP';
  createdAt: string;
  property: { id: string; title: string };
  user: { id: string; name: string; phone: string | null; email: string };
}

export interface AdminStats {
  users: { total: number; admins: number; owners: number; clients: number };
  houses: { total: number; available: number; pending: number; rented: number; hidden: number };
  inquiries: number;
  saved: number;
  // Missing until the server is updated
  monthly?: { month: string; users: number; houses: number }[];
  byCity?: { label: string; count: number }[];
  byType?: { label: PropertyType; count: number }[];
}

export interface AdminUser {
  id: string; name: string; email: string; phone: string | null; role: Role; createdAt: string;
  verified?: boolean;
  _count: { properties: number };
}

export interface AdminProperty extends CardProperty {
  owner: { id: string; name: string };
  banReason?: string | null;
}

export type BookingStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';

export interface BookingItem {
  id: string;
  message: string | null;
  moveInDate: string;
  checkOutDate: string | null;
  status: BookingStatus;
  property: { id: string; title: string; ownerId: string };
  user: { id: string; name: string; phone: string | null; email: string };
}

export interface Payment {
  id: string; month: string; amount: string; method: 'CASH' | 'MOBILE' | 'BANK'; paidOn: string; note: string | null;
}

export interface LeaseItem {
  id: string;
  startDate: string;
  endDate: string;
  monthlyRent: string;
  status: 'PENDING' | 'DECLINED' | 'ACTIVE' | 'ENDED';
  remindedAt?: string | null;
  property: { id: string; title: string; area: string; city: string; ownerId: string; owner: { name: string } };
  tenant: { id: string; name: string; phone: string | null };
  payments: Payment[];
}
