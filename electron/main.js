// Electron main process: serves app/ over app://, owns the window, tray, morning alarm,
// login item, the JSON storage file and the update check. All decisions that can be pure
// live in app/core (alarm.js, settings.js) and are unit tested there.
import { app, BrowserWindow, Menu, Notification, Tray, dialog, ipcMain, nativeImage, net, powerMonitor, protocol, shell } from 'electron';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolveAppPath } from './app-protocol.js';
import { openStorageFile } from './storage-file.js';
import { checkForUpdate } from './updater.js';
import { withDefaults } from '../app/core/settings.js';
import { decideLaunch, decideTick } from '../app/core/alarm.js';
import { dayKey } from '../app/core/day.js';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const APP_DIR = path.resolve(__dirname, '..', 'app');
const APP_ORIGIN = 'app://islamec';
const APP_ID = 'com.mahmoud.islamec';
const TICK_MS = 30_000;
const UPDATE_CHECK_MS = 24 * 60 * 60 * 1000;
// `electron . --smoke`: load the app headlessly, report console errors, exit 0/1 (used for verification/CI).
const SMOKE = process.argv.includes('--smoke');
// `electron . --selftest`: exercise close→hide, tray, storage file, settings reload and the alarm path
// against a throw-away userData directory; prints SELFTEST OK/FAIL and exits. Works packaged too.
const SELFTEST = process.argv.includes('--selftest');
// `electron . --capture=<dir>`: render the main screen (light + dark) and the settings dialog to PNG files, then exit.
const CAPTURE_DIR = (process.argv.find((a) => a.startsWith('--capture=')) ?? '').slice('--capture='.length) || null;
const REAL_USER_DATA = app.getPath('userData');
if (SELFTEST) app.setPath('userData', path.join(os.tmpdir(), `alwird-selftest-${process.pid}`));

protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } },
]);

let win = null;
let tray = null;
let storage = null;
let settings = null;
let quitting = false;
let notifyCount = 0;

// ---------- single instance ----------
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => showWindow());
}

// ---------- settings & main state (persisted in storage.json) ----------
function readSettings() {
  let parsed;
  try {
    parsed = JSON.parse(storage.get('settings'));
  } catch {
    parsed = undefined;
  }
  return withDefaults(parsed);
}

function readMainState() {
  try {
    return { lastShownKey: null, lastAlarmKey: null, ...JSON.parse(storage.get('main') ?? '{}') };
  } catch {
    return { lastShownKey: null, lastAlarmKey: null };
  }
}

async function writeMainState(patch) {
  await storage.set('main', JSON.stringify({ ...readMainState(), ...patch }));
}

function applyLoginItem() {
  // In development the "app" would be the bare Electron binary; only register the packaged app.
  if (SMOKE || SELFTEST || !app.isPackaged) return;
  try {
    app.setLoginItemSettings({ openAtLogin: settings.openAtLogin, openAsHidden: true, args: ['--hidden'] });
  } catch (err) {
    console.error('setLoginItemSettings failed', err);
  }
}

// ---------- window ----------
function createWindow({ show }) {
  win = new BrowserWindow({
    width: 1000,
    height: 800,
    minWidth: 720,
    minHeight: 600,
    show,
    title: 'الورد اليومي',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      sandbox: true,
    },
  });
  win.on('close', (event) => {
    if (quitting || SMOKE) return;
    event.preventDefault();
    win.hide();
  });
  win.on('show', markShown);
  win.on('focus', markShown);
  // Windows does not emit before-quit on logoff/shutdown; let the session end close us.
  win.on('session-end', () => {
    quitting = true;
    app.quit();
  });
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  if (SMOKE) attachSmokeCheck(win);
  if (CAPTURE_DIR) attachCapture(win);
  win.loadURL(`${APP_ORIGIN}/index.html`);
  return win;
}

function markShown() {
  if (!storage || SMOKE) return;
  writeMainState({ lastShownKey: dayKey(new Date()) });
  win?.webContents.send('window:shown');
}

function showWindow() {
  if (!win) return;
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
}

function windowVisible() {
  return Boolean(win) && win.isVisible() && !win.isMinimized() && win.isFocused();
}

// ---------- alarm ----------
function notify(body = 'ورد النهارده جاهز') {
  notifyCount += 1;
  if (!Notification.isSupported()) return;
  const n = new Notification({ title: 'الورد اليومي', body });
  n.on('click', showWindow);
  n.show();
}

async function tick() {
  const now = new Date();
  const state = readMainState();
  let action = 'none';
  try {
    action = decideTick({
      now,
      alarm: settings.alarm,
      alarmEnabled: settings.alarmEnabled,
      autoShow: settings.autoShow,
      windowVisible: windowVisible(),
      lastShownKey: state.lastShownKey,
      lastAlarmKey: state.lastAlarmKey,
    });
  } catch (err) {
    console.error('tick failed', err);
  }
  if (action === 'none') return;
  console.log(`[alarm] ${action} at ${now.toLocaleTimeString()}`);
  await writeMainState({ lastAlarmKey: dayKey(now) });
  if (action === 'show+notify') {
    showWindow();
    notify();
  } else if (action === 'notify') {
    notify();
  }
}

// ---------- tray ----------
function buildTray() {
  const file = process.platform === 'darwin' ? 'trayTemplate.png' : 'tray-win.png';
  const icon = nativeImage.createFromPath(path.join(__dirname, 'assets', file));
  if (process.platform === 'darwin') icon.setTemplateImage(true);
  tray = new Tray(icon);
  tray.setToolTip('الورد اليومي');
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: 'افتح الورد', click: showWindow },
      {
        label: 'الإعدادات',
        click: () => {
          showWindow();
          win?.webContents.send('open-settings');
        },
      },
      { type: 'separator' },
      {
        label: 'خروج',
        click: () => {
          quitting = true;
          app.quit();
        },
      },
    ]),
  );
  tray.on('click', () => {
    if (process.platform !== 'darwin') showWindow();
  });
}

// ---------- updates ----------
async function runUpdateCheck() {
  const info = await checkForUpdate({ currentVersion: app.getVersion(), fetchImpl: (url, opts) => net.fetch(url, opts) });
  if (info && win) win.webContents.send('update:available', info);
  return info;
}

// ---------- IPC ----------
function registerIpc() {
  ipcMain.on('app:version', (event) => {
    event.returnValue = app.getVersion();
  });
  ipcMain.handle('storage:get', (_e, key) => storage.get(String(key)));
  ipcMain.handle('storage:set', (_e, key, str) => storage.set(String(key), String(str)));
  ipcMain.handle('storage:remove', (_e, key) => storage.remove(String(key)));
  ipcMain.handle('storage:keys', () => storage.keys());
  ipcMain.handle('notify', (_e, title, body) => {
    if (Notification.isSupported()) new Notification({ title: String(title), body: String(body ?? '') }).show();
  });
  ipcMain.handle('shell:openExternal', (_e, url) => {
    const u = String(url);
    if (/^https?:\/\//.test(u)) return shell.openExternal(u);
    return undefined;
  });
  ipcMain.handle('file:save', async (_e, name, text) => {
    const { canceled, filePath } = await dialog.showSaveDialog(win, {
      defaultPath: path.join(app.getPath('documents'), path.basename(String(name))),
      filters: [{ name: 'JSON', extensions: ['json'] }],
    });
    if (canceled || !filePath) return false;
    await fs.writeFile(filePath, String(text), 'utf8');
    return true;
  });
  ipcMain.handle('file:open', async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog(win, { properties: ['openFile'], filters: [{ name: 'JSON', extensions: ['json'] }] });
    if (canceled || !filePaths[0]) return null;
    return fs.readFile(filePaths[0], 'utf8');
  });
  ipcMain.handle('update:check', () => runUpdateCheck());
}

// ---------- smoke mode ----------
function attachSmokeCheck(window) {
  const problems = [];
  window.webContents.on('console-message', (ev, legacyLevel, legacyMessage) => {
    const level = ev?.level ?? legacyLevel;
    const message = ev?.message ?? legacyMessage;
    if (level === 'error' || level === 'warning' || level === 2 || level === 3) problems.push(`${level}: ${message}`);
  });
  window.webContents.on('did-fail-load', (_ev, code, description) => {
    console.log(`SMOKE FAIL load ${code} ${description}`);
    app.exit(1);
  });
  window.webContents.on('did-finish-load', async () => {
    const text = await window.webContents.executeJavaScript('document.body.innerText');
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

// ---------- self test ----------
async function runSelfTest() {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const results = [];
  const check = (name, ok, detail = '') => results.push({ name, ok: Boolean(ok), detail });
  try {
    await new Promise((resolve) => win.webContents.once('did-finish-load', resolve));
    await sleep(500);
    check('window shown on manual launch', win.isVisible());

    win.close();
    await sleep(300);
    check('close hides instead of quitting', !win.isDestroyed() && !win.isVisible());

    showWindow();
    await sleep(300);
    check('tray «افتح الورد» path shows the window again', win.isVisible());
    check('tray icon exists', tray && !tray.isDestroyed());

    await storage.set('selftest', '"1"');
    const reread = openStorageFile(storage.filePath).get('selftest');
    check('storage.json round-trips through disk', reread === '"1"', storage.filePath);

    const minuteAgo = new Date(Date.now() - 60_000);
    const alarm = `${String(minuteAgo.getHours()).padStart(2, '0')}:${String(minuteAgo.getMinutes()).padStart(2, '0')}`;
    await storage.set('settings', JSON.stringify({ alarm, alarmEnabled: true, autoShow: true }));
    check('settings change is picked up by main', settings.alarm === alarm, `alarm=${settings.alarm}`);

    win.hide();
    await storage.set('main', JSON.stringify({ lastShownKey: null, lastAlarmKey: null }));
    const before = notifyCount;
    await tick();
    await sleep(300);
    check('alarm shows the window and notifies once', win.isVisible() && notifyCount === before + 1, `notifications=${notifyCount - before}`);
    await tick();
    check('second tick the same day does nothing', notifyCount === before + 1);
    check('lastAlarmKey recorded for today', readMainState().lastAlarmKey === dayKey(new Date()));

    // Review finding: changing the alarm time after today's alarm already fired must ring again today.
    const laterAlarm = new Date(Date.now() - 30_000);
    const alarm2 = `${String(laterAlarm.getHours()).padStart(2, '0')}:${String(laterAlarm.getMinutes()).padStart(2, '0')}`;
    const beforeChange = notifyCount;
    await storage.set('settings', JSON.stringify({ alarm: alarm2 === alarm ? '00:00' : alarm2, alarmEnabled: true, autoShow: true }));
    win.hide();
    await tick();
    check('changing the alarm later the same day rings again', notifyCount === beforeChange + 1, `notifications=${notifyCount - beforeChange}`);

    const info = await runUpdateCheck();
    check('update check resolves without throwing', info === null || (info && typeof info.version === 'string'), JSON.stringify(info));
  } catch (err) {
    check('selftest crashed', false, String(err?.stack ?? err));
  }
  const failed = results.filter((r) => !r.ok);
  for (const r of results) console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.name}${r.detail ? ` — ${r.detail}` : ''}`);
  console.log(`real userData: ${REAL_USER_DATA}`);
  console.log(failed.length ? `SELFTEST FAIL (${failed.length})` : 'SELFTEST OK');
  await fs.rm(app.getPath('userData'), { recursive: true, force: true }).catch(() => {});
  quitting = true;
  app.exit(failed.length ? 1 : 0);
}

// ---------- screenshots ----------
function attachCapture(window) {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  window.webContents.on('did-finish-load', async () => {
    try {
      await fs.mkdir(CAPTURE_DIR, { recursive: true });
      await sleep(1800);
      const shot = async (name) => fs.writeFile(path.join(CAPTURE_DIR, `${name}.png`), (await window.webContents.capturePage()).toPNG());
      await shot('1-main-light');
      await window.webContents.executeJavaScript(`document.documentElement.dataset.theme = 'dark'`);
      await sleep(400);
      await shot('2-main-dark');
      await window.webContents.executeJavaScript(`document.documentElement.dataset.theme = 'light'; document.querySelector('#card-quran').scrollIntoView({ block: 'start' })`);
      await sleep(400);
      await shot('3-quran');
      await window.webContents.executeJavaScript(`window.scrollTo(0, 0); document.querySelector('#header-actions button[title="الإعدادات"]').click()`);
      await sleep(600);
      await shot('4-settings');
      console.log(`CAPTURE OK ${CAPTURE_DIR}`);
      app.exit(0);
    } catch (err) {
      console.log(`CAPTURE FAIL ${err?.stack ?? err}`);
      app.exit(1);
    }
  });
}

// ---------- lifecycle ----------
app.whenReady().then(async () => {
  app.setAppUserModelId(APP_ID);
  storage = openStorageFile(path.join(app.getPath('userData'), 'storage.json'));
  settings = readSettings();
  storage.onChange('settings', () => {
    const previousAlarm = settings.alarm;
    settings = readSettings();
    // A newly chosen time should ring today even if today's alarm already fired.
    if (settings.alarm !== previousAlarm) writeMainState({ lastAlarmKey: null });
    applyLoginItem();
  });
  registerIpc();

  protocol.handle('app', (request) => {
    const filePath = resolveAppPath(APP_DIR, request.url);
    if (!filePath) return new Response('Not found', { status: 404 });
    return net.fetch(pathToFileURL(filePath).toString());
  });

  const launchedAtLogin = process.argv.includes('--hidden') || Boolean(app.getLoginItemSettings().wasOpenedAtLogin);
  createWindow({ show: !SMOKE && decideLaunch({ launchedAtLogin }) === 'show' });

  if (SMOKE) return;
  buildTray();
  applyLoginItem();
  if (SELFTEST) return runSelfTest();
  await tick();
  setInterval(tick, TICK_MS);
  powerMonitor.on('resume', tick);
  powerMonitor.on('unlock-screen', tick);
  setTimeout(runUpdateCheck, 10_000);
  setInterval(runUpdateCheck, UPDATE_CHECK_MS);
});

app.on('before-quit', () => {
  quitting = true;
});

app.on('activate', () => showWindow());

app.on('window-all-closed', () => {
  // The window is hidden, never closed, while the app lives in the tray — only smoke mode gets here.
  if (SMOKE || process.platform !== 'darwin') app.quit();
});
