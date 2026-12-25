// Detects the calendar day changing while the app stays open (tray apps live for weeks),
// so the renderer can redraw today's wird instead of yesterday's.
import { dayKey } from './day.js';

export function createDayWatcher({ getKey, onRollover, now = () => new Date(), intervalMs = 60_000 }) {
  let timer = null;
  const check = () => {
    const key = dayKey(now());
    if (key !== getKey()) onRollover(key);
  };
  return {
    check,
    start() {
      if (timer === null) timer = setInterval(check, intervalMs);
    },
    stop() {
      if (timer !== null) clearInterval(timer);
      timer = null;
    },
  };
}
