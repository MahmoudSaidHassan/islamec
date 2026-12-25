// Generates app/data/hadith-order.json once: a seeded shuffle of all hadith ids.
// Re-running produces the same file as long as hadith.json and SEED are unchanged.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SEED, mulberry32, shuffle } from '../app/core/select.js';

const ROOT = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '..');
const hadith = JSON.parse(await fs.readFile(path.join(ROOT, 'app/data/hadith.json'), 'utf8'));
const ids = hadith.map((h) => h.id).sort((a, b) => a - b);
const order = shuffle(ids, mulberry32(SEED));
await fs.writeFile(path.join(ROOT, 'app/data/hadith-order.json'), JSON.stringify(order));
console.log(`wrote app/data/hadith-order.json (${order.length} ids, first: ${order.slice(0, 5).join(', ')})`);
