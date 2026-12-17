'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { app, BrowserWindow, dialog, ipcMain, shell } = require('electron');
const {
  detectModsPaths,
  installArchives,
  previewArchives,
  scanMods,
  uninstallMod,
  validateModsPath
} = require('./mod-service');

let mainWindow;

function settingsPath() {
  return path.join(app.getPath('userData'), 'settings.json');
}

function readSettings() {
  try {
    return JSON.parse(fs.readFileSync(settingsPath(), 'utf8'));
  } catch {
    return {};
  }
}

function writeSettings(settings) {
  fs.mkdirSync(path.dirname(settingsPath()), { recursive: true });
  fs.writeFileSync(settingsPath(), JSON.stringify(settings, null, 2), 'utf8');
}

function configuredOrDetectedPath() {
  const configured = readSettings().modsPath;
  if (configured && validateModsPath(configured).valid) return configured;
  return detectModsPaths()[0] || null;
}

function noteKeyForMod(mod) {
  return mod.uniqueId ? `id:${mod.uniqueId}` : `path:${mod.relativePath}`;
}

function scanWithNotes(modsPath, locale) {
  const data = scanMods(modsPath, locale);
  const notes = readSettings().notes || {};
  data.mods = data.mods.map(mod => {
    const noteKey = noteKeyForMod(mod);
    return { ...mod, noteKey, note: notes[noteKey] || '' };
  });
  return data;
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1180,
    height: 780,
    minWidth: 900,
    minHeight: 620,
    backgroundColor: '#f5f0e5',
    title: 'Valley Mod Manager',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  mainWindow.removeMenu();

  // Used by maintainers for a lightweight visual smoke test; never runs for users.
  if (process.env.VMM_SCREENSHOT_PATH) {
    mainWindow.webContents.once('did-finish-load', () => {
      setTimeout(async () => {
        const screenshot = await mainWindow.webContents.capturePage();
        fs.writeFileSync(process.env.VMM_SCREENSHOT_PATH, screenshot.toPNG());
        app.quit();
      }, 1800);
    });
  }
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

ipcMain.handle('mods:initialize', async () => {
  const detectedPaths = detectModsPaths();
  const modsPath = configuredOrDetectedPath();
  if (modsPath) writeSettings({ ...readSettings(), modsPath });
  return { modsPath, detectedPaths, platform: process.platform };
});

ipcMain.handle('mods:choose-path', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Choose Stardew Valley Mods folder',
    properties: ['openDirectory', 'createDirectory']
  });
  if (result.canceled || !result.filePaths[0]) return null;

  const validation = validateModsPath(result.filePaths[0]);
  if (!validation.valid) return { error: validation.error };
  writeSettings({ ...readSettings(), modsPath: validation.path });
  return { path: validation.path };
});

ipcMain.handle('mods:set-path', async (_event, candidate) => {
  const validation = validateModsPath(candidate);
  if (!validation.valid) return { error: validation.error };
  writeSettings({ ...readSettings(), modsPath: validation.path });
  return { path: validation.path };
});

ipcMain.handle('mods:scan', async (_event, { modsPath, locale }) => {
  try {
    return { data: scanWithNotes(modsPath, locale === 'en' ? 'en' : 'zh') };
  } catch (error) {
    return { error: error.message };
  }
});

ipcMain.handle('mods:save-note', async (_event, { modsPath, manifestPath, note }) => {
  try {
    const data = scanMods(modsPath, 'en');
    const selected = data.mods.find(
      mod => path.resolve(mod.manifestPath) === path.resolve(String(manifestPath || ''))
    );
    if (!selected) return { error: 'The selected mod is no longer installed.' };

    const cleanNote = String(note || '').trim().slice(0, 2000);
    const settings = readSettings();
    const notes = { ...(settings.notes || {}) };
    const noteKey = noteKeyForMod(selected);
    if (cleanNote) notes[noteKey] = cleanNote;
    else delete notes[noteKey];
    writeSettings({ ...settings, notes });
    return { data: { noteKey, note: cleanNote } };
  } catch (error) {
    return { error: error.message };
  }
});

ipcMain.handle('mods:uninstall', async (_event, { modsPath, manifestPath }) => {
  try {
    return { data: uninstallMod(modsPath, manifestPath) };
  } catch (error) {
    return { error: error.message };
  }
});

ipcMain.handle('mods:select-archives', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Choose Stardew Valley mod ZIP files',
    properties: ['openFile', 'multiSelections'],
    filters: [{ name: 'ZIP archives', extensions: ['zip'] }]
  });
  return result.canceled ? [] : result.filePaths;
});

ipcMain.handle('mods:preview-install', async (_event, { modsPath, archivePaths }) => {
  try {
    return { data: previewArchives(modsPath, archivePaths) };
  } catch (error) {
    return { error: error.message };
  }
});

ipcMain.handle('mods:install', async (_event, { modsPath, archivePaths }) => {
  try {
    return { data: installArchives(modsPath, archivePaths) };
  } catch (error) {
    return { error: error.message };
  }
});

ipcMain.handle('mods:open-folder', async (_event, modsPath) => {
  const validation = validateModsPath(modsPath);
  if (!validation.valid) return { error: validation.error };
  const error = await shell.openPath(validation.path);
  return error ? { error } : { ok: true };
});
