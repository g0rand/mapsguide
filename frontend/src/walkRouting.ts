import { validPoint } from './walkPlanner';
import type { UserCoords } from './hooks/useUserLocation';

export interface PedestrianRoute {
  line: [number, number][];
  meters: number;
  seconds: number;
}

export async function fetchPedestrianRoute(points: UserCoords[], signal: AbortSignal): Promise<PedestrianRoute> {
  if (points.length < 3 || points.length > 6 || !points.every(validPoint)) {
    throw new Error('Проверьте старт и остановки прогулки.');
  }
  const url = new URL('https://valhalla1.openstreetmap.de/route');
  url.searchParams.set('json', JSON.stringify({
    locations: points.map(({ lat, lng }) => ({ lat, lon: lng, type: 'break', radius: 100 })),
    costing: 'pedestrian',
    format: 'osrm',
    shape_format: 'geojson',
    directions_type: 'none',
  }));
  const response = await fetch(url, {
    signal, cache: 'no-store', referrerPolicy: 'no-referrer', credentials: 'omit',
    headers: { 'X-Client-Id': 'MapsGuide' },
  });
  if (!response.ok) throw new Error();
  const data = await response.json();
  const route = data?.routes?.[0];
  const coordinates = route?.geometry?.coordinates;
  if (data?.code !== 'Ok' || route?.weight_name !== 'pedestrian' ||
      !Array.isArray(route.legs) || route.legs.length !== points.length - 1 ||
      !Array.isArray(data.waypoints) || data.waypoints.length !== points.length ||
      !data.waypoints.every((point: { distance: number }) => Number.isFinite(point?.distance) && point.distance <= 100) ||
      !Number.isFinite(route.distance) || route.distance <= 0 ||
      !Number.isFinite(route.duration) || route.duration <= 0 ||
      route.geometry?.type !== 'LineString' || !Array.isArray(coordinates) ||
      coordinates.length < 2 || !coordinates.every(point => Array.isArray(point) &&
        validPoint({ lat: point[1], lng: point[0] }))) throw new Error();

  return {
    line: coordinates.map(([lng, lat]) => [lat, lng]),
    meters: route.distance,
    seconds: route.duration,
  };
}
