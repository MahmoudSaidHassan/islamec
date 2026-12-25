import { app, BrowserWindow, net, protocol } from 'electron';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolveAppPath } from './app-protocol.js';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const APP_DIR = path.resolve(__dirname, '..', 'app');
const APP_ORIGIN = 'app://islamec';
// `electron . --smoke`: load the app headlessly, report console errors, exit 0/1 (used for verification/CI).
const SMOKE = process.argv.includes('--smoke');

protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } },
]);

function createWindow() {
  const win = new BrowserWindow({
    width: 1000,
    height: 800,
    minWidth: 720,
    minHeight: 600,
    title: 'الورد اليومي',
    show: !SMOKE,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      sandbox: true,
    },
  });
  if (SMOKE) attachSmokeCheck(win);
  win.loadURL(`${APP_ORIGIN}/index.html`);
  return win;
}

function attachSmokeCheck(win) {
  const problems = [];
  win.webContents.on('console-message', (ev, legacyLevel, legacyMessage) => {
    const level = ev?.level ?? legacyLevel;
    const message = ev?.message ?? legacyMessage;
    if (level === 'error' || level === 'warning' || level === 2 || level === 3) problems.push(`${level}: ${message}`);
  });
  win.webContents.on('did-fail-load', (_ev, code, description) => {
    console.log(`SMOKE FAIL load ${code} ${description}`);
    app.exit(1);
  });
  win.webContents.on('did-finish-load', async () => {
    const text = await win.webContents.executeJavaScript('document.body.innerText');
    setTimeout(() => {
      if (problems.length) {
        console.log(`SMOKE FAIL console: ${problems.join(' | ')}`);
        app.exit(1);
      } else {
        console.log(`SMOKE OK ${JSON.stringify(String(text).slice(0, 300))}`);
        app.exit(0);
      }
    }, 1500);
  });
}

app.whenReady().then(() => {
  protocol.handle('app', (request) => {
    const filePath = resolveAppPath(APP_DIR, request.url);
    if (!filePath) return new Response('Not found', { status: 404 });
    return net.fetch(pathToFileURL(filePath).toString());
  });
  createWindow();
});

app.on('window-all-closed', () => {
  app.quit();
});
