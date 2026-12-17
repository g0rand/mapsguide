import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const vite = await createServer({ configFile: false, appType: 'custom',
  server: { middlewareMode: true, watch: null, ws: false } });
after(() => vite.close());
const { transitFare } = await vite.ssrLoadModule('/src/transitFare.ts');
const metro = minute => ({ kind: 'metro', minute });
const surface = minute => ({ kind: 'surface', minute });

test('charges once for a metro journey and uses the mixed fare in either order', () => {
  assert.deepEqual(transitFare([metro(0)]), { troika: 75, bank: 83 });
  assert.deepEqual(transitFare([surface(0), metro(90)]), { troika: 112, bank: 166 });
  assert.deepEqual(transitFare([metro(0), surface(91)]), { troika: 150, bank: 166 });
  assert.deepEqual(transitFare([surface(0), metro(15), surface(90)]), { troika: 112, bank: 249 });
});

test('starts a new window at the first boarding after expiry', () => {
  assert.deepEqual(transitFare([surface(0), surface(89), surface(91), surface(180)]),
    { troika: 150, bank: 332 });
  assert.deepEqual(transitFare([surface(0), metro(30), surface(91)]), { troika: 187, bank: 249 });
});
