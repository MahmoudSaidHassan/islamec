import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { groupBySurah, showBasmala, toArabicIndic, verseMarker } from '../app/cards/quran/group.js';

const quran = JSON.parse(readFileSync(new URL('../app/data/quran-pages.json', import.meta.url), 'utf8'));
const page = (n) => quran.pages[n - 1].items;

test('page 1 is one group that starts there; no basmala line for Al-Fatiha', () => {
  const groups = groupBySurah(page(1));
  assert.equal(groups.length, 1);
  assert.equal(groups[0].chapter, 1);
  assert.equal(groups[0].startsHere, true);
  assert.equal(groups[0].items.length, 7);
  assert.equal(showBasmala(1), false);
});

test('page 604 holds three surahs, each starting on the page', () => {
  const groups = groupBySurah(page(604));
  assert.deepEqual(groups.map((g) => g.chapter), [112, 113, 114]);
  assert.ok(groups.every((g) => g.startsHere));
  assert.ok(showBasmala(112));
});

test('a page in the middle of a surah is one group that does not start there', () => {
  const groups = groupBySurah(page(3));
  assert.equal(groups.length, 1);
  assert.equal(groups[0].chapter, 2);
  assert.equal(groups[0].startsHere, false);
});

test('the page where At-Tawba starts: surah 9 starts there but gets no basmala', () => {
  const start = quran.pages.find((p) => p.items.some((i) => i.key === '9:1'));
  const groups = groupBySurah(start.items);
  assert.deepEqual(groups.map((g) => g.chapter), [9], 'At-Tawba opens the page');
  assert.equal(groups[0].startsHere, true);
  assert.equal(showBasmala(9), false);
});

test('verse markers use Arabic-Indic digits inside ornate parentheses', () => {
  assert.equal(toArabicIndic(255), '٢٥٥');
  assert.equal(toArabicIndic(0), '٠');
  assert.equal(verseMarker(255), '﴿٢٥٥﴾');
  assert.equal(verseMarker(1), '﴿١﴾');
});
