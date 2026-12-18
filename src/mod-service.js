'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const AdmZip = require('adm-zip');
const { parse: parseJsonc, printParseErrorCode } = require('jsonc-parser');

const BACKUP_FOLDER = '.valley-mod-manager-backups';
const IGNORED_FOLDERS = new Set([BACKUP_FOLDER, '__MACOSX', '.git']);

const CURATED_DESCRIPTIONS = {
  'Pathoschild.ContentPatcher': {
    zh: '让内容包安全修改图片、地图、数据和对话，不直接覆盖游戏原文件。',
    en: 'Loads content packs which edit images, maps, data, and dialogue without replacing game files.'
  },
  'spacechase0.SpaceCore': {
    zh: '为其他大型模组提供自定义技能、事件和数据扩展等基础能力。',
    en: 'A framework that provides custom skills, events, and data extensions for other mods.'
  },
  'leroymilo.FurnitureFramework': {
    zh: '让家具内容包添加带有座位、图层、商店和交互效果的自定义家具。',
    en: 'A framework for custom furniture with seating, layers, shops, and interactions.'
  },
  'Annosz.UiInfoSuite2': {
    zh: '在游戏界面显示运气、天气、作物成熟时间、动物状态等实用信息。',
    en: 'Shows useful information such as luck, weather, crop readiness, and animal status.'
  }
};

function unique(items) {
  return [...new Set(items.filter(Boolean))];
}

function normalizePath(candidate) {
  if (!candidate) return null;
  return path.resolve(candidate.replace(/^~(?=$|[\\/])/, os.homedir()));
}

function readSteamLibraries(steamRoot) {
  const libraries = [steamRoot];
  const vdfPath = path.join(steamRoot, 'steamapps', 'libraryfolders.vdf');
  if (!fs.existsSync(vdfPath)) return libraries;

  try {
    const text = fs.readFileSync(vdfPath, 'utf8');
    for (const match of text.matchAll(/"path"\s+"([^"]+)"/g)) {
      libraries.push(match[1].replace(/\\\\/g, '\\'));
    }
  } catch {
    // A malformed Steam config should not block the other candidates.
  }
  return unique(libraries.map(normalizePath));
}

function windowsSteamRoots() {
  const candidates = [];
  try {
    const output = execFileSync('reg', [
      'query',
      'HKCU\\Software\\Valve\\Steam',
      '/v',
      'SteamPath'
    ], { encoding: 'utf8', windowsHide: true });
    const match = output.match(/SteamPath\s+REG_\w+\s+(.+)/i);
    if (match) candidates.push(match[1].trim());
  } catch {
    // Registry lookup is optional.
  }

  if (process.env['ProgramFiles(x86)']) {
    candidates.push(path.join(process.env['ProgramFiles(x86)'], 'Steam'));
  }
  if (process.env.ProgramFiles) {
    candidates.push(path.join(process.env.ProgramFiles, 'Steam'));
  }
  return unique(candidates.map(normalizePath));
}

function getCandidateModsPaths(platform = process.platform) {
  const candidates = [];

  if (platform === 'darwin') {
    const steamRoot = path.join(os.homedir(), 'Library', 'Application Support', 'Steam');
    for (const library of readSteamLibraries(steamRoot)) {
      candidates.push(path.join(
        library,
        'steamapps',
        'common',
        'Stardew Valley',
        'Contents',
        'MacOS',
        'Mods'
      ));
    }
    candidates.push('/Applications/Stardew Valley.app/Contents/MacOS/Mods');
  } else if (platform === 'win32') {
    for (const steamRoot of windowsSteamRoots()) {
      for (const library of readSteamLibraries(steamRoot)) {
        candidates.push(path.join(
          library,
          'steamapps',
          'common',
          'Stardew Valley',
          'Mods'
        ));
      }
    }
    if (process.env['ProgramFiles(x86)']) {
      candidates.push(path.join(
        process.env['ProgramFiles(x86)'],
        'GOG Galaxy',
        'Games',
        'Stardew Valley',
        'Mods'
      ));
    }
    if (process.env.ProgramFiles) {
      candidates.push(path.join(
        process.env.ProgramFiles,
        'GOG Galaxy',
        'Games',
        'Stardew Valley',
        'Mods'
      ));
    }
  } else {
    for (const steamRoot of [
      path.join(os.homedir(), '.steam', 'steam'),
      path.join(os.homedir(), '.local', 'share', 'Steam')
    ]) {
      for (const library of readSteamLibraries(steamRoot)) {
        candidates.push(path.join(library, 'steamapps', 'common', 'Stardew Valley', 'Mods'));
      }
    }
  }

  return unique(candidates.map(normalizePath));
}

function detectModsPaths(platform = process.platform) {
  return getCandidateModsPaths(platform).filter(candidate => {
    try {
      return fs.statSync(candidate).isDirectory();
    } catch {
      return false;
    }
  });
}

function getCandidateGamePaths(platform = process.platform) {
  return unique(getCandidateModsPaths(platform).map(modsPath => path.dirname(modsPath)));
}

function looksLikeGamePath(gamePath) {
  if (!gamePath) return false;
  try {
    if (!fs.statSync(gamePath).isDirectory()) return false;
  } catch {
    return false;
  }

  return [
    'StardewValley',
    'Stardew Valley',
    'Stardew Valley.exe',
    'Stardew Valley.dll'
  ].some(fileName => fs.existsSync(path.join(gamePath, fileName)));
}

function detectGamePaths(platform = process.platform) {
  return getCandidateGamePaths(platform).filter(looksLikeGamePath);
}

function validateModsPath(modsPath) {
  const resolved = normalizePath(modsPath);
  if (!resolved) return { valid: false, error: 'empty-path' };
  try {
    const stat = fs.statSync(resolved);
    if (!stat.isDirectory()) return { valid: false, error: 'not-directory' };
    fs.accessSync(resolved, fs.constants.R_OK | fs.constants.W_OK);
    return { valid: true, path: resolved };
  } catch (error) {
    return { valid: false, error: error.code || 'unavailable', path: resolved };
  }
}

function walkForManifests(rootPath) {
  const manifests = [];
  const stack = [rootPath];

  while (stack.length) {
    const current = stack.pop();
    let entries;
    try {
      entries = fs.readdirSync(current, { withFileTypes: true });
    } catch {
      continue;
    }

    for (const entry of entries) {
      if (entry.isSymbolicLink()) continue;
      const fullPath = path.join(current, entry.name);
      if (entry.isDirectory()) {
        if (!IGNORED_FOLDERS.has(entry.name) && !entry.name.startsWith('.')) {
          stack.push(fullPath);
        }
      } else if (entry.isFile() && entry.name.toLowerCase() === 'manifest.json') {
        manifests.push(fullPath);
      }
    }
  }

  return manifests;
}

function parseCompatibleJson(raw, source = 'JSON') {
  const errors = [];
  const value = parseJsonc(String(raw).replace(/^\uFEFF/, ''), errors, {
    allowTrailingComma: true,
    disallowComments: false
  });
  if (errors.length) {
    const first = errors[0];
    throw new Error(
      `${printParseErrorCode(first.error)} in ${source} at offset ${first.offset}`
    );
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`Expected a JSON object in ${source}`);
  }
  return value;
}

function parseManifest(manifestPath) {
  const raw = fs.readFileSync(manifestPath, 'utf8');
  const manifest = parseCompatibleJson(raw, manifestPath);
  const dependencies = Array.isArray(manifest.Dependencies)
    ? manifest.Dependencies.map(dep => ({
        id: dep.UniqueID || dep.UniqueId || '',
        minimumVersion: dep.MinimumVersion || '',
        required: dep.IsRequired !== false
      })).filter(dep => dep.id)
    : [];

  const contentPackFor = manifest.ContentPackFor?.UniqueID
    || manifest.ContentPackFor?.UniqueId
    || '';
  if (contentPackFor && !dependencies.some(dep => dep.id === contentPackFor)) {
    dependencies.unshift({
      id: contentPackFor,
      minimumVersion: manifest.ContentPackFor.MinimumVersion || '',
      required: true
    });
  }

  return {
    name: manifest.Name || path.basename(path.dirname(manifestPath)),
    version: manifest.Version || '',
    author: manifest.Author || '',
    description: manifest.Description || '',
    uniqueId: manifest.UniqueID || manifest.UniqueId || '',
    minimumApiVersion: manifest.MinimumApiVersion || '',
    minimumGameVersion: manifest.MinimumGameVersion || '',
    contentPackFor,
    entryDll: manifest.EntryDll || '',
    updateKeys: Array.isArray(manifest.UpdateKeys) ? manifest.UpdateKeys : [],
    dependencies,
    manifestPath
  };
}

function detectSmapi(gamePath) {
  const resolved = normalizePath(gamePath);
  if (!resolved || !looksLikeGamePath(resolved)) {
    return {
      installed: false,
      broken: false,
      version: '',
      gamePath: resolved,
      modsPath: resolved ? path.join(resolved, 'Mods') : null,
      reason: 'game-not-found'
    };
  }

  const launcherCandidates = [
    path.join(resolved, 'StardewModdingAPI'),
    path.join(resolved, 'StardewModdingAPI.exe'),
    path.join(resolved, 'StardewModdingAPI.dll')
  ];
  const hasLauncher = launcherCandidates.some(candidate => fs.existsSync(candidate));
  const hasInternalFiles = fs.existsSync(path.join(resolved, 'smapi-internal'));
  const modsPath = path.join(resolved, 'Mods');
  let version = '';

  if (fs.existsSync(modsPath)) {
    for (const manifestPath of walkForManifests(modsPath)) {
      try {
        const manifest = parseManifest(manifestPath);
        if (['SMAPI.ConsoleCommands', 'SMAPI.SaveBackup'].includes(manifest.uniqueId)) {
          version = manifest.version || version;
        }
      } catch {
        // A broken third-party manifest must not hide the SMAPI status.
      }
    }
  }

  const installed = hasLauncher && hasInternalFiles;
  return {
    installed,
    broken: hasLauncher !== hasInternalFiles,
    version,
    gamePath: resolved,
    modsPath,
    launcherPath: launcherCandidates.find(candidate => fs.existsSync(candidate)) || null,
    reason: installed ? '' : hasLauncher || hasInternalFiles ? 'partial-install' : 'not-installed'
  };
}

function inferDescription(mod, locale = 'zh') {
  const curated = CURATED_DESCRIPTIONS[mod.uniqueId];
  if (curated) return curated[locale] || curated.en;
  if (mod.description.trim()) return mod.description.trim();

  if (mod.contentPackFor) {
    return locale === 'zh'
      ? `这是 ${mod.contentPackFor} 使用的内容包。`
      : `A content pack loaded by ${mod.contentPackFor}.`;
  }
  if (mod.entryDll) {
    return locale === 'zh'
      ? '这是一个 SMAPI 功能模组；作者没有在清单中提供详细说明。'
      : 'A SMAPI code mod; its author did not include a detailed manifest description.';
  }
  return locale === 'zh'
    ? '作者没有在模组清单中提供说明。'
    : 'The author did not include a manifest description.';
}

function topLevelRoot(modsPath, manifestPath) {
  const relative = path.relative(modsPath, manifestPath);
  const first = relative.split(path.sep)[0];
  return path.join(modsPath, first);
}

function scanMods(modsPath, locale = 'zh') {
  const validation = validateModsPath(modsPath);
  if (!validation.valid) {
    throw new Error(`Invalid Mods path: ${validation.error}`);
  }

  const mods = [];
  const errors = [];
  for (const manifestPath of walkForManifests(validation.path)) {
    try {
      const mod = parseManifest(manifestPath);
      mod.rootPath = topLevelRoot(validation.path, manifestPath);
      mod.modPath = path.dirname(manifestPath);
      mod.relativePath = path.relative(validation.path, path.dirname(manifestPath));
      mod.explanation = inferDescription(mod, locale);
      mods.push(mod);
    } catch (error) {
      errors.push({ manifestPath, error: error.message });
    }
  }

  const installedIds = new Set(mods.map(mod => mod.uniqueId).filter(Boolean));
  for (const mod of mods) {
    mod.missingDependencies = mod.dependencies.filter(
      dependency => dependency.required && !installedIds.has(dependency.id)
    );
  }

  const modsByRoot = new Map();
  for (const mod of mods) {
    const members = modsByRoot.get(mod.rootPath) || [];
    members.push(mod);
    modsByRoot.set(mod.rootPath, members);
  }
  for (const members of modsByRoot.values()) {
    if (members.length < 2) continue;
    const bundle = {
      rootPath: members[0].rootPath,
      folder: path.basename(members[0].rootPath),
      memberCount: members.length,
      members: members.map(member => ({
        name: member.name,
        uniqueId: member.uniqueId,
        manifestPath: member.manifestPath
      }))
    };
    for (const member of members) member.bundle = bundle;
  }

  mods.sort((a, b) => a.name.localeCompare(b.name, locale === 'zh' ? 'zh-CN' : 'en'));
  return {
    path: validation.path,
    mods,
    errors,
    stats: {
      total: mods.length,
      codeMods: mods.filter(mod => mod.entryDll).length,
      contentPacks: mods.filter(mod => mod.contentPackFor).length,
      warnings: mods.filter(mod => mod.missingDependencies.length).length + errors.length
    }
  };
}

function safeZipEntry(entryName) {
  const normalized = entryName.replace(/\\/g, '/');
  if (!normalized || normalized.startsWith('/') || /^[A-Za-z]:\//.test(normalized)) return false;
  return !normalized.split('/').some(part => part === '..');
}

function inspectSmapiArchive(archivePath) {
  const base = {
    path: archivePath,
    file: path.basename(archivePath),
    isSmapi: false,
    version: '',
    platforms: []
  };
  if (path.extname(archivePath).toLowerCase() !== '.zip') return base;

  const zip = new AdmZip(archivePath);
  const entries = zip.getEntries();
  if (!entries.length || entries.some(entry => !safeZipEntry(entry.entryName))) {
    throw new Error('unsafe-or-empty-archive');
  }

  const normalizedEntries = entries.map(entry => entry.entryName.replace(/\\/g, '/'));
  const scriptNames = {
    darwin: 'install on macos.command',
    win32: 'install on windows.bat',
    linux: 'install on linux.sh'
  };
  const executableNames = {
    darwin: /(^|\/)internal\/macos\/smapi\.installer$/i,
    win32: /(^|\/)internal\/windows\/smapi\.installer\.exe$/i,
    linux: /(^|\/)internal\/linux\/smapi\.installer$/i
  };
  const scriptEntries = {};
  const executableEntries = {};
  for (const [platform, scriptName] of Object.entries(scriptNames)) {
    scriptEntries[platform] = normalizedEntries.find(entryName =>
      path.posix.basename(entryName).toLowerCase() === scriptName
    ) || '';
    executableEntries[platform] = normalizedEntries.find(entryName =>
      executableNames[platform].test(entryName)
    ) || '';
  }

  const platforms = Object.entries(scriptEntries)
    .filter(([platform, entryName]) => entryName && executableEntries[platform])
    .map(([platform]) => platform);
  if (!platforms.length) return base;

  const versionSource = `${base.file} ${normalizedEntries.slice(0, 20).join(' ')}`;
  const versionMatch = versionSource.match(/SMAPI[-\s]+(\d+(?:\.\d+){1,3})/i);
  return {
    ...base,
    isSmapi: true,
    version: versionMatch?.[1] || '',
    platforms,
    scriptEntries,
    executableEntries
  };
}

function extractSmapiInstaller(archivePath, destinationPath, platform = process.platform) {
  const inspection = inspectSmapiArchive(archivePath);
  if (!inspection.isSmapi) throw new Error('not-smapi-installer');
  const scriptEntry = inspection.scriptEntries[platform];
  const executableEntry = inspection.executableEntries[platform];
  if (!scriptEntry || !executableEntry) {
    throw new Error(`smapi-installer-does-not-support-${platform}`);
  }

  fs.mkdirSync(destinationPath, { recursive: true });
  const zip = new AdmZip(archivePath);
  zip.extractAllTo(destinationPath, true, false);
  const scriptPath = path.join(destinationPath, ...scriptEntry.split('/'));
  const executablePath = path.join(destinationPath, ...executableEntry.split('/'));
  if (!fs.existsSync(scriptPath) || !fs.existsSync(executablePath)) {
    throw new Error('smapi-installer-files-missing');
  }
  if (platform !== 'win32') {
    fs.chmodSync(scriptPath, 0o755);
    fs.chmodSync(executablePath, 0o755);
  }
  if (platform === 'darwin') {
    try {
      execFileSync('xattr', ['-r', '-d', 'com.apple.quarantine', path.dirname(scriptPath)], {
        stdio: 'ignore'
      });
    } catch {
      // The attribute is normally absent for files extracted by the app.
    }
  }
  return {
    ...inspection,
    scriptPath,
    executablePath,
    installerRoot: path.dirname(scriptPath)
  };
}

function sanitizeFolderName(name) {
  const sanitized = String(name || 'Installed Mod')
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '-')
    .trim()
    .replace(/[. ]+$/g, '');
  return sanitized && sanitized !== '.' && sanitized !== '..' ? sanitized : 'Installed Mod';
}

function copyDirectory(source, target) {
  fs.cpSync(source, target, {
    recursive: true,
    force: true,
    errorOnExist: false,
    verbatimSymlinks: false
  });
}

function makeTreeRemovable(target) {
  const stat = fs.lstatSync(target);
  if (stat.isSymbolicLink()) return;

  if (stat.isDirectory()) {
    // Some mod ZIPs preserve read-only directory modes (e.g. 0555). A directory
    // must be writable before its children can be unlinked on macOS/Linux.
    fs.chmodSync(target, stat.mode | 0o700);
    for (const entry of fs.readdirSync(target)) {
      makeTreeRemovable(path.join(target, entry));
    }
  } else {
    // Windows also needs the read-only bit cleared before a file can be removed.
    fs.chmodSync(target, stat.mode | 0o600);
  }
}

function timestampForFolder(date = new Date()) {
  const pad = value => String(value).padStart(2, '0');
  return [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
    '-',
    pad(date.getHours()),
    pad(date.getMinutes()),
    pad(date.getSeconds())
  ].join('');
}

function compareVersions(incoming, installed) {
  const leftText = String(incoming || '').trim().replace(/^v/i, '');
  const rightText = String(installed || '').trim().replace(/^v/i, '');
  if (leftText === rightText) return 0;

  const left = leftText.match(/\d+/g)?.map(Number);
  const right = rightText.match(/\d+/g)?.map(Number);
  if (!left || !right) return null;
  const length = Math.max(left.length, right.length);
  for (let index = 0; index < length; index += 1) {
    const difference = (left[index] || 0) - (right[index] || 0);
    if (difference) return difference > 0 ? 1 : -1;
  }
  return null;
}

function readArchiveManifests(archivePath) {
  const zip = new AdmZip(archivePath);
  const entries = zip.getEntries();
  if (!entries.length || entries.some(entry => !safeZipEntry(entry.entryName))) {
    throw new Error('unsafe-or-empty-archive');
  }

  const manifests = entries
    .filter(entry => !entry.isDirectory && path.posix.basename(
      entry.entryName.replace(/\\/g, '/')
    ).toLowerCase() === 'manifest.json')
    .map(entry => {
      const raw = entry.getData().toString('utf8');
      const manifest = parseCompatibleJson(raw, entry.entryName);
      return {
        name: manifest.Name || path.posix.basename(path.posix.dirname(entry.entryName)),
        uniqueId: manifest.UniqueID || manifest.UniqueId || '',
        version: manifest.Version || '',
        entryName: entry.entryName
      };
    });

  if (!manifests.length) throw new Error('missing-manifest');
  return manifests;
}

function previewArchives(modsPath, archivePaths) {
  const validation = validateModsPath(modsPath);
  if (!validation.valid) throw new Error(`Invalid Mods path: ${validation.error}`);

  const installed = scanMods(validation.path, 'en').mods;
  const installedById = new Map();
  for (const mod of installed) {
    if (!mod.uniqueId) continue;
    const matches = installedById.get(mod.uniqueId) || [];
    matches.push(mod);
    installedById.set(mod.uniqueId, matches);
  }

  const archives = archivePaths.map(archivePath => {
    const item = { path: archivePath, file: path.basename(archivePath), manifests: [] };
    if (path.extname(archivePath).toLowerCase() !== '.zip') {
      return { ...item, status: 'blocked', reason: 'unsupported-format' };
    }
    try {
      item.manifests = readArchiveManifests(archivePath);
      return item;
    } catch (error) {
      return { ...item, status: 'blocked', reason: error.message };
    }
  });

  const incomingById = new Map();
  for (const archive of archives) {
    for (const manifest of archive.manifests) {
      if (!manifest.uniqueId) continue;
      const matches = incomingById.get(manifest.uniqueId) || [];
      matches.push({ archive, manifest });
      incomingById.set(manifest.uniqueId, matches);
    }
  }

  for (const archive of archives) {
    if (archive.status === 'blocked') continue;
    archive.manifests = archive.manifests.map(manifest => {
      if (!manifest.uniqueId) return { ...manifest, status: 'new', installedVersion: '' };
      if ((incomingById.get(manifest.uniqueId) || []).length > 1) {
        return { ...manifest, status: 'conflict', conflict: 'duplicate-selection', installedVersion: '' };
      }

      const matches = installedById.get(manifest.uniqueId) || [];
      if (matches.length > 1) {
        return {
          ...manifest,
          status: 'conflict',
          conflict: 'duplicate-installed',
          installedVersion: matches.map(match => match.version).filter(Boolean).join(', ')
        };
      }
      if (!matches.length) return { ...manifest, status: 'new', installedVersion: '' };

      const installedVersion = matches[0].version;
      const comparison = compareVersions(manifest.version, installedVersion);
      const status = comparison === 0
        ? 'same'
        : comparison === 1
          ? 'upgrade'
          : comparison === -1
            ? 'downgrade'
            : 'changed';
      return { ...manifest, status, installedVersion };
    });

    archive.status = archive.manifests.some(manifest => manifest.status === 'conflict')
      ? 'blocked'
      : archive.manifests.every(manifest => manifest.status === 'same')
        ? 'same'
        : 'change';
    if (archive.status === 'blocked') archive.reason = 'unique-id-conflict';
  }

  return {
    archives,
    counts: {
      new: archives.flatMap(archive => archive.manifests).filter(item => item.status === 'new').length,
      upgrade: archives.flatMap(archive => archive.manifests).filter(item => item.status === 'upgrade').length,
      downgrade: archives.flatMap(archive => archive.manifests).filter(item => item.status === 'downgrade').length,
      same: archives.flatMap(archive => archive.manifests).filter(item => item.status === 'same').length,
      conflict: archives.flatMap(archive => archive.manifests).filter(item => item.status === 'conflict').length
    }
  };
}

function installArchives(modsPath, archivePaths) {
  const validation = validateModsPath(modsPath);
  if (!validation.valid) throw new Error(`Invalid Mods path: ${validation.error}`);

  const installedBefore = scanMods(validation.path, 'en').mods;
  const rootsByUniqueId = new Map(
    installedBefore.filter(mod => mod.uniqueId).map(mod => [mod.uniqueId, mod.rootPath])
  );
  const backupPath = path.join(validation.path, BACKUP_FOLDER, timestampForFolder());
  const result = { installed: [], skipped: [], backups: [] };

  for (const archivePath of archivePaths) {
    const archiveName = path.basename(archivePath);
    if (path.extname(archivePath).toLowerCase() !== '.zip') {
      result.skipped.push({ file: archiveName, reason: 'unsupported-format' });
      continue;
    }

    const tempPath = fs.mkdtempSync(path.join(os.tmpdir(), 'valley-mod-manager-'));
    try {
      const zip = new AdmZip(archivePath);
      const entries = zip.getEntries();
      if (!entries.length || entries.some(entry => !safeZipEntry(entry.entryName))) {
        result.skipped.push({ file: archiveName, reason: 'unsafe-or-empty-archive' });
        continue;
      }
      zip.extractAllTo(tempPath, true, false);
      fs.rmSync(path.join(tempPath, '__MACOSX'), { recursive: true, force: true });

      const manifests = walkForManifests(tempPath);
      if (!manifests.length) {
        result.skipped.push({ file: archiveName, reason: 'missing-manifest' });
        continue;
      }

      const rootManifest = manifests.find(manifest => path.dirname(manifest) === tempPath);
      let installUnits;
      if (rootManifest) {
        const parsed = parseManifest(rootManifest);
        installUnits = [{
          source: tempPath,
          preferredName: sanitizeFolderName(parsed.name || path.basename(archivePath, '.zip')),
          manifests
        }];
      } else {
        const topFolders = unique(manifests.map(manifest => {
          const relative = path.relative(tempPath, manifest);
          return relative.split(path.sep)[0];
        })).filter(name => name !== '__MACOSX');
        installUnits = topFolders.map(folderName => ({
          source: path.join(tempPath, folderName),
          preferredName: sanitizeFolderName(folderName),
          manifests: manifests.filter(manifest => {
            const relative = path.relative(tempPath, manifest);
            return relative.split(path.sep)[0] === folderName;
          })
        }));
      }

      for (const unit of installUnits) {
        const parsedManifests = unit.manifests.map(parseManifest);
        const matchingRoots = unique(parsedManifests
          .map(manifest => rootsByUniqueId.get(manifest.uniqueId))
          .filter(Boolean));

        let target;
        if (matchingRoots.length === 1) {
          target = matchingRoots[0];
        } else {
          target = path.join(validation.path, unit.preferredName);
        }

        if (fs.existsSync(target)) {
          fs.mkdirSync(backupPath, { recursive: true });
          const backupTarget = path.join(backupPath, path.basename(target));
          copyDirectory(target, backupTarget);
          result.backups.push(backupTarget);
          makeTreeRemovable(target);
          fs.rmSync(target, { recursive: true, force: true });
        }

        copyDirectory(unit.source, target);
        result.installed.push({
          folder: path.basename(target),
          names: parsedManifests.map(manifest => manifest.name),
          uniqueIds: parsedManifests.map(manifest => manifest.uniqueId).filter(Boolean)
        });
        for (const manifest of parsedManifests) {
          if (manifest.uniqueId) rootsByUniqueId.set(manifest.uniqueId, target);
        }
      }
    } catch (error) {
      result.skipped.push({ file: archiveName, reason: 'install-error', detail: error.message });
    } finally {
      fs.rmSync(tempPath, { recursive: true, force: true });
    }
  }

  return result;
}

function uninstallMod(modsPath, manifestPath) {
  const validation = validateModsPath(modsPath);
  if (!validation.valid) throw new Error(`Invalid Mods path: ${validation.error}`);

  const requestedManifest = path.resolve(String(manifestPath || ''));
  const scan = scanMods(validation.path, 'en');
  const selected = scan.mods.find(mod => path.resolve(mod.manifestPath) === requestedManifest);
  if (!selected) throw new Error('The selected mod is no longer installed.');

  const bundleMembers = scan.mods.filter(mod => mod.rootPath === selected.rootPath);
  const isBundle = bundleMembers.length > 1;
  const target = path.resolve(isBundle ? selected.rootPath : selected.modPath);
  const relativeTarget = path.relative(validation.path, target);
  if (!relativeTarget || relativeTarget.startsWith('..') || path.isAbsolute(relativeTarget)) {
    throw new Error('Refusing to remove a folder outside the selected Mods directory.');
  }

  const affectedMods = scan.mods
    .filter(mod => {
      const relative = path.relative(target, mod.manifestPath);
      return relative && !relative.startsWith('..') && !path.isAbsolute(relative);
    })
    .map(mod => ({ name: mod.name, uniqueId: mod.uniqueId }));

  makeTreeRemovable(target);
  fs.rmSync(target, { recursive: true, force: true });

  return {
    name: selected.name,
    uniqueId: selected.uniqueId,
    removedPath: target,
    isBundle,
    bundleFolder: isBundle ? path.basename(selected.rootPath) : '',
    affectedMods
  };
}

module.exports = {
  BACKUP_FOLDER,
  detectGamePaths,
  detectModsPaths,
  detectSmapi,
  extractSmapiInstaller,
  getCandidateGamePaths,
  getCandidateModsPaths,
  inferDescription,
  installArchives,
  inspectSmapiArchive,
  makeTreeRemovable,
  parseManifest,
  parseCompatibleJson,
  previewArchives,
  safeZipEntry,
  sanitizeFolderName,
  scanMods,
  uninstallMod,
  validateModsPath,
  walkForManifests
};
