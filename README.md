# FORMA

**Windows Personal Workspace & Customization Platform**

| | |
|---|---|
| **Author** | sellmetadone |
| **Telegram** | [@sofia_white_death](https://t.me/sofia_white_death) |
| **License** | [MIT](./LICENSE) |
| **Version** | **1.0.2** |
| **Repo** | [github.com/sellmetadone/FORMA](https://github.com/sellmetadone/FORMA) |

> *The desktop adapts to the user, not the other way around.*

## What is FORMA

FORMA is an open-source desktop app for **Windows 10/11** that lets you build a personal workspace: themes, wallpapers (static + live), widgets, layouts, profiles, and system integrations — all in one place.

## Quick start

### One-click (recommended)

1. Clone or download the repo so `package.json` is at the folder root.
2. Double-click **`START.bat`** (first run uses admin UAC for desktop wallpaper / WorkerW).

The batch checks Node/npm, repairs broken npm prefix/cache (e.g. `EPERM` on `F:\\`), installs deps, rebuilds native modules, and starts Electron + Vite.

### Commands

```bat
npm install
npm run rebuild:native
npm run electron:dev
```

| Shortcut | Action |
|----------|--------|
| **Ctrl+K** | Command Palette |
| **Ctrl+Shift+F** | Global Search |

### Production installer (Windows)

```bat
npm run release:win
```

Installer: `release/FORMA-Setup-1.0.2.exe` (unsigned, requires Administrator).

Tag `v1.0.2` triggers GitHub Actions → Release with NSIS artifact. See [docs/CI.md](./docs/CI.md) and [RELEASE_NOTES.md](./RELEASE_NOTES.md).

**App icons:** Binary icons are not in the repo (GitHub Contents API cannot reliably push PNG/ICO). Generate them locally before building the installer:

```bat
node scripts/generate-icons.mjs
git add build/icon.png build/icon.ico public/favicon.png
git commit -m "chore: app icons"
```

See [scripts/generate-icons.md](./scripts/generate-icons.md).

## Status (honest) — 1.0.2

| Area | State |
|------|--------|
| Foundation (Electron, SQLite, IPC, shell) | Working |
| Themes (11) + Appearance + i18n (13, RTL) | Working |
| Workspace Studio + Widgets | Working |
| Profiles + snapshot backup/restore UX | Working |
| Static wallpapers + multi-monitor + crossfade | Working (Windows) |
| Live desktop (WorkerW video/web/gif) | Working **best-effort** on Win10/11 |
| Admin elevation (START.bat + NSIS) | Working |
| Command Palette / Global Search | Working |
| CI (typecheck, tests, Windows installer) | Configured |
| GitHub Release with `.exe` | **Push tag `v1.0.2` to publish** |
| Overall | **~94% daily-driver** |

### Known limits

- Live wallpaper uses WorkerW when the OS allows it; otherwise a fallback layer is used.
- Installer is not code-signed (`forceCodeSigning: false`).
- `build/icon.png` and `build/icon.ico` must exist before `electron:build` / `release:win`.

## Scripts

| Command | Description |
|---------|-------------|
| `START.bat` | Elevate + install if needed + run |
| `npm run electron:dev` | Dev (Vite + Electron) |
| `npm run release:win` | rebuild native + production NSIS |
| `node scripts/generate-icons.mjs` | Generate app icons (ImageMagick or sharp) |
| `npm run typecheck` / `npm test` / `npm run ci` | Checks |

## Architecture

- **Electron** main + preload (`contextIsolation`, no `nodeIntegration`)
- **React + TypeScript + Vite**
- **SQLite** (`better-sqlite3`) local store
- **Zod**-validated IPC

## Docs

- [CHANGELOG](./CHANGELOG.md) · [RELEASE_NOTES](./RELEASE_NOTES.md) · [CI](./docs/CI.md) · [SECURITY](./SECURITY.md) · [ROADMAP](./ROADMAP-1.0.md) · [QA 1.0.2](./docs/QA-1.0.2.md)

## License

MIT © sellmetadone
