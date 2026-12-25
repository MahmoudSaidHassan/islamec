// Loads the bundled JSON datasets relative to the page (works under app://, http:// and file-served PWA).
const cache = new Map();

export function loadJson(name) {
  if (!cache.has(name)) {
    const url = new URL(`./data/${name}.json`, document.baseURI);
    cache.set(
      name,
      fetch(url).then((res) => {
        if (!res.ok) throw new Error(`failed to load ${name}.json: HTTP ${res.status}`);
        return res.json();
      }),
    );
  }
  return cache.get(name);
}
