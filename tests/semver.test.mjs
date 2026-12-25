import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isNewer, parseVersion } from '../app/core/semver.js';

test('parseVersion accepts an optional leading v and returns three numbers', () => {
  assert.deepEqual(parseVersion('v1.2.3'), [1, 2, 3]);
  assert.deepEqual(parseVersion('0.1.0'), [0, 1, 0]);
  assert.equal(parseVersion('banana'), null);
  assert.equal(parseVersion(''), null);
});

test('isNewer compares numerically, not lexically', () => {
  assert.equal(isNewer('v0.2.0', '0.1.9'), true);
  assert.equal(isNewer('0.1.0', '0.1.0'), false);
  assert.equal(isNewer('1.0.0', 'v0.9.9'), true);
  assert.equal(isNewer('0.1.10', '0.1.9'), true);
  assert.equal(isNewer('0.1.9', '0.1.10'), false);
  assert.equal(isNewer('garbage', '0.1.0'), false);
  assert.equal(isNewer('0.2.0', 'garbage'), false);
});
