import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = fileURLToPath(new URL('../app/', import.meta.url));
const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const sw = readFileSync(path.join(APP, 'sw.js'), 'utf8');

const swVersion = /const VERSION = '([^']+)'/.exec(sw)?.[1];
const precacheBlock = /const PRECACHE = \[([\s\S]*?)\];/.exec(sw)?.[1] ?? '';
const precache = [...precacheBlock.matchAll(/'([^']+)'/g)].map((m) => m[1]);

function walk(dir, prefix = '') {
  const out = [];
  for (const name of readdirSync(dir)) {
    if (name.startsWith('.')) continue;
    const full = path.join(dir, name);
    const rel = prefix ? `${prefix}/${name}` : name;
    if (statSync(full).isDirectory()) out.push(...walk(full, rel));
    else out.push(rel);
  }
  return out;
}

test('sw.js VERSION matches package.json', () => assert.equal(swVersion, pkg.version));

test('app/version.json matches package.json', () => {
  const v = JSON.parse(readFileSync(path.join(APP, 'version.json'), 'utf8'));
  assert.equal(v.version, pkg.version);
});

test('every PRECACHE entry exists under app/', () => {
  assert.ok(precache.length > 10, 'precache list looks empty');
  for (const entry of precache) assert.ok(existsSync(path.join(APP, entry)), `missing ${entry}`);
});

test('every file under app/ (except sw.js) is in PRECACHE so the list cannot go stale', () => {
  const files = walk(APP).filter((f) => f !== 'sw.js');
  const missing = files.filter((f) => !precache.includes(f));
  assert.deepEqual(missing, []);
});

test('manifest is RTL Arabic with 192 and 512 icons', () => {
  const m = JSON.parse(readFileSync(path.join(APP, 'manifest.json'), 'utf8'));
  assert.equal(m.name, 'الورد اليومي');
  assert.equal(m.short_name, 'الورد');
  assert.equal(m.dir, 'rtl');
  assert.equal(m.lang, 'ar');
  assert.equal(m.display, 'standalone');
  assert.deepEqual(m.icons.map((i) => i.sizes).sort(), ['192x192', '512x512']);
  for (const i of m.icons) assert.ok(existsSync(path.join(APP, i.src)), `missing icon ${i.src}`);
});
