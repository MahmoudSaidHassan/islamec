// User settings: defaults and normalisation. Anything read from storage goes through withDefaults()
// so a missing, partial or corrupted settings object can never break the app.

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
    out[key] = src[key] !== undefined ? src[key] : value;
  }
  out.cards = normaliseCards(src.cards, defaultCards);
  return out;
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
