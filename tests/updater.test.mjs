import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkForUpdate, RELEASES_URL } from '../electron/updater.js';

const fakeFetch = (status, body) => async (url, opts) => {
  fakeFetch.last = { url, opts };
  return { ok: status >= 200 && status < 300, status, json: async () => body };
};

test('reports a newer release with its page url', async () => {
  const info = await checkForUpdate({ currentVersion: '0.1.0', fetchImpl: fakeFetch(200, { tag_name: 'v0.2.0', html_url: 'https://github.com/x/releases/tag/v0.2.0' }) });
  assert.deepEqual(info, { version: '0.2.0', url: 'https://github.com/x/releases/tag/v0.2.0' });
  assert.equal(fakeFetch.last.url, RELEASES_URL);
  assert.equal(fakeFetch.last.opts.headers.Accept, 'application/vnd.github+json');
  assert.equal(fakeFetch.last.opts.headers['User-Agent'], 'alwird');
});

test('same or older release → null', async () => {
  assert.equal(await checkForUpdate({ currentVersion: '0.2.0', fetchImpl: fakeFetch(200, { tag_name: 'v0.2.0', html_url: 'u' }) }), null);
  assert.equal(await checkForUpdate({ currentVersion: '0.3.0', fetchImpl: fakeFetch(200, { tag_name: 'v0.2.0', html_url: 'u' }) }), null);
});

test('network errors, 404s and odd payloads → null, never a throw', async () => {
  assert.equal(await checkForUpdate({ currentVersion: '0.1.0', fetchImpl: fakeFetch(404, { message: 'Not Found' }) }), null);
  assert.equal(await checkForUpdate({ currentVersion: '0.1.0', fetchImpl: async () => { throw new Error('offline'); } }), null);
  assert.equal(await checkForUpdate({ currentVersion: '0.1.0', fetchImpl: fakeFetch(200, {}) }), null);
});
