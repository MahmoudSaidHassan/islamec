// Small HTTP helper for the data scripts: JSON GET with a disk cache (so runs are resumable),
// exponential-backoff retries, and BOM stripping (hisnmuslim.com answers with a UTF-8 BOM).
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const stripBom = (s) => (s.charCodeAt(0) === 0xfeff ? s.slice(1) : s);
const sha1 = (s) => createHash('sha1').update(s).digest('hex');

export async function getJson(url, { cacheDir = '.cache', retries = 3, timeoutMs = 30_000 } = {}) {
  const file = path.join(cacheDir, `${sha1(url)}.json`);
  try {
    return JSON.parse(stripBom(await fs.readFile(file, 'utf8')));
  } catch {
    /* not cached yet */
  }
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(url, {
        signal: AbortSignal.timeout(timeoutMs),
        headers: { 'User-Agent': 'alwird-fetch-data (personal, offline app)' },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
      const text = stripBom(await res.text());
      const data = JSON.parse(text);
      await fs.mkdir(cacheDir, { recursive: true });
      await fs.writeFile(file, text);
      return data;
    } catch (err) {
      if (attempt >= retries) throw err;
      await sleep(500 * 2 ** attempt);
    }
  }
}

/** Run `fn` over `items` with at most `limit` in flight; reports progress every 100 completions. */
export async function mapLimit(items, limit, fn, label = '') {
  const out = new Array(items.length);
  let next = 0;
  let done = 0;
  async function worker() {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i], i);
      done++;
      if (done % 100 === 0 || done === items.length) console.log(`${label} ${done}/${items.length}`);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}
