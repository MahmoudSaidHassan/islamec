// Settings dialog. Every change is applied live and saved immediately (no save button to forget).
import { withDefaults, THEMES, FONT_SCALE } from './settings.js';

const THEME_LABELS = { system: 'النظام', light: 'فاتح', dark: 'ليلي' };

export function openSettings(ctx, { onChange, onShowUpdate }) {
  const { ui, platform, storage } = ctx;
  const cardsById = new Map(ctx.cards.map((c) => [c.id, c]));
  let settings = structuredClone(ctx.settings);

  document.getElementById('settings-dialog')?.remove();
  const dialog = ui.el('dialog', { id: 'settings-dialog', class: 'settings' });

  const save = async (patch) => {
    settings = withDefaults({ ...settings, ...patch }, settings.cards);
    await storage.set('settings', settings);
    onChange?.(settings);
  };

  const section = (title, ...children) => ui.el('section', { class: 'settings-section' }, ui.el('h3', { text: title }), ...children);
  const row = (label, control, { hidden = false } = {}) => ui.el('label', { class: 'settings-row', hidden }, ui.el('span', { text: label }), control);
  const checkbox = (key, label, { hidden = false } = {}) =>
    row(label, ui.el('input', { type: 'checkbox', checked: settings[key], onChange: (e) => save({ [key]: e.target.checked }) }), { hidden });

  // --- alarm ---
  const alarmRows = [
    row('وقت التنبيه', ui.el('input', { type: 'time', value: settings.alarm, onChange: (e) => { if (e.target.value) save({ alarm: e.target.value }); } })),
    checkbox('alarmEnabled', 'تنبيه صباحي', { hidden: !platform.isElectron }),
    checkbox('autoShow', 'إظهار النافذة تلقائياً في وقت التنبيه', { hidden: !platform.isElectron }),
    checkbox('openAtLogin', 'افتح مع تشغيل الجهاز', { hidden: !platform.isElectron }),
  ];

  // --- appearance ---
  const themeRadios = ui.el(
    'div',
    { class: 'settings-radios' },
    ...THEMES.map((t) =>
      ui.el('label', { class: 'settings-radio' }, ui.el('input', { type: 'radio', name: 'theme', value: t, checked: settings.theme === t, onChange: () => save({ theme: t }) }), THEME_LABELS[t]),
    ),
  );
  const scaleValue = ui.el('span', { class: 'settings-scale-value', text: `${Math.round(settings.quranFontScale * 100)}%` });
  const scale = ui.el('input', {
    type: 'range', min: FONT_SCALE.min, max: FONT_SCALE.max, step: FONT_SCALE.step, value: settings.quranFontScale,
    onInput: (e) => {
      scaleValue.textContent = `${Math.round(Number(e.target.value) * 100)}%`;
      document.documentElement.style.setProperty('--quran-scale', e.target.value);
    },
    onChange: (e) => save({ quranFontScale: Number(e.target.value) }),
  });
  const nameInput = ui.el('input', { type: 'text', value: settings.userName, maxlength: 40, onChange: (e) => save({ userName: e.target.value }) });

  // --- cards ---
  const cardsList = ui.el('ul', { class: 'settings-cards' });
  const drawCards = () => {
    cardsList.replaceChildren(
      ...settings.cards.map((entry, i) => {
        const card = cardsById.get(entry.id);
        const move = (delta) => {
          const next = settings.cards.slice();
          const j = i + delta;
          if (j < 0 || j >= next.length) return;
          [next[i], next[j]] = [next[j], next[i]];
          save({ cards: next }).then(drawCards);
        };
        return ui.el(
          'li',
          {},
          ui.el('label', {}, ui.el('input', { type: 'checkbox', checked: entry.enabled, onChange: (e) => { const next = settings.cards.map((c, k) => (k === i ? { ...c, enabled: e.target.checked } : c)); save({ cards: next }); } }), ' ', card?.title ?? entry.id),
          ui.el('span', { class: 'settings-card-move' }, ui.button('▲', () => move(-1), { kind: 'icon', title: 'أعلى' }), ui.button('▼', () => move(1), { kind: 'icon', title: 'أسفل' })),
        );
      }),
    );
  };
  drawCards();

  // --- backup ---
  const exportBtn = ui.button('تصدير التقدّم', async () => {
    const dump = await storage.exportAll();
    await platform.saveFile(`alwird-backup-${ctx.day.key}.json`, JSON.stringify(dump, null, 2));
    ui.toast('تم تصدير نسخة من بياناتك');
  });
  const importBtn = ui.button('استيراد', async () => {
    const text = await platform.openFile();
    if (!text) return;
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      ui.toast('الملف غير صالح');
      return;
    }
    await storage.importAll(parsed);
    settings = withDefaults(await storage.get('settings'), settings.cards);
    ui.toast('تم الاستيراد');
    onChange?.(settings);
    dialog.close();
  });

  // --- footer ---
  const updateBtn = ui.button('تحقق من التحديثات', async () => {
    updateBtn.disabled = true;
    const info = await platform.checkForUpdate();
    updateBtn.disabled = false;
    if (info) onShowUpdate?.(info);
    else ui.toast('أنت على أحدث نسخة');
  }, { kind: 'ghost' });

  const closeBtn = ui.button('✕', () => dialog.close(), { kind: 'icon', title: 'إغلاق' });
  dialog.append(
    ui.el('div', { class: 'settings-head' }, ui.el('h2', { text: 'الإعدادات' }), closeBtn),
    section('التنبيه الصباحي', ...alarmRows),
    section('المظهر', row('السمة', themeRadios), row('حجم خط المصحف', ui.el('span', { class: 'settings-scale' }, scale, scaleValue)), row('الاسم', nameInput)),
    section('البطاقات', cardsList),
    section('النسخ الاحتياطي', ui.el('div', { class: 'settings-buttons' }, exportBtn, importBtn), ui.el('p', { class: 'muted small', text: 'التقدّم محفوظ على هذا الجهاز فقط؛ صدّره لنقله لجهاز آخر.' })),
    ui.el(
      'footer',
      { class: 'settings-footer muted' },
      ui.el('div', {}, `الإصدار ${platform.version || '—'} `, platform.isElectron ? updateBtn : null),
      ui.el('div', { class: 'small', text: 'المحتوى: موسوعة الأحاديث النبوية · Quran.com · حصن المسلم' }),
    ),
  );
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => dialog.remove());
  document.body.append(dialog);
  dialog.showModal();
  // showModal focuses the first input and scrolls it into view; start at the top instead.
  closeBtn.focus({ preventScroll: true });
  dialog.scrollTop = 0;
  return dialog;
}
