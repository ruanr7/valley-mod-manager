'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const AdmZip = require('adm-zip');
const {
  BACKUP_FOLDER,
  detectSmapi,
  extractSmapiInstaller,
  installArchives,
  inspectSmapiArchive,
  parseCompatibleJson,
  previewArchives,
  safeZipEntry,
  sanitizeFolderName,
  scanMods,
  uninstallMod,
  validateModsPath
} = require('../src/mod-service');

function tempDirectory(t) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'valley-mod-manager-test-'));
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  return directory;
}

function writeManifest(directory, manifest) {
  fs.mkdirSync(directory, { recursive: true });
  fs.writeFileSync(
    path.join(directory, 'manifest.json'),
    JSON.stringify(manifest, null, 2),
    'utf8'
  );
}

function createModZip(zipPath, folderName, manifest, extraFiles = {}) {
  const zip = new AdmZip();
  zip.addFile(`${folderName}/manifest.json`, Buffer.from(JSON.stringify(manifest, null, 2)));
  for (const [fileName, content] of Object.entries(extraFiles)) {
    zip.addFile(`${folderName}/${fileName}`, Buffer.from(content));
  }
  zip.writeZip(zipPath);
}

test('scans manifests and reports missing required dependencies', t => {
  const modsPath = tempDirectory(t);
  writeManifest(path.join(modsPath, 'ExampleMod'), {
    Name: 'Example Mod',
    Author: 'Tester',
    Version: '1.2.3',
    UniqueID: 'Example.Mod',
    EntryDll: 'Example.dll',
    Dependencies: [
      { UniqueID: 'Required.Framework', MinimumVersion: '2.0.0' },
      { UniqueID: 'Optional.Helper', IsRequired: false }
    ]
  });

  const result = scanMods(modsPath, 'en');
  assert.equal(result.stats.total, 1);
  assert.equal(result.stats.codeMods, 1);
  assert.equal(result.stats.warnings, 1);
  assert.deepEqual(result.mods[0].missingDependencies, [
    { id: 'Required.Framework', minimumVersion: '2.0.0', required: true }
  ]);
});

test('installs a ZIP and backs up the old folder on update', t => {
  const root = tempDirectory(t);
  const modsPath = path.join(root, 'Mods');
  fs.mkdirSync(modsPath);
  const zipV1 = path.join(root, 'example-v1.zip');
  const zipV2 = path.join(root, 'example-v2.zip');

  createModZip(zipV1, 'ExampleMod', {
    Name: 'Example Mod', Author: 'Tester', Version: '1.0.0', UniqueID: 'Example.Mod', EntryDll: 'Example.dll'
  }, { 'version.txt': 'one' });
  createModZip(zipV2, 'RenamedArchiveFolder', {
    Name: 'Example Mod', Author: 'Tester', Version: '2.0.0', UniqueID: 'Example.Mod', EntryDll: 'Example.dll'
  }, { 'version.txt': 'two' });

  const first = installArchives(modsPath, [zipV1]);
  assert.equal(first.installed.length, 1);
  assert.equal(fs.readFileSync(path.join(modsPath, 'ExampleMod', 'version.txt'), 'utf8'), 'one');

  const second = installArchives(modsPath, [zipV2]);
  assert.equal(second.installed.length, 1);
  assert.equal(second.backups.length, 1);
  assert.equal(fs.readFileSync(path.join(modsPath, 'ExampleMod', 'version.txt'), 'utf8'), 'two');
  assert.ok(second.backups[0].includes(BACKUP_FOLDER));
  assert.equal(fs.readFileSync(path.join(second.backups[0], 'version.txt'), 'utf8'), 'one');
});

test('previews duplicate, upgrade, downgrade, and UniqueID conflicts', t => {
  const root = tempDirectory(t);
  const modsPath = path.join(root, 'Mods');
  fs.mkdirSync(modsPath);
  const versions = {};
  for (const version of ['0.9.0', '1.0.0', '2.0.0']) {
    const zipPath = path.join(root, `example-${version}.zip`);
    createModZip(zipPath, 'ExampleMod', {
      Name: 'Example Mod', Author: 'Tester', Version: version,
      UniqueID: 'Example.Mod', EntryDll: 'Example.dll'
    });
    versions[version] = zipPath;
  }

  installArchives(modsPath, [versions['1.0.0']]);
  const preview = previewArchives(modsPath, [
    versions['1.0.0'], versions['2.0.0'], versions['0.9.0']
  ]);
  assert.equal(preview.archives.every(archive => archive.status === 'blocked'), true);
  assert.equal(preview.counts.conflict, 3);

  assert.equal(previewArchives(modsPath, [versions['1.0.0']]).archives[0].status, 'same');
  assert.equal(previewArchives(modsPath, [versions['2.0.0']]).archives[0].manifests[0].status, 'upgrade');
  assert.equal(previewArchives(modsPath, [versions['0.9.0']]).archives[0].manifests[0].status, 'downgrade');

  writeManifest(path.join(modsPath, 'DuplicateCopy'), {
    Name: 'Duplicate Copy', Author: 'Tester', Version: '1.0.0', UniqueID: 'Example.Mod'
  });
  const conflict = previewArchives(modsPath, [versions['2.0.0']]);
  assert.equal(conflict.archives[0].status, 'blocked');
  assert.equal(conflict.archives[0].manifests[0].conflict, 'duplicate-installed');
});

test('accepts SMAPI-style comments and trailing commas in manifests', t => {
  const root = tempDirectory(t);
  const modsPath = path.join(root, 'Mods');
  const zipPath = path.join(root, 'compatible-json.zip');
  fs.mkdirSync(modsPath);
  const rawManifest = `{
    // Some published SMAPI mods contain comments or trailing commas.
    "Name": "Compatible JSON Mod",
    "Author": "Tester",
    "Version": "1.0.0",
    "UniqueID": "Example.CompatibleJson",
  }`;
  const zip = new AdmZip();
  zip.addFile('CompatibleJson/manifest.json', Buffer.from(rawManifest));
  zip.writeZip(zipPath);

  assert.equal(parseCompatibleJson(rawManifest).UniqueID, 'Example.CompatibleJson');
  const preview = previewArchives(modsPath, [zipPath]);
  assert.equal(preview.archives[0].status, 'change');
  assert.equal(preview.archives[0].manifests[0].status, 'new');
  assert.equal(installArchives(modsPath, [zipPath]).installed.length, 1);
  assert.equal(scanMods(modsPath, 'en').mods[0].uniqueId, 'Example.CompatibleJson');
  assert.throws(() => parseCompatibleJson('{ "Name": }'), /ValueExpected/);
});

test('rejects unsafe ZIP paths and sanitizes target names', () => {
  assert.equal(safeZipEntry('../outside.txt'), false);
  assert.equal(safeZipEntry('/absolute/file.txt'), false);
  assert.equal(safeZipEntry('C:/absolute/file.txt'), false);
  assert.equal(safeZipEntry('GoodMod/manifest.json'), true);
  assert.equal(sanitizeFolderName('Bad:/Name*'), 'Bad--Name-');
});

test('validates writable Mods directories', t => {
  const directory = tempDirectory(t);
  assert.equal(validateModsPath(directory).valid, true);
  assert.equal(validateModsPath(path.join(directory, 'missing')).valid, false);
});

test('permanently uninstalls an entire read-only bundle', t => {
  const modsPath = tempDirectory(t);
  const selectedPath = path.join(modsPath, 'Bundle', 'SelectedMod');
  const siblingPath = path.join(modsPath, 'Bundle', 'SiblingMod');
  writeManifest(selectedPath, {
    Name: 'Selected Mod', Author: 'Tester', Version: '1.0.0', UniqueID: 'Example.Selected'
  });
  writeManifest(siblingPath, {
    Name: 'Sibling Mod', Author: 'Tester', Version: '1.0.0', UniqueID: 'Example.Sibling'
  });
  fs.writeFileSync(path.join(selectedPath, 'content.json'), '{}', 'utf8');
  fs.mkdirSync(path.join(selectedPath, 'i18n'));
  fs.writeFileSync(path.join(selectedPath, 'i18n', 'default.json'), '{}', 'utf8');
  fs.chmodSync(path.join(selectedPath, 'i18n'), 0o555);
  fs.chmodSync(selectedPath, 0o555);

  const selected = scanMods(modsPath, 'en').mods.find(mod => mod.uniqueId === 'Example.Selected');
  assert.equal(selected.bundle.memberCount, 2);
  assert.deepEqual(
    selected.bundle.members.map(member => member.uniqueId).sort(),
    ['Example.Selected', 'Example.Sibling']
  );
  const result = uninstallMod(modsPath, selected.manifestPath);

  assert.equal(fs.existsSync(selectedPath), false);
  assert.equal(fs.existsSync(siblingPath), false);
  assert.equal(fs.existsSync(path.join(modsPath, 'Bundle')), false);
  assert.equal('backupPath' in result, false);
  assert.equal(fs.existsSync(path.join(modsPath, BACKUP_FOLDER)), false);
  assert.equal(result.isBundle, true);
  assert.equal(result.bundleFolder, 'Bundle');
  assert.deepEqual(
    result.affectedMods.map(mod => mod.uniqueId).sort(),
    ['Example.Selected', 'Example.Sibling']
  );
});

test('detects an installed SMAPI version from its launcher and bundled mods', t => {
  const gamePath = tempDirectory(t);
  fs.writeFileSync(path.join(gamePath, 'Stardew Valley'), '', 'utf8');
  fs.writeFileSync(path.join(gamePath, 'StardewModdingAPI'), '', 'utf8');
  fs.mkdirSync(path.join(gamePath, 'smapi-internal'));
  writeManifest(path.join(gamePath, 'Mods', 'ConsoleCommands'), {
    Name: 'Console Commands', Author: 'SMAPI', Version: '4.5.2',
    UniqueID: 'SMAPI.ConsoleCommands', EntryDll: 'ConsoleCommands.dll'
  });

  const status = detectSmapi(gamePath);
  assert.equal(status.installed, true);
  assert.equal(status.broken, false);
  assert.equal(status.version, '4.5.2');
  assert.equal(status.modsPath, path.join(gamePath, 'Mods'));
});

test('recognizes and safely extracts an official-structure SMAPI installer ZIP', t => {
  const root = tempDirectory(t);
  const archivePath = path.join(root, 'SMAPI-4.5.2-installer.zip');
  const destinationPath = path.join(root, 'extracted');
  const zip = new AdmZip();
  zip.addFile('SMAPI 4.5.2 installer/install on macOS.command', Buffer.from('#!/bin/sh\n'));
  zip.addFile('SMAPI 4.5.2 installer/install on Windows.bat', Buffer.from('@echo off\r\n'));
  zip.addFile('SMAPI 4.5.2 installer/internal/macOS/SMAPI.Installer', Buffer.from('installer'));
  zip.addFile('SMAPI 4.5.2 installer/internal/windows/SMAPI.Installer.exe', Buffer.from('installer'));
  zip.writeZip(archivePath);

  const inspection = inspectSmapiArchive(archivePath);
  assert.equal(inspection.isSmapi, true);
  assert.equal(inspection.version, '4.5.2');
  assert.deepEqual(inspection.platforms.sort(), ['darwin', 'win32']);

  const extracted = extractSmapiInstaller(archivePath, destinationPath, 'darwin');
  assert.equal(fs.existsSync(extracted.scriptPath), true);
  assert.equal(fs.existsSync(extracted.executablePath), true);
  assert.equal(path.basename(extracted.scriptPath), 'install on macOS.command');
});
