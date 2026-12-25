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

  /** Save a text file: native dialog in Electron, download in the browser. */
  saveFile(name, text) {
    if (bridge?.saveFile) return bridge.saveFile(name, text);
    const blob = new Blob([text], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    return Promise.resolve(true);
  },

  /** Pick a text file and return its content (null when cancelled). */
  openFile() {
    if (bridge?.openFile) return bridge.openFile();
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.json,application/json';
      input.style.display = 'none';
      input.addEventListener('change', () => {
        const file = input.files?.[0];
        input.remove();
        if (!file) return resolve(null);
        file.text().then(resolve, () => resolve(null));
      });
      document.body.append(input);
      input.click();
    });
  },

  /** Electron main reports a newer release; no-op in the browser. */
  onUpdateAvailable(cb) {
    bridge?.onUpdateAvailable?.(cb);
  },

  /** Ask main to check now → { version, url } | null; browser → null. */
  checkForUpdate() {
    return bridge?.checkForUpdate ? bridge.checkForUpdate() : Promise.resolve(null);
  },

  /** Electron main tells the renderer the window just became visible (hidden tray apps live for days). */
  onShow(cb) {
    bridge?.onShow?.(cb);
  },

  /** Tray «الإعدادات» asks the renderer to open the settings panel. */
  onOpenSettings(cb) {
    bridge?.onOpenSettings?.(cb);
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
