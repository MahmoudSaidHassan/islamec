// Builds app/data/*.json from the three public sources. Run once (or whenever content should be refreshed):
//   node scripts/fetch-data.mjs all      (or: quran | hadith | hisn)
// Everything is cached under .cache/, so an interrupted run resumes where it stopped.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getJson, mapLimit } from './lib/http.mjs';

const ROOT = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '..');
const OUT = path.join(ROOT, 'app', 'data');
const CACHE = path.join(ROOT, '.cache');
const opts = { cacheDir: CACHE };

const QURAN = 'https://api.quran.com/api/v4';
const HADITH = 'https://hadeethenc.com/api/v1';
const HISN = 'https://www.hisnmuslim.com/api/ar';
const TOTAL_PAGES = 604;

async function write(name, data) {
  await fs.mkdir(OUT, { recursive: true });
  const file = path.join(OUT, `${name}.json`);
  await fs.writeFile(file, JSON.stringify(data));
  const { size } = await fs.stat(file);
  console.log(`wrote ${path.relative(ROOT, file)} (${(size / 1024 / 1024).toFixed(2)} MB)`);
}

async function quran() {
  const chaptersRes = await getJson(`${QURAN}/chapters?language=ar`, opts);
  const chapters = chaptersRes.chapters.map((c) => ({ id: c.id, name: c.name_arabic }));

  const pageNumbers = Array.from({ length: TOTAL_PAGES }, (_, i) => i + 1);
  const pages = await mapLimit(pageNumbers, 4, async (page) => {
    const verses = [];
    let pageNo = 1;
    for (;;) {
      const res = await getJson(`${QURAN}/verses/by_page/${page}?fields=text_uthmani&per_page=50&page=${pageNo}`, opts);
      verses.push(...res.verses);
      if (!res.pagination?.next_page) break;
      pageNo = res.pagination.next_page;
    }
    return {
      page,
      juz: verses[0].juz_number,
      items: verses.map((v) => ({
        key: v.verse_key,
        chapter: Number(v.verse_key.split(':')[0]),
        verse: v.verse_number,
        text: v.text_uthmani,
      })),
    };
  }, 'quran pages');

  await write('quran-pages', { chapters, pages });
}

async function hadith() {
  const roots = await getJson(`${HADITH}/categories/roots/?language=ar`, opts);
  const ids = new Set();
  for (const root of roots) {
    const first = await getJson(`${HADITH}/hadeeths/list/?language=ar&category_id=${root.id}&page=1&per_page=200`, opts);
    first.data.forEach((h) => ids.add(Number(h.id)));
    const lastPage = Number(first.meta.last_page);
    for (let p = 2; p <= lastPage; p++) {
      const res = await getJson(`${HADITH}/hadeeths/list/?language=ar&category_id=${root.id}&page=${p}&per_page=200`, opts);
      res.data.forEach((h) => ids.add(Number(h.id)));
    }
    console.log(`root ${root.id} «${root.title}»: ${ids.size} unique ids so far`);
  }

  const sortedIds = [...ids].sort((a, b) => a - b);
  const items = await mapLimit(sortedIds, 3, async (id) => {
    const h = await getJson(`${HADITH}/hadeeths/one/?language=ar&id=${id}`, opts);
    return {
      id: Number(h.id),
      title: h.title ?? '',
      hadeeth: h.hadeeth ?? '',
      attribution: h.attribution ?? '',
      grade: h.grade ?? '',
      explanation: h.explanation ?? '',
      hints: Array.isArray(h.hints) ? h.hints : [],
      words_meanings: Array.isArray(h.words_meanings)
        ? h.words_meanings.map((w) => ({ word: w.word ?? '', meaning: w.meaning ?? '' }))
        : [],
      reference: h.reference ?? '',
    };
  }, 'hadith');

  await write('hadith', items);
}

async function hisn() {
  const list = await getJson(`${HISN}/husn_ar.json`, opts);
  const chapters = list[Object.keys(list)[0]];
  const out = await mapLimit(chapters, 3, async (c) => {
    const res = await getJson(`${HISN}/${c.ID}.json`, opts);
    const items = res[Object.keys(res)[0]];
    return {
      id: Number(c.ID),
      title: String(c.TITLE).trim(),
      items: items.map((it) => ({
        id: Number(it.ID),
        text: String(it.ARABIC_TEXT).trim(),
        repeat: Math.max(1, parseInt(it.REPEAT, 10) || 1),
      })),
    };
  }, 'hisn chapters');
  await write('hisn', out);
}

const what = process.argv[2] ?? 'all';
const jobs = { quran, hadith, hisn };
const run = what === 'all' ? Object.keys(jobs) : [what];
for (const name of run) {
  if (!jobs[name]) { console.error(`unknown target: ${name} (use quran | hadith | hisn | all)`); process.exit(2); }
  console.log(`== ${name} ==`);
  await jobs[name]();
}
