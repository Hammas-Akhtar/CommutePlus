import test from 'node:test';
import assert from 'node:assert/strict';
import { data, searchJourneys } from '../src/data/service.ts';
import { requestLocation, getLocationState } from '../src/data/location.ts';
import { distanceMeters, nearestLocation, projectFix } from '../src/lib/geography.ts';
import { cancelBooking, createBooking, getBookings, samplePassenger, seatRows, today,
  unavailableSeats, validDate, validatePassenger } from '../src/data/bookings.ts';

test('device coordinates match the nearest demo area and remain in the route search', () => {
  const location = data.locations[0];
  const fix = { latitude: location.geo[0] + .001, longitude: location.geo[1], accuracy: 20, timestamp: 1 };
  assert.ok(distanceMeters(fix, location.geo) > 100);
  assert.equal(nearestLocation(fix, data.locations).location.id, location.id);
  const projected = projectFix(fix, location, data.district);
  assert.ok(projected[0] >= 0 && projected[1] >= 0);
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: {
    geolocation: { getCurrentPosition: (success: (p: unknown) => void) =>
      success({ coords: fix, timestamp: fix.timestamp }) }
  } });
  requestLocation();
  assert.equal(getLocationState().status, 'ready');
  const options = searchJourneys('gps', 'dha');
  assert.ok(options.length);
  assert.equal(options[0].from, 'gps');
  assert.ok(options[0].walkIn.meters > 100);
  assert.deepEqual(options[0].walkIn.points[0], projected);
});
test('demo seats, validation, persistence and cancellation', () => {
  const store = new Map<string, string>();
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, value)
  } });
  const trip = data.trips[0], date = today(), seats = ['1A', '1C'];
  assert.equal(seatRows(trip).flat().length, 40);
  assert.ok(validDate(date));
  assert.ok(!validDate('2026-02-31'));
  assert.ok(validatePassenger({ ...samplePassenger, email: 'real@example.org' }));
  const draft = { tripId: trip.id, date, count: 2, seats, passenger: samplePassenger, ownerId: 'user-a' };
  const booking = createBooking(draft);
  assert.equal(booking.total, trip.fare * 2);
  assert.equal(getBookings()[0].reference, booking.reference);
  assert.ok(unavailableSeats(trip, date, getBookings()).has('1A'));
  assert.throws(() => createBooking(draft), /no longer available/);
  assert.throws(() => createBooking({ ...draft, ownerId: 'user-b' }), /no longer available/);
  assert.throws(() => createBooking({ ...draft, seats: ['1B', '2C'] }), /no longer available/);
  cancelBooking(booking.reference);
  assert.equal(getBookings()[0].status, 'cancelled');
  assert.ok(!unavailableSeats(trip, date, getBookings()).has('1A'));
  assert.throws(() => cancelBooking(booking.reference));
});
