import { mkdir, writeFile } from 'node:fs/promises';

// This script authors the fictional network in local illustration coordinates.
const demo = fields => ({ ...fields, dataStatus: 'demo' });
const stops = [
  ['north', 'North Garden Stop', 155, 125],
  ['gulshan', 'Gulshan Square Stop', 440, 125],
  ['university', 'University Gate Stop', 730, 125],
  ['saddar', 'Saddar Market Stop', 290, 310],
  ['clifton', 'Clifton Garden Stop', 125, 485],
  ['dha', 'DHA Plaza Stop', 575, 485],
  ['malir', 'Malir Gate Stop', 845, 310],
  ['civic', 'Civic Interchange', 575, 310],
].map(([id, name, x, y]) => demo({ id, name, point: [x, y] }));
const areas = [
  ['north', 'North Nazimabad', 'north'], ['gulshan', 'Gulshan-e-Iqbal', 'gulshan'],
  ['university', 'University Road', 'university'], ['saddar', 'Saddar', 'saddar'],
  ['clifton', 'Clifton', 'clifton'], ['dha', 'DHA', 'dha'], ['malir', 'Malir Cantt', 'malir'],
].map(([id, name, stopId]) => demo({ id, name, cityId: 'karachi', stopId }));
const locations = areas.map(a => {
  const [x, y] = stops.find(s => s.id === a.stopId).point;
  // Approximate area centres used only to match a device position to the demo network.
  const centres = { north: [24.935, 67.047], gulshan: [24.922, 67.086], university: [24.941, 67.116],
    saddar: [24.860, 67.028], clifton: [24.813, 67.030], dha: [24.802, 67.075], malir: [24.894, 67.203] };
  return demo({ id: a.id, areaId: a.id, name: a.name, point: [x - 24, y + 24], geo: centres[a.id] });
});
const walks = locations.map(l => {
  const stop = stops.find(s => s.id === areas.find(a => a.id === l.areaId).stopId);
  return demo({ id: 'walk-' + l.id, locationId: l.id, stopId: stop.id, meters: 320, minutes: 4,
    points: [l.point, [stop.point[0], l.point[1]], stop.point] });
});
const modes = [
  ['brt', 'BRT'], ['bus', 'Public bus'], ['pink', 'Pink bus'], ['mini', 'Minibus'], ['qingqi', 'Qingqi'],
].map(([id, name]) => demo({ id, name }));
const routeSeeds = [
  ['blue', 'Blue Corridor', 'brt', 65, ['north', 'gulshan', 'civic', 'dha']],
  ['garden', 'Garden Loop', 'bus', 45, ['clifton', 'saddar', 'civic', 'malir']],
  ['express', 'Garden Express', 'pink', 75, ['north', 'saddar', 'clifton']],
  ['university', 'University Connector', 'bus', 50, ['gulshan', 'university', 'malir']],
  ['pink', 'Plaza Link', 'pink', 60, ['saddar', 'civic', 'dha']],
  ['mini', 'Neighbourhood Mini', 'mini', 35, ['gulshan', 'saddar', 'dha']],
  ['qingqi', 'Civic Qingqi', 'qingqi', 30, ['civic', 'malir']],
  ['crosstown', 'Crosstown Shuttle', 'mini', 40, ['clifton', 'saddar', 'gulshan']],
  ['campus', 'Campus Connector', 'mini', 55, ['north', 'gulshan', 'university', 'malir']],
];
const routes = routeSeeds.map(([id, name, modeId, fare, stopIds]) => {
  const segments = stopIds.slice(1).map((to, i) => {
    const from = stopIds[i];
    const a = stops.find(s => s.id === from).point;
    const b = stops.find(s => s.id === to).point;
    const points = a[1] === b[1] || a[0] === b[0] ? [a, b] : [a, [b[0], a[1]], b];
    const length = Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]);
    return demo({ from, to, points, minutes: Math.max(4, Math.round(length / 23)) });
  });
  return demo({ id, name, modeId, fare, stopIds, segments, bidirectional: true });
});
const transfers = stops.filter(s => routes.filter(r => r.stopIds.includes(s.id)).length > 1)
  .map(s => demo({ id: 'transfer-' + s.id, stopId: s.id, minutes: 4 }));
const cityNames = ['Karachi', 'Hyderabad', 'Sukkur', 'Multan', 'Faisalabad', 'Lahore', 'Rawalpindi', 'Islamabad'];
const cities = cityNames.map(name => demo({ id: name.toLowerCase(), name }));
const operators = [
  demo({ id: 'crescent', name: 'Crescent Coach', mode: 'Coach' }),
  demo({ id: 'saffron', name: 'Saffron Express', mode: 'Executive coach' }),
];
const seatLayouts = [demo({ id: 'coach-40', rows: 10, seatsPerSide: 2 })];
const trips = [];
for (let i = 0; i < cities.length; i++) for (let j = 0; j < cities.length; j++) {
  if (i === j) continue;
  operators.forEach((operator, n) => {
    const durationMinutes = 75 + Math.abs(i - j) * 105 + n * 15;
    const departureMinutes = n ? 840 : 390;
    const arrivalMinutes = departureMinutes + durationMinutes;
    trips.push(demo({ id: cities[i].id + '-' + cities[j].id + '-' + operator.id,
      from: cities[i].id, to: cities[j].id, operatorId: operator.id, departureMinutes,
      arrivalMinutes, durationMinutes, fare: 800 + Math.abs(i - j) * 450 + n * 250,
      seatLayoutId: 'coach-40', unavailableSeats: n ? ['1A', '3C', '5D', '8B'] : ['1B', '2C', '4A', '7D', '9B'] }));
  });
}
const profile = demo({ name: 'Guest traveller', cityId: 'karachi', initials: 'GT' });
const history = [
  demo({ id: 'sample-history-1', from: 'north', to: 'dha', date: '2026-01-12T09:00:00.000Z' }),
  demo({ id: 'sample-history-2', from: 'clifton', to: 'saddar', date: '2026-01-10T11:00:00.000Z' }),
];
const featuredPairs = [
  demo({ from: 'north', to: 'dha' }), demo({ from: 'clifton', to: 'malir' }), demo({ from: 'gulshan', to: 'saddar' }),
];
const district = demo({
  name: 'Karachi Demo District', width: 960, height: 600,
  roads: [
    ...[65, 125, 215, 310, 405, 485, 555].map(y => demo({ points: [[0, y], [960, y]], major: [125, 310, 485].includes(y) })),
    ...[65, 125, 155, 220, 290, 365, 440, 510, 575, 655, 730, 790, 845, 915].map(x =>
      demo({ points: [[x, 0], [x, 600]], major: [155, 290, 440, 575, 730, 845].includes(x) })),
  ],
  parks: [
    demo({ name: 'Garden Park', points: [[225, 70], [355, 70], [355, 113], [225, 113]] }),
    demo({ name: 'Civic Gardens', points: [[585, 222], [720, 222], [720, 295], [585, 295]] }),
    demo({ name: 'South Park', points: [[300, 415], [430, 415], [430, 475], [300, 475]] }),
    demo({ name: 'University Green', points: [[745, 70], [830, 70], [830, 114], [745, 114]] }),
  ],
  water: [demo({ points: [[925, 0], [960, 0], [960, 600], [925, 600], [940, 420], [923, 210]] })],
  labels: [
    demo({ name: 'NORTH DISTRICT', point: [180, 195] }), demo({ name: 'CIVIC QUARTER', point: [585, 360] }),
    demo({ name: 'SOUTH DISTRICT', point: [165, 545] }), demo({ name: 'GARDEN PARK', point: [240, 96] }),
  ],
});
const data = demo({ cities, areas, locations, stops, walks, modes, routes, transfers, operators, seatLayouts, trips, profile, history, featuredPairs, district });
await mkdir('src/data/demo', { recursive: true });
await writeFile('src/data/demo/network.json', JSON.stringify(data, null, 2) + '\n');
console.log('Wrote fictional demo network with ' + routes.length + ' routes and ' + trips.length + ' intercity trips.');
