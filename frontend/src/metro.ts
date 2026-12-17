import network from './moscowMetro.json';
import type { UserCoords } from './hooks/useUserLocation';
import { distance } from './walkPlanner';

type Station = typeof network.stations[number];
type Edge = typeof network.edges[number];
export const metroStations = [...network.stations].sort((a, b) => a.name.localeCompare(b.name, 'ru'));
export const metroLines = new Map(network.lines.map(line => [line.id, line]));
const byId = new Map(metroStations.map(station => [station.id, station]));
const links = new Map(metroStations.map(s => [s.id, [] as Edge[]]));
for (const edge of network.edges) {
  links.get(edge.a)!.push(edge);
  if (edge.both) links.get(edge.b)!.push({ ...edge, a: edge.b, b: edge.a });
}

export function nearbyMetro(point: UserCoords) {
  let closest: Station | undefined;
  let limit = 3; // Only suggest a station within three kilometres of the place.
  for (const station of metroStations) {
    const km = distance(station, point);
    if (km < limit) {
      closest = station;
      limit = km;
    }
  }
  return closest;
}

export interface MetroLeg { kind: string; stations: Station[] }
export interface MetroTrip {
  seconds: number;
  legs: MetroLeg[];
  stations: Station[];
  points: [number, number][];
}

export function metroRoute(from: number, to: number): MetroTrip | undefined {
  if (!byId.has(from) || !byId.has(to) || from === to) return;
  const pending = new Set([from]);
  const times = new Map([[from, 0]]);
  const previous = new Map<number, Edge>();
  while (pending.size) {
    let current = pending.values().next().value as number;
    for (const id of pending) if (times.get(id)! < times.get(current)!) current = id;
    pending.delete(current);
    if (current === to) break;
    for (const edge of links.get(current)!) {
      const time = times.get(current)! + edge.seconds;
      if (time >= (times.get(edge.b) ?? Infinity)) continue;
      times.set(edge.b, time);
      previous.set(edge.b, edge);
      pending.add(edge.b);
    }
  }
  if (!previous.has(to)) return;
  const path: Edge[] = [];
  for (let id = to; id !== from;) {
    const edge = previous.get(id)!;
    path.push(edge);
    id = edge.a;
  }
  const stations = [byId.get(from)!];
  const legs: MetroLeg[] = [];
  for (const edge of path.reverse()) {
    const next = byId.get(edge.b)!;
    const last = legs[legs.length - 1];
    if (edge.kind === 'ride' && last?.kind === 'ride' && last.stations[0].line === next.line) {
      last.stations.push(next);
    } else {
      legs.push({ kind: edge.kind, stations: [byId.get(edge.a)!, next] });
    }
    stations.push(next);
  }
  return { seconds: times.get(to)!, legs, stations, points: stations.map(s => [s.lat, s.lng]) };
}
