import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createStorage, memoryAdapter, localStorageAdapter, bridgeAdapter } from '../app/core/storage.js';

let adapter, s;
beforeEach(() => { adapter = memoryAdapter(); s = createStorage(adapter); });

test('get returns fallback when missing', async () => {
  assert.deepEqual(await s.get('x', { a: 1 }), { a: 1 });
  assert.equal(await s.get('x'), undefined);
});

test('set then get round-trips objects', async () => {
  await s.set('obj', { page: 3, list: [1, 2], nested: { ok: true } });
  assert.deepEqual(await s.get('obj'), { page: 3, list: [1, 2], nested: { ok: true } });
});

test('corrupt JSON yields fallback, not a throw', async () => {
  await adapter.setRaw('bad', '{oops');
  assert.equal(await s.get('bad', 'fb'), 'fb');
});

test('remove deletes the key', async () => {
  await s.set('k', 1);
  await s.remove('k');
  assert.equal(await s.get('k', 'gone'), 'gone');
  assert.deepEqual(await s.keys(), []);
});

test('scope prefixes keys and lists them unprefixed', async () => {
  const q = s.scope('quran');
  await q.set('state', 1);
  assert.deepEqual(await q.keys(), ['state']);
  assert.deepEqual(await s.keys(), ['quran.state']);
  assert.equal(await q.get('state'), 1);
  assert.equal(await s.get('quran.state'), 1);
});

test('exportAll/importAll round-trip', async () => {
  await s.set('a', 1);
  await s.set('b', { x: 'y' });
  const dump = await s.exportAll();
  assert.deepEqual(dump, { a: 1, b: { x: 'y' } });
  const other = createStorage(memoryAdapter());
  await other.importAll(dump);
  assert.deepEqual(await other.exportAll(), dump);
});

test('importAll ignores non-object input', async () => {
  await s.importAll(null);
  await s.importAll('nope');
  assert.deepEqual(await s.keys(), []);
});

test('localStorageAdapter works against a Map-based stub', async () => {
  const m = new Map();
  const ls = {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    key: (i) => [...m.keys()][i] ?? null,
    get length() { return m.size; },
  };
  const st = createStorage(localStorageAdapter(ls));
  await st.set('settings', { alarm: '07:00' });
  assert.deepEqual(await st.get('settings'), { alarm: '07:00' });
  assert.deepEqual(await st.keys(), ['settings']);
  await st.remove('settings');
  assert.deepEqual(await st.keys(), []);
});

test('bridgeAdapter maps to the preload bridge shape', async () => {
  const m = new Map();
  const bridge = {
    storageGet: async (k) => (m.has(k) ? m.get(k) : null),
    storageSet: async (k, v) => { m.set(k, v); },
    storageRemove: async (k) => { m.delete(k); },
    storageKeys: async () => [...m.keys()],
  };
  const st = createStorage(bridgeAdapter(bridge));
  await st.set('main', { lastShownKey: '2026-12-22' });
  assert.deepEqual(await st.get('main'), { lastShownKey: '2026-12-22' });
  assert.deepEqual(await st.keys(), ['main']);
});
