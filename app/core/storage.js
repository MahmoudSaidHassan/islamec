// Async key-value storage with swappable adapters.
// Renderer in the browser → localStorageAdapter; renderer in Electron → bridgeAdapter (file on disk via IPC);
// tests → memoryAdapter. A sync backend later = one more adapter, nothing else changes.

/** In-memory adapter (tests, fallback when nothing else is available). */
export function memoryAdapter() {
  const m = new Map();
  return {
    async getRaw(key) { return m.has(key) ? m.get(key) : null; },
    async setRaw(key, str) { m.set(key, str); },
    async removeRaw(key) { m.delete(key); },
    async allKeys() { return [...m.keys()]; },
  };
}

/** Adapter over window.localStorage (or any object with the same API). */
export function localStorageAdapter(ls) {
  return {
    async getRaw(key) { return ls.getItem(key); },
    async setRaw(key, str) { ls.setItem(key, str); },
    async removeRaw(key) { ls.removeItem(key); },
    async allKeys() {
      const keys = [];
      for (let i = 0; i < ls.length; i++) keys.push(ls.key(i));
      return keys;
    },
  };
}

/** Adapter over the Electron preload bridge: { storageGet, storageSet, storageRemove, storageKeys }. */
export function bridgeAdapter(bridge) {
  return {
    async getRaw(key) { return bridge.storageGet(key); },
    async setRaw(key, str) { await bridge.storageSet(key, str); },
    async removeRaw(key) { await bridge.storageRemove(key); },
    async allKeys() { return bridge.storageKeys(); },
  };
}

function parseOr(str, fallback) {
  if (str === null || str === undefined) return fallback;
  try {
    return JSON.parse(str);
  } catch {
    return fallback;
  }
}

/**
 * Build the storage API on top of an adapter.
 * `prefix` is internal: scope() creates a view whose keys are stored as `${prefix}.${key}`.
 */
export function createStorage(adapter, prefix = '') {
  const full = (key) => prefix + key;
  const api = {
    async get(key, fallback) {
      return parseOr(await adapter.getRaw(full(key)), fallback);
    },
    async set(key, value) {
      await adapter.setRaw(full(key), JSON.stringify(value));
    },
    async remove(key) {
      await adapter.removeRaw(full(key));
    },
    async keys() {
      const all = await adapter.allKeys();
      return all.filter((k) => k.startsWith(prefix)).map((k) => k.slice(prefix.length));
    },
    async exportAll() {
      const out = {};
      for (const key of await api.keys()) out[key] = await api.get(key);
      return out;
    },
    async importAll(obj) {
      if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return;
      for (const [key, value] of Object.entries(obj)) await api.set(key, value);
    },
    scope(name) {
      return createStorage(adapter, `${prefix}${name}.`);
    },
  };
  return api;
}
