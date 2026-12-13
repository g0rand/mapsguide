import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const vite = await createServer({
  configFile: false, appType: 'custom',
  server: { middlewareMode: true, watch: null, ws: false },
});
after(() => vite.close());
const { rankWalk } = await vite.ssrLoadModule('/src/walk.ts');
const { moveStop, orderedPlanKey, parseWalkRatings, planKey, suggestWalk } =
  await vite.ssrLoadModule('/src/walkPlanner.ts');
const { fetchPedestrianRoute } = await vite.ssrLoadModule('/src/walkRouting.ts');

const start = { lat: 55.7539, lng: 37.6208 };
const place = (id, category, delta, group = category) => ({
  id, name: id, description: '', category, category_group: group,
  latitude: start.lat + delta, longitude: start.lng, distance_km: 0,
});
const museums = [place('m1', 'Музей', 0.0007, 'museums'), place('m2', 'Галерея', 0.0015, 'museums')];
const nature = [place('n1', 'Парк', -0.0007, 'nature'), place('n2', 'Сад', -0.0015, 'nature')];
const profile = { interests: ['museums', 'nature'], marks: [] };
const suggest = (places, overrides = {}) => suggestWalk(
  places, overrides.profile ?? profile, overrides.start ?? start, overrides.radius ?? 0.5,
  overrides.minutes ?? 30, overrides.ratings ?? [], overrides.seen ?? new Set(), overrides.random ?? (() => 0),
);

test('keeps recommendations, and filters thematic stops by real coordinates, theme and hidden marks', () => {
  const outside = place('outside', 'Галерея', 0.01, 'museums');
  const hidden = place('hidden', 'Музей', 0.002, 'museums');
  const invalid = place('invalid', 'Музей', Infinity, 'museums');
  const custom = { interests: ['museums'], marks: [{ id: hidden.id, kind: 'hidden', name: hidden.name }] };
  const places = [...museums, ...nature, outside, hidden, invalid];
  assert.ok(rankWalk(places, custom).some(({ place }) => place.id === 'n1'));
  const plan = suggest(places, { profile: custom });
  assert.equal(plan.theme, 'museums');
  assert.deepEqual(plan.stops.map(stop => stop.place.id), ['m1', 'm2']);
  assert.ok(plan.stops.every(stop => stop.place.distance_km <= 0.5 && stop.reason.includes('Ваш интерес')));
});

test('rejects invalid starts, radii, budgets and proposals with fewer than two stops', () => {
  assert.equal(suggest(museums, { start: { lat: -91, lng: 0 } }), undefined);
  assert.equal(suggest(museums, { radius: 51 }), undefined);
  assert.equal(suggest(museums, { minutes: 0 }), undefined);
  assert.equal(suggest(museums.slice(0, 1)), undefined);
  const distant = [place('far1', 'Музей', 0.011, 'museums'), place('far2', 'Галерея', 0.012, 'museums')];
  assert.equal(suggest(distant, { radius: 2 }), undefined);
  assert.ok(suggest(distant, { radius: 2, minutes: 60 }));
});

test('weighted, seeded choices respond to likes and skip repeats and dislikes', () => {
  const places = [...museums, ...nature];
  const first = suggest(places);
  const like = { key: planKey(first), theme: first.theme, liked: true };
  const seen = new Set([orderedPlanKey(first)]);
  const sample = ratings => Array.from({ length: 100 }, (_, index) =>
    suggest(places, { ratings, seen, random: () => (index + 0.5) / 100 }));
  const withLikes = sample([like]);
  assert.ok(withLikes.filter(plan => plan.theme === first.theme).length >
    sample([]).filter(plan => plan.theme === first.theme).length);
  assert.ok(withLikes.every(plan => orderedPlanKey(plan) !== orderedPlanKey(first)));
  const anotherOrder = suggest(museums, { seen });
  assert.equal(planKey(anotherOrder), planKey(first));
  assert.deepEqual(anotherOrder.stops, [...first.stops].reverse());
  const dislike = { ...like, liked: false };
  assert.ok(sample([dislike]).every(plan => plan.theme === 'nature'));
  assert.deepEqual(parseWalkRatings(JSON.stringify([like, dislike, null])), [dislike]);
  assert.equal(suggest(museums, { seen: new Set([orderedPlanKey(first), orderedPlanKey(anotherOrder)]) }), undefined);
});

test('moves a stop immutably and leaves invalid moves untouched', () => {
  const { stops } = suggest(museums);
  assert.deepEqual(moveStop(stops, 1, 0), [stops[1], stops[0]]);
  assert.equal(moveStop(stops, 0, -1), stops);
  assert.equal(stops[0].place.id, 'm1');
});

test('requests pedestrian legs in the edited order and validates responses', async ({ mock }) => {
  const points = [start, ...museums.map(p => ({ lat: p.latitude, lng: p.longitude })).reverse()];
  const waypoints = points.map(() => ({ distance: 5 }));
  const route = {
    weight_name: 'pedestrian', legs: [{}, {}], duration: 360, distance: 415,
    geometry: { type: 'LineString', coordinates: [[37.62, 55.75], [37.63, 55.76]] },
  };
  const payload = { code: 'Ok', waypoints, routes: [route] };
  const fetch = mock.method(globalThis, 'fetch', async url => {
    const body = JSON.parse(url.searchParams.get('json'));
    assert.equal(body.costing, 'pedestrian');
    assert.deepEqual(body.locations.map(({ lat, lon, type }) => [lat, lon, type]),
      points.map(({ lat, lng }) => [lat, lng, 'break']));
    return Response.json(payload);
  });
  const signal = new AbortController().signal;
  assert.deepEqual(await fetchPedestrianRoute(points, signal),
    { line: [[55.75, 37.62], [55.76, 37.63]], seconds: 360, meters: 415 });
  for (const invalid of [{ weight_name: 'auto' }, { legs: [{}] }, { duration: -1 }, { geometry: null }]) {
    payload.routes = [{ ...route, ...invalid }];
    await assert.rejects(fetchPedestrianRoute(points, signal));
  }
  await assert.rejects(fetchPedestrianRoute(points.slice(0, 2), signal), /Проверьте/);
  assert.equal(fetch.mock.callCount(), 5);
});
