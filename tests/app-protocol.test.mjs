import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { resolveAppPath } from '../electron/app-protocol.js';

const appDir = fileURLToPath(new URL('../app/', import.meta.url));

test('root maps to index.html', () => {
  assert.equal(resolveAppPath(appDir, 'app://islamec/'), path.join(appDir, 'index.html'));
});

test('nested file resolves', () => {
  assert.equal(resolveAppPath(appDir, 'app://islamec/core/day.js'), path.join(appDir, 'core', 'day.js'));
});

test('traversal is rejected', () => {
  assert.equal(resolveAppPath(appDir, 'app://islamec/../package.json'), null);
});

test('encoded traversal is rejected', () => {
  assert.equal(resolveAppPath(appDir, 'app://islamec/%2e%2e/package.json'), null);
});

test('missing file is null', () => {
  assert.equal(resolveAppPath(appDir, 'app://islamec/nope.js'), null);
});
