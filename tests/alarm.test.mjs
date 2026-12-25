import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseAlarm, isPastAlarm, decideLaunch, decideTick } from '../app/core/alarm.js';

const TODAY = '2026-12-25';
const at = (h, m = 0) => new Date(2026, 11, 25, h, m);
const base = { alarm: '07:00', alarmEnabled: true, autoShow: true, windowVisible: false, lastShownKey: null, lastAlarmKey: null };

test('parseAlarm parses HH:MM and rejects garbage', () => {
  assert.deepEqual(parseAlarm('07:00'), { h: 7, m: 0 });
  assert.deepEqual(parseAlarm('23:45'), { h: 23, m: 45 });
  for (const bad of ['25:99', '7', '', null, '07:60', 'ab:cd', '24:00']) assert.throws(() => parseAlarm(bad), `accepted ${bad}`);
});

test('isPastAlarm compares local time of day', () => {
  assert.equal(isPastAlarm(at(6, 59), '07:00'), false);
  assert.equal(isPastAlarm(at(7, 0), '07:00'), true);
  assert.equal(isPastAlarm(at(9, 0), '07:00'), true);
});

test('manual launch shows, login launch starts hidden', () => {
  assert.equal(decideLaunch({ launchedAtLogin: false }), 'show');
  assert.equal(decideLaunch({ launchedAtLogin: true }), 'hidden');
});

test('tick before the alarm does nothing', () => {
  assert.equal(decideTick({ ...base, now: at(6, 59) }), 'none');
});

test('tick at the alarm, unseen today, hidden → show+notify', () => {
  assert.equal(decideTick({ ...base, now: at(7, 0) }), 'show+notify');
});

test('device was off at 07:00: first tick at 09:00 after a login launch → show+notify', () => {
  assert.equal(decideTick({ ...base, now: at(9, 0), lastShownKey: '2026-12-24', lastAlarmKey: '2026-12-24' }), 'show+notify');
});

test('already seen today but hidden → notify only', () => {
  assert.equal(decideTick({ ...base, now: at(7, 0), lastShownKey: TODAY }), 'notify');
});

test('window visible → mark (record only, no UI)', () => {
  assert.equal(decideTick({ ...base, now: at(7, 0), windowVisible: true }), 'mark');
});

test('second tick the same day after the alarm fired → none (fires once per day)', () => {
  assert.equal(decideTick({ ...base, now: at(7, 1), lastAlarmKey: TODAY }), 'none');
  assert.equal(decideTick({ ...base, now: at(18, 0), lastAlarmKey: TODAY, lastShownKey: TODAY }), 'none');
});

test('alarm disabled → none', () => {
  assert.equal(decideTick({ ...base, now: at(7, 0), alarmEnabled: false }), 'none');
});

test('autoShow off, unseen → notify only', () => {
  assert.equal(decideTick({ ...base, now: at(7, 0), autoShow: false }), 'notify');
});
