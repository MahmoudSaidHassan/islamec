// Day arithmetic and date strings. Pure, no DOM — shared by the renderer, Electron main and tests.

/** Day 0 of the app. Never change after the first release (hadith/dua rotation depends on it). */
export const EPOCH = '2026-12-22';

const MS_PER_DAY = 86_400_000;

function parseYmd(ymd) {
  const [y, m, d] = ymd.split('-').map(Number);
  return { y, m: m - 1, d };
}

/** UTC timestamp of the *local* calendar date, so DST shifts cannot move the day boundary. */
function utcOfLocalDate(date) {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
}

/** Whole calendar days between `epoch` and `date` in the local zone (negative before the epoch). */
export function dayIndex(date, epoch = EPOCH) {
  const e = parseYmd(epoch);
  return Math.round((utcOfLocalDate(date) - Date.UTC(e.y, e.m, e.d)) / MS_PER_DAY);
}

/** Local midnight of the day `index` days after the epoch. */
export function dateForIndex(index, epoch = EPOCH) {
  const e = parseYmd(epoch);
  return new Date(e.y, e.m, e.d + index);
}

/** `YYYY-MM-DD` of the local calendar date. */
export function dayKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Positive modulo: always in 0..n-1. */
export function mod(i, n) {
  return ((i % n) + n) % n;
}

const hijriFormatter = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn', {
  weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
});
const gregorianFormatter = new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
  day: 'numeric', month: 'long', year: 'numeric',
});

/** e.g. «الثلاثاء، 2 رجب 1448 هـ» — Umm al-Qura calendar, Latin digits. */
export function hijriString(date) {
  const s = hijriFormatter.format(date).trim();
  return s.endsWith('هـ') ? s : `${s} هـ`;
}

/** e.g. «22 ديسمبر 2026» — Latin digits. */
export function gregorianString(date) {
  return gregorianFormatter.format(date).trim();
}

/** Morning greeting before noon, evening greeting after. */
export function greeting(date, name) {
  return date.getHours() < 12 ? `صباح الخير يا ${name}` : `مساء الخير يا ${name}`;
}

/** Human label for a day offset relative to today: «اليوم», «أمس», «منذ 5 أيام», «غداً», «بعد 12 يوماً». */
export function relativeDayLabel(offset) {
  if (offset === 0) return 'اليوم';
  if (offset === -1) return 'أمس';
  if (offset === 1) return 'غداً';
  if (offset === -2) return 'منذ يومين';
  if (offset === 2) return 'بعد يومين';
  const n = Math.abs(offset);
  const unit = n >= 3 && n <= 10 ? 'أيام' : 'يوماً';
  return offset < 0 ? `منذ ${n} ${unit}` : `بعد ${n} ${unit}`;
}
