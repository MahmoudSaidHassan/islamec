import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dayIndex, dayKey, dateForIndex, mod, hijriString, gregorianString, greeting, EPOCH } from '../app/core/day.js';

test('epoch constant is 2026-12-22', () => assert.equal(EPOCH, '2026-12-22'));
test('epoch is day 0', () => assert.equal(dayIndex(new Date(2026, 11, 22, 9)), 0));
test('next day is 1 regardless of hour', () => assert.equal(dayIndex(new Date(2026, 11, 23, 23, 59)), 1));
test('day before epoch is -1', () => assert.equal(dayIndex(new Date(2026, 11, 21, 0, 0)), -1));
test('DST change does not shift the index', () => assert.equal(dayIndex(new Date(2027, 2, 29)) - dayIndex(new Date(2027, 2, 27)), 2));
test('dateForIndex round-trips', () => assert.equal(dayIndex(dateForIndex(100)), 100));
test('dateForIndex is local midnight', () => { const d = dateForIndex(3); assert.equal(d.getHours(), 0); assert.equal(d.getMinutes(), 0); });
test('dayKey is local YYYY-MM-DD', () => assert.equal(dayKey(new Date(2026, 0, 5, 23, 30)), '2026-01-05'));
test('mod is positive', () => { assert.equal(mod(-1, 7), 6); assert.equal(mod(7, 7), 0); assert.equal(mod(-8, 7), 6); });
test('hijri string has the هـ marker and latin digits', () => {
  const s = hijriString(new Date(2026, 11, 22));
  assert.match(s, /هـ$/);
  assert.match(s, /\d/);
  assert.doesNotMatch(s, /[٠-٩]/);
});
test('gregorian string uses latin digits and arabic month', () => {
  const s = gregorianString(new Date(2026, 11, 22));
  assert.match(s, /^22 ديسمبر 2026$/);
});
test('greeting switches at noon', () => {
  assert.equal(greeting(new Date(2026, 0, 1, 8), 'محمود'), 'صباح الخير يا محمود');
  assert.equal(greeting(new Date(2026, 0, 1, 14), 'محمود'), 'مساء الخير يا محمود');
});

test('relativeDayLabel describes the offset in Arabic', async () => {
  const { relativeDayLabel } = await import('../app/core/day.js');
  assert.equal(relativeDayLabel(0), 'اليوم');
  assert.equal(relativeDayLabel(-1), 'أمس');
  assert.equal(relativeDayLabel(-2), 'منذ يومين');
  assert.equal(relativeDayLabel(-5), 'منذ 5 أيام');
  assert.equal(relativeDayLabel(1), 'غداً');
  assert.equal(relativeDayLabel(2), 'بعد يومين');
  assert.equal(relativeDayLabel(12), 'بعد 12 يوماً');
});
