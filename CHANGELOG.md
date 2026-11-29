# Changelog

## [1.0.2] — 2026-11-19 / sync 2026-11-29 — Snapshot UX · Icon · Desktop apply · docs

### Snapshot
- Full snapshot export (theme, locale, settings, workspace, widgets, wallpapers, profiles)
- Restore preview with section checklist
- Automatic safety backup JSON before restore
- Settings UI: Export / Load / Restore snapshot

### Branding
- Official FORMA geometric icon paths (`build/icon.png`, `build/icon.ico`, `public/icon.svg`)

### Desktop
- Unified image/video apply to real Windows desktop
- Admin elevation for WorkerW reliability

### Release
- `npm run release:win`
- GitHub Actions tag `v*` → Release with NSIS installer
- README status → 1.0.2 (~94%)
- docs/QA-1.0.2.md smoke checklist

## [1.0.1] — 2026-11-14 — UI polish · desktop crossfade · CI

### UI
- Typography, focus, button states, wallpaper thumbnails
- `prefers-reduced-motion`

### Desktop wallpaper
- Crossfade overlay before SystemParametersInfo / COM

### CI
- typecheck, tests, Vite build, Windows NSIS artifact

## [1.0.0] — 2026-11-08 — First stable release

- Source on GitHub, WorkerW live desktop, Workspace Studio, themes, i18n, profiles, backup, tray, SQLite
