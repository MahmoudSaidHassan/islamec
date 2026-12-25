// User settings: defaults and normalisation. Anything read from storage goes through withDefaults()
// so a missing, partial or corrupted settings object can never break the app.
import { parseAlarm } from './alarm.js';

export const THEMES = ['system', 'light', 'dark'];
export const FONT_SCALE = { min: 0.8, max: 1.6, step: 0.1 };

export const DEFAULT_SETTINGS = {
  alarm: '07:00',
  alarmEnabled: true,
  autoShow: true,
  openAtLogin: true,
  theme: 'system',
  quranFontScale: 1,
  userName: 'محمود',
  cards: [
    { id: 'duas', enabled: true },
    { id: 'quran', enabled: true },
    { id: 'hadith', enabled: true },
  ],
};

/**
 * Merge a stored (possibly partial or invalid) settings object over the defaults.
 * `defaultCards` lists the cards the app knows about (id + default enabled state); pass the registered
 * cards so a card added later keeps its order/enabled setting. Unknown ids are dropped, missing ones appended.
 */
export function withDefaults(partial, defaultCards = DEFAULT_SETTINGS.cards) {
  const src = partial && typeof partial === 'object' && !Array.isArray(partial) ? partial : {};
  const out = {};
  for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
    if (key === 'cards') continue;
    out[key] = src[key] !== undefined ? validate(key, src[key], value) : value;
  }
  out.cards = normaliseCards(src.cards, defaultCards);
  return out;
}

function validate(key, value, fallback) {
  switch (key) {
    case 'alarm':
      try {
        parseAlarm(value);
        return value;
      } catch {
        return fallback;
      }
    case 'alarmEnabled':
    case 'autoShow':
    case 'openAtLogin':
      return Boolean(value);
    case 'theme':
      return THEMES.includes(value) ? value : fallback;
    case 'quranFontScale': {
      const n = Number(value);
      if (!Number.isFinite(n)) return fallback;
      const clamped = Math.min(FONT_SCALE.max, Math.max(FONT_SCALE.min, n));
      return Math.round(clamped * 10) / 10;
    }
    case 'userName': {
      const name = typeof value === 'string' ? value.trim().slice(0, 40) : '';
      return name || fallback;
    }
    default:
      return value;
  }
}

function normaliseCards(list, defaultCards) {
  const known = new Set(defaultCards.map((c) => c.id));
  const out = [];
  if (Array.isArray(list)) {
    for (const entry of list) {
      const id = entry?.id;
      if (!known.has(id) || out.some((c) => c.id === id)) continue;
      out.push({ id, enabled: entry.enabled === undefined ? true : Boolean(entry.enabled) });
    }
  }
  for (const d of defaultCards) {
    if (!out.some((c) => c.id === d.id)) out.push({ id: d.id, enabled: Boolean(d.enabled) });
  }
  return out;
}
