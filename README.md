# Valley Mod Manager

A small, privacy-friendly desktop mod manager for Stardew Valley. One codebase supports macOS and Windows.

一个面向普通玩家的跨平台星露谷模组管理器。所有扫描均在本地完成，不上传用户的模组列表。

## Current features / 当前功能

- Auto-detects common Steam and GOG `Mods` folders on macOS and Windows.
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
- Only a user-selected Mods folder is modified.
- Existing target folders are backed up before replacement.

## License

MIT. Stardew Valley is owned by ConcernedApe; this project is unofficial and is not affiliated with or endorsed by ConcernedApe.
