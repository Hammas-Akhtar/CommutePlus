import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const data = JSON.parse(await readFile(new URL('../src/data/demo/network.json', import.meta.url), 'utf8'));
const ids = records => new Set(records.map(r => r.id));
const cities = ids(data.cities), areas = ids(data.areas), locations = ids(data.locations);
const stops = ids(data.stops), modes = ids(data.modes), operators = ids(data.operators);
const stop = id => data.stops.find(s => s.id === id);
const equalPoint = (a, b) => assert.deepEqual(a, b);
const point = p => {
  assert.equal(p.length, 2);
  assert.ok(p.every(Number.isFinite));
  assert.ok(p[0] >= 0 && p[0] <= data.district.width && p[1] >= 0 && p[1] <= data.district.height);
};
function checkStatus(value) {
  if (!value || typeof value !== 'object') return;
  if (!Array.isArray(value)) assert.equal(value.dataStatus, 'demo');
  Object.values(value).forEach(checkStatus);
}
checkStatus(data);
for (const [key, records] of Object.entries(data)) {
  if (Array.isArray(records)) {
    assert.ok(records.length, key + ' must not be empty');
    if (records.every(r => typeof r.id === 'string')) assert.equal(ids(records).size, records.length, key + ' IDs must be unique');
  }
}
data.areas.forEach(a => { assert.ok(cities.has(a.cityId)); assert.ok(stops.has(a.stopId)); });
data.locations.forEach(l => {
  assert.ok(areas.has(l.areaId)); point(l.point);
  assert.ok(l.geo.length === 2 && Math.abs(l.geo[0]) <= 90 && Math.abs(l.geo[1]) <= 180);
});
data.stops.forEach(s => point(s.point));
assert.equal(new Set(data.walks.map(w => w.locationId)).size, data.locations.length);
data.walks.forEach(w => {
  assert.ok(locations.has(w.locationId) && stops.has(w.stopId));
  assert.ok(w.meters > 0 && w.minutes > 0);
  w.points.forEach(point);
  equalPoint(w.points[0], data.locations.find(l => l.id === w.locationId).point);
  equalPoint(w.points.at(-1), stop(w.stopId).point);
});
data.routes.forEach(r => {
  assert.ok(modes.has(r.modeId) && r.fare > 0);
  assert.equal(new Set(r.stopIds).size, r.stopIds.length);
  assert.equal(r.segments.length, r.stopIds.length - 1);
  r.segments.forEach((s, i) => {
    assert.ok(stops.has(s.from) && stops.has(s.to) && s.minutes > 0);
    assert.equal(s.from, r.stopIds[i]); assert.equal(s.to, r.stopIds[i + 1]);
    s.points.forEach(point);
    equalPoint(s.points[0], stop(s.from).point); equalPoint(s.points.at(-1), stop(s.to).point);
  });
});
data.transfers.forEach(t => { assert.ok(stops.has(t.stopId) && t.minutes > 0); });
data.trips.forEach(t => {
  assert.ok(cities.has(t.from) && cities.has(t.to) && t.from !== t.to && operators.has(t.operatorId));
  assert.equal(t.arrivalMinutes - t.departureMinutes, t.durationMinutes);
  assert.ok(t.durationMinutes > 0 && t.fare > 0);
  const layout = data.seatLayouts.find(l => l.id === t.seatLayoutId);
  assert.ok(layout && layout.rows > 0 && layout.seatsPerSide > 0);
  assert.equal(new Set(t.unavailableSeats).size, t.unavailableSeats.length);
  t.unavailableSeats.forEach(s => {
    const match = /^(\d+)([A-Z])$/.exec(s);
    assert.ok(match && Number(match[1]) >= 1 && Number(match[1]) <= layout.rows &&
      match[2].charCodeAt(0) - 65 < layout.seatsPerSide * 2);
  });
});
data.history.forEach(h => { assert.ok(locations.has(h.from) && locations.has(h.to)); assert.ok(Number.isFinite(Date.parse(h.date))); });
data.featuredPairs.forEach(p => assert.ok(locations.has(p.from) && locations.has(p.to) && p.from !== p.to));
assert.ok(cities.has(data.profile.cityId));
for (const group of ['roads', 'parks', 'water']) data.district[group].forEach(item => item.points.forEach(point));
data.district.labels.forEach(l => point(l.point));
console.log('Demo data valid: ' + data.locations.length + ' locations, ' + data.routes.length + ' routes, ' + data.trips.length + ' intercity trips.');
