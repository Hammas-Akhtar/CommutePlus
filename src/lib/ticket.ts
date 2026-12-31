import type { Booking } from '../data/bookings';
import { cityName, formatTime, operator, tripById } from '../data/service.ts';

export function ticketForBooking(booking: Booking) {
  const trip = tripById(booking.tripId);
  if (!trip || booking.status !== 'confirmed' || !booking.reference ||
    !/^\d{4}-\d{2}-\d{2}$/.test(booking.date) || !Number.isFinite(Date.parse(booking.date)) ||
    !booking.passenger?.name?.trim() || !Array.isArray(booking.seats) || !booking.seats.length ||
    booking.seats.some(seat => !seat.trim()) || !Number.isFinite(booking.total) || booking.total < 0) return null;
  const service = operator(trip.operatorId);
  const departure = cityName(trip.from);
  const arrival = cityName(trip.to);
  const booked = new Date(booking.createdAt);
  return {
    reference: booking.reference,
    departure, arrival,
    travelDate: booking.date,
    departureTime: formatTime(trip.departureMinutes),
    arrivalTime: formatTime(trip.arrivalMinutes),
    operator: service?.name ?? 'Not recorded',
    service: service?.mode ?? 'Not recorded',
    passenger: booking.passenger.name,
    passengerCount: booking.seats.length,
    seats: booking.seats.join(', '),
    total: booking.total,
    currency: 'PKR',
    paymentStatus: 'Not recorded',
    boarding: departure + ' (city)',
    dropOff: arrival + ' (city)',
    bookingDate: Number.isFinite(booked.getTime()) ? booked.toISOString().slice(0, 10) : 'Not recorded',
    instructions: 'No additional instructions recorded.',
  };
}

export type TicketData = NonNullable<ReturnType<typeof ticketForBooking>>;

export const ticketFilename = (reference: string) =>
  'CommutePlus-Ticket-' + reference.replace(/[^a-zA-Z0-9-]/g, '') + '.pdf';
