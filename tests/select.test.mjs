import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SEED, mulberry32, shuffle, hadithIdForDay, DUA_CHAPTERS, buildDuaPool, duasForDay } from '../app/core/select.js';

const read = (name) => JSON.parse(readFileSync(new URL(`../app/data/${name}.json`, import.meta.url), 'utf8'));

test('seed constant is 20261222', () => assert.equal(SEED, 20261222));

test('mulberry32 is deterministic and in [0,1)', () => {
  const a = mulberry32(1), b = mulberry32(1);
  const x = a();
  assert.equal(x, b());
  assert.ok(x >= 0 && x < 1);
  assert.notEqual(a(), x);
});

test('shuffle is a permutation and pure', () => {
  const input = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  const out = shuffle(input, mulberry32(SEED));
  assert.deepEqual(input, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.deepEqual([...out].sort((a, b) => a - b), input);
  assert.notDeepEqual(out, input);
  assert.deepEqual(shuffle(input, mulberry32(SEED)), out);
});

test('hadithIdForDay wraps and handles negatives', () => {
  const o = [10, 20, 30];
  assert.equal(hadithIdForDay(o, 0), 10);
  assert.equal(hadithIdForDay(o, 3), 10);
  assert.equal(hadithIdForDay(o, -1), 30);
  assert.equal(hadithIdForDay(o, -4), 30);
});

test('DUA_CHAPTERS is the agreed list of 21 general chapters', () => {
  assert.deepEqual(DUA_CHAPTERS, [24, 32, 34, 35, 40, 41, 43, 44, 45, 46, 53, 82, 92, 106, 107, 122, 123, 129, 130, 131, 132]);
});

test('buildDuaPool skips missing chapters and keeps DUA_CHAPTERS order', () => {
  const hisn = [
    { id: 32, title: 'قنوت', items: [{ id: 1, text: 'أ', repeat: 1 }] },
    { id: 24, title: 'تشهد', items: [{ id: 2, text: 'ب', repeat: 3 }, { id: 3, text: 'ج', repeat: 1 }] },
    { id: 6, title: 'خلاء', items: [{ id: 4, text: 'د', repeat: 1 }] },
  ];
  const pool = buildDuaPool(hisn);
  assert.deepEqual(pool, [
    { chapterId: 24, chapterTitle: 'تشهد', id: 2, text: 'ب', repeat: 3 },
    { chapterId: 24, chapterTitle: 'تشهد', id: 3, text: 'ج', repeat: 1 },
    { chapterId: 32, chapterTitle: 'قنوت', id: 1, text: 'أ', repeat: 1 },
  ]);
});

test('duasForDay returns 3 consecutive items, deterministic per day, wraps around', () => {
  const pool = Array.from({ length: 7 }, (_, i) => ({ id: i }));
  assert.deepEqual(duasForDay(pool, 0).map((d) => d.id), [0, 1, 2]);
  assert.deepEqual(duasForDay(pool, 1).map((d) => d.id), [3, 4, 5]);
  assert.deepEqual(duasForDay(pool, 2).map((d) => d.id), [6, 0, 1]);
  assert.deepEqual(duasForDay(pool, -1).map((d) => d.id), [4, 5, 6]);
  assert.deepEqual(duasForDay(pool, 0), duasForDay(pool, 0));
});

test('real pool: every chapter in DUA_CHAPTERS exists and the pool is non-trivial', () => {
  const hisn = read('hisn');
  for (const id of DUA_CHAPTERS) assert.ok(hisn.some((c) => c.id === id), `chapter ${id} missing`);
  const pool = buildDuaPool(hisn);
  assert.ok(pool.length >= 40, `pool only ${pool.length}`);
  assert.equal(new Set(pool.map((d) => d.id)).size, pool.length);
});

test('committed order is a permutation of hadith ids', () => {
  const order = read('hadith-order');
  const ids = read('hadith').map((h) => h.id);
  assert.equal(order.length, ids.length);
  assert.deepEqual([...order].sort((a, b) => a - b), ids);
  assert.notDeepEqual(order.slice(0, 20), ids.slice(0, 20));
});
