import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const backendDirectory = fileURLToPath(new URL('.', import.meta.url));
const overpassFixture = {
  elements: [
    {
      type: 'node',
      id: 9001,
      lat: 55.7539,
      lon: 37.6208,
      tags: { name: 'MapsGuide Test Museum', tourism: 'museum' },
    },
  ],
};

async function getAvailablePort() {
  const server = createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address();
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  return port;
}

test('places API validates input and returns live OpenStreetMap attractions', async (t) => {
  let overpassRequests = 0;
  let overpassUnavailable = false;
  const overpassServer = createServer((request, response) => {
    overpassRequests += 1;
    request.resume();
    if (overpassUnavailable) {
      response.writeHead(503).end();
      return;
    }
    response.writeHead(200, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify(overpassFixture));
  });
  overpassServer.listen(0, '127.0.0.1');
  await once(overpassServer, 'listening');
  t.after(() => new Promise((resolve) => overpassServer.close(resolve)));

  const backendPort = await getAvailablePort();
  const backend = spawn(process.execPath, ['server.js'], {
    cwd: backendDirectory,
    env: {
      ...process.env,
      PORT: String(backendPort),
      OVERPASS_ENDPOINTS: `http://127.0.0.1:${overpassServer.address().port}/interpreter`,
    },
    stdio: 'ignore',
  });
  t.after(() => {
    backend.kill();
  });

  let ready = false;
  for (let attempt = 0; attempt < 50; attempt += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${backendPort}/health`);
      if (response.ok) {
        ready = true;
        break;
      }
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }
  assert.equal(ready, true, 'backend should start');

  const invalidResponse = await fetch(
    `http://127.0.0.1:${backendPort}/api/places?lat=55.75&lng=37.62&radius_km=51`
  );
  assert.equal(invalidResponse.status, 400);
  assert.equal(overpassRequests, 0, 'invalid requests should not call Overpass');

  const response = await fetch(
    `http://127.0.0.1:${backendPort}/api/places?lat=55.7539&lng=37.6208&radius_km=2`
  );
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.ok(data.places.some((place) => place.id === 'node/9001'));
  assert.equal(data.source, 'OpenStreetMap');
  assert.match(data.attribution, /OpenStreetMap/);
  assert.equal(data.total, data.places.length);
  assert.equal(overpassRequests, 1);

  overpassUnavailable = true;
  const paris = await fetch(
    `http://127.0.0.1:${backendPort}/api/places?lat=48.8584&lng=2.2945&radius_km=5&categories=architecture`
  );
  assert.equal(paris.status, 200);
  const local = await paris.json();
  assert.ok(local.warning);
  assert.ok(local.places.some((place) => place.name === 'Petit Palais'));
  assert.ok(local.places.every((place) => place.source === 'GeoNames' && place.category_group === 'architecture' && place.distance_km <= 5));
  const detail = await fetch(`http://127.0.0.1:${backendPort}/api/places/${local.places[0].id}`);
  assert.equal((await detail.json()).name, local.places[0].name);
});
