import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const vite = await createServer({ configFile: false, appType: 'custom',
  server: { middlewareMode: true, watch: null, ws: false } });
after(() => vite.close());
const { metroRoute, metroStations, nearbyMetro } = await vite.ssrLoadModule('/src/metro.ts');

test('preserves explicit interchanges and the ride on either side', () => {
  const trip = metroRoute(15, 41); // Lubyanka to Sokol
  assert.deepEqual(trip.legs.map(leg => leg.kind), ['ride', 'transfer', 'ride']);
  const interchange = trip.legs[1].stations;
  assert.deepEqual(interchange.map(s => s.name), ['Охотный Ряд', 'Театральная']);
  assert.deepEqual(metroRoute(41, 15).points, [...trip.points].reverse());
  assert.equal(metroRoute(15, 15), undefined);
  assert.equal(metroRoute(-1, 15), undefined);
});

test('resolves each line-specific station and only suggests local metro stops', () => {
  for (const station of metroStations) {
    if (station.id !== 15) assert.ok(metroRoute(15, station.id), station.name);
  }
  const direct = metroRoute(119, 120); // Kurskaya (line 3) to Baumanskaya
  assert.deepEqual(direct.legs.map(leg => leg.kind), ['ride']);
  assert.deepEqual(metroRoute(164, 120).legs.map(leg => leg.kind), ['transfer', 'ride']);
  assert.equal(nearbyMetro(direct.stations[0]).id, 119);
  assert.equal(nearbyMetro({ lat: 59.94, lng: 30.31 }), undefined);
});
