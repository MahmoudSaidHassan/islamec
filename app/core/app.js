// Boot sequence of the web app: settings → context → header → cards.
import { dayIndex, dayKey, hijriString, gregorianString, greeting } from './day.js';
import { createStorage } from './storage.js';
import { platform } from './platform.js';
import { withDefaults } from './settings.js';
import { registerCards, getCards, orderCards } from './registry.js';
import { loadJson } from './data.js';
import * as ui from './ui.js';
import { cards as allCards } from '../cards/index.js';
import { openSettings } from './settings-panel.js';
import { createDayWatcher } from './day-watch.js';

export async function boot() {
  registerCards(allCards);
  if (!platform.isElectron) {
    // In the browser/PWA the version comes from the stamped version.json.
    try {
      const res = await fetch(new URL('./version.json', document.baseURI));
      platform.version = res.ok ? (await res.json()).version ?? '' : '';
    } catch {
      /* keep empty */
    }
  }
  const storage = createStorage(platform.storageAdapter());
  const root = document.getElementById('app');
  const banner = ui.el('div', { id: 'banner' });
  let currentCtx = null;

  const showUpdateBanner = ({ version, url }) => {
    banner.replaceChildren(
      ui.el('div', { class: 'update-banner' }, ui.el('span', { text: `فيه نسخة جديدة ${version}` }), ui.button('تحميل', () => platform.openExternal(url), { kind: 'primary' })),
    );
  };
  platform.onUpdateAvailable(showUpdateBanner);
  platform.onOpenSettings(() => currentCtx && openSettingsFor(currentCtx));

  const openSettingsFor = (ctx) => openSettings(ctx, { onChange: () => render(), onShowUpdate: showUpdateBanner });

  // A tray app stays open for weeks: redraw when the calendar day changes, when the window
  // comes back (Electron) or the tab becomes visible again (PWA), and once a minute as a fallback.
  const dayWatcher = createDayWatcher({ getKey: () => currentCtx?.day.key, onRollover: () => render() });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') dayWatcher.check(); });
  platform.onShow(() => dayWatcher.check());
  dayWatcher.start();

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
      cards: registered,
      storage,
      data: { loadJson },
      ui,
      platform,
      rerender: render,
    };
    currentCtx = ctx;

    const main = ui.el('main', { id: 'cards' });
    root.replaceChildren(banner, header(ctx, { onSettings: () => openSettingsFor(ctx), onToggleTheme: () => toggleTheme(ctx) }), main);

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

async function toggleTheme(ctx) {
  const dark = document.documentElement.dataset.theme === 'dark'
    || (!document.documentElement.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches);
  await ctx.storage.set('settings', withDefaults({ ...ctx.settings, theme: dark ? 'light' : 'dark' }, ctx.settings.cards));
  ctx.rerender();
}

function applyTheme(settings) {
  const html = document.documentElement;
  if (settings.theme === 'system') html.removeAttribute('data-theme');
  else html.dataset.theme = settings.theme;
  html.style.setProperty('--quran-scale', String(settings.quranFontScale));
}

function header(ctx, { onSettings, onToggleTheme }) {
  return ui.el(
    'div',
    {},
    ui.el(
      'header',
      { class: 'header' },
      ui.el('div', { class: 'dates' }, ui.el('div', { class: 'hijri', text: ctx.day.hijri }), ui.el('div', { class: 'gregorian', text: ctx.day.gregorian })),
      ui.el(
        'div',
        { class: 'header-actions', id: 'header-actions' },
        ui.button('◐', onToggleTheme, { kind: 'icon', title: 'الوضع الليلي/الفاتح' }),
        ui.button('⚙', onSettings, { kind: 'icon', title: 'الإعدادات' }),
      ),
    ),
    ui.el('h1', { class: 'greeting', text: greeting(ctx.day.date, ctx.settings.userName) }),
  );
}

boot().catch((err) => {
  console.error('boot failed', err);
  document.getElementById('app').textContent = 'حدث خطأ أثناء تشغيل البرنامج.';
});
