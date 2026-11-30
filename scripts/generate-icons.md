# Generate FORMA icons

Binary icons (`build/icon.png`, `build/icon.ico`, `public/favicon.png`) cannot be reliably pushed through the GitHub Contents API from automated tools (base64 double-encoding / null-byte issues).

## On your machine (recommended)

```bat
git pull origin main
node scripts/generate-icons.mjs
git add build/icon.png build/icon.ico public/favicon.png public/icon-256.png
git commit -m "chore: add generated app icons"
git push origin main
```

Requires ImageMagick (`convert`) or `npm i -D sharp`.

## CI note

The `release.yml` workflow will fail the NSIS build if `build/icon.png` / `build/icon.ico` are missing. Generate them locally and commit, or add a generation step before `electron-builder`.
