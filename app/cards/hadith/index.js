// Card «حديث اليوم»: one hadith per calendar day from the Prophetic Hadith Encyclopedia, with its explanation.
import { hadithIdForDay } from '../../core/select.js';
import { relativeDayLabel } from '../../core/day.js';

let byId = null;
let order = null;

export default {
  id: 'hadith',
  title: 'حديث اليوم',
  defaultEnabled: true,
  styles: new URL('./style.css', import.meta.url),

  async load(ctx) {
    if (!byId) {
      const [list, ord] = await Promise.all([ctx.data.loadJson('hadith'), ctx.data.loadJson('hadith-order')]);
      byId = new Map(list.map((h) => [h.id, h]));
      order = ord;
    }
  },

  render(ctx, el, frame) {
    const { ui } = ctx;
    let offset = 0;

    const explanationBlock = (h) => {
      const parts = [ui.el('h4', { text: 'الشرح' }), ui.el('p', { class: 'hadith-explanation', text: h.explanation })];
      if (h.hints.length) {
        parts.push(ui.el('h4', { text: 'الفوائد' }), ui.el('ul', { class: 'hadith-hints' }, ...h.hints.map((t) => ui.el('li', { text: t }))));
      }
      if (h.words_meanings.length) {
        parts.push(
          ui.el('h4', { text: 'معاني الكلمات' }),
          ui.el('dl', { class: 'hadith-words' }, ...h.words_meanings.flatMap((w) => [ui.el('dt', { text: w.word }), ui.el('dd', { text: w.meaning })])),
        );
      }
      if (h.reference) {
        parts.push(ui.el('h4', { text: 'المصدر' }), ui.el('div', { class: 'hadith-reference muted' }, ...h.reference.split('\n').filter(Boolean).map((line) => ui.el('div', { text: line }))));
      }
      return ui.el('div', {}, ...parts);
    };

    const draw = () => {
      const id = hadithIdForDay(order, ctx.day.index + offset);
      const h = byId.get(id);
      el.replaceChildren(
        h
          ? ui.el(
              'div',
              {},
              ui.el('p', { class: 'hadith-text', text: h.hadeeth }),
              ui.el('p', { class: 'hadith-meta muted', text: [h.attribution, h.grade].filter(Boolean).join(' · ') }),
              ui.collapsible('الشرح والفوائد', explanationBlock(h)),
            )
          : ui.el('p', { class: 'error', text: 'لم يُعثر على حديث هذا اليوم.' }),
      );
      frame.actions.replaceChildren(
        ...ui.dayNav(offset, offset === 0 ? '' : relativeDayLabel(offset), (next) => {
          offset = next;
          draw();
        }),
      );
    };
    draw();
  },
};
