// Card «ورد المصحف»: the next two pages of the mushaf, progress-based (a missed day waits).
import { initialState, pagesToRead, markDone, setPage, progressPercent, TOTAL_PAGES } from '../../core/quran-progress.js';
import { groupBySurah, showBasmala, verseMarker } from './group.js';

const BASMALA = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ';
let quran = null;

export default {
  id: 'quran',
  title: 'ورد المصحف',
  defaultEnabled: true,
  styles: new URL('./style.css', import.meta.url),

  async load(ctx) {
    if (!quran) quran = await ctx.data.loadJson('quran-pages');
  },

  async render(ctx, el) {
    const { ui } = ctx;
    const store = ctx.storage.scope('quran');
    let state = { ...initialState(), ...(await store.get('state', {})) };
    const save = () => store.set('state', state);
    const chapterName = (id) => quran.chapters[id - 1]?.name ?? '';

    const renderPage = (pageNo) => {
      const page = quran.pages[pageNo - 1];
      const blocks = [];
      for (const group of groupBySurah(page.items)) {
        if (group.startsHere) {
          blocks.push(ui.el('h3', { class: 'surah-name', text: `سورة ${chapterName(group.chapter)}` }));
          if (showBasmala(group.chapter)) blocks.push(ui.el('p', { class: 'basmala', text: BASMALA }));
        }
        blocks.push(
          ui.el(
            'p',
            { class: 'ayat' },
            ...group.items.map((v) => ui.el('span', { class: 'ayah', dataset: { key: v.key } }, `${v.text} `, ui.el('span', { class: 'marker', text: verseMarker(v.verse) }), ' ')),
          ),
        );
      }
      return ui.el('article', { class: 'page', dataset: { page: pageNo } }, ...blocks, ui.el('footer', { class: 'page-no', text: String(pageNo) }));
    };

    const draw = () => {
      const pages = pagesToRead(state);
      const first = quran.pages[pages[0] - 1];
      const pagesLabel = pages.length === 2 ? `صفحة ${pages[0]} و ${pages[1]}` : `صفحة ${pages[0]}`;
      const headline = `${pagesLabel} · الجزء ${first.juz} · سورة ${chapterName(first.items[0].chapter)}`;

      const jumpInput = ui.el('input', { type: 'number', min: 1, max: TOTAL_PAGES, value: pages[0], class: 'jump-input', 'aria-label': 'رقم الصفحة' });
      const jump = () => {
        const next = setPage(state, Number(jumpInput.value));
        if (next === state) {
          jumpInput.classList.add('invalid');
          return;
        }
        jumpInput.classList.remove('invalid');
        state = next;
        save().then(draw);
      };
      jumpInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') jump(); });

      const doneLabel = pages.length === 2 ? '✓ خلّصت الصفحتين' : '✓ خلّصت الصفحة';
      const done = () => {
        state = markDone(state, ctx.day.key);
        save().then(() => {
          const next = pagesToRead(state);
          ui.toast(next.length === 2 ? `تم ✓ الصفحتين الجايين ${next[0]} و ${next[1]}` : `تم ✓ الصفحة الجاية ${next[0]}`);
          draw();
        });
      };

      const progressParts = [`${progressPercent(state)}% من الختمة (${state.page - 1}/${TOTAL_PAGES})`];
      if (state.khatmat > 0) progressParts.push(`الختمة رقم ${state.khatmat + 1}`);

      el.replaceChildren(
        ui.el('p', { class: 'quran-headline', text: headline }),
        ui.el('div', { class: 'pages' }, ...pages.map(renderPage)),
        ui.el(
          'div',
          { class: 'quran-footer' },
          ui.el(
            'div',
            { class: 'quran-footer-main' },
            ui.button(doneLabel, done, { kind: 'primary' }),
            state.lastDoneKey === ctx.day.key ? ui.el('span', { class: 'pill', text: 'قرأت ورد النهارده' }) : null,
          ),
          ui.el('div', { class: 'quran-progress muted', text: progressParts.join(' · ') }),
          ui.el('label', { class: 'quran-jump muted' }, 'الذهاب لصفحة ', jumpInput, ' ', ui.button('اذهب', jump, { kind: 'ghost' })),
        ),
      );
    };
    draw();
  },
};
