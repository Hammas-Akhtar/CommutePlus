export type Point = [number, number];
export type DemoRecord = { dataStatus: 'demo' };
export type Named = DemoRecord & { id: string; name: string };
export type DemoStop = Named & { point: Point };
export type Area = Named & { cityId: string; stopId: string };
export type Location = Named & { areaId: string; point: Point; geo: Point };
export type Walk = DemoRecord & {
  id: string; locationId: string; stopId: string; meters: number; minutes: number; points: Point[];
};
export type Segment = DemoRecord & { from: string; to: string; points: Point[]; minutes: number };
export type DemoRoute = Named & {
  modeId: string; fare: number; stopIds: string[]; segments: Segment[]; bidirectional: boolean;
};
export type Trip = DemoRecord & {
  id: string; from: string; to: string; operatorId: string; departureMinutes: number;
  arrivalMinutes: number; durationMinutes: number; fare: number; seatLayoutId: string; unavailableSeats: string[];
};
export type HistoryEntry = DemoRecord & { id: string; from: string; to: string; date: string };
export type Transfer = DemoRecord & { id: string; stopId: string; minutes: number };
export type DemoDataset = DemoRecord & {
  cities: Named[]; areas: Area[]; locations: Location[]; stops: DemoStop[]; walks: Walk[];
  modes: Named[]; routes: DemoRoute[]; transfers: Transfer[]; operators: (Named & { mode: string })[]; trips: Trip[];
  profile: Named & { cityId: string; initials: string };
  history: HistoryEntry[]; featuredPairs: (DemoRecord & { from: string; to: string })[];
  seatLayouts: (DemoRecord & { id: string; rows: number; seatsPerSide: number })[];
  district: DemoRecord & {
    name: string; width: number; height: number;
    roads: (DemoRecord & { points: Point[]; major: boolean })[];
    parks: (DemoRecord & { name: string; points: Point[] })[];
    water: (DemoRecord & { points: Point[] })[];
    labels: (DemoRecord & { name: string; point: Point })[];
  };
};
export type Leg = DemoRecord & {
  routeId: string; stopIds: string[]; points: Point[]; minutes: number; fare: number;
};
export type Journey = DemoRecord & {
  key: string; from: string; to: string; legs: Leg[]; transfers: Transfer[]; walkIn: Walk; walkOut: Walk;
  minutes: number; fare: number; walkingMeters: number;
};
export type MapSegment = { kind: 'walk' | 'ride'; points: Point[]; routeId?: string };
export type Stage = {
  title: string; instruction: string; status: string; progress: number; segment: number; stopId?: string;
};
