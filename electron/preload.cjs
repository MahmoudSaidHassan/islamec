// Bridge between the sandboxed renderer and the main process. Only what app/core/platform.js needs.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('islamec', {
  version: ipcRenderer.sendSync('app:version'),
  storage: {
    storageGet: (key) => ipcRenderer.invoke('storage:get', key),
    storageSet: (key, str) => ipcRenderer.invoke('storage:set', key, str),
    storageRemove: (key) => ipcRenderer.invoke('storage:remove', key),
    storageKeys: () => ipcRenderer.invoke('storage:keys'),
  },
  notify: (title, body) => ipcRenderer.invoke('notify', title, body),
  openExternal: (url) => ipcRenderer.invoke('shell:openExternal', url),
  saveFile: (name, text) => ipcRenderer.invoke('file:save', name, text),
  openFile: () => ipcRenderer.invoke('file:open'),
  checkForUpdate: () => ipcRenderer.invoke('update:check'),
  onUpdateAvailable: (cb) => ipcRenderer.on('update:available', (_event, info) => cb(info)),
  onShow: (cb) => ipcRenderer.on('window:shown', () => cb()),
  onOpenSettings: (cb) => ipcRenderer.on('open-settings', () => cb()),
});
