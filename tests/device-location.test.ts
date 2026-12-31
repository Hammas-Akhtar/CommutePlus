import test from 'node:test';
import assert from 'node:assert/strict';
import { getLocationState, requestLocation, subscribeLocation } from '../src/data/location.ts';

test('device location requests, errors and retries use the browser API', () => {
  let success: (position: unknown) => void = () => {};
  let failure: (error: { code: number }) => void = () => {};
  let calls = 0;
  let options: unknown;
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: {
    geolocation: { getCurrentPosition: (ok: typeof success, fail: typeof failure, config: unknown) => {
      calls++; success = ok; failure = fail; options = config;
    } }
  } });
  const statuses: string[] = [];
  const unsubscribe = subscribeLocation(() => statuses.push(getLocationState().status));
  requestLocation();
  requestLocation();
  assert.equal(calls, 1);
  assert.equal(getLocationState().status, 'loading');
  assert.deepEqual(options, { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 });
  failure({ code: 1 });
  assert.equal(getLocationState().status, 'denied');
  assert.equal(getLocationState().fix, undefined);
  requestLocation(); failure({ code: 3 });
  assert.equal(getLocationState().status, 'timeout');
  requestLocation(); failure({ code: 2 });
  assert.equal(getLocationState().status, 'unavailable');
  requestLocation();
  success({ coords: { latitude: 24.9, longitude: 67.1, accuracy: 15 }, timestamp: 123 });
  assert.deepEqual(getLocationState().fix, { latitude: 24.9, longitude: 67.1, accuracy: 15, timestamp: 123 });
  assert.deepEqual(statuses, ['loading', 'denied', 'loading', 'timeout', 'loading', 'unavailable', 'loading', 'ready']);
  unsubscribe();
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: {
    geolocation: { getCurrentPosition: () => { throw new Error('Location unavailable'); } }
  } });
  requestLocation();
  assert.equal(getLocationState().status, 'unavailable');
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: {} });
  requestLocation();
  assert.equal(getLocationState().status, 'unavailable');
});
