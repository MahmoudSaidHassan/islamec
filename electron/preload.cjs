const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('islamec', {
  version: process.env.npm_package_version ?? '',
});
