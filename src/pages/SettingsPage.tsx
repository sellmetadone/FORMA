import { useEffect, useState } from 'react';
import { getActivityLog, clearActivityLog, type ActivityEntry } from '@/core/activity/log';
import {
  collectLocalBackup,
  downloadJson,
  validateBackup,
  describeBackup,
  restoreSnapshot,
  type FormaBackupPackage,
} from '@/core/backup';
import { logActivity } from '@/core/activity/log';
import { useAppStore } from '@/stores/appStore';
import { t, DEFAULT_LOCALE } from '@/core/i18n';
import { DEFAULT_THEME_ID } from '@/core/theme/themes';
import type { DisplayInfo } from '@/types';
import styles from './Page.module.css';
import pageStyles from './ManagerPage.module.css';

export function SettingsPage() {
  const locale = useAppStore((s) => s.locale);
  void locale;
  const setThemeId = useAppStore((s) => s.setThemeId);
  const setLocale = useAppStore((s) => s.setLocale);
  const setSettings = useAppStore((s) => s.setSettings);
  const version = useAppStore((s) => s.version);

  const [activity, setActivity] = useState<ActivityEntry[]>([]);
  const [autostart, setAutostart] = useState(false);
  const [displays, setDisplays] = useState<DisplayInfo[]>([]);
  const [diag, setDiag] = useState<Record<string, unknown> | null>(null);
  const [msg, setMsg] = useState('');
  const [pendingSnapshot, setPendingSnapshot] = useState<FormaBackupPackage | null>(null);
  const [restoreOpts, setRestoreOpts] = useState({
    overwriteSettings: true,
    overwriteWorkspace: true,
    restoreWidgets: true,
    restoreWallpapers: true,
    restoreProfiles: true,
    restoreCustomThemes: true,
    safetyBackup: true,
  });

  const refreshActivity = () => setActivity(getActivityLog());

  useEffect(() => {
    refreshActivity();
    (async () => {
      if (window.forma?.getAutostart) {
        try {
          setAutostart(await window.forma.getAutostart());
        } catch {
          /* ignore */
        }
      }
      if (window.forma?.getDisplays) {
        try {
          setDisplays((await window.forma.getDisplays()) as DisplayInfo[]);
        } catch {
          /* ignore */
        }
      }
      if (window.forma?.getDiagnostics) {
        try {
          setDiag((await window.forma.getDiagnostics()) as Record<string, unknown>);
        } catch {
          /* ignore */
        }
      }
    })();
  }, []);

  const toggleAutostart = async () => {
    if (!window.forma?.setAutostart) {
      setMsg('Autostart requires Electron');
      return;
    }
    try {
      const next = await window.forma.setAutostart(!autostart);
      setAutostart(next);
      logActivity('settings.autostart', String(next));
      setMsg(`Autostart: ${next ? 'on' : 'off'}`);
    } catch (err) {
      setMsg(String(err));
    }
  };

  const exportSnapshot = async () => {
    try {
      const data = await collectLocalBackup(version);
      downloadJson(`forma-snapshot-${new Date().toISOString().slice(0, 10)}.json`, data);
      logActivity('backup.export');
      setMsg('Snapshot exported');
    } catch (err) {
      setMsg(String(err));
    }
  };

  const loadSnapshotFile = async (file: File) => {
    try {
      const data = JSON.parse(await file.text());
      const v = validateBackup(data);
      if (!v.ok) {
        setMsg(v.error || 'Invalid snapshot');
        setPendingSnapshot(null);
        return;
      }
      setPendingSnapshot(v.data);
      setMsg('');
      logActivity('backup.preview');
    } catch (err) {
      setMsg(String(err));
      setPendingSnapshot(null);
    }
  };

  const resetDefaults = () => {
    if (!confirm('Reset theme, locale and UI settings to defaults?')) return;
    setThemeId(DEFAULT_THEME_ID);
    setLocale(DEFAULT_LOCALE);
    setSettings({});
    logActivity('settings.reset');
    setMsg('Defaults restored');
  };

  return (
    <div className={styles.page}>
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>{t('header.settings')}</h2>
        <p className={styles.description}>
          Snapshot backup/restore, system integration and diagnostics.
        </p>
        {msg && (
          <pre style={{ fontSize: 12, whiteSpace: 'pre-wrap', color: 'var(--forma-text-secondary)' }}>
            {msg}
          </pre>
        )}
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>System</h2>
        <div className={pageStyles.toolbar}>
          <button type="button" className={styles.actionBtn} onClick={() => void toggleAutostart()}>
            Autostart: {autostart ? 'On' : 'Off'}
          </button>
          <button type="button" className={styles.actionBtn} onClick={resetDefaults}>
            Reset defaults
          </button>
        </div>
        {displays.length > 0 && (
          <div className={styles.grid}>
            {displays.map((d) => (
              <div key={d.id} className={styles.card}>
                <span className={styles.cardLabel}>{d.primary ? 'Primary' : 'Monitor'}</span>
                <span className={styles.cardValue}>{d.label}</span>
                <span className={styles.cardLabel}>
                  {d.bounds.width}×{d.bounds.height} @{d.scaleFactor}x
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Snapshot · Backup & restore</h2>
        <p className={styles.description}>
          Full snapshot: theme, language, settings, workspace, widgets, wallpaper library, profiles.
          Restore shows a preview; optional safety JSON is downloaded before apply.
        </p>
        <div className={pageStyles.toolbar}>
          <button type="button" className={styles.actionBtn} onClick={() => void exportSnapshot()}>
            Export full snapshot
          </button>
          <label className={styles.actionBtn} style={{ cursor: 'pointer' }}>
            Load snapshot…
            <input
              type="file"
              accept="application/json,.json"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                if (f) void loadSnapshotFile(f);
              }}
            />
          </label>
        </div>

        {pendingSnapshot && (
          <div
            style={{
              border: '1px solid var(--forma-border, #333)',
              borderRadius: 12,
              padding: 16,
              marginTop: 12,
              background: 'var(--forma-surface-2, rgba(255,255,255,0.03))',
            }}
          >
            <h3 style={{ margin: '0 0 8px', fontSize: 15 }}>{describeBackup(pendingSnapshot).title}</h3>
            <ul style={{ margin: '0 0 12px', paddingLeft: 18, fontSize: 13 }}>
              {describeBackup(pendingSnapshot).lines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
                gap: 6,
                marginBottom: 12,
                fontSize: 13,
              }}
            >
              {(
                [
                  ['overwriteSettings', 'Settings'],
                  ['overwriteWorkspace', 'Workspace'],
                  ['restoreWidgets', 'Widgets'],
                  ['restoreWallpapers', 'Wallpaper library'],
                  ['restoreProfiles', 'Profiles (as copies)'],
                  ['restoreCustomThemes', 'Custom themes'],
                  ['safetyBackup', 'Safety backup before restore'],
                ] as const
              ).map(([key, label]) => (
                <label key={key} style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <input
                    type="checkbox"
                    checked={restoreOpts[key]}
                    onChange={(e) => setRestoreOpts((o) => ({ ...o, [key]: e.target.checked }))}
                  />
                  {label}
                </label>
              ))}
            </div>
            <div className={pageStyles.toolbar}>
              <button
                type="button"
                className={styles.actionBtn}
                onClick={async () => {
                  if (!confirm('Restore selected sections? Matching data may be overwritten.')) return;
                  try {
                    const notes = await restoreSnapshot(pendingSnapshot, restoreOpts);
                    logActivity('backup.restore');
                    setMsg('Restored:\n' + notes.join('\n'));
                    setPendingSnapshot(null);
                    refreshActivity();
                  } catch (err) {
                    setMsg(String(err));
                  }
                }}
              >
                Restore snapshot
              </button>
              <button
                type="button"
                className={styles.actionBtn}
                onClick={() => {
                  setPendingSnapshot(null);
                  setMsg('');
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Activity log</h2>
        <div className={pageStyles.toolbar}>
          <button type="button" className={styles.actionBtn} onClick={refreshActivity}>
            Refresh
          </button>
          <button
            type="button"
            className={styles.actionBtn}
            onClick={() => {
              clearActivityLog();
              refreshActivity();
            }}
          >
            Clear
          </button>
        </div>
        <div className={styles.moduleList}>
          {activity.slice(0, 30).map((a) => (
            <div key={a.id} className={styles.moduleItem}>
              <span className={styles.moduleName}>{a.action}</span>
              <span className={styles.moduleStatus}>
                {new Date(a.at).toLocaleString()}
                {a.detail ? ` · ${a.detail}` : ''}
              </span>
            </div>
          ))}
          {activity.length === 0 && <p className={styles.placeholder}>No activity yet.</p>}
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Diagnostics</h2>
        <div className={styles.card}>
          <span className={styles.cardLabel}>App</span>
          <span className={styles.cardValue}>v{version}</span>
          {diag && (
            <pre style={{ fontSize: 11, marginTop: 8, whiteSpace: 'pre-wrap' }}>
              {JSON.stringify(diag, null, 2)}
            </pre>
          )}
        </div>
      </section>
    </div>
  );
}
