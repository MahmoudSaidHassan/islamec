// Card registry. A card is a plain object:
//   { id, title, defaultEnabled, styles?, load(ctx), render(ctx, el), settings?(ctx) }
// Adding a feature = a new folder under app/cards/ + one import line in app/cards/index.js.

const registered = [];

export function registerCards(cards) {
  for (const card of cards) {
    if (!registered.some((c) => c.id === card.id)) registered.push(card);
  }
  return registered;
}

export function getCards() {
  return registered.slice();
}

/** Enabled cards in the order the settings say; cards the settings don't know go last if enabled by default. */
export function orderCards(cards, settings) {
  const out = [];
  const seen = new Set();
  for (const entry of settings?.cards ?? []) {
    const card = cards.find((c) => c.id === entry.id);
    if (!card) continue;
    seen.add(card.id);
    if (entry.enabled) out.push(card);
  }
  for (const card of cards) {
    if (!seen.has(card.id) && card.defaultEnabled) out.push(card);
  }
  return out;
}
