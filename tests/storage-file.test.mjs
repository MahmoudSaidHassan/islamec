import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { openStorageFile } from '../electron/storage-file.js';

const tmpFile = () => path.join(mkdtempSync(path.join(tmpdir(), 'alwird-')), 'storage.json');

test('set/get round-trip, keys, remove', async () => {
  const s = openStorageFile(tmpFile());
  assert.equal(s.get('a'), null);
  await s.set('a', '{"x":1}');
  await s.set('b', '"two"');
  assert.equal(s.get('a'), '{"x":1}');
  assert.deepEqual(s.keys().sort(), ['a', 'b']);
  await s.remove('a');
  assert.deepEqual(s.keys(), ['b']);
});

test('reopening the same file reads back what was written', async () => {
  const file = tmpFile();
  const s1 = openStorageFile(file);
  await s1.set('settings', '{"alarm":"06:30"}');
  const s2 = openStorageFile(file);
  assert.equal(s2.get('settings'), '{"alarm":"06:30"}');
  assert.ok(existsSync(file));
  assert.doesNotThrow(() => JSON.parse(readFileSync(file, 'utf8')));
});

test('a corrupt file is treated as empty and can be written again', async () => {
  const file = tmpFile();
  writeFileSync(file, '{');
  const s = openStorageFile(file);
  assert.deepEqual(s.keys(), []);
  assert.equal(s.get('anything'), null);
  await s.set('k', '1');
  assert.equal(openStorageFile(file).get('k'), '1');
});

test('onChange fires for the watched key only', async () => {
  const s = openStorageFile(tmpFile());
  const seen = [];
  s.onChange('settings', (value) => seen.push(value));
  await s.set('other', '0');
  await s.set('settings', '{"a":1}');
  await s.remove('settings');
  assert.deepEqual(seen, ['{"a":1}', null]);
});
