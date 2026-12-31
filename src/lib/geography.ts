import type { DemoDataset, Location, Point } from './models.ts';

export type DeviceFix = { latitude: number; longitude: number; accuracy: number; timestamp: number };
export function distanceMeters(fix: DeviceFix, geo: Point) {
  const rad = Math.PI / 180;
  const a = (geo[0] - fix.latitude) * rad, b = (geo[1] - fix.longitude) * rad;
  const h = Math.sin(a / 2) ** 2 + Math.cos(fix.latitude * rad) * Math.cos(geo[0] * rad) * Math.sin(b / 2) ** 2;
  return 6371000 * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
}
export function nearestLocation(fix: DeviceFix, locations: Location[]) {
  return locations.map(location => ({ location, distance: distanceMeters(fix, location.geo) }))
    .sort((a, b) => a.distance - b.distance)[0];
}
// Project a device fix onto the illustration relative to its nearest demo anchor.
// The illustration is schematic and does not represent real streets.
export function projectFix(fix: DeviceFix, anchor: Location, district: DemoDataset['district']): Point {
  const x = anchor.point[0] + (fix.longitude - anchor.geo[1]) * 3000;
  const y = anchor.point[1] - (fix.latitude - anchor.geo[0]) * 3000;
  return [Math.max(12, Math.min(district.width - 12, x)), Math.max(12, Math.min(district.height - 12, y))];
}
