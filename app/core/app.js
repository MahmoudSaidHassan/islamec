// Boot sequence of the web app: settings → context → header → cards.
import { dayIndex, dayKey, hijriString, gregorianString, greeting } from './day.js';
import { createStorage } from './storage.js';
import { platform } from './platform.js';
import { withDefaults } from './settings.js';
import { registerCards, getCards, orderCards } from './registry.js';
import { loadJson } from './data.js';
import * as ui from './ui.js';
import { cards as allCards } from '../cards/index.js';

export async function boot() {
  registerCards(allCards);
  const storage = createStorage(platform.storageAdapter());
  const root = document.getElementById('app');

  async function render() {
    const registered = getCards();
    const defaultCards = registered.length
      ? registered.map((c) => ({ id: c.id, enabled: c.defaultEnabled }))
      : undefined;
    const settings = withDefaults(await storage.get('settings'), defaultCards);
    applyTheme(settings);

    const now = new Date();
    const ctx = {
      day: { index: dayIndex(now), key: dayKey(now), date: now, hijri: hijriString(now), gregorian: gregorianString(now) },
      settings,
      storage,
      data: { loadJson },
      ui,
      platform,
      rerender: render,
    };

    const main = ui.el('main', { id: 'cards' });
    root.replaceChildren(header(ctx), main);

    for (const card of orderCards(registered, settings)) {
      if (card.styles) ui.ensureStylesheet(card.styles);
      const frame = ui.card({ id: card.id, title: card.title });
      main.append(frame.root);
      try {
        await card.load?.(ctx);
        await card.render(ctx, frame.body, frame);
      } catch (err) {
        frame.body.append(ui.el('p', { class: 'error', text: 'تعذّر عرض هذه البطاقة.' }));
        console.error(`card ${card.id} failed`, err);
      }
    }
  }

  await render();
}

function applyTheme(settings) {
  const html = document.documentElement;
  if (settings.theme === 'system') html.removeAttribute('data-theme');
  else html.dataset.theme = settings.theme;
  html.style.setProperty('--quran-scale', String(settings.quranFontScale));
}

function header(ctx) {
  return ui.el(
    'div',
    {},
    ui.el(
      'header',
      { class: 'header' },
      ui.el('div', { class: 'dates' }, ui.el('div', { class: 'hijri', text: ctx.day.hijri }), ui.el('div', { class: 'gregorian', text: ctx.day.gregorian })),
      ui.el('div', { class: 'header-actions', id: 'header-actions' }),
    ),
    ui.el('h1', { class: 'greeting', text: greeting(ctx.day.date, ctx.settings.userName) }),
  );
}

boot().catch((err) => {
  console.error('boot failed', err);
  document.getElementById('app').textContent = 'حدث خطأ أثناء تشغيل البرنامج.';
});
