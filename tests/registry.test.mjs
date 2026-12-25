import { test } from 'node:test';
import assert from 'node:assert/strict';
import { orderCards } from '../app/core/registry.js';

const card = (id, defaultEnabled = true) => ({ id, title: id, defaultEnabled, load: async () => {}, render: () => {} });
const cards = [card('duas'), card('quran'), card('hadith'), card('extra'), card('hidden', false)];

test('disabled cards are filtered out and settings order is followed', () => {
  const settings = { cards: [{ id: 'hadith', enabled: true }, { id: 'quran', enabled: false }, { id: 'duas', enabled: true }] };
  assert.deepEqual(orderCards(cards, settings).map((c) => c.id), ['hadith', 'duas', 'extra']);
});

test('cards unknown to settings go last only when defaultEnabled', () => {
  const settings = { cards: [{ id: 'duas', enabled: true }] };
  assert.deepEqual(orderCards(cards, settings).map((c) => c.id), ['duas', 'quran', 'hadith', 'extra']);
});

test('settings entries for cards that do not exist are ignored', () => {
  const settings = { cards: [{ id: 'ghost', enabled: true }, { id: 'quran', enabled: true }] };
  assert.deepEqual(orderCards(cards.slice(0, 3), settings).map((c) => c.id), ['quran', 'duas', 'hadith']);
});
