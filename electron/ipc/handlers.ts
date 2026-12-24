import { getPerformanceSnapshot, getProcessList, killProcess } from "../windows/taskManager";
import { ipcMain, app, dialog } from 'electron';
import type { DatabaseService } from '../services/database';
import {
  getSystemStats,
  getDisplays,
  setWallpaper,
  setWallpaperOnMonitor,
  getAutostartEnabled,
  setAutostart,
  launchApp,
  openExternal,
  importAssetFile,
  backupCursors,
  applyCursorArrow,
  restoreCursors,
  listImportedAssets,
} from '../windows/system';
import { applyWallpaperWithCrossfade } from '../windows/wallpaperCrossfade';
import { applyToDesktop, detectDesktopMediaKind } from '../windows/desktopApply';
import {
  startLiveWallpaper,
  stopLiveWallpaper,
  pauseLiveWallpaper,
  resumeLiveWallpaper,
  getLiveWallpaperStatus,
  startSlideshow,
  stopSlideshow,
  setLivePerformance,
} from '../windows/liveDesktop';
import {
  SettingKeySchema,
  SettingValueSchema,
  ProfileCreateSchema,
  ProfileUpdateSchema,
  IdSchema,
  WallpaperAddSchema,
  LayoutSaveSchema,
  WorkspaceSaveSchema,
  WallpaperPathSchema,
  AppPathSchema,
  UrlSchema,
  AutostartSchema,
  parseOrThrow,
} from '../validation/schemas';
import { z } from 'zod';

const MonitorIndexSchema = z.number().int().min(0).max(31);
const AssetKindSchema = z.enum(['icon', 'cursor', 'wallpaper']);
const SourcePathSchema = z.string().min(1).max(1024);

function handle(channel: string, fn: (...args: unknown[]) => unknown) {
  ipcMain.handle(channel, async (_event, ...args) => {
    try {
      return await fn(...args);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error(`[FORMA:IPC] ${channel}:`, message);
      throw new Error(message);
    }
  });
}

export function registerIpcHandlers(db: DatabaseService | null) {
  handle('app:getVersion', () => app.getVersion());

  const requireDb = (): DatabaseService => {
    if (!db) {
      throw new Error(
        'SQLite unavailable. From project root run: npm run rebuild:native'
      );
    }
    return db;
  };

  handle('settings:getAll', () => (db ? db.getAllSettings() : {}));
  handle('settings:set', (key, value) => {
    const k = parseOrThrow(SettingKeySchema, key, 'settings.key');
    parseOrThrow(SettingValueSchema, value, 'settings.value');
    requireDb().setSetting(k, typeof value === 'string' ? value : JSON.stringify(value));
  });

  handle('profiles:list', () => (db ? db.listProfiles() : []));
  handle('profiles:create', (data) => {
    const parsed = parseOrThrow(ProfileCreateSchema, data, 'profiles.create');
    return requireDb().createProfile(parsed);
  });
  handle('profiles:update', (id, data) => {
    const pid = parseOrThrow(IdSchema, id, 'profiles.id');
    const parsed = parseOrThrow(ProfileUpdateSchema, data, 'profiles.update');
    return requireDb().updateProfile(pid, parsed);
  });
  handle('profiles:delete', (id) => {
    const pid = parseOrThrow(IdSchema, id, 'profiles.id');
    return requireDb().deleteProfile(pid);
  });
  handle('profiles:activate', (id) => {
    const pid = parseOrThrow(IdSchema, id, 'profiles.id');
    requireDb().activateProfile(pid);
  });

  handle('themes:list', () => (db ? db.listThemes() : []));

  handle('wallpapers:list', () => (db ? db.listWallpapers() : []));
  handle('wallpapers:add', (data) => {
    const parsed = parseOrThrow(WallpaperAddSchema, data, 'wallpapers.add');
    return requireDb().addWallpaper(parsed);
  });
  handle('wallpapers:delete', (id) => {
    const pid = parseOrThrow(IdSchema, id, 'wallpapers.id');
    return requireDb().deleteAsset(pid);
  });
  handle('wallpapers:favorite', (id, fav) => {
    const pid = parseOrThrow(IdSchema, id, 'wallpapers.id');
    requireDb().setFavorite(pid, Boolean(fav));
  });
  handle('wallpapers:applySystem', async (imagePath, previousPath) => {
    const p = parseOrThrow(WallpaperPathSchema, imagePath, 'wallpapers.path');
    const prev =
      typeof previousPath === 'string' && previousPath.length > 0
        ? parseOrThrow(WallpaperPathSchema, previousPath, 'wallpapers.previous')
        : null;
    return applyToDesktop({ source: p, previousPath: prev, monitorIndex: -1 });
  });
  handle('wallpapers:applyOnMonitor', async (monitorIndex, imagePath, previousPath) => {
    const idx = parseOrThrow(MonitorIndexSchema, monitorIndex, 'monitorIndex');
    const p = parseOrThrow(WallpaperPathSchema, imagePath, 'wallpapers.path');
    const prev =
      typeof previousPath === 'string' && previousPath.length > 0
        ? parseOrThrow(WallpaperPathSchema, previousPath, 'wallpapers.previous')
        : null;
    return applyToDesktop({ source: p, previousPath: prev, monitorIndex: idx });
  });
  handle('wallpapers:detectKind', (imagePath) => {
    const p = parseOrThrow(WallpaperPathSchema, imagePath, 'wallpapers.path');
    return { kind: detectDesktopMediaKind(p) };
  });
  handle('wallpapers:pickFiles', async () => {
    const result = await dialog.showOpenDialog({
      title: 'FORMA — choose wallpaper',
      properties: ['openFile', 'multiSelections'],
      filters: [
        {
          name: 'Images & Video',
          extensions: ['jpg', 'jpeg', 'png', 'webp', 'bmp', 'gif', 'mp4', 'webm', 'mkv', 'mov', 'm4v'],
        },
        { name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'webp', 'bmp', 'gif'] },
        { name: 'Video', extensions: ['mp4', 'webm', 'mkv', 'mov', 'm4v'] },
        { name: 'All files', extensions: ['*'] },
      ],
    });
    if (result.canceled) return [] as string[];
    return result.filePaths;
  });

  handle('layouts:list', () => (db ? db.listLayouts() : []));
  handle('layouts:save', (data) => {
    const parsed = parseOrThrow(LayoutSaveSchema, data, 'layouts.save');
    return requireDb().saveLayout(parsed);
  });
  handle('layouts:delete', (id) => {
    const pid = parseOrThrow(IdSchema, id, 'layouts.id');
    return requireDb().deleteLayout(pid);
  });

  handle('workspaces:list', () => (db ? db.listWorkspaces() : []));
  handle('workspaces:get', (id) => {
    const pid = parseOrThrow(IdSchema, id, 'workspaces.id');
    return requireDb().getWorkspace(pid);
  });
  handle('workspaces:save', (data) => {
    const parsed = parseOrThrow(WorkspaceSaveSchema, data, 'workspaces.save');
    return requireDb().saveWorkspace(parsed);
  });

  handle('system:getStats', () => getSystemStats());
  handle('system:getPerformance', () => getPerformanceSnapshot());
  handle('system:getProcesses', () => getProcessList());
  handle('system:killProcess', (pid) => {
    const n = Number(pid);
    if (!Number.isInteger(n) || n <= 0) throw new Error("Invalid PID");
    return killProcess(n);
  });
  handle('system:getDisplays', () => getDisplays());
  handle('system:getAutostart', () => getAutostartEnabled());
  handle('system:setAutostart', (enabled) => {
    const v = parseOrThrow(AutostartSchema, enabled, 'system.autostart');
    setAutostart(v);
    if (db) db.setSetting('system.autostart', String(v));
    return getAutostartEnabled();
  });
  handle('system:launchApp', (appPath) => {
    const p = parseOrThrow(AppPathSchema, appPath, 'system.launchApp');
    return launchApp(p);
  });
  handle('system:openExternal', (url) => {
    const u = parseOrThrow(UrlSchema, url, 'system.openExternal');
    return openExternal(u);
  });

  handle('assets:import', (sourcePath, kind) => {
    const src = parseOrThrow(SourcePathSchema, sourcePath, 'assets.source');
    const k = parseOrThrow(AssetKindSchema, kind, 'assets.kind');
    return importAssetFile(src, k);
  });
  handle('assets:list', (kind) => {
    const k = parseOrThrow(AssetKindSchema, kind, 'assets.kind');
    return listImportedAssets(k);
  });

  handle('cursors:backup', () => backupCursors());
  handle('cursors:applyArrow', (filePath) => {
    const p = parseOrThrow(SourcePathSchema, filePath, 'cursors.path');
    return applyCursorArrow(p);
  });
  handle('cursors:restore', () => restoreCursors());

  handle('diagnostics:get', () => {
    let elevated = true;
    if (process.platform === 'win32') {
      try {
        require('child_process').execFileSync('net', ['session'], {
          stdio: 'ignore',
          windowsHide: true,
        });
        elevated = true;
      } catch {
        elevated = false;
      }
    }
    return {
      version: app.getVersion(),
      electron: process.versions.electron,
      chrome: process.versions.chrome,
      node: process.versions.node,
      platform: process.platform,
      arch: process.arch,
      schemaVersion: db ? db.getSetting('db.schema_version') : null,
      sqlite: db ? 'ok' : 'unavailable — run npm run rebuild:native',
      packaged: app.isPackaged,
      elevated,
    };
  });

  handle('liveWallpaper:start', async (data) => {
    const parsed = z
      .object({
        kind: z.enum(['video', 'web', 'gif', 'image']),
        source: z.string().min(1).max(2048),
        muted: z.boolean().optional(),
        monitorIndex: z.number().int().min(-1).max(31).nullable().optional(),
      })
      .parse(data);
    return startLiveWallpaper(parsed);
  });
  handle('liveWallpaper:stop', () => stopLiveWallpaper());
  handle('liveWallpaper:pause', () => pauseLiveWallpaper());
  handle('liveWallpaper:resume', () => resumeLiveWallpaper());
  handle('liveWallpaper:status', () => getLiveWallpaperStatus());
  handle('liveWallpaper:slideshow', async (data) => {
    const parsed = z
      .object({
        items: z
          .array(
            z.object({
              kind: z.enum(['video', 'web', 'gif', 'image']),
              source: z.string().min(1).max(2048),
              durationMs: z.number().int().min(1000).max(600000).optional(),
            })
          )
          .min(1)
          .max(64),
        monitorIndex: z.number().int().min(-1).max(31).nullable().optional(),
        defaultDurationMs: z.number().int().min(1000).max(600000).optional(),
      })
      .parse(data);
    return startSlideshow(
      parsed.items,
      parsed.monitorIndex ?? null,
      parsed.defaultDurationMs ?? 15000
    );
  });
  handle('liveWallpaper:stopSlideshow', () => stopSlideshow());
  handle('liveWallpaper:setPerformance', (data) => {
    const parsed = z
      .object({
        maxFps: z.number().min(5).max(60).optional(),
        lowPower: z.boolean().optional(),
      })
      .parse(data);
    return setLivePerformance(parsed);
  });
}
