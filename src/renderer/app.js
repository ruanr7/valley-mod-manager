'use strict';

const translations = {
  zh: {
    library: '模组库', privacy: '离线扫描，不上传模组列表', installedMods: '已安装模组',
    installedSubtitle: '查看版本、用途与缺失依赖', openFolder: '打开文件夹', refresh: '刷新',
    installZip: '安装 ZIP', modsFolder: 'Mods 文件夹', detecting: '正在自动查找…', change: '更改',
    dropTitle: '把 MOD 或 SMAPI ZIP 拖到这里', dropSubtitle: '自动识别类型并安装；Mod 更新前会备份旧版本',
    notFound: '没有自动找到星露谷 Mods 文件夹', notFoundHelp: '请选择 Mods 文件夹，或在下方粘贴完整路径。',
    pathPlaceholder: '完整 Mods 文件夹路径', usePath: '使用此路径', total: '总计', codeMods: '功能模组',
    contentPacks: '内容包', warnings: '需要注意', search: '搜索名称、作者或 ID', all: '全部',
    hasWarnings: '有警告', emptyTitle: '这里还没有模组', emptySubtitle: '拖入 ZIP，或者把模组解压到 Mods 文件夹后刷新。',
    unknownAuthor: '未知作者', noVersion: '无版本', missing: '缺少依赖', pathError: '这个文件夹不可用或没有写入权限。',
    scanError: '扫描失败', installing: '正在安装…', installDone: '安装完成', installedFolders: '个文件夹',
    skipped: '跳过', selectPathFirst: '请先选择 Mods 文件夹。', noZip: '请拖入 ZIP 文件。',
    refreshDone: '模组列表已刷新。', note: '备注', editNote: '备注', save: '保存', cancel: '取消',
    notePlaceholder: '例如：春季存档在用、不要更新到 2.0……', noteSaved: '备注已保存。',
    uninstall: '卸载', uninstallConfirm: '确定永久卸载“{name}”吗？模组文件会直接删除，无法从管理器恢复。',
    uninstallBundleConfirm: '“{name}”属于组合 Mod，将一起永久删除以下 {count} 个组件：\n\n{members}\n\n删除后无法从管理器恢复。确定继续吗？',
    bundleBadge: '组合 Mod · {count} 个组件', uninstallDone: '已永久卸载', actionFailed: '操作失败',
    checkingInstall: '正在检查版本与重复项…', newMod: '新增', upgrade: '升级', downgrade: '降级 ⚠',
    sameVersion: '相同版本', changedVersion: '版本变化', conflict: '冲突',
    installPreview: '安装前检查：\n\n{items}\n\n确定执行这些变更吗？',
    sameVersionPrompt: '以下 Mod 已安装相同版本，默认应跳过：\n\n{items}\n\n选择“确定”将强制重装；选择“取消”将跳过。',
    blockedInstall: '以下文件存在冲突或无法读取，已阻止安装：\n\n{items}',
    nothingToInstall: '没有需要安装的变更。', checkingSmapi: '正在检测 SMAPI…',
    smapiHelp: 'SMAPI 是运行星露谷功能模组所需的加载器。', recheck: '重新检测',
    downloadSmapi: '下载官方 SMAPI', installSmapiZip: '安装 SMAPI ZIP',
    smapiInstalled: '已安装 SMAPI {version}', smapiInstalledUnknown: '已安装 SMAPI',
    smapiMissing: '未检测到 SMAPI', smapiBroken: 'SMAPI 安装可能不完整',
    smapiMissingHelp: '请从 smapi.io 下载官方安装包，再把 ZIP 拖进这里。',
    smapiBrokenHelp: '检测到部分 SMAPI 文件，建议用最新官方安装包重新安装。',
    gameMissingHelp: '未找到星露谷游戏目录；请先选择 Mods 文件夹或确认游戏已安装。',
    smapiConfirm: '检测到官方结构的 SMAPI {version} 安装包。\n\n管理器将解压并启动它自带的安装程序，目标游戏目录：\n{gamePath}\n\n请仅在 ZIP 来自 smapi.io、Nexus、CurseForge 或 SMAPI 官方 GitHub 时继续。',
    smapiLaunched: 'SMAPI 安装程序已启动；完成后请点击“重新检测”。',
    smapiNeedsGame: '已识别 SMAPI 安装包，但尚未找到星露谷游戏目录。',
    smapiPlatformUnsupported: '这个 SMAPI 安装包不支持当前系统。'
  },
  en: {
    library: 'Library', privacy: 'Scans offline; your mod list stays local', installedMods: 'Installed mods',
    installedSubtitle: 'Review versions, purpose, and missing dependencies', openFolder: 'Open folder', refresh: 'Refresh',
    installZip: 'Install ZIP', modsFolder: 'Mods folder', detecting: 'Detecting automatically…', change: 'Change',
    dropTitle: 'Drop mod or SMAPI ZIP files here', dropSubtitle: 'Detects the type and installs it; mod updates are backed up first',
    notFound: 'Stardew Valley Mods folder was not found', notFoundHelp: 'Choose the Mods folder or paste its full path below.',
    pathPlaceholder: 'Full path to the Mods folder', usePath: 'Use this path', total: 'Total', codeMods: 'Code mods',
    contentPacks: 'Content packs', warnings: 'Needs attention', search: 'Search name, author, or ID', all: 'All',
    hasWarnings: 'Warnings', emptyTitle: 'No mods here yet', emptySubtitle: 'Drop a ZIP here, or extract mods into the Mods folder and refresh.',
    unknownAuthor: 'Unknown author', noVersion: 'No version', missing: 'Missing dependency', pathError: 'That folder is unavailable or not writable.',
    scanError: 'Scan failed', installing: 'Installing…', installDone: 'Install complete', installedFolders: 'folder(s)',
    skipped: 'skipped', selectPathFirst: 'Choose a Mods folder first.', noZip: 'Please drop ZIP files.',
    refreshDone: 'Mod library refreshed.', note: 'Note', editNote: 'Note', save: 'Save', cancel: 'Cancel',
    notePlaceholder: 'Example: used by my spring save; do not update to 2.0…', noteSaved: 'Note saved.',
    uninstall: 'Uninstall', uninstallConfirm: 'Permanently uninstall “{name}”? Its files will be deleted without a recovery backup.',
    uninstallBundleConfirm: '“{name}” belongs to a mod bundle. All {count} components below will be permanently deleted:\n\n{members}\n\nThey cannot be restored by the manager. Continue?',
    bundleBadge: 'Mod bundle · {count} components', uninstallDone: 'Permanently uninstalled', actionFailed: 'Action failed',
    checkingInstall: 'Checking versions and duplicates…', newMod: 'New', upgrade: 'Upgrade', downgrade: 'Downgrade ⚠',
    sameVersion: 'Same version', changedVersion: 'Version changed', conflict: 'Conflict',
    installPreview: 'Pre-install check:\n\n{items}\n\nApply these changes?',
    sameVersionPrompt: 'These mods already have the same version and should be skipped by default:\n\n{items}\n\nChoose OK to force reinstall, or Cancel to skip.',
    blockedInstall: 'These files conflict or could not be read, so installation was blocked:\n\n{items}',
    nothingToInstall: 'There are no changes to install.', checkingSmapi: 'Checking SMAPI…',
    smapiHelp: 'SMAPI is the mod loader required by Stardew Valley code mods.', recheck: 'Recheck',
    downloadSmapi: 'Download official SMAPI', installSmapiZip: 'Install SMAPI ZIP',
    smapiInstalled: 'SMAPI {version} installed', smapiInstalledUnknown: 'SMAPI installed',
    smapiMissing: 'SMAPI not detected', smapiBroken: 'SMAPI installation may be incomplete',
    smapiMissingHelp: 'Download the official installer from smapi.io, then drop its ZIP here.',
    smapiBrokenHelp: 'Some SMAPI files were found. Reinstall using the latest official installer.',
    gameMissingHelp: 'Stardew Valley was not found. Choose the Mods folder or verify the game installation.',
    smapiConfirm: 'An SMAPI {version} package with the official installer structure was detected.\n\nThe manager will extract and launch its bundled installer for:\n{gamePath}\n\nContinue only if the ZIP came from smapi.io, Nexus, CurseForge, or the official SMAPI GitHub.',
    smapiLaunched: 'The SMAPI installer was launched. Click “Recheck” after it finishes.',
    smapiNeedsGame: 'The SMAPI package was recognized, but Stardew Valley was not found.',
    smapiPlatformUnsupported: 'This SMAPI package does not support the current platform.'
  }
};

const state = {
  locale: localStorage.getItem('locale') === 'en' ? 'en' : 'zh',
  modsPath: null,
  gamePath: null,
  smapi: null,
  platform: null,
  mods: [],
  stats: null,
  filter: 'all',
  search: ''
};

const elements = {
  pathText: document.querySelector('#pathText'), pathDot: document.querySelector('#pathDot'),
  setupPanel: document.querySelector('#setupPanel'), manualPathInput: document.querySelector('#manualPathInput'),
  modList: document.querySelector('#modList'), emptyState: document.querySelector('#emptyState'),
  dropZone: document.querySelector('#dropZone'), toast: document.querySelector('#toast'),
  totalStat: document.querySelector('#totalStat'), codeStat: document.querySelector('#codeStat'),
  packStat: document.querySelector('#packStat'), warningStat: document.querySelector('#warningStat'),
  searchInput: document.querySelector('#searchInput'), languageButton: document.querySelector('#languageButton'),
  smapiPanel: document.querySelector('.smapi-panel'), smapiDot: document.querySelector('#smapiDot'),
  smapiStatusText: document.querySelector('#smapiStatusText'), smapiStatusHelp: document.querySelector('#smapiStatusHelp')
};

function t(key) { return translations[state.locale][key] || key; }

function applyTranslations() {
  document.documentElement.lang = state.locale === 'zh' ? 'zh-CN' : 'en';
  document.querySelectorAll('[data-i18n]').forEach(node => { node.textContent = t(node.dataset.i18n); });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(node => { node.placeholder = t(node.dataset.i18nPlaceholder); });
  elements.languageButton.textContent = state.locale === 'zh' ? 'EN' : '中文';
}

let toastTimer;
function showToast(message, type = 'success') {
  clearTimeout(toastTimer);
  elements.toast.textContent = message;
  elements.toast.classList.remove('hidden', 'error');
  if (type === 'error') elements.toast.classList.add('error');
  toastTimer = setTimeout(() => elements.toast.classList.add('hidden'), 4200);
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>'"]/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
  })[char]);
}

function setPath(modsPath) {
  state.modsPath = modsPath || null;
  elements.pathText.textContent = modsPath || t('detecting');
  elements.pathDot.classList.toggle('ready', Boolean(modsPath));
  elements.setupPanel.classList.toggle('hidden', Boolean(modsPath));
  elements.dropZone.classList.toggle('disabled', !modsPath && !state.gamePath);
  document.querySelector('#openFolderButton').disabled = !modsPath;
  document.querySelector('#refreshButton').disabled = !modsPath;
  document.querySelector('#installButton').disabled = !modsPath;
}

function renderSmapi() {
  const status = state.smapi;
  elements.smapiPanel.classList.remove('missing', 'broken');
  elements.smapiDot.classList.toggle('ready', Boolean(status?.installed));
  if (!status || status.reason === 'game-not-found') {
    elements.smapiPanel.classList.add('missing');
    elements.smapiStatusText.textContent = t('smapiMissing');
    elements.smapiStatusHelp.textContent = t('gameMissingHelp');
    return;
  }
  if (status.installed) {
    elements.smapiStatusText.textContent = status.version
      ? t('smapiInstalled').replace('{version}', status.version)
      : t('smapiInstalledUnknown');
    elements.smapiStatusHelp.textContent = t('smapiHelp');
    return;
  }
  if (status.broken) {
    elements.smapiPanel.classList.add('broken');
    elements.smapiStatusText.textContent = t('smapiBroken');
    elements.smapiStatusHelp.textContent = t('smapiBrokenHelp');
    return;
  }
  elements.smapiPanel.classList.add('missing');
  elements.smapiStatusText.textContent = t('smapiMissing');
  elements.smapiStatusHelp.textContent = t('smapiMissingHelp');
}

async function refreshSmapi() {
  state.smapi = await window.valleyMods.smapiStatus(state.gamePath);
  if (state.smapi.gamePath) state.gamePath = state.smapi.gamePath;
  renderSmapi();
  elements.dropZone.classList.toggle('disabled', !state.modsPath && !state.gamePath);

  if (state.smapi.installed && !state.modsPath && state.smapi.modsPath) {
    const result = await window.valleyMods.setPath(state.smapi.modsPath);
    if (!result.error) {
      setPath(result.path);
      await refresh();
    }
  }
}

function renderStats() {
  const stats = state.stats || { total: 0, codeMods: 0, contentPacks: 0, warnings: 0 };
  elements.totalStat.textContent = stats.total;
  elements.codeStat.textContent = stats.codeMods;
  elements.packStat.textContent = stats.contentPacks;
  elements.warningStat.textContent = stats.warnings;
}

function filteredMods() {
  const needle = state.search.trim().toLocaleLowerCase();
  return state.mods.filter(mod => {
    const filterMatches = state.filter === 'all'
      || (state.filter === 'warnings' && mod.missingDependencies.length)
      || (state.filter === 'content' && mod.contentPackFor);
    if (!filterMatches) return false;
    if (!needle) return true;
    return [mod.name, mod.author, mod.uniqueId, mod.description, mod.relativePath, mod.note]
      .join(' ')
      .toLocaleLowerCase()
      .includes(needle);
  });
}

function modCard(mod) {
  const warnings = mod.missingDependencies.map(dependency => {
    const version = dependency.minimumVersion ? ` ≥ ${dependency.minimumVersion}` : '';
    return `${t('missing')}: ${dependency.id}${version}`;
  });
  const typeLabel = mod.contentPackFor
    ? `${t('contentPacks')}: ${mod.contentPackFor}`
    : 'SMAPI';
  return `
    <article class="mod-card ${warnings.length ? 'has-warning' : ''}" data-manifest-path="${escapeHtml(mod.manifestPath)}">
      <div class="mod-header">
        <div class="mod-title">
          <h3 title="${escapeHtml(mod.name)}">${escapeHtml(mod.name)}</h3>
          <p>${escapeHtml(mod.author || t('unknownAuthor'))}</p>
        </div>
        <span class="version-pill">${escapeHtml(mod.version || t('noVersion'))}</span>
      </div>
      <p class="mod-description">${escapeHtml(mod.explanation)}</p>
      <div class="mod-meta">
        ${mod.uniqueId ? `<span class="meta-pill" title="${escapeHtml(mod.uniqueId)}">${escapeHtml(mod.uniqueId)}</span>` : ''}
        <span class="meta-pill" title="${escapeHtml(typeLabel)}">${escapeHtml(typeLabel)}</span>
        ${mod.bundle ? `<span class="meta-pill bundle-pill">${escapeHtml(t('bundleBadge').replace('{count}', mod.bundle.memberCount))}</span>` : ''}
      </div>
      ${warnings.length ? `<div class="warning-box">${warnings.map(escapeHtml).join('<br>')}</div>` : ''}
      ${mod.note ? `<div class="mod-note"><strong>${t('note')}</strong><span>${escapeHtml(mod.note)}</span></div>` : ''}
      <div class="mod-actions">
        <button class="card-button" type="button" data-action="edit-note">${t('editNote')}</button>
        <button class="card-button danger-button" type="button" data-action="uninstall">${t('uninstall')}</button>
      </div>
      <div class="note-editor hidden">
        <textarea maxlength="2000" placeholder="${escapeHtml(t('notePlaceholder'))}">${escapeHtml(mod.note || '')}</textarea>
        <div>
          <button class="card-button" type="button" data-action="cancel-note">${t('cancel')}</button>
          <button class="card-button save-note-button" type="button" data-action="save-note">${t('save')}</button>
        </div>
      </div>
    </article>`;
}

function renderMods() {
  const mods = filteredMods();
  elements.modList.innerHTML = mods.map(modCard).join('');
  elements.modList.classList.toggle('hidden', mods.length === 0);
  elements.emptyState.classList.toggle('hidden', mods.length !== 0);
}

async function refresh(showConfirmation = false) {
  if (!state.modsPath) return;
  const response = await window.valleyMods.scan(state.modsPath, state.locale);
  if (response.error) {
    showToast(`${t('scanError')}: ${response.error}`, 'error');
    return;
  }
  state.mods = response.data.mods;
  state.stats = response.data.stats;
  renderStats();
  renderMods();
  if (showConfirmation) showToast(t('refreshDone'));
}

async function choosePath() {
  const result = await window.valleyMods.choosePath();
  if (!result) return;
  if (result.error) return showToast(t('pathError'), 'error');
  setPath(result.path);
  await refreshSmapi();
  await refresh();
}

async function installModFiles(paths) {
  if (!state.modsPath) return showToast(t('selectPathFirst'), 'error');
  const zips = paths.filter(filePath => filePath.toLowerCase().endsWith('.zip'));
  if (!zips.length) return showToast(t('noZip'), 'error');

  showToast(t('checkingInstall'));
  const previewResponse = await window.valleyMods.previewInstall(state.modsPath, zips);
  if (previewResponse.error) return showToast(previewResponse.error, 'error');

  const statusLabel = status => ({
    new: t('newMod'), upgrade: t('upgrade'), downgrade: t('downgrade'),
    same: t('sameVersion'), changed: t('changedVersion'), conflict: t('conflict')
  })[status] || status;
  const describeArchive = archive => {
    const lines = archive.manifests.length
      ? archive.manifests.map(manifest => {
          const versions = manifest.installedVersion
            ? ` ${manifest.installedVersion || '?'} → ${manifest.version || '?'}`
            : manifest.version ? ` ${manifest.version}` : '';
          return `  • ${manifest.name}: ${statusLabel(manifest.status)}${versions}`;
        })
      : [`  • ${archive.reason || t('actionFailed')}`];
    return `${archive.file}\n${lines.join('\n')}`;
  };

  const preview = previewResponse.data.archives;
  const blocked = preview.filter(archive => archive.status === 'blocked');
  const changes = preview.filter(archive => archive.status === 'change');
  const same = preview.filter(archive => archive.status === 'same');
  const selectedPaths = [];

  if (blocked.length) {
    window.alert(t('blockedInstall').replace('{items}', blocked.map(describeArchive).join('\n\n')));
  }
  if (changes.length) {
    const confirmed = window.confirm(
      t('installPreview').replace('{items}', changes.map(describeArchive).join('\n\n'))
    );
    if (confirmed) selectedPaths.push(...changes.map(archive => archive.path));
  }
  if (same.length) {
    const forceReinstall = window.confirm(
      t('sameVersionPrompt').replace('{items}', same.map(describeArchive).join('\n\n'))
    );
    if (forceReinstall) selectedPaths.push(...same.map(archive => archive.path));
  }
  if (!selectedPaths.length) return showToast(t('nothingToInstall'));

  showToast(t('installing'));
  const response = await window.valleyMods.install(state.modsPath, selectedPaths);
  if (response.error) return showToast(response.error, 'error');
  const installed = response.data.installed.length;
  const skipped = response.data.skipped.length;
  await refresh();
  showToast(`${t('installDone')}: ${installed} ${t('installedFolders')}${skipped ? ` · ${skipped} ${t('skipped')}` : ''}`);
}

async function launchSmapiInstaller(installer) {
  if (!state.gamePath) return showToast(t('smapiNeedsGame'), 'error');
  if (!installer.platforms.includes(state.platform)) {
    return showToast(t('smapiPlatformUnsupported'), 'error');
  }

  const version = installer.version || '?';
  const message = t('smapiConfirm')
    .replace('{version}', version)
    .replace('{gamePath}', state.gamePath);
  if (!window.confirm(message)) return;

  const response = await window.valleyMods.launchSmapiInstaller(installer.path, state.gamePath);
  if (response.error) return showToast(`${t('actionFailed')}: ${response.error}`, 'error');
  showToast(t('smapiLaunched'));
}

async function handleArchiveFiles(paths) {
  const zips = paths.filter(filePath => filePath.toLowerCase().endsWith('.zip'));
  if (!zips.length) return showToast(t('noZip'), 'error');
  const classification = await window.valleyMods.classifyArchives(zips);
  for (const installer of classification.smapi) await launchSmapiInstaller(installer);
  if (classification.mods.length) await installModFiles(classification.mods);
}

document.querySelector('#choosePathButton').addEventListener('click', choosePath);
document.querySelector('#installButton').addEventListener('click', async () => handleArchiveFiles(await window.valleyMods.selectArchives()));
document.querySelector('#installSmapiButton').addEventListener('click', async () => handleArchiveFiles(await window.valleyMods.selectArchives()));
document.querySelector('#downloadSmapiButton').addEventListener('click', () => window.valleyMods.openSmapiDownload());
document.querySelector('#refreshSmapiButton').addEventListener('click', refreshSmapi);
document.querySelector('#refreshButton').addEventListener('click', () => refresh(true));
document.querySelector('#openFolderButton').addEventListener('click', () => window.valleyMods.openFolder(state.modsPath));
document.querySelector('#savePathButton').addEventListener('click', async () => {
  const result = await window.valleyMods.setPath(elements.manualPathInput.value);
  if (result.error) return showToast(t('pathError'), 'error');
  setPath(result.path);
  await refreshSmapi();
  await refresh();
});

elements.searchInput.addEventListener('input', event => { state.search = event.target.value; renderMods(); });
elements.modList.addEventListener('click', async event => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const card = button.closest('.mod-card');
  const mod = state.mods.find(item => item.manifestPath === card?.dataset.manifestPath);
  if (!mod) return;

  const editor = card.querySelector('.note-editor');
  if (button.dataset.action === 'edit-note') {
    editor.classList.remove('hidden');
    editor.querySelector('textarea').focus();
    return;
  }
  if (button.dataset.action === 'cancel-note') {
    editor.classList.add('hidden');
    editor.querySelector('textarea').value = mod.note || '';
    return;
  }
  if (button.dataset.action === 'save-note') {
    button.disabled = true;
    const response = await window.valleyMods.saveNote(
      state.modsPath,
      mod.manifestPath,
      editor.querySelector('textarea').value
    );
    button.disabled = false;
    if (response.error) return showToast(`${t('actionFailed')}: ${response.error}`, 'error');
    mod.note = response.data.note;
    renderMods();
    showToast(t('noteSaved'));
    return;
  }
  if (button.dataset.action === 'uninstall') {
    const message = mod.bundle
      ? t('uninstallBundleConfirm')
          .replace('{name}', mod.name)
          .replace('{count}', mod.bundle.memberCount)
          .replace('{members}', mod.bundle.members.map(member => `• ${member.name}`).join('\n'))
      : t('uninstallConfirm').replace('{name}', mod.name);
    if (!window.confirm(message)) return;
    button.disabled = true;
    const response = await window.valleyMods.uninstall(state.modsPath, mod.manifestPath);
    if (response.error) {
      button.disabled = false;
      return showToast(`${t('actionFailed')}: ${response.error}`, 'error');
    }
    await refresh();
    showToast(`${t('uninstallDone')}: ${mod.name}`);
  }
});
document.querySelectorAll('.filter-button').forEach(button => button.addEventListener('click', () => {
  state.filter = button.dataset.filter;
  document.querySelectorAll('.filter-button').forEach(item => item.classList.toggle('active', item === button));
  renderMods();
}));

elements.languageButton.addEventListener('click', async () => {
  state.locale = state.locale === 'zh' ? 'en' : 'zh';
  localStorage.setItem('locale', state.locale);
  applyTranslations();
  renderSmapi();
  if (state.modsPath) await refresh();
});

for (const eventName of ['dragenter', 'dragover']) {
  window.addEventListener(eventName, event => {
    event.preventDefault();
    if (state.modsPath) elements.dropZone.classList.add('dragging');
  });
}
for (const eventName of ['dragleave', 'drop']) {
  window.addEventListener(eventName, event => {
    event.preventDefault();
    elements.dropZone.classList.remove('dragging');
  });
}
window.addEventListener('drop', event => {
  const paths = [...event.dataTransfer.files]
    .map(file => window.valleyMods.getPathForFile(file))
    .filter(Boolean);
  handleArchiveFiles(paths);
});

(async function initialize() {
  applyTranslations();
  setPath(null);
  renderStats();
  const initial = await window.valleyMods.initialize();
  state.gamePath = initial.gamePath;
  state.smapi = initial.smapi;
  state.platform = initial.platform;
  setPath(initial.modsPath);
  renderSmapi();
  if (initial.modsPath) await refresh();
})();
