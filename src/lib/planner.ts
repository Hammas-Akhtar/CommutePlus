import type { DemoDataset, Journey, Leg, MapSegment, Point, Stage } from './models.ts';

const reverse = (points: Point[]) => [...points].reverse();
const join = (parts: Point[][]): Point[] => parts.flatMap((p, i) => i ? p.slice(1) : p);

/** Extract a directed section from a bidirectional demo route. */
function legBetween(data: DemoDataset, routeId: string, from: string, to: string): Leg | null {
  const route = data.routes.find(r => r.id === routeId);
  if (!route || from === to) return null;
  const a = route.stopIds.indexOf(from), b = route.stopIds.indexOf(to);
  if (a < 0 || b < 0 || (a > b && !route.bidirectional)) return null;
  const segments = a < b ? route.segments.slice(a, b) : route.segments.slice(b, a).reverse();
  const points = join(segments.map(s => a < b ? s.points : reverse(s.points)));
  const stopIds = a < b ? route.stopIds.slice(a, b + 1) : route.stopIds.slice(b, a + 1).reverse();
  return { dataStatus: 'demo', routeId, stopIds, points, minutes: segments.reduce((n, s) => n + s.minutes, 0), fare: route.fare };
}

/** Match locations through their walking links, then find direct or one-transfer journeys. */
export function findJourneys(from: string, to: string, data: DemoDataset): Journey[] {
  if (!from || !to || from === to) return [];
  const walkIn = data.walks.find(w => w.locationId === from);
  const walkOut = data.walks.find(w => w.locationId === to);
  if (!walkIn || !walkOut) return [];
  const results: Journey[] = [];
  const add = (legs: Leg[]) => {
    const transfers = legs.slice(0, -1).map(l => data.transfers.find(t => t.stopId === l.stopIds.at(-1)));
    if (transfers.some(t => !t)) return;
    const validTransfers = transfers.filter(t => t !== undefined);
    const key = legs.map(l => l.routeId).join('~') + (legs.length > 1 ? '~' + legs[0].stopIds.at(-1) : '');
    if (results.some(j => j.key === key)) return;
    results.push({
      dataStatus: 'demo', key, from, to, legs, transfers: validTransfers, walkIn, walkOut,
      minutes: walkIn.minutes + walkOut.minutes + legs.reduce((n, l) => n + l.minutes, 0) + validTransfers.reduce((n, t) => n + t.minutes, 0),
      fare: legs.reduce((n, l) => n + l.fare, 0), walkingMeters: walkIn.meters + walkOut.meters,
    });
  };
  for (const first of data.routes) {
    const direct = legBetween(data, first.id, walkIn.stopId, walkOut.stopId);
    if (direct) add([direct]);
    for (const transfer of first.stopIds) {
      if (transfer === walkIn.stopId || transfer === walkOut.stopId) continue;
      const a = legBetween(data, first.id, walkIn.stopId, transfer);
      if (!a) continue;
      for (const second of data.routes) {
        if (second.id === first.id) continue;
        const b = legBetween(data, second.id, transfer, walkOut.stopId);
        if (b && !b.stopIds.slice(1).some(id => a.stopIds.includes(id))) add([a, b]);
      }
    }
  }
  return results.sort((a, b) => a.minutes - b.minutes || a.legs.length - b.legs.length || a.fare - b.fare).slice(0, 12);
}

export function mapSegments(journey: Journey): MapSegment[] {
  return [
    { kind: 'walk', points: journey.walkIn.points },
    ...journey.legs.map(l => ({ kind: 'ride' as const, points: l.points, routeId: l.routeId })),
    { kind: 'walk', points: reverse(journey.walkOut.points) },
  ];
}

export const length = (points: Point[]) => points.slice(1).reduce((n, p, i) =>
  n + Math.hypot(p[0] - points[i][0], p[1] - points[i][1]), 0);
export const pathString = (points: Point[]) => points.map((p, i) => (i ? 'L' : 'M') + p.join(' ')).join(' ');

export function pointAt(points: Point[], fraction: number): Point {
  if (!points.length) return [0, 0];
  let remaining = length(points) * Math.max(0, Math.min(1, fraction));
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], distance = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (distance && remaining <= distance) {
      const t = remaining / distance;
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    }
    remaining -= distance;
  }
  return points.at(-1)!;
}

/** Stage positions follow the same path drawn by the map. */
export function journeyStages(journey: Journey, data: DemoDataset): Stage[] {
  const segments = mapSegments(journey);
  const lengths = segments.map(s => length(s.points));
  const total = lengths.reduce((a, b) => a + b, 0) || 1;
  const before = (i: number) => lengths.slice(0, i).reduce((a, b) => a + b, 0);
  const at = (i: number, fraction: number) => (before(i) + lengths[i] * fraction) / total;
  const name = (id: string) => data.stops.find(s => s.id === id)?.name ?? 'Stop';
  const routeName = (id: string) => data.routes.find(r => r.id === id)?.name ?? 'Route';
  const lastVisitedStop = (leg: Leg, fraction: number) => {
    const target = length(leg.points) * fraction;
    let visited = leg.stopIds[0];
    for (const id of leg.stopIds) {
      const p = data.stops.find(s => s.id === id)?.point;
      const index = p ? leg.points.findIndex(q => q[0] === p[0] && q[1] === p[1]) : -1;
      if (index >= 0 && length(leg.points.slice(0, index + 1)) <= target) visited = id;
    }
    return visited;
  };
  const firstStop = journey.walkIn.stopId, lastStop = journey.walkOut.stopId;
  const stages: Stage[] = [
    { title: 'Journey started', instruction: 'Your route is ready.', status: 'Journey Started', progress: 0, segment: 0 },
    { title: 'Walking to the bus stop', instruction: 'Walk to ' + name(firstStop) + '.', status: 'Walking to boarding point', progress: at(0, .55), segment: 0 },
    { title: 'Reached boarding point', instruction: 'Board ' + routeName(journey.legs[0].routeId) + ' at ' + name(firstStop) + '.', status: 'Boarding point reached', progress: at(0, 1), segment: 1, stopId: firstStop },
  ];
  journey.legs.forEach((leg, i) => {
    const segment = i + 1;
    stages.push({ title: 'Bus journey in progress', instruction: 'Travel on ' + routeName(leg.routeId) + '.',
      status: 'Riding ' + routeName(leg.routeId), progress: at(segment, .48), segment,
      stopId: lastVisitedStop(leg, .48) });
    if (i < journey.legs.length - 1) stages.push({
      title: 'Transfer at ' + name(leg.stopIds.at(-1)!),
      instruction: 'Change to ' + routeName(journey.legs[i + 1].routeId) + '.',
      status: 'Transfer point reached', progress: at(segment, 1), segment: segment + 1, stopId: leg.stopIds.at(-1),
    });
  });
  const lastRide = journey.legs.length, finalWalk = segments.length - 1;
  stages.push(
    { title: 'Approaching drop-off point', instruction: 'Prepare to get off at ' + name(lastStop) + '.',
      status: 'Approaching drop-off', progress: at(lastRide, .88), segment: lastRide, stopId: lastStop },
    { title: 'Walking to destination', instruction: 'Walk from ' + name(lastStop) + ' to your destination.',
      status: 'Final walk', progress: at(finalWalk, .55), segment: finalWalk },
    { title: 'You Have Arrived!', instruction: 'Your journey is complete.', status: 'Destination reached',
      progress: 1, segment: finalWalk, stopId: lastStop },
  );
  return stages;
}

export type Playback = { index: number; status: 'playing' | 'paused' | 'complete' };
export type PlaybackAction = 'tick' | 'pause' | 'resume' | 'next' | 'previous' | 'restart';
export function playbackReducer(state: Playback, action: PlaybackAction, count: number): Playback {
  const last = Math.max(0, count - 1);
  if (action === 'restart') return { index: 0, status: last ? 'playing' : 'complete' };
  if (action === 'pause') return state.status === 'playing' ? { ...state, status: 'paused' } : state;
  if (action === 'resume') return state.index < last ? { ...state, status: 'playing' } : state;
  if (action === 'tick' && state.status !== 'playing') return state;
  if (action === 'previous') return { index: Math.max(0, state.index - 1), status: 'paused' };
  const index = Math.min(last, state.index + 1);
  return { index, status: index === last ? 'complete' : action === 'next' ? 'paused' : 'playing' };
}
