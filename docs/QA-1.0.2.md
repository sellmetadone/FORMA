# FORMA 1.0.2 — smoke checklist (Win10/11 x64)

Run on a clean machine or after `git pull` + `START.bat`.

| # | Step | Pass? |
|---|------|-------|
| 1 | START.bat → UAC → app window opens | |
| 2 | Theme change + locale change → restart → both restored | |
| 3 | Wallpapers → Browse → pick JPG → Apply → system desktop wallpaper | |
| 4 | Apply MP4 → live layer; Tray → Stop live wallpaper → layer gone | |
| 5 | Settings → Export full snapshot → Load → preview → Restore | |
| 6 | Quit FORMA → no leftover live desktop window | |
| 7 | `npm run release:win` produces `release/FORMA-Setup-1.0.2.exe` | |

Blockers only: fix before calling 1.0.2 “done”.
