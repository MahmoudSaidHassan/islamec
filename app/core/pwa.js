// PWA only: registers the service worker when served over http(s). Under Electron's app:// scheme
// (and file://) service workers are neither needed nor supported, so this is a no-op there.
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch((err) => console.warn('service worker registration failed', err));
}
