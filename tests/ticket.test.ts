import test from 'node:test';
import assert from 'node:assert/strict';
import jsQR from 'jsqr';
import { data } from '../src/data/service.ts';
import type { Booking } from '../src/data/bookings.ts';
import { ticketForBooking, ticketFilename } from '../src/lib/ticket.ts';
import { makeTicketLayout } from '../src/lib/ticket-layout.ts';
import { renderTicketPdf } from '../src/lib/ticket-pdf.ts';

test('active booking produces matching ticket data and a valid PDF', () => {
  const trip = data.trips[0];
  const booking: Booking = {
    dataStatus: 'demo', reference: 'CP-TEST-123', tripId: trip.id, date: '2030-01-20',
    seats: ['1A', '1C'], passenger: { name: 'Test Traveller', email: 'traveller@example.test', phone: '+1 202 555 0142' },
    total: trip.fare * 2, status: 'confirmed', createdAt: '2029-12-31T12:00:00Z',
  };
  const ticket = ticketForBooking(booking);
  assert.ok(ticket);
  assert.equal(ticket.reference, booking.reference);
  assert.equal(ticket.passenger, booking.passenger.name);
  assert.equal(ticket.passengerCount, 2);
  assert.equal(ticket.seats, '1A, 1C');
  assert.equal(ticket.total, booking.total);
  assert.equal(ticket.travelDate, booking.date);
  assert.equal(ticket.paymentStatus, 'Not recorded');
  const layout = makeTicketLayout(ticket);
  const scale = 8, width = layout.qr.size * scale, pixels = new Uint8ClampedArray(width * width * 4);
  for (let i = 0; i < width * width; i++) {
    pixels[i * 4] = 255; pixels[i * 4 + 1] = 255; pixels[i * 4 + 2] = 255; pixels[i * 4 + 3] = 255;
  }
  for (const run of layout.qr.runs) for (let y = 0; y < scale; y++) for (let x = run.x * scale; x < (run.x + run.length) * scale; x++) {
    const row = run.y * scale + y, offset = (row * width + x) * 4;
    pixels[offset] = 0; pixels[offset + 1] = 0; pixels[offset + 2] = 0;
  }
  const decoded = jsQR(pixels, width, width);
  assert.equal(decoded?.data, layout.qr.payload);
  assert.ok(layout.qr.payload.includes(booking.reference));
  assert.equal(ticketFilename(booking.reference), 'CommutePlus-Ticket-CP-TEST-123.pdf');
  const logo = { data: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGNg0w8AAADEAIYx41XeAAAAAElFTkSuQmCC', width: 1, height: 1 };
  const pdf = renderTicketPdf(ticket, logo);
  const bytes = Buffer.from(pdf.output('arraybuffer'));
  assert.equal(bytes.subarray(0, 5).toString(), '%PDF-');
  assert.ok(bytes.includes(Buffer.from('CP-TEST-123')));
  assert.ok(bytes.includes(Buffer.from('Test Traveller')));
  assert.ok(bytes.includes(Buffer.from('1A')));
  assert.ok(bytes.includes(Buffer.from('1C')));
  assert.equal(ticketForBooking({ ...booking, status: 'cancelled' }), null);
  assert.equal(ticketForBooking({ ...booking, seats: [] }), null);
  assert.equal(ticketForBooking({ ...booking, date: '' }), null);
  assert.equal(ticketForBooking({ ...booking, tripId: 'missing' }), null);
});
