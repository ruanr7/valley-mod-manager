'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { app, BrowserWindow, dialog, ipcMain, shell } = require('electron');
const {
  detectGamePaths,
  detectModsPaths,
  detectSmapi,
  extractSmapiInstaller,
  installArchives,
  inspectSmapiArchive,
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

function cleanupOldSmapiInstallers(installersPath) {
  if (!fs.existsSync(installersPath)) return;
  const oldestAllowed = Date.now() - (7 * 24 * 60 * 60 * 1000);
  for (const entry of fs.readdirSync(installersPath, { withFileTypes: true })) {
    if (!entry.isDirectory() || !entry.name.startsWith('installer-')) continue;
    const entryPath = path.join(installersPath, entry.name);
    try {
      if (fs.statSync(entryPath).mtimeMs < oldestAllowed) {
        fs.rmSync(entryPath, { recursive: true, force: true });
      }
    } catch {
      // A stale installer can be in use; leave it for the next cleanup attempt.
    }
  }
}

function configuredOrDetectedPath() {
  const configured = readSettings().modsPath;
  if (configured && validateModsPath(configured).valid) return configured;
  return detectModsPaths()[0] || null;
}

function configuredOrDetectedGamePath(modsPath = null) {
  if (modsPath) return path.dirname(modsPath);
  const configured = readSettings().gamePath;
  if (configured && detectSmapi(configured).reason !== 'game-not-found') return configured;
  return detectGamePaths()[0] || null;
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
  const gamePath = configuredOrDetectedGamePath(modsPath);
  if (modsPath || gamePath) writeSettings({ ...readSettings(), modsPath, gamePath });
  return {
    modsPath,
    gamePath,
    smapi: detectSmapi(gamePath),
    detectedPaths,
    platform: process.platform
  };
});

ipcMain.handle('mods:choose-path', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Choose Stardew Valley Mods folder',
    properties: ['openDirectory', 'createDirectory']
  });
  if (result.canceled || !result.filePaths[0]) return null;

  const validation = validateModsPath(result.filePaths[0]);
  if (!validation.valid) return { error: validation.error };
  writeSettings({
    ...readSettings(),
    modsPath: validation.path,
    gamePath: path.dirname(validation.path)
  });
  return { path: validation.path };
});

ipcMain.handle('mods:set-path', async (_event, candidate) => {
  const validation = validateModsPath(candidate);
  if (!validation.valid) return { error: validation.error };
  writeSettings({
    ...readSettings(),
    modsPath: validation.path,
    gamePath: path.dirname(validation.path)
  });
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
    title: 'Choose Stardew Valley mod or SMAPI ZIP files',
    properties: ['openFile', 'multiSelections'],
    filters: [{ name: 'ZIP archives', extensions: ['zip'] }]
  });
  return result.canceled ? [] : result.filePaths;
});

ipcMain.handle('smapi:status', async (_event, gamePath) => {
  const resolved = gamePath || configuredOrDetectedGamePath(configuredOrDetectedPath());
  return detectSmapi(resolved);
});

ipcMain.handle('smapi:classify-archives', async (_event, archivePaths) => {
  const smapi = [];
  const mods = [];
  for (const archivePath of archivePaths) {
    try {
      const inspection = inspectSmapiArchive(archivePath);
      if (inspection.isSmapi) smapi.push(inspection);
      else mods.push(archivePath);
    } catch (error) {
      mods.push(archivePath);
    }
  }
  return { smapi, mods };
});

ipcMain.handle('smapi:launch-installer', async (_event, { archivePath, gamePath }) => {
  try {
    const status = detectSmapi(gamePath);
    if (status.reason === 'game-not-found') return { error: 'game-not-found' };

    const installersPath = path.join(app.getPath('userData'), 'smapi-installers');
    fs.mkdirSync(installersPath, { recursive: true });
    cleanupOldSmapiInstallers(installersPath);
    const destinationPath = fs.mkdtempSync(path.join(installersPath, 'installer-'));
    const prepared = extractSmapiInstaller(archivePath, destinationPath, process.platform);
    const args = ['--install', '--game-path', status.gamePath];
    const child = spawn(prepared.executablePath, args, {
      cwd: prepared.installerRoot,
      detached: true,
      stdio: 'ignore',
      windowsHide: false
    });
    await new Promise((resolve, reject) => {
      child.once('spawn', resolve);
      child.once('error', reject);
    });
    child.unref();
    writeSettings({ ...readSettings(), gamePath: status.gamePath });
    return {
      data: {
        launched: true,
        version: prepared.version,
        gamePath: status.gamePath
      }
    };
  } catch (error) {
    return { error: error.message };
  }
});

ipcMain.handle('smapi:open-download', async () => {
  await shell.openExternal('https://smapi.io/');
  return { ok: true };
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
