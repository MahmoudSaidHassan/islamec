// Card «أدعية اليوم»: three duas a day from the general chapters of Hisn al-Muslim, date-based.
import { buildDuaPool, duasForDay } from '../../core/select.js';
import { relativeDayLabel } from '../../core/day.js';

let pool = [];

export default {
  id: 'duas',
  title: 'أدعية اليوم',
  defaultEnabled: true,
  styles: new URL('./style.css', import.meta.url),

  async load(ctx) {
    if (pool.length === 0) pool = buildDuaPool(await ctx.data.loadJson('hisn'));
  },

  render(ctx, el, frame) {
    const { ui } = ctx;
    let offset = 0;

    const draw = () => {
      const duas = duasForDay(pool, ctx.day.index + offset);
      el.replaceChildren(
        ui.el(
          'ol',
          { class: 'dua-list' },
          ...duas.map((d) =>
            ui.el(
              'li',
              { class: 'dua' },
              ui.el('p', { class: 'dua-text', text: d.text }),
              ui.el(
                'div',
                { class: 'dua-meta muted' },
                d.chapterTitle,
                d.repeat > 1 ? ui.el('span', { class: 'pill', text: `×${d.repeat}` }) : null,
              ),
            ),
          ),
        ),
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
