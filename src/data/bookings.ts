import { data, tripById } from './service.ts';
import type { Trip } from '../lib/models';

export type Passenger = { name: string; email: string; phone: string };
export type Booking = {
  dataStatus: 'demo'; ownerId?: string; reference: string; tripId: string; date: string; seats: string[];
  passenger: Passenger; total: number; status: 'confirmed' | 'cancelled'; createdAt: string;
};
export type Draft = { tripId: string; date: string; count: number; seats: string[]; passenger?: Passenger; ownerId?: string };
export const samplePassenger: Passenger = { name: 'Traveller', email: 'traveller@example.test', phone: '+1 202 555 0142' };
export function today() {
  const d = new Date();
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
}
export function validDate(date: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date + 'T12:00:00')) &&
    new Date(date + 'T12:00:00').getFullYear() === Number(date.slice(0, 4)) &&
    new Date(date + 'T12:00:00').getMonth() + 1 === Number(date.slice(5, 7)) &&
    new Date(date + 'T12:00:00').getDate() === Number(date.slice(8, 10)) && date >= today();
}
export function seatRows(trip: Trip) {
  const layout = data.seatLayouts.find(l => l.id === trip.seatLayoutId);
  if (!layout) return [];
  return Array.from({ length: layout.rows }, (_, i) =>
    Array.from({ length: layout.seatsPerSide * 2 }, (_, n) => String(i + 1) + String.fromCharCode(65 + n)));
}
export function validatePassenger(p: Passenger) {
  if (!p || typeof p.name !== 'string' || typeof p.email !== 'string' || typeof p.phone !== 'string')
    return 'Enter all passenger details.';
  if (p.name.trim().length < 2 || p.name.trim().length > 80) return 'Enter a passenger name of 2–80 characters.';
  if (!/^[a-z0-9._+-]+@example\.test$/i.test(p.email.trim())) return 'Use an email ending in @example.test.';
  if (!/^\+1 202 555 01\d{2}$/.test(p.phone.trim())) return 'Use the phone format +1 202 555 01xx.';
  return '';
}
const storageKey = 'commuteplus-demo-bookings-v1';
export function getBookings(): Booking[] {
  const raw = localStorage.getItem(storageKey);
  if (!raw) return [];
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed)) throw new Error('Booking storage could not be read.');
  return parsed.filter((b): b is Booking => b && b.dataStatus === 'demo' && typeof b.reference === 'string' &&
    !!tripById(b.tripId) && typeof b.date === 'string' && Array.isArray(b.seats) &&
    b.seats.every((s: unknown) => typeof s === 'string') && b.passenger && !validatePassenger(b.passenger) &&
    ['confirmed', 'cancelled'].includes(b.status) && typeof b.total === 'number');
}
export function unavailableSeats(trip: Trip, date: string, bookings: Booking[]) {
  return new Set([...trip.unavailableSeats, ...bookings.filter(b => b.tripId === trip.id && b.date === date &&
    b.status === 'confirmed').flatMap(b => b.seats)]);
}
export function createBooking(draft: Draft): Booking {
  const trip = tripById(draft.tripId);
  const bookings = getBookings();
  if (!trip || !validDate(draft.date) || !draft.passenger || validatePassenger(draft.passenger) ||
    !Number.isInteger(draft.count) || draft.count < 1 || draft.count > 6 ||
    draft.seats.length !== draft.count || new Set(draft.seats).size !== draft.count) throw new Error('Booking details are incomplete.');
  const seats = new Set(seatRows(trip).flat());
  const occupied = unavailableSeats(trip, draft.date, bookings);
  if (draft.seats.some(s => !seats.has(s) || occupied.has(s))) throw new Error('A selected seat is no longer available.');
  let reference: string;
  do { reference = 'CP-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2, 6).toUpperCase(); }
  while (bookings.some(b => b.reference === reference));
  const booking: Booking = { dataStatus: 'demo', ownerId: draft.ownerId, reference, tripId: trip.id, date: draft.date, seats: [...draft.seats],
    passenger: { name: draft.passenger.name.trim(), email: draft.passenger.email.trim(), phone: draft.passenger.phone.trim() },
    total: trip.fare * draft.seats.length, status: 'confirmed', createdAt: new Date().toISOString() };
  localStorage.setItem(storageKey, JSON.stringify([booking, ...bookings]));
  return booking;
}
export function cancelBooking(reference: string, ownerId?: string) {
  const bookings = getBookings();
  const booking = bookings.find(b => b.reference === reference && (!ownerId || b.ownerId === ownerId));
  if (!booking || booking.status !== 'confirmed') throw new Error('This booking cannot be cancelled.');
  localStorage.setItem(storageKey, JSON.stringify(bookings.map(b => b.reference === reference ? { ...b, status: 'cancelled' } : b)));
}
