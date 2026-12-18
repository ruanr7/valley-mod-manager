'use strict';

const { contextBridge, ipcRenderer, webUtils } = require('electron');

contextBridge.exposeInMainWorld('valleyMods', {
  initialize: () => ipcRenderer.invoke('mods:initialize'),
  choosePath: () => ipcRenderer.invoke('mods:choose-path'),
  setPath: candidate => ipcRenderer.invoke('mods:set-path', candidate),
  scan: (modsPath, locale) => ipcRenderer.invoke('mods:scan', { modsPath, locale }),
  saveNote: (modsPath, manifestPath, note) => ipcRenderer.invoke('mods:save-note', { modsPath, manifestPath, note }),
  uninstall: (modsPath, manifestPath) => ipcRenderer.invoke('mods:uninstall', { modsPath, manifestPath }),
  selectArchives: () => ipcRenderer.invoke('mods:select-archives'),
  previewInstall: (modsPath, archivePaths) => ipcRenderer.invoke('mods:preview-install', { modsPath, archivePaths }),
  install: (modsPath, archivePaths) => ipcRenderer.invoke('mods:install', { modsPath, archivePaths }),
  openFolder: modsPath => ipcRenderer.invoke('mods:open-folder', modsPath),
  getPathForFile: file => webUtils.getPathForFile(file),
  smapiStatus: gamePath => ipcRenderer.invoke('smapi:status', gamePath),
  classifyArchives: archivePaths => ipcRenderer.invoke('smapi:classify-archives', archivePaths),
  launchSmapiInstaller: (archivePath, gamePath) => ipcRenderer.invoke('smapi:launch-installer', { archivePath, gamePath }),
  openSmapiDownload: () => ipcRenderer.invoke('smapi:open-download')
});
