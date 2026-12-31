import network from './demo/network.json' with { type: 'json' };
import type { DemoDataset } from '../lib/models';
import { findJourneys } from '../lib/planner.ts';
import { nearestLocation, projectFix } from '../lib/geography.ts';
import { getLocationState } from './location.ts';

// The adapter is the single boundary between the UI and the fictional network.
export const data = network as unknown as DemoDataset;
const index = <T extends { id: string }>(records: T[]) => new Map(records.map(r => [r.id, r]));
const locations = index(data.locations);
const stops = index(data.stops);
const routes = index(data.routes);
const modes = index(data.modes);
const cities = index(data.cities);
const operators = index(data.operators);

export const locationName = (id: string) => id === 'gps' ? 'Current Location' : locations.get(id)?.name ?? 'Unknown location';
export const stopName = (id: string) => stops.get(id)?.name ?? 'Unknown stop';
export const stop = (id: string) => stops.get(id);
export const route = (id: string) => routes.get(id);
export const modeName = (id: string) => modes.get(id)?.name ?? 'Transport';
export const cityName = (id: string) => cities.get(id)?.name ?? 'Unknown city';
export const operator = (id: string) => operators.get(id);
export const locationExists = (id: string) => locations.has(id) || (id === 'gps' && !!getLocationState().fix);
export const searchJourneys = (from: string, to: string) => {
  const fix = getLocationState().fix;
  if ((from === 'gps' || to === 'gps') && !fix) return [];
  const nearest = fix ? nearestLocation(fix, data.locations) : undefined;
  if ((from === 'gps' || to === 'gps') && (!nearest || nearest.distance > 8000)) return [];
  const a = from === 'gps' ? nearest!.location.id : from;
  const b = to === 'gps' ? nearest!.location.id : to;
  return findJourneys(a, b, data).map(j => {
    const adapt = (walk: typeof j.walkIn) => {
      const stopPoint = stops.get(walk.stopId)!.point;
      const start = projectFix(fix!, nearest!.location, data.district);
      const meters = Math.max(50, Math.round(nearest!.distance * 1.2));
      return { ...walk, locationId: 'gps', meters, minutes: Math.ceil(meters / 80),
        points: [start, [stopPoint[0], start[1]] as [number, number], stopPoint] };
    };
    const walkIn = from === 'gps' ? adapt(j.walkIn) : j.walkIn;
    const walkOut = to === 'gps' ? adapt(j.walkOut) : j.walkOut;
    return { ...j, from, to, walkIn, walkOut,
      minutes: j.minutes - j.walkIn.minutes - j.walkOut.minutes + walkIn.minutes + walkOut.minutes,
      walkingMeters: walkIn.meters + walkOut.meters };
  });
};
export const getJourney = (from: string, to: string, key: string) =>
  searchJourneys(from, to).find(j => j.key === key);
export const searchTrips = (from: string, to: string) => data.trips.filter(t => t.from === from && t.to === to);
export const tripById = (id: string) => data.trips.find(t => t.id === id);
export const formatTime = (minutes: number) => {
  const day = Math.floor(minutes / 1440);
  const time = minutes % 1440;
  const hour = Math.floor(time / 60);
  return `${hour % 12 || 12}:${String(time % 60).padStart(2, '0')} ${hour < 12 ? 'AM' : 'PM'}${day ? ' (+' + day + 'd)' : ''}`;
};
export const formatDuration = (minutes: number) => minutes < 60 ? minutes + ' min' :
  Math.floor(minutes / 60) + 'h' + (minutes % 60 ? ' ' + minutes % 60 + 'm' : '');
