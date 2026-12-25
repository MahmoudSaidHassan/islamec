import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createDayWatcher } from '../app/core/day-watch.js';

test('check() fires onRollover once when the calendar day changes', () => {
  let now = new Date(2026, 11, 25, 23, 59);
  let currentKey = '2026-12-25';
  const fired = [];
  const w = createDayWatcher({ getKey: () => currentKey, now: () => now, onRollover: (key) => { fired.push(key); currentKey = key; } });
  w.check();
  assert.deepEqual(fired, []);
  now = new Date(2026, 11, 26, 0, 0, 30);
  w.check();
  assert.deepEqual(fired, ['2026-12-26']);
  w.check();
  assert.deepEqual(fired, ['2026-12-26'], 'does not fire again for the same day');
});

test('start() polls on the given interval and stop() ends it', async () => {
  let now = new Date(2026, 11, 25, 9);
  let currentKey = '2026-12-25';
  let fired = 0;
  const w = createDayWatcher({ getKey: () => currentKey, now: () => now, onRollover: (key) => { fired++; currentKey = key; }, intervalMs: 5 });
  w.start();
  now = new Date(2026, 11, 26, 9);
  await new Promise((r) => setTimeout(r, 40));
  assert.equal(fired, 1);
  w.stop();
  now = new Date(2026, 11, 27, 9);
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(fired, 1, 'stopped watcher must not fire');
});
