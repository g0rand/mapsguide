import type { UserCoords } from './hooks/useUserLocation';

export type RoutePoint = UserCoords & { name?: string };

export function downloadGpx(mode: 'walk' | 'drive', line: [number, number][], stops: RoutePoint[]) {
  const namespace = 'http://www.topografix.com/GPX/1/1';
  const doc = document.implementation.createDocument(namespace, 'gpx');
  const root = doc.documentElement;
  root.setAttribute('version', '1.1');
  root.setAttribute('creator', 'MapsGuide');

  function append(parent: Element, tag: string) {
    return parent.appendChild(doc.createElementNS(namespace, tag));
  }

  function point(parent: Element, tag: string, lat: number, lng: number) {
    const node = append(parent, tag);
    node.setAttribute('lat', lat.toFixed(7));
    node.setAttribute('lon', lng.toFixed(7) === '180.0000000' ? '-180.0000000' : lng.toFixed(7));
    return node;
  }

  for (const stop of stops) {
    const waypoint = point(root, 'wpt', stop.lat, stop.lng);
    if (stop.name) append(waypoint, 'name').textContent = stop.name.replace(/[^\u0009\u000A\u000D\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, '');
  }
  const track = append(root, 'trk');
  append(track, 'name').textContent = mode === 'walk' ? 'Пешеходная прогулка' : 'Автомобильный маршрут';
  const segment = append(track, 'trkseg');
  for (const [lat, lng] of line) point(segment, 'trkpt', lat, lng);

  const file = new Blob([new XMLSerializer().serializeToString(doc)], { type: 'application/gpx+xml;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = `mapsguide-${mode}.gpx`;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
