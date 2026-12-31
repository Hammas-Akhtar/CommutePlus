import QRCode from 'qrcode';
import type { TicketData } from './ticket';

export const ticketPalette = {
  navy: '#0B3153', teal: '#19758D', pale: '#DCECF2', background: '#EEF4F6',
  label: '#42788A', orange: '#E78532', white: '#FFFFFF', border: '#C5DCE5',
};
export const ticketPage = { width: 210, height: 297 };
type Anchor = 'start' | 'middle' | 'end';
type Shape =
  | { kind: 'rect'; x: number; y: number; w: number; h: number; r: number; fill: string; stroke?: string }
  | { kind: 'circle'; x: number; y: number; r: number; fill: string; stroke?: string }
  | { kind: 'line'; x1: number; y1: number; x2: number; y2: number; color: string; width: number; dash?: number[] }
  | { kind: 'text'; x: number; y: number; value: string; size: number; color: string; bold: boolean; anchor: Anchor }
  | { kind: 'logo'; x: number; y: number; w: number; h: number }
  | { kind: 'qr'; x: number; y: number; w: number };

function dateLabel(value: string) {
  const date = new Date(value + 'T12:00:00Z');
  return Number.isFinite(date.getTime())
    ? new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(date)
    : value;
}
// Approximate Helvetica widths in points, used to keep long booking values inside their columns.
function widthInPoints(value: string, size: number) {
  return [...value].reduce((n, c) => n + (/[ilI1.,: ']/.test(c) ? .29 :
    /[MW@%]/.test(c) ? .9 : /[A-Z0-9]/.test(c) ? .67 : c.codePointAt(0)! > 255 ? .95 : .54), 0) * size;
}
function wrap(value: string, size: number, width: number) {
  const lines: string[] = [];
  let line = '';
  for (const word of value.split(/\s+/)) {
    const next = line ? line + ' ' + word : word;
    if (widthInPoints(next, size) <= width * 72 / 25.4) { line = next; continue; }
    if (line) { lines.push(line); line = ''; }
    for (const char of word) {
      if (line && widthInPoints(line + char, size) > width * 72 / 25.4) { lines.push(line); line = ''; }
      line += char;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function ticketQrPayload(t: TicketData) {
  return [
    'CommutePlus E-Ticket', 'Reference: ' + t.reference,
    'Journey: ' + t.departure + ' to ' + t.arrival, 'Date: ' + t.travelDate,
    'Departure: ' + t.departureTime + ' | Arrival: ' + t.arrivalTime,
    'Operator: ' + t.operator + ' | Service: ' + t.service,
    'Passenger: ' + t.passenger, 'Passengers: ' + t.passengerCount,
    'Seats: ' + t.seats, 'Fare: ' + t.currency + ' ' + t.total,
    'Payment: ' + t.paymentStatus,
  ].join('\n');
}

export function makeTicketLayout(t: TicketData) {
  const p = ticketPalette;
  const elements: Shape[] = [];
  const rect = (x: number, y: number, w: number, h: number, r: number, fill: string, stroke?: string) =>
    elements.push({ kind: 'rect', x, y, w, h, r, fill, stroke });
  const circle = (x: number, y: number, r: number, fill: string, stroke?: string) =>
    elements.push({ kind: 'circle', x, y, r, fill, stroke });
  const line = (x1: number, y1: number, x2: number, y2: number, color: string, width = .35, dash?: number[]) =>
    elements.push({ kind: 'line', x1, y1, x2, y2, color, width, dash });
  const text = (value: string, x: number, y: number, size: number, color = p.navy, bold = true,
    anchor: Anchor = 'start', maxWidth?: number) => {
    const measured = widthInPoints(value, size);
    if (maxWidth && measured > maxWidth * 72 / 25.4) size *= maxWidth * 72 / 25.4 / measured;
    elements.push({ kind: 'text', value, x, y, size, color, bold, anchor });
  };
  const label = (value: string, x: number, y: number, anchor: Anchor = 'start') =>
    text(value.toUpperCase(), x, y, 8.5, p.label, true, anchor);
  const right = 183, left = 27;

  rect(0, 0, 210, 297, 0, p.background);
  rect(0, 0, 210, 33, 0, p.white);
  elements.push({ kind: 'logo', x: 22, y: 6, w: 58, h: 20.84 });
  rect(151, 11, 38, 11, 5.5, p.navy);
  text('E-TICKET', 170, 18.4, 11, p.white, true, 'middle');

  rect(20, 37, 170, 62, 9, p.navy);
  text(t.reference, 105, 44.5, 10, p.pale, true, 'middle', 130);
  text(t.departure, left, 56, 24, p.white, true, 'start', 70);
  text(t.arrival, right, 56, 24, p.white, true, 'end', 70);
  line(31, 65, 179, 65, '#6796A8', 1, [1.2, 2]);
  circle(31, 65, 2.7, p.white); circle(179, 65, 2.7, p.orange);
  circle(105, 65, 6.5, p.white);
  // Bus pictogram drawn with vector shapes.
  rect(101.8, 61.2, 6.4, 6.5, 1.3, p.navy);
  rect(102.6, 62.4, 4.8, 2.5, .45, p.white);
  circle(103.1, 66.3, .55, p.white); circle(106.9, 66.3, .55, p.white);
  rect(102.3, 67.2, 1.2, 1.6, .4, p.navy); rect(106.5, 67.2, 1.2, 1.6, .4, p.navy);
  text('DEPARTURE', left, 76, 8.5, p.pale); text('ARRIVAL', right, 76, 8.5, p.pale, true, 'end');
  text(t.departureTime, left, 83, 18, p.white, true, 'start', 70);
  text(t.arrivalTime, right, 83, 18, p.white, true, 'end', 70);
  rect(79, 88, 52, 8.5, 4.25, p.teal);
  text(dateLabel(t.travelDate), 105, 93.9, 10, p.white, true, 'middle', 48);

  rect(20, 103, 170, 126, 9, p.white);
  label('Operator', left, 110); label('Service', right, 110, 'end');
  text(t.operator, left, 116, 13, p.navy, true, 'start', 78);
  text(t.service, right, 116, 13, p.navy, true, 'end', 70);
  line(left, 120, right, 120, p.border);
  label('Passenger name', left, 126); label('Passengers', right, 126, 'end');
  let nameSize = 12, names = wrap(t.passenger, nameSize, 112);
  while (names.length > 2 && nameSize > 8) { nameSize -= .5; names = wrap(t.passenger, nameSize, 112); }
  names.slice(0, 2).forEach((name, i) => text(name, left, 132 + i * 4, nameSize, p.navy, true, 'start', 112));
  text(String(t.passengerCount), right, 132, 13, p.navy, true, 'end');
  label('Seats', left, 141);
  const seats = t.seats.split(',').map(s => s.trim());
  const seatWidth = Math.min(36, (156 - (seats.length - 1) * 3) / seats.length);
  seats.forEach((seat, i) => {
    const x = left + i * (seatWidth + 3);
    rect(x, 144, seatWidth, 9, 2.5, p.pale);
    text(seat, x + seatWidth / 2, 150.5, 12, p.navy, true, 'middle', seatWidth - 2);
  });
  line(left, 157, right, 157, '#8DB6C6', .45, [2.2, 1.8]);
  label('Total fare', left, 164); label('Payment status', right, 164, 'end');
  text(t.currency + ' ' + t.total.toLocaleString('en-US'), left, 173, 20, p.navy, true, 'start', 94);
  rect(139, 167, 44, 8, 4, '#FFF5EB', p.orange);
  text(t.paymentStatus, 161, 172.5, 9.5, '#934900', true, 'middle', 41);
  line(left, 178, right, 178, p.border);
  label('Boarding point', left, 184); label('Drop-off point', right, 184, 'end');
  text(t.boarding, left, 190, 12, p.navy, true, 'start', 76);
  text(t.dropOff, right, 190, 12, p.navy, true, 'end', 76);
  label('Booking date', left, 197); label('Booking reference', right, 197, 'end');
  text(dateLabel(t.bookingDate), left, 203, 11.5, p.navy, true, 'start', 67);
  text(t.reference, right, 203, 11, p.navy, true, 'end', 82);
  rect(left, 207, 156, 17, 3, p.background);
  label('Journey instructions', left + 4, 213);
  text(t.instructions, left + 4, 219.5, 10.5, p.navy, false, 'start', 148);

  rect(20, 233, 170, 42, 9, p.white);
  elements.push({ kind: 'qr', x: 25, y: 235, w: 38 });
  text('TICKET QR', 72, 247, 15, p.navy);
  text('Scan to view booking details', 72, 254, 10.5, p.navy, false, 'start', 110);
  text(t.reference, 72, 262, 11, p.teal, true, 'start', 110);
  text('One Journey. Multiple Connections.', 105, 283, 14, p.navy, true, 'middle', 165);
  text('CommutePlus', 105, 290, 10, p.teal, true, 'middle');

  const payload = ticketQrPayload(t);
  const matrix = QRCode.create(payload, { errorCorrectionLevel: 'M' }).modules;
  const runs: { x: number; y: number; length: number }[] = [];
  const quiet = 4;
  for (let row = 0; row < matrix.size; row++) {
    for (let col = 0; col < matrix.size;) {
      if (!matrix.get(row, col)) { col++; continue; }
      const start = col;
      while (col < matrix.size && matrix.get(row, col)) col++;
      runs.push({ x: start + quiet, y: row + quiet, length: col - start });
    }
  }
  return { elements, qr: { size: matrix.size + quiet * 2, runs, payload } };
}
