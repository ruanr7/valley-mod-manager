# Valley Mod Manager

A small, privacy-friendly desktop mod manager for Stardew Valley. One codebase supports macOS and Windows.

一个面向普通玩家的跨平台星露谷模组管理器。所有扫描均在本地完成，不上传用户的模组列表。

## 直接下载 / Download

**普通用户不需要下载源代码。** 请从 [Releases 发布页](https://github.com/ruanr7/valley-mod-manager/releases/tag/v0.5.0-beta) 下载对应系统的安装包：

- [macOS Apple 芯片（M1/M2/M3/M4）ZIP](https://github.com/ruanr7/valley-mod-manager/releases/download/v0.5.0-beta/Valley-Mod-Manager-0.5.0-macOS-Apple-Silicon.zip) — 解压后打开应用
- [Windows x64 安装版](https://github.com/ruanr7/valley-mod-manager/releases/download/v0.5.0-beta/Valley-Mod-Manager-Setup-0.5.0-Windows-x64.exe) — **推荐普通用户**；有安装向导、快捷方式和系统卸载入口
- [Windows x64 便携版](https://github.com/ruanr7/valley-mod-manager/releases/download/v0.5.0-beta/Valley-Mod-Manager-Portable-0.5.0-Windows-x64.exe) — 免安装，下载后直接运行，适合临时使用或放在 U 盘
- [查看 v0.5.0 Beta 的所有附件与校验码](https://github.com/ruanr7/valley-mod-manager/releases/tag/v0.5.0-beta)

Unsigned beta builds may trigger a macOS or Windows security warning. 当前是未付费签名的测试版，系统可能显示安全提示。

## Current features / 当前功能

- Auto-detects common Steam and GOG `Mods` folders on macOS and Windows.
- Detects whether SMAPI is installed (including its local version and incomplete installations).
- Recognizes an official-structure SMAPI installer ZIP and launches its bundled installer for the detected game folder on macOS or Windows.
- Allows selecting or pasting a custom `Mods` folder.
- Recursively reads every SMAPI `manifest.json`.
- Shows mod name, author, version, unique ID, purpose, and required dependencies.
- Explains known frameworks in plain language and falls back to the author's manifest description.
- Installs one or more ZIP files by picker or drag-and-drop.
- Previews new installs, upgrades, downgrades, same-version reinstalls, and duplicate `UniqueID` conflicts before writing files.
- Parses SMAPI-style JSON with comments and trailing commas while still rejecting genuinely malformed manifests.
- Permanently uninstalls individual mods after an explicit confirmation; uninstall does not create backups.
- Detects multi-component mod bundles, lists every member in the confirmation, and removes the bundle as one unit.
- Handles read-only files and directories found in some mod ZIPs during update or uninstall.
- Stores private notes for each mod by SMAPI `UniqueID`, so notes survive refreshes and updates.
- Matches updates by SMAPI `UniqueID`, so renamed archive folders still update the correct mod.
- Backs up an existing mod before replacing it.
- Rejects archives with unsafe paths and skips archives without a manifest.
- Chinese and English interface.

## Development / 本地开发

Requirements: Node.js 22 or newer.

```bash
npm install
npm test
npm start
```

## SMAPI / SMAPI 安装

Download the official SMAPI installer ZIP from [smapi.io](https://smapi.io/), then drag the unopened ZIP into the app or choose **Install SMAPI ZIP**. The app validates the installer structure, asks for confirmation, extracts it locally, and launches SMAPI's own installer with the detected Stardew Valley game path. Running a newer official installer also updates an existing SMAPI installation.

请从 [smapi.io](https://smapi.io/) 下载官方 SMAPI 安装包 ZIP，不要手动解压，直接拖入应用或点击“安装 SMAPI ZIP”。应用会验证安装包结构、显示确认提示，然后针对已检测到的游戏目录启动 SMAPI 自带的官方安装器。拖入新版官方安装包也可用于更新 SMAPI。

## Build packages / 构建安装包

```bash
# macOS ZIP
npm run dist:mac

# Windows NSIS installer and portable EXE (run on Windows)
npm run dist:win
```

The included GitHub Actions workflow builds both platforms when a `v*` tag is pushed or when the workflow is started manually.

## Backups / 备份

When an installed mod is updated, the previous folder is copied to:

```text
Mods/.valley-mod-manager-backups/YYYYMMDD-HHMMSS/
```

Backups are intentionally excluded from the installed-mod scan.

## Scope and limitations / 当前边界

- Supports standard SMAPI mod ZIPs containing at least one `manifest.json`.
- Does not install legacy XNB replacements.
- Descriptions come from local manifests plus a small built-in framework glossary. No Nexus login or browser cookie is read.
- Missing dependencies are reported, but dependency downloads are not automatic yet.
- Packages are unsigned development builds until the project is configured with Apple notarization and Windows code-signing certificates.

## Privacy and safety

- No telemetry.
- No remote scripts or web content in the app.
- Electron context isolation and renderer sandbox are enabled.
- Mod operations only modify the selected Mods folder; SMAPI installation is delegated to the official installer after explicit confirmation.
- Existing target folders are backed up before replacement.

## License

MIT. Stardew Valley is owned by ConcernedApe; this project is unofficial and is not affiliated with or endorsed by ConcernedApe.
