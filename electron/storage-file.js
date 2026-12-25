// One JSON file holding every renderer storage key (userData/storage.json).
// Reads are synchronous from memory; writes are atomic (temp file + rename) and serialised.
// A missing or corrupt file is treated as empty so the app always boots.
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';

export function openStorageFile(filePath) {
  let data = load();
  const listeners = new Map();
  let writeChain = Promise.resolve();

  function load() {
    try {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch {
      return {};
    }
  }

  function persist() {
    const snapshot = JSON.stringify(data);
    writeChain = writeChain
      .then(async () => {
        await fsp.mkdir(path.dirname(filePath), { recursive: true });
        const tmp = `${filePath}.${process.pid}.tmp`;
        await fsp.writeFile(tmp, snapshot, 'utf8');
        await fsp.rename(tmp, filePath);
      })
      .catch((err) => console.error('storage write failed', err));
    return writeChain;
  }

  function emit(key, value) {
    for (const cb of listeners.get(key) ?? []) {
      try {
        cb(value);
      } catch (err) {
        console.error('storage listener failed', err);
      }
    }
  }

  return {
    filePath,
    get(key) {
      return Object.hasOwn(data, key) ? data[key] : null;
    },
    async set(key, str) {
      data[key] = String(str);
      await persist();
      emit(key, data[key]);
    },
    async remove(key) {
      delete data[key];
      await persist();
      emit(key, null);
    },
    keys() {
      return Object.keys(data);
    },
    onChange(key, cb) {
      if (!listeners.has(key)) listeners.set(key, new Set());
      listeners.get(key).add(cb);
      return () => listeners.get(key)?.delete(cb);
    },
  };
}
