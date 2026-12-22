import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  Cpu,
  Database,
  Download,
  FolderOpen,
  Gamepad2,
  Globe,
  Grid2x2,
  Keyboard,
  Monitor,
  Palette,
  RotateCcw,
  RotateCw,
  Search,
  Upload,
  Volume2,
  Zap,
} from 'lucide-react';
import { METRO_THEMES } from '../data/themes';
import { SYSTEM_TILE_DEFAULTS, type SystemTileId } from '../data/defaults';
import { detectJavaInstallations } from '../services/launcherBridge';
import type {
  CornerStyle,
  DisplayDensity,
  FontFamilyPreset,
  GcPreset,
  JavaInstallation,
  LauncherSettings,
  LiveAnimation,
  LogVerbosity,
  PatternId,
  PerformanceProfile,
  PostLaunchAction,
  ProxyMode,
  SystemInfo,
  ThemeCategory,
  TileCustomConfig,
} from '../types/launcher';
import { ThemeIcon } from './ThemeIcons';

export type SettingsTab =
  | 'themes'
  | 'display'
  | 'tiles'
  | 'java'
  | 'game'
  | 'network'
  | 'audio'
  | 'controls'
  | 'system';

interface SettingsViewProps {
  initialTab?: SettingsTab;
  settings: LauncherSettings;
  onUpdateSettings: (patch: Partial<LauncherSettings>) => void;
  systemInfo: SystemInfo;
  viewportInfo: { width: number; height: number; dpr: number; detectedTier: string };
  tileOverrides: Record<string, TileCustomConfig>;
  onRestoreTile: (tileId: string) => void;
  onResetAllTileOverrides: () => void;
  onFlipAllTiles: () => void;
  onOpenGameDir: () => void;
  onExportConfig: () => void;
  onImportConfig: (rawJson: string) => void;
  onResetSettings: () => void;
  onTestSound: () => void;
  onRestartOnboarding: () => void;
}

const PATTERNS: Array<{ id: PatternId; label: string }> = [
  { id: 'waves', label: 'Волны Metro' },
  { id: 'chevrons', label: 'Шевроны' },
  { id: 'circuits', label: 'Микросхемы' },
  { id: 'blocks', label: 'Блоки' },
  { id: 'synthgrid', label: 'Киберсетка' },
  { id: 'hexagons', label: 'Гексагоны' },
  { id: 'stars', label: 'Звёзды' },
  { id: 'topography', label: 'Топография' },
  { id: 'scanlines', label: 'Сканлайны CRT' },
  { id: 'none', label: 'Без узора' },
];

const AIKAR_FLAGS =
  '-XX:+UseG1GC -XX:+ParallelRefProcEnabled -XX:MaxGCPauseMillis=200 -XX:+UnlockExperimentalVMOptions -XX:+DisableExplicitGC -XX:G1NewSizePercent=30 -XX:G1MaxNewSizePercent=40 -XX:G1HeapRegionSize=8M';

const ToggleRow: React.FC<{
  label: string;
  desc?: string;
  checked: boolean;
  onChange: () => void;
}> = ({ label, desc, checked, onChange }) => (
  <div className="metro-toggle-row settings-row">
    <div style={{ minWidth: 0 }}>
      <div style={{ fontSize: 14, fontWeight: 500 }}>{label}</div>
      {desc && <div style={{ fontSize: 12, opacity: 0.68, marginTop: 2 }}>{desc}</div>}
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      className="metro-switch"
      onClick={onChange}
    >
      <span className="metro-switch-fill" />
      <span className="metro-switch-thumb" />
    </button>
  </div>
);

export const SettingsView: React.FC<SettingsViewProps> = ({
  initialTab = 'themes',
  settings,
  onUpdateSettings,
  systemInfo,
  viewportInfo,
  tileOverrides,
  onRestoreTile,
  onResetAllTileOverrides,
  onFlipAllTiles,
  onOpenGameDir,
  onExportConfig,
  onImportConfig,
  onResetSettings,
  onTestSound,
  onRestartOnboarding,
}) => {
  const [tab, setTab] = useState<SettingsTab>(initialTab);
  const [themeFilter, setThemeFilter] = useState<'all' | ThemeCategory>('all');
  const [detectedJavas, setDetectedJavas] = useState<JavaInstallation[]>([]);
  const [scanningJava, setScanningJava] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const maxRamMb = Math.max(2048, Math.min(24576, Math.floor((systemInfo.totalRamMb * 0.8) / 512) * 512));
  const clampedRamMb = Math.min(settings.ramMb, maxRamMb);

  const handleScanJava = async () => {
    setScanningJava(true);
    try {
      const list = await detectJavaInstallations();
      setDetectedJavas(list);
    } finally {
      setScanningJava(false);
    }
  };

  const applyPerformanceProfile = (profile: PerformanceProfile) => {
    if (profile === 'esports') {
      onUpdateSettings({
        performanceProfile: profile,
        ramMb: Math.min(6144, maxRamMb),
        minRamMb: 2048,
        gcPreset: 'ZGC',
        jvmArgs: '-XX:+UseZGC -XX:+ZGenerational -XX:+AlwaysPreTouch',
        cpuPriority: 'high',
        gpuPreference: 'dedicated',
      });
    } else if (profile === 'shaders-2k') {
      onUpdateSettings({
        performanceProfile: profile,
        ramMb: Math.min(8192, maxRamMb),
        minRamMb: 4096,
        gcPreset: 'G1GC',
        jvmArgs: AIKAR_FLAGS,
        resolutionWidth: 2560,
        resolutionHeight: 1440,
        gpuPreference: 'dedicated',
      });
    } else if (profile === 'low-end') {
      onUpdateSettings({
        performanceProfile: profile,
        ramMb: Math.min(2560, maxRamMb),
        minRamMb: 512,
        gcPreset: 'G1GC',
        jvmArgs: '-XX:+UseG1GC -XX:MaxGCPauseMillis=50',
        resolutionWidth: 1280,
        resolutionHeight: 720,
        reducedMotion: true,
        glassBlur: false,
      });
    } else {
      onUpdateSettings({
        performanceProfile: 'balanced',
        ramMb: Math.min(4096, maxRamMb),
        minRamMb: 1024,
        gcPreset: 'G1GC',
        jvmArgs: '-XX:+UnlockExperimentalVMOptions -XX:+UseG1GC',
        cpuPriority: 'normal',
        gpuPreference: 'auto',
      });
    }
  };

  const filteredThemes = useMemo(
    () => (themeFilter === 'all' ? METRO_THEMES : METRO_THEMES.filter((t) => t.category === themeFilter)),
    [themeFilter]
  );

  const hiddenTileIds = useMemo(
    () => Object.entries(tileOverrides).filter(([, cfg]) => cfg.hidden).map(([id]) => id),
    [tileOverrides]
  );

  const navItems: Array<{ id: SettingsTab; label: string; icon: React.ReactNode }> = [
    { id: 'themes', label: 'Темы (16) и стиль', icon: <Palette size={18} /> },
    { id: 'display', label: 'Экран и 2K / HiDPI', icon: <Monitor size={18} /> },
    { id: 'tiles', label: 'Плитки и Пуск', icon: <Grid2x2 size={18} /> },
    { id: 'java', label: 'Java и профили', icon: <Cpu size={18} /> },
    { id: 'game', label: 'Игра и графика', icon: <Gamepad2 size={18} /> },
    { id: 'network', label: 'Сеть и загрузки', icon: <Globe size={18} /> },
    { id: 'audio', label: 'Звук и уведомления', icon: <Bell size={18} /> },
    { id: 'controls', label: 'Управление и авто', icon: <Keyboard size={18} /> },
    { id: 'system', label: 'Система и Rust', icon: <Database size={18} /> },
  ];

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportConfig(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="metro-subview settings-hub-subview">
      <div className="settings-hub-layout">
        {/* Left Navigation */}
        <nav className="settings-hub-sidebar" aria-label="Категории настроек">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`settings-nav-btn ${tab === item.id ? 'active' : ''}`}
              onClick={() => setTab(item.id)}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        {/* Right Content */}
        <div className="settings-hub-content metro-scroll-area">
          {tab === 'themes' && (
            <div className="settings-section-stack">
              <div className="settings-card">
                <div className="settings-card-header">
                  <div>
                    <h3>Галерея тем ({METRO_THEMES.length})</h3>
                    <p>Классические Metro-темы и полностью нестандартные стили со своими иконками и эффектами.</p>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {(
                      [
                        ['all', 'Все'],
                        ['nonstandard', 'Нестандартные'],
                        ['retro', 'Ретро'],
                        ['atmospheric', 'Атмосфера'],
                        ['classic', 'Классика'],
                      ] as const
                    ).map(([cat, title]) => (
                      <button
                        key={cat}
                        type="button"
                        className={`metro-pill-tab ${themeFilter === cat ? 'active' : ''}`}
                        onClick={() => setThemeFilter(cat)}
                      >
                        {title}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="theme-gallery-grid">
                  {filteredThemes.map((t) => {
                    const isActive = settings.themeId === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        className={`theme-card ${isActive ? 'is-active' : ''}`}
                        style={{
                          background: `linear-gradient(135deg, ${t.bgStart} 0%, ${t.bgMid || t.bgStart} 50%, ${t.bgEnd} 100%)`,
                          borderColor: isActive ? t.accent : 'rgba(255,255,255,0.16)',
                        }}
                        onClick={() =>
                          onUpdateSettings({
                            themeId: t.id,
                            patternId: t.defaultPattern,
                            customAccent: '',
                          })
                        }
                      >
                        <div className="theme-card-top">
                          <div className="theme-card-icon">
                            <ThemeIcon iconId={t.iconId} size={42} />
                          </div>
                          {t.badge && (
                            <span
                              className="theme-card-badge"
                              style={{ background: t.accent, color: t.accentText }}
                            >
                              {t.badge}
                            </span>
                          )}
                        </div>
                        <div className="theme-card-info">
                          <div className="theme-card-name">{t.name}</div>
                          <div className="theme-card-sub">{t.subtitle}</div>
                        </div>
                        <div className="theme-card-bar">
                          <span style={{ background: t.accent, flex: 2 }} />
                          <span style={{ background: t.accentSecondary, flex: 1 }} />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="settings-card">
                <h3>Узор фона и акценты</h3>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {PATTERNS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      className={`metro-pill-tab ${settings.patternId === p.id ? 'active' : ''}`}
                      onClick={() => onUpdateSettings({ patternId: p.id })}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                <div className="settings-grid-2">
                  <div className="metro-field">
                    <label>Интенсивность узора: {Math.round(settings.patternOpacity * 100)}%</label>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={settings.patternOpacity}
                      onChange={(e) => onUpdateSettings({ patternOpacity: Number(e.target.value) })}
                      style={{ accentColor: 'var(--metro-accent)' }}
                    />
                  </div>

                  <div className="metro-field">
                    <label>Блик на плитках: {settings.tileGloss}%</label>
                    <input
                      type="range"
                      min={0}
                      max={35}
                      step={1}
                      value={settings.tileGloss}
                      onChange={(e) => onUpdateSettings({ tileGloss: Number(e.target.value) })}
                      style={{ accentColor: 'var(--metro-accent)' }}
                    />
                  </div>
                </div>

                <div className="settings-grid-3">
                  <div className="metro-field">
                    <label>Свой акцентный цвет</label>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <input
                        type="color"
                        value={settings.customAccent || '#00ABA9'}
                        onChange={(e) => onUpdateSettings({ customAccent: e.target.value })}
                        style={{ width: 42, height: 34, border: 'none', background: 'transparent', cursor: 'pointer' }}
                      />
                      {settings.customAccent && (
                        <button
                          type="button"
                          className="metro-btn"
                          style={{ padding: '4px 10px', fontSize: 12 }}
                          onClick={() => onUpdateSettings({ customAccent: '' })}
                        >
                          Сбросить
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="metro-field">
                    <label htmlFor="set-font">Шрифт интерфейса</label>
                    <select
                      id="set-font"
                      className="metro-select"
                      value={settings.fontPreset}
                      onChange={(e) => onUpdateSettings({ fontPreset: e.target.value as FontFamilyPreset })}
                    >
                      <option value="segoe">Segoe UI (Metro)</option>
                      <option value="geometric">Геометрический Sans</option>
                      <option value="mono">Моноширинный (Терминал)</option>
                      <option value="pixel">Ретро / Чёткий</option>
                    </select>
                  </div>

                  <div className="metro-field">
                    <label htmlFor="set-corners">Скругление плиток</label>
                    <select
                      id="set-corners"
                      className="metro-select"
                      value={settings.cornerStyle}
                      onChange={(e) => onUpdateSettings({ cornerStyle: e.target.value as CornerStyle })}
                    >
                      <option value="sharp">Острые углы (Классика Metro)</option>
                      <option value="soft">Мягкие (6px)</option>
                      <option value="rounded">Округлые (14px)</option>
                    </select>
                  </div>
                </div>

                <div className="metro-field">
                  <label>Масштаб интерфейса: {settings.uiScale}%</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    {[90, 95, 100, 105, 110].map((sc) => (
                      <button
                        key={sc}
                        type="button"
                        className={`metro-pill-tab ${settings.uiScale === sc ? 'active' : ''}`}
                        onClick={() => onUpdateSettings({ uiScale: sc })}
                      >
                        {sc}%
                      </button>
                    ))}
                  </div>
                </div>

                <ToggleRow
                  label="Эффект размытия стекла (Glass Blur)"
                  desc="Включает полупрозрачное размытие для стеклянных плиток и панелей."
                  checked={settings.glassBlur}
                  onChange={() => onUpdateSettings({ glassBlur: !settings.glassBlur })}
                />
                <ToggleRow
                  label="Высокая контрастность"
                  desc="Усиливает границы плиток и читаемость текста."
                  checked={settings.highContrast}
                  onChange={() => onUpdateSettings({ highContrast: !settings.highContrast })}
                />
                <ToggleRow
                  label="Уменьшить анимации (Reduced Motion)"
                  desc="Отключает перевороты, плавные переходы и 3D-наклон."
                  checked={settings.reducedMotion}
                  onChange={() => onUpdateSettings({ reducedMotion: !settings.reducedMotion })}
                />
              </div>
            </div>
          )}

          {tab === 'display' && (
            <div className="settings-section-stack">
              <div className="settings-card">
                <div className="settings-card-header">
                  <div>
                    <h3>Адаптация под 2K (QHD) и HiDPI экраны</h3>
                    <p>
                      Чёткое масштабирование без размытия, адаптивное число рядов плиток и оптимальная ширина
                      контента для 2560×1440 и 4K дисплеев.
                    </p>
                  </div>
                  <span className="metro-meta-chip">
                    {viewportInfo.width}×{viewportInfo.height} · DPR {viewportInfo.dpr.toFixed(2)} ·{' '}
                    {viewportInfo.detectedTier}
                  </span>
                </div>

                <div className="settings-grid-2">
                  <div className="metro-field">
                    <label htmlFor="set-density">Плотность интерфейса (экранный профиль)</label>
                    <select
                      id="set-density"
                      className="metro-select"
                      value={settings.displayDensity}
                      onChange={(e) => onUpdateSettings({ displayDensity: e.target.value as DisplayDensity })}
                    >
                      <option value="auto">Авто (под текущий монитор)</option>
                      <option value="compact">Компактный (ноутбуки / 720p–1080p)</option>
                      <option value="standard">Стандартный (Full HD 1080p)</option>
                      <option value="qhd-2k">2K QHD (2560×1440 · крупный чёткий UI)</option>
                      <option value="uhd-4k">4K UHD / Ultrawide (3840×2160)</option>
                    </select>
                  </div>

                  <div className="metro-field">
                    <label htmlFor="set-pano-rows">Рядов плиток на экране «Пуск»</label>
                    <select
                      id="set-pano-rows"
                      className="metro-select"
                      value={String(settings.panoramaRows)}
                      onChange={(e) => {
                        const val = e.target.value;
                        onUpdateSettings({
                          panoramaRows: val === 'auto' ? 'auto' : (Number(val) as 3 | 4 | 5),
                        });
                      }}
                    >
                      <option value="auto">Авто (3 ряда на 1080p, 4 ряда на 2K, 5 на 4K)</option>
                      <option value="3">3 ряда (Классический Metro)</option>
                      <option value="4">4 ряда (Оптимально для 2K / 1440p)</option>
                      <option value="5">5 рядов (Для 4K / высоких экранов)</option>
                    </select>
                  </div>
                </div>

                <div className="metro-field">
                  <label>
                    Точный масштаб типографики и элементов: <strong>{settings.uiScale}%</strong>
                  </label>
                  <input
                    type="range"
                    min={80}
                    max={150}
                    step={5}
                    value={settings.uiScale}
                    onChange={(e) => onUpdateSettings({ uiScale: Number(e.target.value) })}
                    style={{ accentColor: 'var(--metro-accent)' }}
                  />
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
                    {[90, 100, 110, 120, 135].map((sc) => (
                      <button
                        key={sc}
                        type="button"
                        className={`metro-pill-tab ${settings.uiScale === sc ? 'active' : ''}`}
                        onClick={() => onUpdateSettings({ uiScale: sc })}
                      >
                        {sc}%
                      </button>
                    ))}
                  </div>
                </div>

                <ToggleRow
                  label="Автоматическая адаптация под 2K и 4K экраны"
                  desc="Автоматически увеличивает размер плиток, отступы и число рядов на экранах ≥ 2300×1200."
                  checked={settings.autoScale2k}
                  onChange={() => onUpdateSettings({ autoScale2k: !settings.autoScale2k })}
                />
              </div>

              <div className="settings-card">
                <h3>Макет интерфейса Metro 2.0 и эффекты</h3>
                <ToggleRow
                  label="Панель быстрого запуска (Hero Banner) на «Пуск»"
                  desc="Отображает активную сборку, кнопку мгновенного запуска и параметры JVM."
                  checked={settings.showHeroBanner}
                  onChange={() => onUpdateSettings({ showHeroBanner: !settings.showHeroBanner })}
                />
                <ToggleRow
                  label="Живая телеметрия ПК (Rust sysinfo)"
                  desc="Показывает загрузку CPU и ОЗУ в реальном времени в верхней панели."
                  checked={settings.showTelemetryStrip}
                  onChange={() => onUpdateSettings({ showTelemetryStrip: !settings.showTelemetryStrip })}
                />
                <ToggleRow
                  label="Свёрнутая боковая панель навигации"
                  desc="Оставляет только иконки в левом рельсе для максимального простора плиток."
                  checked={settings.sidebarCollapsed}
                  onChange={() => onUpdateSettings({ sidebarCollapsed: !settings.sidebarCollapsed })}
                />
                <ToggleRow
                  label="Подсветка курсора Fluent Reveal на плитках"
                  desc="Мягкий световой блик, следующий за указателем мыши по поверхности плиток."
                  checked={settings.revealSpotlight}
                  onChange={() => onUpdateSettings({ revealSpotlight: !settings.revealSpotlight })}
                />
                <ToggleRow
                  label="Живое дыхание фонового градиента (Ambient Mesh)"
                  desc="Плавное атмосферное движение цветовых пятен каждой из 16 тем."
                  checked={settings.ambientMeshMotion}
                  onChange={() => onUpdateSettings({ ambientMeshMotion: !settings.ambientMeshMotion })}
                />
              </div>
            </div>
          )}

          {tab === 'tiles' && (
            <div className="settings-section-stack">
              <div className="settings-card">
                <div className="settings-card-header">
                  <div>
                    <h3>Поведение и 3D-переворот плиток</h3>
                    <p>Настройте глобальный режим переворота или кликните ПКМ по любой плитке для индивидуальной настройки.</p>
                  </div>
                  <button type="button" className="metro-btn primary" onClick={onFlipAllTiles}>
                    <RotateCw size={15} />
                    Перевернуть все плитки
                  </button>
                </div>

                <ToggleRow
                  label="Живые плитки (авто-обновление граней)"
                  desc="Плитки автоматически переворачиваются и показывают статистику, новости и серверы."
                  checked={settings.liveTilesEnabled}
                  onChange={() => onUpdateSettings({ liveTilesEnabled: !settings.liveTilesEnabled })}
                />

                <div className="settings-grid-2">
                  <div className="metro-field">
                    <label htmlFor="set-def-anim">Анимация по умолчанию</label>
                    <select
                      id="set-def-anim"
                      className="metro-select"
                      value={settings.defaultTileAnimation}
                      onChange={(e) => onUpdateSettings({ defaultTileAnimation: e.target.value as LiveAnimation })}
                    >
                      <option value="flip-y">3D Переворот (Горизонтальный Y)</option>
                      <option value="flip">3D Переворот (Вертикальный X)</option>
                      <option value="slide">Слайд вверх (Metro)</option>
                      <option value="peek">Шторка (Peek)</option>
                      <option value="none">Без анимации</option>
                    </select>
                  </div>

                  <div className="metro-field">
                    <label>
                      Интервал переворота: {(settings.tileFlipIntervalMs / 1000).toFixed(1)} сек
                    </label>
                    <input
                      type="range"
                      min={2500}
                      max={14000}
                      step={500}
                      value={settings.tileFlipIntervalMs}
                      onChange={(e) => onUpdateSettings({ tileFlipIntervalMs: Number(e.target.value) })}
                      style={{ accentColor: 'var(--metro-accent)' }}
                    />
                  </div>
                </div>

                <ToggleRow
                  label="Переворачивать плитку при наведении курсора"
                  desc="Мгновенный 3D-переворот на обратную сторону при наведении мыши."
                  checked={settings.hoverFlipEnabled}
                  onChange={() => onUpdateSettings({ hoverFlipEnabled: !settings.hoverFlipEnabled })}
                />
                <ToggleRow
                  label="Кнопка ручного переворота на плитках"
                  desc="Показывает мини-кнопку ↻ в углу плитки при наведении для ручного переворота."
                  checked={settings.showFlipButton}
                  onChange={() => onUpdateSettings({ showFlipButton: !settings.showFlipButton })}
                />
                <ToggleRow
                  label="3D-наклон плитки при нажатии"
                  desc="Фирменный эффект нажатия Metro UI в сторону курсора."
                  checked={settings.tileTiltEnabled}
                  onChange={() => onUpdateSettings({ tileTiltEnabled: !settings.tileTiltEnabled })}
                />
              </div>

              <div className="settings-card">
                <h3>Сетка и отображение</h3>
                <div className="settings-grid-2">
                  <div className="metro-field">
                    <label>Размер базовой плитки: {settings.tileUnitPx}px</label>
                    <input
                      type="range"
                      min={104}
                      max={152}
                      step={4}
                      value={settings.tileUnitPx}
                      onChange={(e) => onUpdateSettings({ tileUnitPx: Number(e.target.value) })}
                      style={{ accentColor: 'var(--metro-accent)' }}
                    />
                  </div>
                  <div className="metro-field">
                    <label>Отступ между плитками: {settings.tileGapPx}px</label>
                    <input
                      type="range"
                      min={6}
                      max={20}
                      step={2}
                      value={settings.tileGapPx}
                      onChange={(e) => onUpdateSettings({ tileGapPx: Number(e.target.value) })}
                      style={{ accentColor: 'var(--metro-accent)' }}
                    />
                  </div>
                </div>

                <ToggleRow
                  label="Показывать подписи на плитках"
                  checked={settings.showTileLabels}
                  onChange={() => onUpdateSettings({ showTileLabels: !settings.showTileLabels })}
                />
                <ToggleRow
                  label="Показывать бейджи и счётчики"
                  checked={settings.showTileBadges}
                  onChange={() => onUpdateSettings({ showTileBadges: !settings.showTileBadges })}
                />
                <ToggleRow
                  label="Показывать заголовки групп («Играть», «Живой мир»…)"
                  checked={settings.showGroupHeaders}
                  onChange={() => onUpdateSettings({ showGroupHeaders: !settings.showGroupHeaders })}
                />

                {hiddenTileIds.length > 0 && (
                  <div style={{ borderTop: '1px solid rgba(255,255,255,0.12)', paddingTop: 12 }}>
                    <div style={{ fontSize: 13, marginBottom: 8, opacity: 0.85 }}>
                      Скрытые системные плитки ({hiddenTileIds.length}) — нажмите, чтобы вернуть:
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {hiddenTileIds.map((id) => (
                        <button
                          key={id}
                          type="button"
                          className="metro-pill-tab"
                          onClick={() => onRestoreTile(id)}
                        >
                          + {SYSTEM_TILE_DEFAULTS[id as SystemTileId]?.label || id}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: 6 }}>
                  <button type="button" className="metro-btn" onClick={onResetAllTileOverrides}>
                    <RotateCcw size={15} />
                    Сбросить все настройки плиток
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === 'java' && (
            <div className="settings-section-stack">
              <div className="settings-card">
                <div className="settings-card-header">
                  <div>
                    <h3>Профили производительности в 1 клик</h3>
                    <p>Мгновенно подбирают ОЗУ, сборщик мусора (GC), JVM-флаги и разрешение игры.</p>
                  </div>
                  <Zap size={18} style={{ color: 'var(--metro-accent)' }} />
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {(
                    [
                      ['balanced', 'Баланс (4 ГБ · G1GC)'],
                      ['esports', 'Киберспорт FPS (6 ГБ · ZGC)'],
                      ['shaders-2k', 'Шейдеры 2K (8 ГБ · Aikar + 1440p)'],
                      ['low-end', 'Эконом / Слабый ПК (2.5 ГБ)'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      className={`metro-pill-tab ${settings.performanceProfile === id ? 'active' : ''}`}
                      onClick={() => applyPerformanceProfile(id)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="settings-card">
                <div className="settings-card-header">
                  <div>
                    <h3>Сканер установленных JDK (Rust)</h3>
                    <p>Автоматически находит Eclipse Adoptium, Zulu, OpenJDK и Oracle JDK в системе.</p>
                  </div>
                  <button
                    type="button"
                    className="metro-btn"
                    onClick={handleScanJava}
                    disabled={scanningJava}
                  >
                    <Search size={14} />
                    {scanningJava ? 'Поиск...' : 'Найти все Java'}
                  </button>
                </div>
                {detectedJavas.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {detectedJavas.map((j) => (
                      <div
                        key={j.path}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 12,
                          padding: '8px 10px',
                          background: 'rgba(255,255,255,0.05)',
                          border: '1px solid rgba(255,255,255,0.1)',
                          borderRadius: 'var(--ui-radius)',
                        }}
                      >
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: 13, fontWeight: 600 }}>
                            Java {j.version} · {j.vendor}
                          </div>
                          <div style={{ fontSize: 11, opacity: 0.68, wordBreak: 'break-all' }}>{j.path}</div>
                        </div>
                        <button
                          type="button"
                          className="metro-pill-tab"
                          onClick={() => onUpdateSettings({ javaPath: j.path })}
                        >
                          Выбрать
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="settings-card">
                <h3>Оперативная память (RAM)</h3>
                <div className="metro-field">
                  <label>
                    Максимум ОЗУ (-Xmx): <strong>{(clampedRamMb / 1024).toFixed(1)} ГБ</strong> ({clampedRamMb} МБ)
                  </label>
                  <input
                    type="range"
                    min={1024}
                    max={maxRamMb}
                    step={512}
                    value={clampedRamMb}
                    onChange={(e) => onUpdateSettings({ ramMb: Number(e.target.value) })}
                    style={{ accentColor: 'var(--metro-accent)' }}
                  />
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
                    {[2048, 4096, 6144, 8192, 12288]
                      .filter((v) => v <= maxRamMb)
                      .map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          className={`metro-pill-tab ${clampedRamMb === preset ? 'active' : ''}`}
                          onClick={() => onUpdateSettings({ ramMb: preset })}
                        >
                          {preset / 1024} ГБ
                        </button>
                      ))}
                  </div>
                </div>

                <div className="metro-field">
                  <label>
                    Стартовая ОЗУ (-Xms): <strong>{(settings.minRamMb / 1024).toFixed(1)} ГБ</strong>
                  </label>
                  <input
                    type="range"
                    min={512}
                    max={Math.min(clampedRamMb, 8192)}
                    step={512}
                    value={Math.min(settings.minRamMb, clampedRamMb)}
                    onChange={(e) => onUpdateSettings({ minRamMb: Number(e.target.value) })}
                    style={{ accentColor: 'var(--metro-accent)' }}
                  />
                </div>
              </div>

              <div className="settings-card">
                <h3>Среда Java и оптимизация JVM</h3>
                <div className="metro-field">
                  <label htmlFor="set-java-path">Путь к исполняемому файлу Java</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input
                      id="set-java-path"
                      className="metro-input"
                      value={settings.javaPath}
                      onChange={(e) => onUpdateSettings({ javaPath: e.target.value })}
                    />
                    <button
                      type="button"
                      className="metro-btn"
                      style={{ flexShrink: 0 }}
                      onClick={() => onUpdateSettings({ javaPath: systemInfo.javaPath || 'java' })}
                    >
                      Авто
                    </button>
                  </div>
                </div>

                <div className="settings-grid-3">
                  <div className="metro-field">
                    <label htmlFor="set-gc">Сборщик мусора (GC)</label>
                    <select
                      id="set-gc"
                      className="metro-select"
                      value={settings.gcPreset}
                      onChange={(e) => onUpdateSettings({ gcPreset: e.target.value as GcPreset })}
                    >
                      <option value="G1GC">G1GC (Рекомендуется)</option>
                      <option value="ZGC">ZGC (Минимальные фризы)</option>
                      <option value="Shenandoah">Shenandoah GC</option>
                      <option value="ParallelGC">Parallel GC</option>
                      <option value="default">По умолчанию JVM</option>
                    </select>
                  </div>

                  <div className="metro-field">
                    <label htmlFor="set-cpu">Приоритет CPU</label>
                    <select
                      id="set-cpu"
                      className="metro-select"
                      value={settings.cpuPriority}
                      onChange={(e) =>
                        onUpdateSettings({ cpuPriority: e.target.value as LauncherSettings['cpuPriority'] })
                      }
                    >
                      <option value="normal">Обычный</option>
                      <option value="high">Высокий</option>
                      <option value="realtime">Максимальный</option>
                    </select>
                  </div>

                  <div className="metro-field">
                    <label htmlFor="set-gpu">Видеокарта</label>
                    <select
                      id="set-gpu"
                      className="metro-select"
                      value={settings.gpuPreference}
                      onChange={(e) =>
                        onUpdateSettings({ gpuPreference: e.target.value as LauncherSettings['gpuPreference'] })
                      }
                    >
                      <option value="auto">Автовыбор ОС</option>
                      <option value="dedicated">Дискретная GPU</option>
                      <option value="integrated">Встроенная графика</option>
                    </select>
                  </div>
                </div>

                <div className="metro-field">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <label htmlFor="set-jvm-args">Аргументы JVM</label>
                    <button
                      type="button"
                      className="metro-pill-tab"
                      onClick={() => onUpdateSettings({ jvmArgs: AIKAR_FLAGS })}
                    >
                      Вставить Aikar&apos;s Flags
                    </button>
                  </div>
                  <textarea
                    id="set-jvm-args"
                    className="metro-input"
                    rows={3}
                    style={{ fontFamily: 'Consolas, monospace', fontSize: 12, resize: 'vertical' }}
                    value={settings.jvmArgs}
                    onChange={(e) => onUpdateSettings({ jvmArgs: e.target.value })}
                  />
                </div>
              </div>
            </div>
          )}

          {tab === 'game' && (
            <div className="settings-section-stack">
              <div className="settings-card">
                <h3>Окно и разрешение Minecraft</h3>
                <div className="settings-grid-2">
                  <div className="metro-field">
                    <label htmlFor="set-w">Ширина (px)</label>
                    <input
                      id="set-w"
                      type="number"
                      min={640}
                      max={7680}
                      className="metro-input"
                      value={settings.resolutionWidth}
                      onChange={(e) =>
                        onUpdateSettings({ resolutionWidth: Math.max(640, Number(e.target.value) || 1280) })
                      }
                    />
                  </div>
                  <div className="metro-field">
                    <label htmlFor="set-h">Высота (px)</label>
                    <input
                      id="set-h"
                      type="number"
                      min={480}
                      max={4320}
                      className="metro-input"
                      value={settings.resolutionHeight}
                      onChange={(e) =>
                        onUpdateSettings({ resolutionHeight: Math.max(480, Number(e.target.value) || 720) })
                      }
                    />
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {(
                    [
                      [1280, 720, 'HD 720p'],
                      [1600, 900, 'HD+ 900p'],
                      [1920, 1080, 'Full HD'],
                      [2560, 1440, '2K QHD'],
                    ] as const
                  ).map(([w, h, lbl]) => (
                    <button
                      key={lbl}
                      type="button"
                      className={`metro-pill-tab ${
                        settings.resolutionWidth === w && settings.resolutionHeight === h ? 'active' : ''
                      }`}
                      onClick={() => onUpdateSettings({ resolutionWidth: w, resolutionHeight: h })}
                    >
                      {lbl} ({w}×{h})
                    </button>
                  ))}
                </div>

                <ToggleRow
                  label="Полноэкранный режим игры"
                  checked={settings.fullscreen}
                  onChange={() => onUpdateSettings({ fullscreen: !settings.fullscreen })}
                />
                <ToggleRow
                  label="Окно без рамок (Borderless)"
                  checked={settings.borderlessWindow}
                  onChange={() => onUpdateSettings({ borderlessWindow: !settings.borderlessWindow })}
                />
              </div>

              <div className="settings-card">
                <h3>Директории, версии и запуск</h3>
                <div className="metro-field">
                  <label htmlFor="set-gamedir">Корневая папка Minecraft</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input
                      id="set-gamedir"
                      className="metro-input"
                      value={settings.gameDir}
                      onChange={(e) => onUpdateSettings({ gameDir: e.target.value })}
                    />
                    <button type="button" className="metro-btn" onClick={onOpenGameDir}>
                      <FolderOpen size={15} />
                      Открыть
                    </button>
                  </div>
                </div>

                <div className="settings-grid-2">
                  <div className="metro-field">
                    <label htmlFor="set-post-launch">После запуска игры</label>
                    <select
                      id="set-post-launch"
                      className="metro-select"
                      value={settings.postLaunchAction}
                      onChange={(e) => {
                        const val = e.target.value as PostLaunchAction;
                        onUpdateSettings({
                          postLaunchAction: val,
                          closeOnLaunch: val !== 'keep',
                        });
                      }}
                    >
                      <option value="keep">Оставить лаунчер открытым</option>
                      <option value="minimize">Свернуть в панель задач</option>
                      <option value="close">Закрыть лаунчер</option>
                    </select>
                  </div>

                  <div className="metro-field">
                    <label htmlFor="set-autoconnect">Автовход на сервер (опционально)</label>
                    <input
                      id="set-autoconnect"
                      className="metro-input"
                      placeholder="mc.hypixel.net"
                      value={settings.autoConnectServer}
                      onChange={(e) => onUpdateSettings({ autoConnectServer: e.target.value })}
                    />
                  </div>
                </div>

                <ToggleRow
                  label="Изолированные папки для каждой сборки"
                  desc="Хранить моды, миры и настройки отдельно в instances/<id>."
                  checked={settings.separateInstanceDirs}
                  onChange={() => onUpdateSettings({ separateInstanceDirs: !settings.separateInstanceDirs })}
                />
                <ToggleRow
                  label="Показывать снапшоты (Snapshots)"
                  checked={settings.showSnapshots}
                  onChange={() => onUpdateSettings({ showSnapshots: !settings.showSnapshots })}
                />
                <ToggleRow
                  label="Показывать исторические версии (Beta / Alpha)"
                  checked={settings.showOldVersions}
                  onChange={() => onUpdateSettings({ showOldVersions: !settings.showOldVersions })}
                />
              </div>
            </div>
          )}

          {tab === 'network' && (
            <div className="settings-section-stack">
              <div className="settings-card">
                <h3>Загрузки и Modrinth</h3>
                <div className="settings-grid-2">
                  <div className="metro-field">
                    <label>Потоков загрузки: {settings.downloadThreads}</label>
                    <input
                      type="range"
                      min={1}
                      max={16}
                      step={1}
                      value={settings.downloadThreads}
                      onChange={(e) => onUpdateSettings({ downloadThreads: Number(e.target.value) })}
                      style={{ accentColor: 'var(--metro-accent)' }}
                    />
                  </div>

                  <div className="metro-field">
                    <label htmlFor="set-speed">Ограничение скорости</label>
                    <select
                      id="set-speed"
                      className="metro-select"
                      value={settings.downloadSpeedLimitMb}
                      onChange={(e) => onUpdateSettings({ downloadSpeedLimitMb: Number(e.target.value) })}
                    >
                      <option value={0}>Без ограничений</option>
                      <option value={5}>5 МБ/с</option>
                      <option value={10}>10 МБ/с</option>
                      <option value={25}>25 МБ/с</option>
                      <option value={50}>50 МБ/с</option>
                    </select>
                  </div>
                </div>

                <div className="metro-field">
                  <label htmlFor="set-modrinth-ch">Канал версий Modrinth</label>
                  <select
                    id="set-modrinth-ch"
                    className="metro-select"
                    value={settings.modrinthChannel}
                    onChange={(e) =>
                      onUpdateSettings({ modrinthChannel: e.target.value as LauncherSettings['modrinthChannel'] })
                    }
                  >
                    <option value="release">Только стабильные релизы</option>
                    <option value="beta">Релизы и Бета</option>
                    <option value="all">Все (включая Альфа)</option>
                  </select>
                </div>

                <ToggleRow
                  label="Авто-опрос серверов при запуске"
                  checked={settings.autoPingServers}
                  onChange={() => onUpdateSettings({ autoPingServers: !settings.autoPingServers })}
                />
                <ToggleRow
                  label="Авто-обновление новостей ru.minecraft.wiki"
                  checked={settings.autoRefreshNews}
                  onChange={() => onUpdateSettings({ autoRefreshNews: !settings.autoRefreshNews })}
                />
              </div>

              <div className="settings-card">
                <h3>Прокси-сервер</h3>
                <div className="settings-grid-3">
                  <div className="metro-field">
                    <label htmlFor="set-proxy-mode">Режим прокси</label>
                    <select
                      id="set-proxy-mode"
                      className="metro-select"
                      value={settings.proxyMode}
                      onChange={(e) => onUpdateSettings({ proxyMode: e.target.value as ProxyMode })}
                    >
                      <option value="none">Отключён</option>
                      <option value="http">HTTP / HTTPS</option>
                      <option value="socks5">SOCKS5</option>
                    </select>
                  </div>
                  <div className="metro-field">
                    <label htmlFor="set-proxy-host">Хост</label>
                    <input
                      id="set-proxy-host"
                      className="metro-input"
                      disabled={settings.proxyMode === 'none'}
                      placeholder="127.0.0.1"
                      value={settings.proxyHost}
                      onChange={(e) => onUpdateSettings({ proxyHost: e.target.value })}
                    />
                  </div>
                  <div className="metro-field">
                    <label htmlFor="set-proxy-port">Порт</label>
                    <input
                      id="set-proxy-port"
                      type="number"
                      className="metro-input"
                      disabled={settings.proxyMode === 'none'}
                      value={settings.proxyPort}
                      onChange={(e) => onUpdateSettings({ proxyPort: Number(e.target.value) || 8080 })}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'audio' && (
            <div className="settings-section-stack">
              <div className="settings-card">
                <h3>Звуки интерфейса Metro</h3>
                <ToggleRow
                  label="Звуковые эффекты кликов и переворота плиток"
                  desc="Мягкие синтезированные звуки при нажатиях и 3D-переворотах."
                  checked={settings.uiSoundsEnabled}
                  onChange={() => onUpdateSettings({ uiSoundsEnabled: !settings.uiSoundsEnabled })}
                />

                <div className="metro-field">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <label>Громкость эффектов: {Math.round(settings.uiSoundVolume * 100)}%</label>
                    <button type="button" className="metro-pill-tab" onClick={onTestSound}>
                      <Volume2 size={14} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                      Проверить звук
                    </button>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={settings.uiSoundVolume}
                    onChange={(e) => onUpdateSettings({ uiSoundVolume: Number(e.target.value) })}
                    style={{ accentColor: 'var(--metro-accent)' }}
                  />
                </div>
              </div>

              <div className="settings-card">
                <h3>Уведомления и интеграции</h3>
                <ToggleRow
                  label="Всплывающие уведомления (Toasts)"
                  checked={settings.toastsEnabled}
                  onChange={() => onUpdateSettings({ toastsEnabled: !settings.toastsEnabled })}
                />

                <div className="metro-field">
                  <label>Длительность уведомлений: {(settings.toastDurationMs / 1000).toFixed(1)} сек</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    {[2000, 3600, 5500, 8000].map((ms) => (
                      <button
                        key={ms}
                        type="button"
                        className={`metro-pill-tab ${settings.toastDurationMs === ms ? 'active' : ''}`}
                        onClick={() => onUpdateSettings({ toastDurationMs: ms })}
                      >
                        {(ms / 1000).toFixed(1)} с
                      </button>
                    ))}
                  </div>
                </div>

                <ToggleRow
                  label="Уведомлять о завершении запуска игры"
                  checked={settings.notifyOnLaunch}
                  onChange={() => onUpdateSettings({ notifyOnLaunch: !settings.notifyOnLaunch })}
                />
                <ToggleRow
                  label="Discord Rich Presence"
                  desc="Показывать текущую сборку и сервер в статусе Discord."
                  checked={settings.discordRpcEnabled}
                  onChange={() => onUpdateSettings({ discordRpcEnabled: !settings.discordRpcEnabled })}
                />
              </div>
            </div>
          )}

          {tab === 'controls' && (
            <div className="settings-section-stack">
              <div className="settings-card">
                <h3>Горячие клавиши MetroCraft 2.0</h3>
                <div className="settings-grid-2">
                  {[
                    ['Ctrl + K', 'Открыть палитру команд (поиск сборок, тем и действий)'],
                    ['Ctrl + B', 'Свернуть / развернуть левую панель навигации'],
                    ['Ctrl + F', 'Перевернуть все живые плитки в 3D'],
                    ['Ctrl + `', 'Открыть консоль JVM и логи Rust'],
                    ['ПКМ по плитке', 'Открыть нижнюю панель настройки плитки'],
                    ['Esc', 'Закрыть окно / вернуться на экран «Пуск»'],
                  ].map(([keys, desc]) => (
                    <div
                      key={keys}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 10,
                        padding: '8px 12px',
                        background: 'rgba(255,255,255,0.05)',
                        border: '1px solid rgba(255,255,255,0.1)',
                        borderRadius: 'var(--ui-radius)',
                      }}
                    >
                      <span style={{ fontSize: 12.5, opacity: 0.85 }}>{desc}</span>
                      <span className="metro-kbd" style={{ flexShrink: 0 }}>
                        {keys}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="settings-card">
                <h3>Навигация и автоматизация</h3>
                <div className="metro-field">
                  <label>
                    Скорость горизонтальной прокрутки колёсиком:{' '}
                    <strong>{settings.wheelScrollSpeed.toFixed(2)}×</strong>
                  </label>
                  <input
                    type="range"
                    min={0.5}
                    max={2.5}
                    step={0.1}
                    value={settings.wheelScrollSpeed}
                    onChange={(e) => onUpdateSettings({ wheelScrollSpeed: Number(e.target.value) })}
                    style={{ accentColor: 'var(--metro-accent)' }}
                  />
                </div>

                <div className="metro-field">
                  <label>
                    Интервал обновления телеметрии Rust (CPU/RAM):{' '}
                    <strong>{settings.telemetryIntervalSec} сек</strong>
                  </label>
                  <input
                    type="range"
                    min={2}
                    max={15}
                    step={1}
                    value={settings.telemetryIntervalSec}
                    onChange={(e) => onUpdateSettings({ telemetryIntervalSec: Number(e.target.value) })}
                    style={{ accentColor: 'var(--metro-accent)' }}
                  />
                </div>

                <ToggleRow
                  label="Автоматически сканировать .minecraft/versions при запуске"
                  desc="Rust-сканер проверяет реальные установки Minecraft при каждом открытии лаунчера."
                  checked={settings.autoScanOnStartup}
                  onChange={() => onUpdateSettings({ autoScanOnStartup: !settings.autoScanOnStartup })}
                />
                <ToggleRow
                  label="Подтверждать удаление сборок"
                  checked={settings.confirmBeforeDelete}
                  onChange={() => onUpdateSettings({ confirmBeforeDelete: !settings.confirmBeforeDelete })}
                />
              </div>

              <div className="settings-card">
                <h3>Хуки запуска (Pre-Launch / Post-Launch)</h3>
                <div className="settings-grid-2">
                  <div className="metro-field">
                    <label htmlFor="set-pre-cmd">Команда перед запуском игры</label>
                    <input
                      id="set-pre-cmd"
                      className="metro-input"
                      placeholder="Например: скрипт бэкапа или профиль GPU"
                      value={settings.preLaunchCommand}
                      onChange={(e) => onUpdateSettings({ preLaunchCommand: e.target.value })}
                    />
                  </div>
                  <div className="metro-field">
                    <label htmlFor="set-post-cmd">Команда после выхода</label>
                    <input
                      id="set-post-cmd"
                      className="metro-input"
                      placeholder="Например: очистка кэша"
                      value={settings.postLaunchCommand}
                      onChange={(e) => onUpdateSettings({ postLaunchCommand: e.target.value })}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'system' && (
            <div className="settings-section-stack">
              <div className="settings-card">
                <div className="settings-card-header">
                  <div>
                    <h3>Движок MetroCraft 2.0 (Rust + Tauri v2)</h3>
                    <p>Нативный бэкенд на Rust: минимальное потребление ОЗУ, мгновенный старт и async-сеть.</p>
                  </div>
                  <span className="metro-rust-pill">{systemInfo.backend || 'Rust + Tauri v2'}</span>
                </div>
                <div className="settings-grid-3">
                  <div>
                    <div style={{ fontSize: 11, opacity: 0.65 }}>Процессор</div>
                    <div style={{ fontSize: 13.5, fontWeight: 600, marginTop: 2 }}>
                      {systemInfo.cpuBrand || `${systemInfo.cpuCount} ядер`}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, opacity: 0.65 }}>Память системы</div>
                    <div style={{ fontSize: 13.5, fontWeight: 600, marginTop: 2 }}>
                      {(systemInfo.freeRamMb / 1024).toFixed(1)} / {(systemInfo.totalRamMb / 1024).toFixed(1)} ГБ
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, opacity: 0.65 }}>Платформа</div>
                    <div style={{ fontSize: 13.5, fontWeight: 600, marginTop: 2 }}>
                      {systemInfo.platform} ({systemInfo.arch}) · {systemInfo.hostname}
                    </div>
                  </div>
                </div>
              </div>

              <div className="settings-card">
                <h3>Консоль и диагностика</h3>
                <div className="settings-grid-2">
                  <div className="metro-field">
                    <label htmlFor="set-log-lvl">Уровень логирования</label>
                    <select
                      id="set-log-lvl"
                      className="metro-select"
                      value={settings.logVerbosity}
                      onChange={(e) => onUpdateSettings({ logVerbosity: e.target.value as LogVerbosity })}
                    >
                      <option value="info">INFO (Стандартный)</option>
                      <option value="debug">DEBUG (Подробный)</option>
                      <option value="warn">WARN (Предупреждения)</option>
                      <option value="error">ERROR (Только ошибки)</option>
                    </select>
                  </div>

                  <div className="metro-field">
                    <label htmlFor="set-log-max">Лимит строк консоли</label>
                    <select
                      id="set-log-max"
                      className="metro-select"
                      value={settings.maxLogLines}
                      onChange={(e) => onUpdateSettings({ maxLogLines: Number(e.target.value) })}
                    >
                      <option value={150}>150 строк</option>
                      <option value={300}>300 строк</option>
                      <option value={600}>600 строк</option>
                      <option value={1200}>1200 строк</option>
                    </select>
                  </div>
                </div>

                <ToggleRow
                  label="Открывать консоль автоматически при ошибке запуска"
                  checked={settings.openConsoleOnError}
                  onChange={() => onUpdateSettings({ openConsoleOnError: !settings.openConsoleOnError })}
                />
                <ToggleRow
                  label="Аппаратное ускорение GPU для интерфейса"
                  checked={settings.hardwareAcceleration}
                  onChange={() => onUpdateSettings({ hardwareAcceleration: !settings.hardwareAcceleration })}
                />
              </div>

              <div className="settings-card">
                <h3>Заметки игрока (отображаются на плитке «Заметки»)</h3>
                <textarea
                  className="metro-input"
                  rows={3}
                  placeholder="Координаты, сиды миров, рецепты…"
                  value={settings.quickNotes}
                  onChange={(e) => onUpdateSettings({ quickNotes: e.target.value })}
                />
              </div>

              <div className="settings-card">
                <h3>Резервное копирование и сброс</h3>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                  <button type="button" className="metro-btn primary" onClick={onExportConfig}>
                    <Download size={15} />
                    Экспорт конфигурации (JSON)
                  </button>
                  <button
                    type="button"
                    className="metro-btn"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload size={15} />
                    Импорт конфигурации
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json"
                    style={{ display: 'none' }}
                    onChange={handleFileImport}
                  />
                  <button type="button" className="metro-btn" onClick={onRestartOnboarding}>
                    Запустить мастер настройки
                  </button>
                  <button type="button" className="metro-btn danger" onClick={onResetSettings}>
                    <RotateCcw size={15} />
                    Сбросить все настройки
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
