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

test('duplicate card ids keep the first entry', () => {
  const s = withDefaults({ cards: [{ id: 'quran', enabled: false }, { id: 'quran', enabled: true }] });
  assert.deepEqual(s.cards.filter((c) => c.id === 'quran'), [{ id: 'quran', enabled: false }]);
});

test('invalid quranFontScale falls back to 1 and valid values are clamped to 0.8–1.6', () => {
  assert.equal(withDefaults({ quranFontScale: 'big' }).quranFontScale, 1);
  assert.equal(withDefaults({ quranFontScale: NaN }).quranFontScale, 1);
  assert.equal(withDefaults({ quranFontScale: 1.3 }).quranFontScale, 1.3);
  assert.equal(withDefaults({ quranFontScale: 5 }).quranFontScale, 1.6);
  assert.equal(withDefaults({ quranFontScale: 0.1 }).quranFontScale, 0.8);
});

test('invalid alarm reverts to 07:00', () => {
  assert.equal(withDefaults({ alarm: '25:99' }).alarm, '07:00');
  assert.equal(withDefaults({ alarm: 7 }).alarm, '07:00');
  assert.equal(withDefaults({ alarm: '06:30' }).alarm, '06:30');
});

test('theme and booleans are coerced to valid values', () => {
  assert.equal(withDefaults({ theme: 'purple' }).theme, 'system');
  assert.equal(withDefaults({ theme: 'dark' }).theme, 'dark');
  assert.equal(withDefaults({ alarmEnabled: 0 }).alarmEnabled, false);
  assert.equal(withDefaults({ userName: '' }).userName, 'محمود');
  assert.equal(withDefaults({ userName: 42 }).userName, 'محمود');
});
