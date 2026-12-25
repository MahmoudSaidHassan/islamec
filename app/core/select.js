// Deterministic daily selection: which hadith and which duas belong to a given day index.
// Pure functions — the same inputs give the same output on every device, so no sync is needed
// for "today's hadith" to match between the Mac and the Windows PC.
import { mod } from './day.js';

/** Seed of the one-time hadith shuffle (scripts/make-order.mjs). Never change after the first release. */
export const SEED = 20261222;

/** Hisn al-Muslim chapters used for «أدعية اليوم»: general supplications, not situational adhkar. */
export const DUA_CHAPTERS = [24, 32, 34, 35, 40, 41, 43, 44, 45, 46, 53, 82, 92, 106, 107, 122, 123, 129, 130, 131, 132];

/** Small seeded PRNG (mulberry32). Returns a function producing numbers in [0, 1). */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher–Yates shuffle driven by `rng`; returns a new array, input untouched. */
export function shuffle(array, rng) {
  const out = array.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** The hadith id for a day index, cycling through the committed order (negative indexes wrap). */
export function hadithIdForDay(order, dayIndex) {
  return order[mod(dayIndex, order.length)];
}

/** Flatten the chosen Hisn chapters (in DUA_CHAPTERS order) into one pool of duas. */
export function buildDuaPool(hisn) {
  const byId = new Map(hisn.map((c) => [c.id, c]));
  const pool = [];
  for (const chapterId of DUA_CHAPTERS) {
    const chapter = byId.get(chapterId);
    if (!chapter) continue;
    for (const item of chapter.items) {
      pool.push({ chapterId, chapterTitle: chapter.title, id: item.id, text: item.text, repeat: item.repeat });
    }
  }
  return pool;
}

/** `count` consecutive duas for a day index, wrapping around the pool. */
export function duasForDay(pool, dayIndex, count = 3) {
  if (pool.length === 0) return [];
  const start = mod(dayIndex * count, pool.length);
  return Array.from({ length: Math.min(count, pool.length) }, (_, i) => pool[mod(start + i, pool.length)]);
}
