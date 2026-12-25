// Keeps the PWA layer in sync with package.json: rewrites VERSION in app/sw.js, app/version.json,
// and regenerates sw.js's PRECACHE list from the files actually present under app/.
// Runs automatically from the npm "version" lifecycle; can be run by hand any time.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '..');
const APP = path.join(ROOT, 'app');
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));

function walk(dir, prefix = '') {
  const out = [];
  for (const name of fs.readdirSync(dir).sort()) {
    if (name.startsWith('.')) continue;
    const full = path.join(dir, name);
    const rel = prefix ? `${prefix}/${name}` : name;
    if (fs.statSync(full).isDirectory()) out.push(...walk(full, rel));
    else out.push(rel);
  }
  return out;
}

// version.json first, so the walk below includes it in the precache list.
fs.writeFileSync(path.join(APP, 'version.json'), `${JSON.stringify({ version: pkg.version })}\n`);

const files = walk(APP).filter((f) => f !== 'sw.js');
const list = files.map((f) => `  '${f}',`).join('\n');

const swPath = path.join(APP, 'sw.js');
let sw = fs.readFileSync(swPath, 'utf8');
sw = sw.replace(/const VERSION = '[^']*'/, `const VERSION = '${pkg.version}'`);
sw = sw.replace(/( *\/\/ @precache-start\n)[\s\S]*?( *\/\/ @precache-end)/, `$1${list}\n$2`);
fs.writeFileSync(swPath, sw);

console.log(`stamped ${pkg.version}; precache ${files.length} files`);
