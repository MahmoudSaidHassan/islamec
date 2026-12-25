import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TOTAL_PAGES, initialState, pagesToRead, markDone, setPage, progressPercent } from '../app/core/quran-progress.js';

test('TOTAL_PAGES is 604', () => assert.equal(TOTAL_PAGES, 604));

test('fresh state reads pages 1 and 2', () => {
  const s = initialState();
  assert.deepEqual(s, { page: 1, khatmat: 0, lastDoneKey: null });
  assert.deepEqual(pagesToRead(s), [1, 2]);
});

test('markDone advances two pages and records the day, without mutating the input', () => {
  const s = initialState();
  const next = markDone(s, '2026-12-22');
  assert.deepEqual(pagesToRead(next), [3, 4]);
  assert.equal(next.lastDoneKey, '2026-12-22');
  assert.deepEqual(s, initialState());
});

test('finishing 603-604 starts a new khatma at page 1', () => {
  const s = setPage(initialState(), 603);
  assert.deepEqual(pagesToRead(s), [603, 604]);
  const next = markDone(s, '2027-10-01');
  assert.equal(next.page, 1);
  assert.equal(next.khatmat, 1);
});

test('page 604 alone shows a single page and completes the khatma', () => {
  const s = setPage(initialState(), 604);
  assert.deepEqual(pagesToRead(s), [604]);
  assert.deepEqual(markDone(s, 'x'), { page: 1, khatmat: 1, lastDoneKey: 'x' });
});

test('setPage rejects out-of-range and non-integer values, returning the same state', () => {
  const s = initialState();
  for (const bad of [0, 605, '7', NaN, 1.5, null, undefined, -3, Infinity]) {
    assert.equal(setPage(s, bad), s, `accepted ${String(bad)}`);
  }
  assert.equal(setPage(s, 7).page, 7);
  assert.equal(setPage(s, 1).page, 1);
  assert.equal(setPage(s, 604).page, 604);
});

test('progressPercent counts pages already read', () => {
  assert.equal(progressPercent(initialState()), 0);
  assert.equal(progressPercent(setPage(initialState(), 25)), 4);
  assert.equal(progressPercent(setPage(initialState(), 604)), 100);
});

test('sanitizeState repairs anything a backup or a corrupt file can throw at it (Review Focus 2)', async () => {
  const { sanitizeState } = await import('../app/core/quran-progress.js');
  assert.deepEqual(sanitizeState(undefined), { page: 1, khatmat: 0, lastDoneKey: null });
  assert.deepEqual(sanitizeState(null), { page: 1, khatmat: 0, lastDoneKey: null });
  assert.deepEqual(sanitizeState('garbage'), { page: 1, khatmat: 0, lastDoneKey: null });
  assert.deepEqual(sanitizeState({ page: '7', khatmat: '2', lastDoneKey: 5 }), { page: 1, khatmat: 0, lastDoneKey: null });
  for (const bad of [0, 605, 9999, -3, 1.5, NaN]) assert.equal(sanitizeState({ page: bad }).page, 1, `page ${bad}`);
  assert.deepEqual(sanitizeState({ page: 604, khatmat: 3, lastDoneKey: '2026-12-25' }), { page: 604, khatmat: 3, lastDoneKey: '2026-12-25' });
  assert.equal(sanitizeState({ page: 42, khatmat: -1 }).khatmat, 0);
  assert.deepEqual(pagesToRead(sanitizeState({ page: '7' })), [1, 2]);
});
