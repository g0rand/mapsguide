import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const vite = await createServer({ configFile: false, appType: 'custom',
  server: { middlewareMode: true, watch: null, ws: false } });
after(() => vite.close());
const { planCityJourney } = await vite.ssrLoadModule('/src/cityJourney.ts');
const schedule = JSON.parse(gunzipSync(await readFile(new URL('../src/surface-timetable.json.gz', import.meta.url))));
const morning = Date.parse('2026-12-16T08:00:00+03:00');
const endpoint = (lat, lng) => ({ lat, lng, name: 'Финиш' });

test('finds a scheduled tram and metro interchange, charging only actual boardings', () => {
  const origin = endpoint(55.882, 37.642), end = endpoint(55.755, 37.617);
  const trip = planCityJourney(schedule, origin, end, morning);
  assert.deepEqual(trip.legs.map(l => l.mode), ['walk', 'tram', 'walk', 'metro', 'transfer', 'metro', 'walk']);
  assert.equal(trip.legs[1].line, '17');
  assert.deepEqual(trip.fare, { troika: 112, bank: 166 });
  assert.deepEqual(trip.points[0], [origin.lat, origin.lng]);
  assert.deepEqual(trip.points.at(-1), [end.lat, end.lng]);
  let time = 8 * 3600;
  for (const leg of trip.legs) {
    assert.equal(leg.depart, time + leg.wait);
    assert.ok(leg.arrive >= leg.depart);
    time = leg.arrive;
  }
  assert.equal(trip.minutes, Math.ceil((time - 8 * 3600) / 60));
});

test('uses bus routes in a mixed trip and declines an out-of-coverage origin', () => {
  const end = endpoint(55.885, 37.403);
  const trip = planCityJourney(schedule, endpoint(55.602, 37.704), end, morning);
  assert.ok(trip.legs.filter(l => l.mode === 'bus').length >= 2);
  assert.equal(planCityJourney(schedule, endpoint(59.94, 30.31), end, morning), null);
});

test('boards a previous service day trip after midnight and respects its direction and calendar', () => {
  const data = { stops: [['А', 56, 38], ['Б', 56, 38.1]], services: [[20261215, 20261215, '0100000']],
    patterns: [['Н', 'bus', [0, 1], [[0, [0, 0, 600, 600], [86400 + 300]]]]] };
  const origin = endpoint(56, 38), end = endpoint(56, 38.1);
  const midnight = Date.parse('2026-12-16T00:01:00+03:00');
  const night = planCityJourney(data, origin, end, midnight);
  assert.equal(night.minutes, 14);
  assert.deepEqual(night.fare, { troika: 75, bank: 83 });
  assert.equal(planCityJourney(data, end, origin, midnight), null);
  assert.equal(planCityJourney(data, origin, end, midnight + 86400000), null);
});
