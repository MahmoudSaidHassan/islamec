// Pure decisions for the morning alarm: when the window shows itself and when a notification fires.
// Rule: «the wird comes to you once a day». The Electron main process applies the results.
import { dayKey } from './day.js';

/** 'HH:MM' → { h, m }; throws on anything else. */
export function parseAlarm(alarm) {
  const match = /^(\d{2}):(\d{2})$/.exec(typeof alarm === 'string' ? alarm : '');
  if (!match) throw new Error(`invalid alarm time: ${alarm}`);
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h > 23 || m > 59) throw new Error(`invalid alarm time: ${alarm}`);
  return { h, m };
}

/** True once the local time of day has reached the alarm time. */
export function isPastAlarm(now, alarm) {
  const { h, m } = parseAlarm(alarm);
  return now.getHours() * 60 + now.getMinutes() >= h * 60 + m;
}

/** A manual launch shows the window; a login launch starts in the tray (the first tick decides the rest). */
export function decideLaunch({ launchedAtLogin }) {
  return launchedAtLogin ? 'hidden' : 'show';
}

/**
 * Periodic check. Returns what to do now:
 *  'none'        – nothing (before the alarm, disabled, or already fired today)
 *  'mark'        – alarm time reached while the window is already visible: just record it
 *  'show+notify' – show the window and notify (not yet seen today, autoShow on)
 *  'notify'      – notification only (seen today already, or autoShow off)
 * Any result other than 'none' means the caller must store lastAlarmKey = today.
 */
export function decideTick({ now, alarm, alarmEnabled, autoShow, windowVisible, lastShownKey, lastAlarmKey }) {
  const today = dayKey(now);
  if (!alarmEnabled || !isPastAlarm(now, alarm) || lastAlarmKey === today) return 'none';
  if (windowVisible) return 'mark';
  if (autoShow && lastShownKey !== today) return 'show+notify';
  return 'notify';
}
