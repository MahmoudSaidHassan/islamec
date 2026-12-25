import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SETTINGS, withDefaults } from '../app/core/settings.js';

test('DEFAULT_SETTINGS match the spec', () => {
  assert.deepEqual(DEFAULT_SETTINGS, {
    alarm: '07:00', alarmEnabled: true, autoShow: true, openAtLogin: true,
    theme: 'system', quranFontScale: 1, userName: 'محمود',
    cards: [{ id: 'duas', enabled: true }, { id: 'quran', enabled: true }, { id: 'hadith', enabled: true }],
  });
});

test('garbage input yields the defaults', () => {
  for (const bad of [undefined, null, 'x', 42, [], '{}']) assert.deepEqual(withDefaults(bad), DEFAULT_SETTINGS);
});

test('withDefaults does not return the shared default object', () => {
  const s = withDefaults({});
  assert.notEqual(s, DEFAULT_SETTINGS);
  assert.notEqual(s.cards, DEFAULT_SETTINGS.cards);
});

test('partial overrides are kept, the rest filled in', () => {
  const s = withDefaults({ alarm: '06:30', theme: 'dark' });
  assert.equal(s.alarm, '06:30');
  assert.equal(s.theme, 'dark');
  assert.equal(s.alarmEnabled, true);
  assert.equal(s.userName, 'محمود');
});

test('unknown card ids are dropped and missing cards appended in default order', () => {
  const s = withDefaults({ cards: [{ id: 'hadith', enabled: false }, { id: 'weather', enabled: true }] });
  assert.deepEqual(s.cards, [
    { id: 'hadith', enabled: false },
    { id: 'duas', enabled: true },
    { id: 'quran', enabled: true },
  ]);
});

test('card entries are normalised to {id, enabled:boolean}', () => {
  const s = withDefaults({ cards: [{ id: 'quran' }, { id: 'duas', enabled: 0 }] });
  assert.deepEqual(s.cards[0], { id: 'quran', enabled: true });
  assert.deepEqual(s.cards[1], { id: 'duas', enabled: false });
});
