// The only place that knows whether we run inside Electron (window.islamec bridge) or in a plain browser.
// Everything degrades gracefully when the bridge is absent, so app/ works as a PWA on the iPhone.
import { bridgeAdapter, localStorageAdapter, memoryAdapter } from './storage.js';

const bridge = typeof window !== 'undefined' && window.islamec ? window.islamec : null;

export const platform = {
  isElectron: Boolean(bridge),
  version: bridge?.version ?? '',

  notify(title, body) {
    if (bridge?.notify) return bridge.notify(title, body);
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') new Notification(title, { body });
    return undefined;
  },

  openExternal(url) {
    if (bridge?.openExternal) return bridge.openExternal(url);
    window.open(url, '_blank', 'noopener');
    return undefined;
  },

  storageAdapter() {
    if (bridge?.storage) return bridgeAdapter(bridge.storage);
    try {
      localStorage.setItem('__alwird_probe', '1');
      localStorage.removeItem('__alwird_probe');
      return localStorageAdapter(localStorage);
    } catch {
      return memoryAdapter();
    }
  },
};
