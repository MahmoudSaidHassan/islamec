import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (name) => JSON.parse(readFileSync(new URL(`../app/data/${name}.json`, import.meta.url), 'utf8'));

test('quran: 604 pages, 6236 verses, 114 chapters', () => {
  const q = read('quran-pages');
  assert.equal(q.pages.length, 604);
  assert.equal(q.pages.reduce((n, p) => n + p.items.length, 0), 6236);
  assert.equal(q.chapters.length, 114);
  assert.equal(q.chapters[1].name, 'البقرة');
});

test('quran: page 1 starts with 1:1 and page 604 ends with 114:6', () => {
  const q = read('quran-pages');
  assert.equal(q.pages[0].page, 1);
  assert.equal(q.pages[0].items[0].key, '1:1');
  const last = q.pages[603];
  assert.equal(last.page, 604);
  assert.equal(last.items.at(-1).key, '114:6');
  assert.deepEqual(Object.keys(last.items[0]).sort(), ['chapter', 'key', 'text', 'verse']);
});

test('quran: every page has juz 1..30, non-empty items, pages numbered in order', () => {
  const q = read('quran-pages');
  q.pages.forEach((p, i) => {
    assert.equal(p.page, i + 1);
    assert.ok(p.juz >= 1 && p.juz <= 30, `page ${p.page} juz ${p.juz}`);
    assert.ok(p.items.length > 0, `page ${p.page} empty`);
    for (const it of p.items) assert.ok(it.text.length > 0, `empty text at ${it.key}`);
  });
});

test('hadith: ids unique, sorted ascending, >= 3500 entries', () => {
  const h = read('hadith');
  assert.ok(h.length >= 3500, `only ${h.length}`);
  const ids = h.map((x) => x.id);
  assert.equal(new Set(ids).size, ids.length);
  for (let i = 1; i < ids.length; i++) assert.ok(ids[i] > ids[i - 1], `not sorted at ${i}`);
  assert.equal(typeof ids[0], 'number');
});

test('hadith: every entry has non-empty hadeeth and explanation and array hints', () => {
  const h = read('hadith');
  for (const x of h) {
    assert.ok(x.hadeeth && x.hadeeth.trim().length > 0, `empty hadeeth ${x.id}`);
    assert.ok(x.explanation && x.explanation.trim().length > 0, `empty explanation ${x.id}`);
    assert.ok(Array.isArray(x.hints), `hints not array ${x.id}`);
    assert.ok(Array.isArray(x.words_meanings), `words_meanings not array ${x.id}`);
  }
});

test('hisn: 132 chapters, each with >=1 item with text and integer repeat >= 1', () => {
  const hs = read('hisn');
  assert.equal(hs.length, 132);
  for (const c of hs) {
    assert.equal(typeof c.id, 'number');
    assert.ok(c.title.length > 0);
    assert.ok(c.items.length >= 1, `chapter ${c.id} has no items`);
    for (const it of c.items) {
      assert.ok(it.text.trim().length > 0, `empty dua ${c.id}/${it.id}`);
      assert.ok(Number.isInteger(it.repeat) && it.repeat >= 1, `bad repeat ${c.id}/${it.id}: ${it.repeat}`);
    }
  }
  assert.equal(hs.find((c) => c.id === 27).title, 'أذكار الصباح والمساء');
});
