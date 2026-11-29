# FORMA 1.0.2

## Highlights
- App icon (geometric F) for window / tray / installer when `build/icon.*` present
- Desktop wallpaper: image → SPI/COM; video/GIF → WorkerW live host
- Administrator elevation via START.bat + NSIS `requireAdministrator`
- **Snapshot restore UX**: load JSON → preview → selective restore + safety backup
- Native wallpaper file picker

## Install (Windows)
1. Prefer **GitHub Release** asset `FORMA-Setup-1.0.2.exe` after tag `v1.0.2`
2. Or build locally:
   ```bat
   git clone https://github.com/sellmetadone/FORMA.git
   cd FORMA
   npm run release:win
   ```
3. Run installer (UAC required)

## Dev
```bat
START.bat
```

## Notes
- Live desktop WorkerW is best-effort on some Windows builds
- Installer is not code-signed
- Smoke checklist: [docs/QA-1.0.2.md](./docs/QA-1.0.2.md)
