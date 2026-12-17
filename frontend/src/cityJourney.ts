import network from './moscowMetro.json';
import type { UserCoords } from './hooks/useUserLocation';
import { distance } from './walkPlanner';
import { transitFare, type Boarding } from './transitFare';

type Profile = [service: number, offsets: number[], starts: number[]];
export interface Timetable {
  updated: string;
  stops: [name: string, lat: number, lng: number][];
  services: [start: number, end: number, weekdays: string][];
  patterns: [line: string, mode: 'bus' | 'tram', stops: number[], profiles: Profile[]][];
}
type Mode = 'walk' | 'bus' | 'tram' | 'metro' | 'transfer';
export const journeyColors: Record<Mode, string> = {
  walk: '#596b68', transfer: '#596b68', metro: '#ad2438', bus: '#126744', tram: '#754196',
};
export interface JourneyLeg {
  mode: Mode; line: string; from: string; to: string; via: string;
  depart: number; arrive: number; wait: number; paid?: Boarding['kind'];
  points: [number, number][];
}
export interface CityJourney {
  legs: JourneyLeg[]; minutes: number; fare: ReturnType<typeof transitFare>; points: [number, number][];
}
type Stop = UserCoords & { name: string };
type QueueEntry = [time: number, node: number];

class TimeQueue {
  items: QueueEntry[] = [];
  push(entry: QueueEntry) {
    let i = this.items.length;
    this.items.push(entry);
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.items[parent][0] <= entry[0]) break;
      this.items[i] = this.items[parent];
      i = parent;
    }
    this.items[i] = entry;
  }
  pop() {
    const first = this.items[0], last = this.items.pop()!;
    if (!this.items.length) return first;
    let i = 0;
    while (2 * i + 1 < this.items.length) {
      let child = 2 * i + 1;
      if (child + 1 < this.items.length && this.items[child + 1][0] < this.items[child][0]) child++;
      if (this.items[child][0] >= last[0]) break;
      this.items[i] = this.items[child];
      i = child;
    }
    this.items[i] = last;
    return first;
  }
}

function firstDeparture(starts: number[], minimum: number) {
  let low = 0, high = starts.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (starts[mid] < minimum) low = mid + 1;
    else high = mid;
  }
  return starts[low];
}

const xy = (s: UserCoords): [number, number] => [s.lat, s.lng];
// Estimated street distance and walking speed (4.5 km/h).
const walkSeconds = (km: number) => Math.ceil(km * 1.35 * 800);
function walking(from: Stop, to: Stop, depart: number, seconds: number): JourneyLeg {
  return { mode: 'walk', line: '', from: from.name, to: to.name, via: '', depart, arrive: depart + seconds,
    wait: 0, points: [xy(from), xy(to)] };
}

export function planCityJourney(data: Timetable, origin: UserCoords, destination: Stop, now: number,
  options: { skip?: string; maxRides?: number; requireRide?: boolean } = {}): CityJourney | null {
  // Use Moscow service dates, including after-midnight GTFS times from the preceding day.
  const local = new Date(now + 3 * 3600000);
  const start = local.getUTCHours() * 3600 + local.getUTCMinutes() * 60 + local.getUTCSeconds();
  const serviceDays = data.services.map(([begin, end, days]) => [-1, 0, 1].filter(delta => {
    const date = new Date(local.getTime() + delta * 86400000);
    const ymd = date.getUTCFullYear() * 10000 + (date.getUTCMonth() + 1) * 100 + date.getUTCDate();
    return ymd >= begin && ymd <= end && days[(date.getUTCDay() + 6) % 7] === '1';
  }));
  const stops: Stop[] = data.stops.map(([name, lat, lng]) => ({ name, lat, lng }));
  const metroIndex = new Map<number, number>();
  const lineNames = new Map(network.lines.map(l => [l.id, l.name]));
  for (const station of network.stations) {
    metroIndex.set(station.id, stops.length);
    stops.push(station);
  }
  const numStops = stops.length;
  const rail = new Map<number, { to: number; kind: string; seconds: number; line: string }[]>();
  for (const edge of network.edges) {
    const pairs = edge.both ? [[edge.a, edge.b], [edge.b, edge.a]] : [[edge.a, edge.b]];
    for (const [a, b] of pairs) {
      const id = metroIndex.get(a)!, to = metroIndex.get(b)!;
      if (!rail.has(id)) rail.set(id, []);
      rail.get(id)!.push({ to, kind: edge.kind, seconds: edge.seconds,
        line: lineNames.get(network.stations[to - data.stops.length].line)! });
    }
  }
  const serving = new Map<number, [number, number][]>();
  data.patterns.forEach(([, , seq], pattern) => seq.slice(0, -1).forEach((stop, i) => {
    if (!serving.has(stop)) serving.set(stop, []);
    serving.get(stop)!.push([pattern, i]);
  }));
  const cells = new Map<string, number[]>();
  const cell = (s: UserCoords) => [Math.floor(s.lat * 300), Math.floor(s.lng * 180)];
  for (const id of [...serving.keys(), ...rail.keys()]) {
    const key = cell(stops[id]).join(',');
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key)!.push(id);
  }
  // Separate labels for arriving on a vehicle and arriving on foot. Only the former
  // may start a transfer walk, so short footpaths cannot chain across the whole city.
  const layerSize = 2 * numStops;
  const home = layerSize * ((options.maxRides ?? 0) + 1), goal = home + 1;
  const times = new Float64Array(goal + 1).fill(Infinity);
  const previous = new Map<number, { node: number; leg: JourneyLeg }>();
  const queue = new TimeQueue();
  const latest = start + 4 * 3600;
  let layer = 0;
  function target(to: number, board: boolean) {
    if (options.maxRides === undefined) return to;
    const rides = layer + Number(board);
    return rides > options.maxRides ? -1 : to + layerSize * rides;
  }
  function relax(from: number, to: number, leg: JourneyLeg) {
    if (leg.arrive >= times[to] || leg.arrive > latest || leg.arrive >= times[goal]) return;
    times[to] = leg.arrive;
    previous.set(to, { node: from, leg });
    queue.push([leg.arrive, to]);
  }
  const here = { ...origin, name: 'Точка отправления' };
  const egress = new Map<number, number>();
  for (let id = 0; id < numStops; id++) {
    const access = distance(origin, stops[id]);
    if (access <= 1.1 && (serving.has(id) || rail.has(id))) {
      relax(home, id + numStops, walking(here, stops[id], start, walkSeconds(access)));
    }
    const exit = distance(stops[id], destination);
    if (exit <= 1.1) egress.set(id, walkSeconds(exit));
  }
  if (!queue.items.length || !egress.size) return null;
  const direct = distance(origin, destination);
  if (!options.requireRide && direct <= 0.6) relax(home, goal, walking(here, destination, start, walkSeconds(direct)));
  while (queue.items.length) {
    const [time, node] = queue.pop();
    if (node === goal) break;
    if (time !== times[node]) continue;
    layer = Math.floor(node / layerSize);
    const ready = node % layerSize >= numStops, id = node % numStops, stop = stops[id];
    if (!ready) {
      const exit = egress.get(id);
      if (exit !== undefined) relax(node, goal, walking(stop, destination, time, exit));
      const [x, y] = cell(stop);
      for (let i = x - 1; i <= x + 1; i++) for (let j = y - 1; j <= y + 1; j++) {
        for (const near of cells.get(i + ',' + j) ?? []) {
          if (id === near || (rail.has(id) && rail.has(near))) continue;
          const km = distance(stop, stops[near]);
          if (km <= 0.25) relax(node, target(near + numStops, false), walking(stop, stops[near], time, walkSeconds(km) + 35));
        }
      }
    }
    for (const edge of rail.get(id) ?? []) {
      const ride = edge.kind === 'ride', clock = time % 86400;
      if (options.skip === 'metro' || options.skip === 'metro:' + edge.line) continue;
      if (ready && (!ride || (clock >= 3600 && clock < 5.5 * 3600))) continue;
      const wait = ready || !ride ? 120 : 0;
      const arrive = time + wait + edge.seconds;
      const next = target(edge.to, ready || !ride);
      if (next < 0 || arrive >= times[next]) continue;
      relax(node, next, { mode: ride ? 'metro' : 'transfer', line: edge.line, from: stop.name,
        to: stops[edge.to].name, via: '', depart: time + wait, arrive, wait, paid: ready ? 'metro' : undefined,
        points: [xy(stop), xy(stops[edge.to])] });
    }
    for (const [index, pos] of serving.get(id) ?? []) {
      const [line, mode, seq, profiles] = data.patterns[index];
      if (options.skip === 'surface' || options.skip === mode + ':' + line || layer === options.maxRides) continue;
      for (const [service, offsets, departures] of profiles) for (const day of serviceDays[service]) {
        const base = day * 86400, offset = offsets[pos * 2 + 1];
        const departure = firstDeparture(departures, time + 20 - base - offset);
        if (departure === undefined) continue;
        const begin = departure + base, depart = begin + offset;
        if (depart >= Math.min(latest, times[goal])) continue;
        for (let i = pos + 1; i < seq.length; i++) {
          const to = seq[i], arrive = begin + offsets[i * 2];
          if (arrive >= times[goal] || arrive > latest) break;
          const next = target(to, true);
          if (arrive >= times[next]) continue;
          relax(node, next, { mode, line, from: stop.name, to: stops[to].name, via: stops[seq[seq.length - 1]].name,
            depart, arrive, wait: depart - time, paid: 'surface', points: seq.slice(pos, i + 1).map(s => xy(stops[s])) });
        }
      }
    }
  }
  if (!previous.has(goal)) return null;
  const steps: JourneyLeg[] = [];
  for (let node = goal; node !== home;) {
    const entry = previous.get(node)!;
    steps.push(entry.leg);
    node = entry.node;
  }
  const legs: JourneyLeg[] = [], boardings: Boarding[] = [];
  for (const step of steps.reverse()) {
    if (step.paid) {
      const validation = step.paid === 'metro' ? step.depart - step.wait : step.depart;
      boardings.push({ kind: step.paid, minute: (validation - start) / 60 });
    }
    const last = legs[legs.length - 1];
    if (step.mode === 'metro' && last?.mode === 'metro' && last.line === step.line) {
      last.to = step.to;
      last.arrive = step.arrive;
      last.points.push(...step.points.slice(1));
    } else legs.push(step);
  }
  return { legs, minutes: Math.ceil((times[goal] - start) / 60), fare: transitFare(boardings), points: legs.flatMap(l => l.points) };
}

export function transfers(trip: CityJourney) {
  return Math.max(0, trip.legs.filter(l => l.paid || l.mode === 'transfer').length - 1);
}

export function journeyOptions(data: Timetable, origin: UserCoords, end: Stop, now: number) {
  const fastest = planCityJourney(data, origin, end, now);
  if (!fastest) return [];
  const routes = new Map<string, CityJourney>();
  function add(trip: CityJourney | null) {
    if (!trip) return;
    const signature = JSON.stringify(trip.legs.map(l => [l.mode, l.line, l.from, l.to, l.via]));
    if (!routes.has(signature)) routes.set(signature, trip);
  }
  add(fastest);
  for (let rides = 1; rides <= transfers(fastest); rides++) {
    const simpler = planCityJourney(data, origin, end, now, { maxRides: rides });
    if (simpler) { add(simpler); break; }
  }
  const skips = new Set(['metro', 'surface', ...fastest.legs.filter(l => l.paid || l.mode === 'metro').map(l => l.mode + ':' + l.line)]);
  for (const skip of skips) add(planCityJourney(data, origin, end, now, { skip }));
  return [...routes.values()];
}
