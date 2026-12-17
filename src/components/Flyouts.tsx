import React, { useEffect, useState } from 'react';
import { ArrowLeft, Cpu, FolderOpen, Play, Search, Server, SlidersHorizontal } from 'lucide-react';
import { METRO_THEMES } from '../data/themes';
import type {
  LauncherSettings,
  MinecraftInstance,
  MojangVersion,
  PatternId,
  ServerEntry,
  SystemInfo,
} from '../types/launcher';
import { ThemeIcon } from './ThemeIcons';

export type ActiveFlyout = null | 'settings' | 'search' | 'system';

interface FlyoutsProps {
  activeFlyout: ActiveFlyout;
  onClose: () => void;
  settings: LauncherSettings;
  onUpdateSettings: (patch: Partial<LauncherSettings>) => void;
  systemInfo: SystemInfo;
  instances: MinecraftInstance[];
  servers: ServerEntry[];
  versions: MojangVersion[];
  onLaunchInstance: (inst: MinecraftInstance) => void;
  onSelectVersionToCreate: (versionId: string) => void;
  onSelectServer: () => void;
  onOpenGameDir: () => void;
  onOpenFullSettings: () => void;
}

const PATTERNS: Array<{ id: PatternId; label: string }> = [
  { id: 'waves', label: 'Волны' },
  { id: 'synthgrid', label: 'Киберсетка' },
  { id: 'hexagons', label: 'Гексагоны' },
  { id: 'circuits', label: 'Схемы' },
  { id: 'scanlines', label: 'CRT' },
  { id: 'stars', label: 'Звёзды' },
  { id: 'none', label: 'Без узора' },
];

const sectionHeadingStyle: React.CSSProperties = {
  margin: 0,
  fontSize: 15,
  fontWeight: 600,
  color: '#ffffff',
  borderLeft: '3px solid var(--metro-accent)',
  paddingLeft: 10,
};

export const Flyouts: React.FC<FlyoutsProps> = ({
  activeFlyout,
  onClose,
  settings,
  onUpdateSettings,
  systemInfo,
  instances,
  servers,
  versions,
  onLaunchInstance,
  onSelectVersionToCreate,
  onSelectServer,
  onOpenGameDir,
  onOpenFullSettings,
}) => {
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!activeFlyout) {
      setQuery('');
    }
  }, [activeFlyout]);

  if (!activeFlyout) return null;

  const maxRamMb = Math.max(2048, Math.min(24576, Math.floor((systemInfo.totalRamMb * 0.8) / 512) * 512));
  const clampedRamMb = Math.min(settings.ramMb, maxRamMb);
  const q = query.trim().toLowerCase();

  const matchedInstances = q
    ? instances.filter(
        (i) => i.name.toLowerCase().includes(q) || i.version.toLowerCase().includes(q) || i.loader.includes(q)
      )
    : instances;

  const matchedServers = q
    ? servers.filter((s) => s.name.toLowerCase().includes(q) || s.host.toLowerCase().includes(q))
    : [];

  const matchedVersions = q
    ? versions.filter((v) => v.id.toLowerCase().includes(q)).slice(0, 8)
    : [];

  const titleMap: Record<Exclude<ActiveFlyout, null>, string> = {
    settings: 'Быстрые параметры',
    search: 'Поиск',
    system: 'Система и Java',
  };

  return (
    <>
      <div className="metro-flyout-backdrop" onClick={onClose} aria-hidden="true" />
      <aside className="metro-flyout" aria-label={titleMap[activeFlyout]}>
        <div className="metro-flyout-header">
          <button
            type="button"
            className="metro-back-btn"
            style={{ width: 34, height: 34 }}
            aria-label="Закрыть панель"
            onClick={onClose}
          >
            <ArrowLeft size={18} />
          </button>
          <h2 className="metro-flyout-title">{titleMap[activeFlyout]}</h2>
        </div>

        <div className="metro-flyout-body">
          {activeFlyout === 'settings' && (
            <>
              <button
                type="button"
                className="metro-btn primary"
                style={{ width: '100%', justifyContent: 'center', padding: '12px 16px' }}
                onClick={() => {
                  onClose();
                  onOpenFullSettings();
                }}
              >
                <SlidersHorizontal size={16} />
                Открыть Центр настроек (45+ опций)
              </button>

              <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <h3 style={sectionHeadingStyle}>Быстрая смена темы ({METRO_THEMES.length})</h3>
                <div className="flyout-theme-grid">
                  {METRO_THEMES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      className={`flyout-theme-btn ${settings.themeId === t.id ? 'active' : ''}`}
                      style={{
                        background: `linear-gradient(135deg, ${t.bgStart} 0%, ${t.bgEnd} 100%)`,
                      }}
                      title={`${t.name} — ${t.subtitle}`}
                      aria-label={`Тема ${t.name}`}
                      onClick={() =>
                        onUpdateSettings({
                          themeId: t.id,
                          patternId: t.defaultPattern,
                          customAccent: '',
                        })
                      }
                    >
                      <ThemeIcon iconId={t.iconId} size={28} />
                      <span>{t.name.split(' ')[0]}</span>
                    </button>
                  ))}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {PATTERNS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      className={`metro-pill-tab ${settings.patternId === p.id ? 'active' : ''}`}
                      style={{ padding: '5px 10px', fontSize: 12 }}
                      onClick={() => onUpdateSettings({ patternId: p.id })}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </section>

              <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <h3 style={sectionHeadingStyle}>Память ОЗУ</h3>
                <div className="metro-field">
                  <label htmlFor="ram-slider">
                    Выделено: <strong>{(clampedRamMb / 1024).toFixed(1)} ГБ</strong> ({clampedRamMb} МБ)
                  </label>
                  <input
                    id="ram-slider"
                    type="range"
                    min={1024}
                    max={maxRamMb}
                    step={512}
                    value={clampedRamMb}
                    onChange={(e) => onUpdateSettings({ ramMb: Number(e.target.value) })}
                    style={{ accentColor: 'var(--metro-accent)', width: '100%' }}
                  />
                </div>
              </section>

              <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <h3 style={sectionHeadingStyle}>Быстрые переключатели</h3>

                <div className="metro-toggle-row">
                  <span>Живые плитки (3D-переворот)</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.liveTilesEnabled}
                    className="metro-switch"
                    onClick={() => onUpdateSettings({ liveTilesEnabled: !settings.liveTilesEnabled })}
                  >
                    <span className="metro-switch-fill" />
                    <span className="metro-switch-thumb" />
                  </button>
                </div>

                <div className="metro-toggle-row">
                  <span>Переворот при наведении</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.hoverFlipEnabled}
                    className="metro-switch"
                    onClick={() => onUpdateSettings({ hoverFlipEnabled: !settings.hoverFlipEnabled })}
                  >
                    <span className="metro-switch-fill" />
                    <span className="metro-switch-thumb" />
                  </button>
                </div>

                <div className="metro-toggle-row">
                  <span>Звуки Metro UI</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.uiSoundsEnabled}
                    className="metro-switch"
                    onClick={() => onUpdateSettings({ uiSoundsEnabled: !settings.uiSoundsEnabled })}
                  >
                    <span className="metro-switch-fill" />
                    <span className="metro-switch-thumb" />
                  </button>
                </div>

                <div className="metro-toggle-row">
                  <span>Полноэкранный режим игры</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.fullscreen}
                    className="metro-switch"
                    onClick={() => onUpdateSettings({ fullscreen: !settings.fullscreen })}
                  >
                    <span className="metro-switch-fill" />
                    <span className="metro-switch-thumb" />
                  </button>
                </div>
              </section>
            </>
          )}

          {activeFlyout === 'search' && (
            <>
              <div style={{ display: 'flex', gap: 0 }}>
                <input
                  type="search"
                  className="metro-input"
                  style={{ flex: 1 }}
                  placeholder="Найти сборку, версию или сервер…"
                  value={query}
                  autoFocus
                  onChange={(e) => setQuery(e.target.value)}
                />
                <div
                  style={{
                    width: 40,
                    background: 'var(--metro-accent)',
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                  aria-hidden="true"
                >
                  <Search size={18} />
                </div>
              </div>

              <div>
                <div style={{ fontSize: 12, textTransform: 'uppercase', opacity: 0.65, marginBottom: 8 }}>
                  Сборки ({matchedInstances.length})
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {matchedInstances.map((inst) => (
                    <button
                      key={inst.id}
                      type="button"
                      onClick={() => {
                        onClose();
                        onLaunchInstance(inst);
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        background: 'rgba(255,255,255,0.08)',
                        border: 'none',
                        borderLeft: `4px solid ${inst.color}`,
                        padding: '10px 12px',
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 14, fontWeight: 600 }}>{inst.name}</div>
                        <div style={{ fontSize: 12, opacity: 0.72 }}>
                          {inst.version} · {inst.loader}
                        </div>
                      </div>
                      <Play size={16} />
                    </button>
                  ))}
                  {matchedInstances.length === 0 && (
                    <div style={{ fontSize: 13, opacity: 0.65 }}>Ничего не найдено среди сборок.</div>
                  )}
                </div>
              </div>

              {matchedServers.length > 0 && (
                <div>
                  <div style={{ fontSize: 12, textTransform: 'uppercase', opacity: 0.65, marginBottom: 8 }}>
                    Серверы ({matchedServers.length})
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {matchedServers.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          onClose();
                          onSelectServer();
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                          background: 'rgba(255,255,255,0.07)',
                          border: 'none',
                          padding: '9px 12px',
                          cursor: 'pointer',
                          textAlign: 'left',
                        }}
                      >
                        <Server size={16} />
                        <div>
                          <div style={{ fontSize: 14 }}>{s.name}</div>
                          <div style={{ fontSize: 11, opacity: 0.7 }}>{s.host}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {matchedVersions.length > 0 && (
                <div>
                  <div style={{ fontSize: 12, textTransform: 'uppercase', opacity: 0.65, marginBottom: 8 }}>
                    Версии Mojang ({matchedVersions.length})
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {matchedVersions.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        className="metro-pill-tab"
                        onClick={() => {
                          onClose();
                          onSelectVersionToCreate(v.id);
                        }}
                      >
                        + {v.id}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {activeFlyout === 'system' && (
            <>
              <div
                style={{
                  background: 'rgba(255,255,255,0.07)',
                  padding: 16,
                  borderLeft: '4px solid var(--metro-accent)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 14,
                }}
              >
                <Cpu size={32} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 18, fontWeight: 300, overflowWrap: 'anywhere' }}>
                    {systemInfo.hostname}
                  </div>
                  <div style={{ fontSize: 12, opacity: 0.72 }}>
                    {systemInfo.platform} ({systemInfo.arch}) · {systemInfo.cpuCount} потоков CPU
                  </div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 10 }}>
                <div style={{ background: '#008A00', padding: 14 }}>
                  <div style={{ fontSize: 11, opacity: 0.85 }}>JAVA RUNTIME</div>
                  <div style={{ fontSize: 18, fontWeight: 600, marginTop: 6, overflowWrap: 'anywhere' }}>
                    {systemInfo.javaVersion}
                  </div>
                </div>
                <div style={{ background: '#0050EF', padding: 14 }}>
                  <div style={{ fontSize: 11, opacity: 0.85 }}>ПАМЯТЬ ОЗУ</div>
                  <div style={{ fontSize: 18, fontWeight: 600, marginTop: 6 }}>
                    {(clampedRamMb / 1024).toFixed(1)} / {Math.round(systemInfo.totalRamMb / 1024)} ГБ
                  </div>
                </div>
              </div>

              <div style={{ fontSize: 12, opacity: 0.8, lineHeight: 1.5, overflowWrap: 'anywhere' }}>
                <div>
                  <strong>Путь Java:</strong> {systemInfo.javaPath || 'Не обнаружен'}
                </div>
                <div style={{ marginTop: 6 }}>
                  <strong>Папка игры:</strong> {settings.gameDir}
                </div>
                <div style={{ marginTop: 6 }}>
                  <strong>Свободно ОЗУ:</strong> {Math.round(systemInfo.freeRamMb / 1024)} ГБ
                </div>
                <div style={{ marginTop: 6 }}>
                  <strong>Сборщик мусора:</strong> {settings.gcPreset}
                </div>
              </div>

              <button type="button" className="metro-btn primary" onClick={onOpenGameDir}>
                <FolderOpen size={16} />
                Открыть папку Minecraft
              </button>
            </>
          )}
        </div>
      </aside>
    </>
  );
};
