import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Archive,
  ArrowLeft,
  Blocks,
  ChevronLeft,
  ChevronRight,
  Copy,
  Cpu,
  FlaskConical,
  FolderOpen,
  FolderSearch,
  Home,
  Layers,
  Menu,
  Minus,
  Newspaper,
  Palette,
  Play,
  Plus,
  RotateCw,
  Search,
  Server,
  SlidersHorizontal,
  Sparkles,
  Square,
  StickyNote,
  Terminal,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import {
  createInitialLogs,
  DEFAULT_ACCOUNTS,
  DEFAULT_INSTANCES,
  DEFAULT_MODS,
  DEFAULT_NEWS,
  DEFAULT_SERVERS,
  DEFAULT_SETTINGS,
  LEGACY_MOCK_INSTANCE_IDS,
  METRO_THEMES,
  METRO_TILE_COLORS,
  SYSTEM_TILE_DEFAULTS,
  type SystemTileId,
} from './data/defaults';
import {
  fetchFabricData,
  fetchMojangManifest,
  fetchWikiNews,
  getLiveTelemetry,
  getSystemInfo,
  installFabricProfile,
  isElectronEnv,
  launchMinecraft,
  loadPersistedState,
  openGameDirectory,
  pingServer,
  savePersistedState,
  scanRealInstances,
  subscribeDownloadProgress,
  subscribeNativeLogs,
  windowControls,
} from './services/launcherBridge';
import type {
  DownloadProgress,
  FabricGameVersion,
  FabricLoaderVersion,
  LauncherSettings,
  LiveAnimation,
  LiveTelemetry,
  LoaderType,
  LogEntry,
  MinecraftIconType,
  MinecraftInstance,
  ModItem,
  MojangVersion,
  NewsItem,
  PlayerAccount,
  ServerEntry,
  SystemInfo,
  TileCustomConfig,
  TileSize,
  TileVisualStyle,
  ToastMessage,
} from './types/launcher';
import { AppBar, type SelectedTileTarget } from './components/AppBar';
import { CharmsBar, type CharmAction } from './components/CharmsBar';
import { CommandPalette } from './components/CommandPalette';
import { Flyouts, type ActiveFlyout } from './components/Flyouts';
import { MetroDialog } from './components/MetroDialog';
import { MetroTile } from './components/MetroTile';
import {
  BiomeSceneArt,
  MINECRAFT_ICON_LABELS,
  MinecraftBlockIcon,
  PlayerHeadAvatar,
  StartScreenPattern,
} from './components/MinecraftArt';
import { OnboardingWizard } from './components/OnboardingWizard';
import { SettingsView, type SettingsTab } from './components/SettingsView';
import {
  ConsoleSubview,
  ModsSubview,
  NewsSubview,
  ServersSubview,
  VersionsSubview,
} from './components/Subviews';
import { ThemeIcon } from './components/ThemeIcons';
import { TileCustomizerModal } from './components/TileCustomizerModal';
import { playMetroSound } from './utils/sound';

type ActiveView = 'start' | 'versions' | 'servers' | 'mods' | 'news' | 'console' | 'settings';

interface LaunchState {
  running: boolean;
  instanceId: string | null;
  progress: number;
  stage: string;
}

const SIZE_ORDER: TileSize[] = ['medium', 'wide', 'tall', 'large'];
const ANIM_ORDER: LiveAnimation[] = ['flip-y', 'flip', 'slide', 'peek', 'none'];

function getContrastText(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#ffffff';
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? '#111111' : '#ffffff';
}

export const App: React.FC = () => {
  const [instances, setInstances] = useState<MinecraftInstance[]>(DEFAULT_INSTANCES);
  const [activeInstanceId, setActiveInstanceId] = useState<string>('');
  const [scanningInstances, setScanningInstances] = useState(false);
  const [accounts, setAccounts] = useState<PlayerAccount[]>(DEFAULT_ACCOUNTS);
  const [activeAccountId, setActiveAccountId] = useState<string>(DEFAULT_ACCOUNTS[0].id);
  const [servers, setServers] = useState<ServerEntry[]>(DEFAULT_SERVERS);
  const [mods, setMods] = useState<ModItem[]>(DEFAULT_MODS);
  const [settings, setSettings] = useState<LauncherSettings>(DEFAULT_SETTINGS);
  const [tileOverrides, setTileOverrides] = useState<Record<string, TileCustomConfig>>({});
  const [flipSignals, setFlipSignals] = useState<Record<string, number>>({});
  const [globalFlipTick, setGlobalFlipTick] = useState(0);

  const [logs, setLogs] = useState<LogEntry[]>(() => createInitialLogs());
  const [hydrated, setHydrated] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);

  const [systemInfo, setSystemInfo] = useState<SystemInfo>({
    platform: 'win32',
    arch: 'x64',
    hostname: 'METRO-PC',
    totalRamMb: 16384,
    freeRamMb: 8192,
    cpuCount: 8,
    defaultGameDir: DEFAULT_SETTINGS.gameDir,
    javaVersion: '21.0.12',
    javaPath: 'java',
  });

  const [versions, setVersions] = useState<MojangVersion[]>([]);
  const [manifestSource, setManifestSource] = useState<'live' | 'cache'>('cache');
  const [loadingManifest, setLoadingManifest] = useState(false);
  const [fabricLoaders, setFabricLoaders] = useState<FabricLoaderVersion[]>([
    { version: '0.20.1', stable: true },
  ]);
  const [fabricGames, setFabricGames] = useState<FabricGameVersion[]>([]);
  const [newsItems, setNewsItems] = useState<NewsItem[]>(DEFAULT_NEWS);
  const [newsSource, setNewsSource] = useState<'live' | 'cache'>('cache');
  const [loadingNews, setLoadingNews] = useState(false);
  const [pingingServers, setPingingServers] = useState(false);

  const [view, setView] = useState<ActiveView>('start');
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('themes');
  const [selectedTileId, setSelectedTileId] = useState<string | null>(null);
  const [charmsOpen, setCharmsOpen] = useState(false);
  const [activeFlyout, setActiveFlyout] = useState<ActiveFlyout>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [launchState, setLaunchState] = useState<LaunchState>({
    running: false,
    instanceId: null,
    progress: 0,
    stage: '',
  });

  // v2.0 Rust Edition states: Command Palette, Quick Theme Popover, Telemetry, Download Progress, 2K Viewport
  const [cmdOpen, setCmdOpen] = useState(false);
  const [quickThemeOpen, setQuickThemeOpen] = useState(false);
  const [liveTelemetry, setLiveTelemetry] = useState<LiveTelemetry>({
    cpuUsagePercent: 12,
    usedRamMb: 6144,
    totalRamMb: 16384,
    freeRamMb: 10240,
    processCount: 120,
  });
  const [downloadProgress, setDownloadProgress] = useState<DownloadProgress | null>(null);
  const [viewportInfo, setViewportInfo] = useState(() => {
    const w = typeof window !== 'undefined' ? window.innerWidth : 1380;
    const h = typeof window !== 'undefined' ? window.innerHeight : 820;
    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const detectedTier =
      w >= 3200 || h >= 1800
        ? '4K UHD'
        : w >= 2300 || h >= 1200
          ? '2K QHD (1440p)'
          : w >= 1800
            ? 'Full HD (1080p)'
            : 'Стандарт';
    return { width: w, height: h, dpr, detectedTier };
  });

  useEffect(() => {
    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const dpr = window.devicePixelRatio || 1;
      const detectedTier =
        w >= 3200 || h >= 1800
          ? '4K UHD'
          : w >= 2300 || h >= 1200
            ? '2K QHD (1440p)'
            : w >= 1800
              ? 'Full HD (1080p)'
              : 'Стандарт';
      setViewportInfo({ width: w, height: h, dpr, detectedTier });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    let active = true;
    const poll = () => {
      getLiveTelemetry()
        .then((t) => {
          if (active) setLiveTelemetry(t);
        })
        .catch(() => {});
    };
    poll();
    const intervalMs = Math.max(2000, (settings.telemetryIntervalSec || 4) * 1000);
    const id = window.setInterval(poll, intervalMs);
    return () => {
      active = false;
      window.clearInterval(id);
    };
  }, [settings.telemetryIntervalSec]);

  useEffect(() => {
    return subscribeDownloadProgress((prog) => {
      setDownloadProgress(prog);
      if (prog.percent >= 100) {
        window.setTimeout(() => {
          setDownloadProgress((cur) => (cur?.projectId === prog.projectId ? null : cur));
        }, 1600);
      }
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        setSettings((prev) => ({ ...prev, sidebarCollapsed: !prev.sidebarCollapsed }));
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setGlobalFlipTick((n) => n + 1);
      } else if ((e.ctrlKey || e.metaKey) && e.key === '`') {
        e.preventDefault();
        setView((v) => (v === 'console' ? 'start' : 'console'));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Instance Modal State
  const [instanceModalOpen, setInstanceModalOpen] = useState(false);
  const [editingInstanceId, setEditingInstanceId] = useState<string | null>(null);
  const [formName, setFormName] = useState('');
  const [formVersion, setFormVersion] = useState('1.21.4');
  const [formLoader, setFormLoader] = useState<LoaderType>('vanilla');
  const [formFabricLoader, setFormFabricLoader] = useState('0.20.1');
  const [formColor, setFormColor] = useState(METRO_TILE_COLORS[0].value);
  const [formIcon, setFormIcon] = useState<MinecraftIconType>('grass');
  const [formSize, setFormSize] = useState<TileSize>('medium');
  const [formAnim, setFormAnim] = useState<LiveAnimation>('flip-y');
  const [formStyle, setFormStyle] = useState<TileVisualStyle>('solid');
  const [formBackNote, setFormBackNote] = useState('');

  // System Tile Customizer Modal
  const [customizingSystemTileId, setCustomizingSystemTileId] = useState<SystemTileId | null>(null);

  // Account & Server Modals
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [accountError, setAccountError] = useState('');
  const [newHairColor, setNewHairColor] = useState('#3D2618');
  const [newEyesColor, setNewEyesColor] = useState('#1BA1E2');

  const [serverModalOpen, setServerModalOpen] = useState(false);
  const [srvName, setSrvName] = useState('');
  const [srvHost, setSrvHost] = useState('');
  const [srvPort, setSrvPort] = useState('25565');

  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const launchTimersRef = useRef<number[]>([]);
  const manifestBootedRef = useRef(false);

  const sfx = useCallback(
    (type: 'click' | 'flip' | 'select' | 'toast' | 'launch') => {
      playMetroSound(type, settings.uiSoundsEnabled, settings.uiSoundVolume);
    },
    [settings.uiSoundsEnabled, settings.uiSoundVolume]
  );

  const addLog = useCallback(
    (level: LogEntry['level'], message: string) => {
      setLogs((prev) => [
        ...prev.slice(-(settings.maxLogLines - 1)),
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          timestamp: new Date().toLocaleTimeString('ru-RU'),
          level,
          message,
        },
      ]);
    },
    [settings.maxLogLines]
  );

  const pushToast = useCallback(
    (title: string, body: string, accent?: string) => {
      if (!settings.toastsEnabled) return;
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, body, accent }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, settings.toastDurationMs);
    },
    [settings.toastsEnabled, settings.toastDurationMs]
  );

  const refreshManifest = useCallback(async () => {
    setLoadingManifest(true);
    const [res, fabric] = await Promise.all([fetchMojangManifest(), fetchFabricData()]);
    setVersions(res.manifest.versions);
    setManifestSource(res.source);
    setFabricLoaders(fabric.loaders);
    setFabricGames(fabric.games);
    setLoadingManifest(false);
    addLog(
      'info',
      res.source === 'live'
        ? `Манифест Mojang загружен: ${res.manifest.versions.length} версий (последняя ${res.manifest.latest.release}).`
        : `Использован локальный кэш версий (${res.manifest.versions.length} версий).`
    );
  }, [addLog]);

  const refreshWikiNews = useCallback(async () => {
    setLoadingNews(true);
    const res = await fetchWikiNews();
    if (res.items.length > 0) {
      setNewsItems(res.items);
      setNewsSource(res.source);
      addLog('success', `Загружены новости с ru.minecraft.wiki (${res.items.length} записей).`);
    } else {
      setNewsSource('cache');
    }
    setLoadingNews(false);
  }, [addLog]);

  const handleScanRealInstances = useCallback(
    async (dirOverride?: string) => {
      setScanningInstances(true);
      const targetDir = dirOverride || settings.gameDir;
      const res = await scanRealInstances(targetDir);
      setScanningInstances(false);
      if (res.ok) {
        setInstances((prev) => {
          const existingIds = new Set(prev.map((i) => i.id));
          const merged = [...prev];
          for (const found of res.instances) {
            if (!existingIds.has(found.id)) {
              merged.push(found);
            }
          }
          return merged;
        });
        if (res.instances.length > 0) {
          addLog('success', `Найдено реальных сборок в ${res.scannedDir}: ${res.instances.length}.`);
        } else {
          addLog('info', `Сканирование ${res.scannedDir}: установленных версий не обнаружено.`);
        }
        return res.instances;
      }
      addLog('warn', `Ошибка сканирования сборок: ${res.error || 'недоступно'}`);
      return [];
    },
    [settings.gameDir, addLog]
  );

  useEffect(() => {
    let active = true;
    (async () => {
      const [saved, sys] = await Promise.all([loadPersistedState(), getSystemInfo()]);
      if (!active) return;
      setSystemInfo(sys);
      let effectiveDir = sys.defaultGameDir;
      let existingReal: MinecraftInstance[] = [];

      if (saved) {
        if (saved.instances?.length) {
          existingReal = saved.instances.filter((i) => !LEGACY_MOCK_INSTANCE_IDS.has(i.id));
        }
        if (saved.activeInstanceId && !LEGACY_MOCK_INSTANCE_IDS.has(saved.activeInstanceId)) {
          setActiveInstanceId(saved.activeInstanceId);
        }
        if (saved.accounts?.length) setAccounts(saved.accounts);
        if (saved.activeAccountId) setActiveAccountId(saved.activeAccountId);
        if (saved.servers?.length) setServers(saved.servers);
        if (saved.mods?.length) setMods(saved.mods);
        if (saved.settings) {
          const validThemeId = METRO_THEMES.some((t) => t.id === saved.settings.themeId)
            ? saved.settings.themeId
            : METRO_THEMES[0].id;
          const mergedSettings = {
            ...DEFAULT_SETTINGS,
            ...saved.settings,
            themeId: validThemeId,
          };
          setSettings(mergedSettings);
          effectiveDir = mergedSettings.gameDir || sys.defaultGameDir;
        }
        if (saved.tileOverrides) setTileOverrides(saved.tileOverrides);
      } else {
        setSettings((prev) => ({
          ...prev,
          gameDir: sys.defaultGameDir,
          javaPath: sys.javaPath || 'java',
        }));
      }

      // Scan real installed versions from .minecraft/versions
      const scanned = await scanRealInstances(effectiveDir);
      if (!active) return;
      const existingIds = new Set(existingReal.map((i) => i.id));
      const mergedInstances = [...existingReal];
      for (const found of scanned.instances) {
        if (!existingIds.has(found.id)) mergedInstances.push(found);
      }
      setInstances(mergedInstances);
      if (mergedInstances.length > 0) {
        setActiveInstanceId((prev) => prev || mergedInstances[0].id);
      }
      setHydrated(true);
    })();
    if (!manifestBootedRef.current) {
      manifestBootedRef.current = true;
      refreshManifest();
      refreshWikiNews();
    }
    windowControls.isMaximized().then((m) => {
      if (active) setIsMaximized(Boolean(m));
    });
    const unsubMax = windowControls.onMaximizedChange((m) => setIsMaximized(m));
    const unsub = subscribeNativeLogs((entry) => {
      setLogs((prev) => [
        ...prev.slice(-299),
        { ...entry, id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}` },
      ]);
    });
    return () => {
      active = false;
      unsubMax();
      unsub();
    };
  }, [refreshManifest, refreshWikiNews]);

  useEffect(() => {
    if (!hydrated) return;
    const tid = window.setTimeout(() => {
      savePersistedState({
        instances,
        activeInstanceId,
        accounts,
        activeAccountId,
        servers,
        mods,
        settings,
        tileOverrides,
      });
    }, 300);
    return () => window.clearTimeout(tid);
  }, [hydrated, instances, activeInstanceId, accounts, activeAccountId, servers, mods, settings, tileOverrides]);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el || view !== 'start') return;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        el.scrollLeft += e.deltaY * (settings.wheelScrollSpeed || 1.15);
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [view, settings.wheelScrollSpeed]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (instanceModalOpen || accountModalOpen || serverModalOpen || customizingSystemTileId) return;
      if (activeFlyout) {
        setActiveFlyout(null);
      } else if (charmsOpen) {
        setCharmsOpen(false);
      } else if (selectedTileId) {
        setSelectedTileId(null);
      } else if (view !== 'start') {
        setView('start');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeFlyout, charmsOpen, selectedTileId, view, instanceModalOpen, accountModalOpen, serverModalOpen, customizingSystemTileId]);

  useEffect(() => {
    return () => {
      launchTimersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const currentTheme = useMemo(
    () => METRO_THEMES.find((t) => t.id === settings.themeId) || METRO_THEMES[0],
    [settings.themeId]
  );

  const effectiveAccent = settings.customAccent || currentTheme.accent;
  const effectiveAccentFg = settings.customAccent
    ? getContrastText(settings.customAccent)
    : currentTheme.accentText;

  const activeAccount = useMemo(
    () => accounts.find((a) => a.id === activeAccountId) || accounts[0],
    [accounts, activeAccountId]
  );

  const updateSettings = (patch: Partial<LauncherSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const openSettingsAt = (tab: SettingsTab) => {
    setSettingsTab(tab);
    setView('settings');
    setSelectedTileId(null);
    sfx('click');
  };

  // Resolve system tile merged config
  const getSysTile = useCallback(
    (id: SystemTileId) => {
      const def = SYSTEM_TILE_DEFAULTS[id];
      const ov = tileOverrides[id];
      return {
        label: ov?.label ?? def.label,
        color: ov?.color ?? def.color,
        size: ov?.size ?? def.size,
        animation: ov?.animation ?? def.animation,
        liveEnabled: ov?.liveEnabled ?? def.liveEnabled,
        style: ov?.style ?? def.style,
        backNote: ov?.backNote ?? def.backNote,
        intervalMs: ov?.intervalMs ?? settings.tileFlipIntervalMs,
        opacity: ov?.opacity ?? 1,
        hidden: Boolean(ov?.hidden),
        showBadge: ov?.showBadge ?? true,
      };
    },
    [tileOverrides, settings.tileFlipIntervalMs]
  );

  const triggerTileFlip = (tileId: string) => {
    setFlipSignals((prev) => ({ ...prev, [tileId]: (prev[tileId] || 0) + 1 }));
    sfx('flip');
  };

  const handleFlipAllTiles = () => {
    setGlobalFlipTick((v) => v + 1);
    sfx('flip');
    pushToast('3D-переворот', 'Все живые плитки перевёрнуты!');
  };

  // Compute SelectedTileTarget for AppBar (supports BOTH instances AND system tiles!)
  const selectedTileTarget: SelectedTileTarget | null = useMemo(() => {
    if (!selectedTileId) return null;
    const inst = instances.find((i) => i.id === selectedTileId);
    if (inst) {
      return {
        id: inst.id,
        kind: 'instance',
        name: inst.name,
        subtitle: `${inst.version} · ${inst.loader.toUpperCase()}`,
        size: inst.size,
        liveEnabled: inst.liveEnabled,
        animation: inst.animation || settings.defaultTileAnimation,
      };
    }
    if (selectedTileId in SYSTEM_TILE_DEFAULTS) {
      const sysId = selectedTileId as SystemTileId;
      const cfg = getSysTile(sysId);
      return {
        id: sysId,
        kind: 'system',
        name: cfg.label,
        subtitle: 'Системная плитка · ПКМ',
        size: cfg.size,
        liveEnabled: cfg.liveEnabled,
        animation: cfg.animation,
      };
    }
    return null;
  }, [selectedTileId, instances, getSysTile, settings.defaultTileAnimation]);

  // Launch pipeline
  const handleLaunch = useCallback(
    async (inst: MinecraftInstance) => {
      if (launchState.running) {
        pushToast('Запуск уже выполняется', 'Дождитесь завершения текущего запуска Minecraft.');
        return;
      }
      sfx('launch');
      setActiveInstanceId(inst.id);
      setSelectedTileId(null);
      launchTimersRef.current.forEach((id) => window.clearTimeout(id));
      launchTimersRef.current = [];

      const stages = [
        { p: 18, text: 'Проверка профиля и Java…', delay: 0 },
        { p: 44, text: `Сверка манифеста ${inst.version}…`, delay: 650 },
        { p: 74, text: `JVM ${settings.gcPreset} (${(settings.ramMb / 1024).toFixed(1)} ГБ)…`, delay: 1300 },
        { p: 100, text: 'Запуск клиента Minecraft…', delay: 1950 },
      ];

      setLaunchState({ running: true, instanceId: inst.id, progress: 12, stage: stages[0].text });
      addLog('info', `Запуск сборки «${inst.name}» (${inst.version}, ${inst.loader.toUpperCase()}, GC: ${settings.gcPreset})…`);

      stages.slice(1).forEach((s) => {
        const tid = window.setTimeout(() => {
          setLaunchState((prev) => ({ ...prev, progress: s.p, stage: s.text }));
        }, s.delay);
        launchTimersRef.current.push(tid);
      });

      const finalTimer = window.setTimeout(async () => {
        try {
          const res = await launchMinecraft({ instance: inst, settings, account: activeAccount });
          if (res.launched && res.mode !== 'error') {
            setInstances((prev) =>
              prev.map((item) =>
                item.id === inst.id
                  ? {
                      ...item,
                      lastPlayed: 'Только что',
                      playTimeHours: Number((item.playTimeHours + 0.1).toFixed(1)),
                    }
                  : item
              )
            );
          }
          if (res.mode === 'native') {
            addLog('success', `Minecraft ${inst.version} запущен (PID: ${res.pid}).`);
            if (settings.notifyOnLaunch) {
              pushToast('Minecraft запущен', `${inst.name} работает в отдельном окне.`, inst.color);
            }
            if (settings.postLaunchAction === 'minimize' || settings.closeOnLaunch) {
              windowControls.minimize();
            } else if (settings.postLaunchAction === 'close') {
              windowControls.close();
            }
          } else if (res.mode === 'alpha-preview') {
            addLog('success', `Сборка «${inst.name}» (${inst.version}) проверена и готова к запуску.`);
            if (settings.notifyOnLaunch) {
              pushToast('Готово к игре', `${inst.name} (${inst.version}) проверена.`, inst.color);
            }
          } else {
            addLog('error', `Ошибка запуска: ${res.error || 'Неизвестная ошибка'}`);
            pushToast('Ошибка запуска', res.error || 'Проверьте путь к Java в параметрах.', '#E51400');
            if (settings.openConsoleOnError) setView('console');
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          addLog('error', `Непредвиденная ошибка запуска: ${msg}`);
          pushToast('Ошибка запуска', msg, '#E51400');
          if (settings.openConsoleOnError) setView('console');
        } finally {
          setLaunchState({ running: false, instanceId: null, progress: 0, stage: '' });
        }
      }, 2400);
      launchTimersRef.current.push(finalTimer);
    },
    [launchState.running, settings, activeAccount, addLog, pushToast, sfx]
  );

  // Create / Edit Instance
  const openCreateInstance = (presetVersion?: string, presetLoader: LoaderType = 'vanilla') => {
    setEditingInstanceId(null);
    const ver = presetVersion || versions[0]?.id || '1.21.4';
    const isFabric = presetLoader === 'fabric';
    setFormName(presetVersion ? `${isFabric ? 'Fabric' : 'Minecraft'} ${ver}` : '');
    setFormVersion(ver);
    setFormLoader(presetLoader);
    setFormFabricLoader(fabricLoaders[0]?.version || '0.20.1');
    setFormColor(
      isFabric
        ? '#00ABA9'
        : METRO_TILE_COLORS[Math.floor(Math.random() * METRO_TILE_COLORS.length)].value
    );
    setFormIcon(isFabric ? 'diamond' : 'grass');
    setFormSize('medium');
    setFormAnim(settings.defaultTileAnimation);
    setFormStyle('solid');
    setFormBackNote('');
    setInstanceModalOpen(true);
  };

  const openEditInstance = (inst: MinecraftInstance) => {
    setEditingInstanceId(inst.id);
    setFormName(inst.name);
    setFormVersion(inst.version);
    setFormLoader(inst.loader);
    setFormFabricLoader(inst.fabricLoaderVersion || fabricLoaders[0]?.version || '0.20.1');
    setFormColor(inst.color);
    setFormIcon(inst.iconType);
    setFormSize(inst.size);
    setFormAnim(inst.animation || settings.defaultTileAnimation);
    setFormStyle(inst.tileStyle || 'solid');
    setFormBackNote(inst.backNote || '');
    setSelectedTileId(null);
    setInstanceModalOpen(true);
  };

  const handleSaveInstance = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = formName.trim() || `${formLoader === 'fabric' ? 'Fabric' : 'Minecraft'} ${formVersion}`;
    const fabricVer = formLoader === 'fabric' ? formFabricLoader : undefined;

    if (editingInstanceId) {
      setInstances((prev) =>
        prev.map((i) =>
          i.id === editingInstanceId
            ? {
                ...i,
                name: cleanName,
                version: formVersion,
                loader: formLoader,
                fabricLoaderVersion: fabricVer,
                color: formColor,
                iconType: formIcon,
                size: formSize,
                animation: formAnim,
                tileStyle: formStyle,
                backNote: formBackNote.trim(),
              }
            : i
        )
      );
      pushToast('Плитка обновлена', `Сборка «${cleanName}» сохранена.`, formColor);
    } else {
      const created: MinecraftInstance = {
        id: `inst-${Date.now()}`,
        name: cleanName,
        version: formVersion,
        loader: formLoader,
        fabricLoaderVersion: fabricVer,
        color: formColor,
        size: formSize,
        liveEnabled: true,
        animation: formAnim,
        tileStyle: formStyle,
        backNote: formBackNote.trim() || `${formLoader.toUpperCase()} · ${formVersion}`,
        lastPlayed: 'Ещё не запускалась',
        playTimeHours: 0,
        modsCount: formLoader === 'vanilla' ? 0 : 4,
        iconType: formIcon,
        pinned: true,
      };
      setInstances((prev) => [...prev, created]);
      setActiveInstanceId(created.id);
      addLog('info', `Создана новая плитка сборки: ${cleanName} (${formVersion}, ${formLoader}).`);
      pushToast('Сборка закреплена', `Плитка «${cleanName}» добавлена на экран «Пуск».`, formColor);
    }

    setInstanceModalOpen(false);
    setView('start');

    if (formLoader === 'fabric' && fabricVer) {
      const res = await installFabricProfile({
        gameVersion: formVersion,
        loaderVersion: fabricVer,
        gameDir: settings.gameDir,
      });
      if (res.ok) {
        addLog('success', `Fabric Loader ${fabricVer} для ${formVersion}: ${res.path || res.note || res.profileId}`);
        pushToast('Fabric готов', res.note || `Установлен профиль ${res.profileId}`, '#00ABA9');
      } else {
        addLog('warn', `Fabric профиль для ${formVersion}: ${res.error}`);
      }
    }
  };

  // Universal App Bar Handlers
  const handleAppBarCycleSize = () => {
    if (!selectedTileTarget) return;
    const nextSize = SIZE_ORDER[(SIZE_ORDER.indexOf(selectedTileTarget.size) + 1) % SIZE_ORDER.length];
    sfx('click');
    if (selectedTileTarget.kind === 'instance') {
      setInstances((prev) => prev.map((i) => (i.id === selectedTileTarget.id ? { ...i, size: nextSize } : i)));
    } else {
      setTileOverrides((prev) => ({
        ...prev,
        [selectedTileTarget.id]: { ...prev[selectedTileTarget.id], size: nextSize },
      }));
    }
  };

  const handleAppBarCycleAnim = () => {
    if (!selectedTileTarget) return;
    const nextAnim = ANIM_ORDER[(ANIM_ORDER.indexOf(selectedTileTarget.animation) + 1) % ANIM_ORDER.length];
    sfx('flip');
    if (selectedTileTarget.kind === 'instance') {
      setInstances((prev) =>
        prev.map((i) => (i.id === selectedTileTarget.id ? { ...i, animation: nextAnim } : i))
      );
    } else {
      setTileOverrides((prev) => ({
        ...prev,
        [selectedTileTarget.id]: { ...prev[selectedTileTarget.id], animation: nextAnim },
      }));
    }
  };

  const handleAppBarToggleLive = () => {
    if (!selectedTileTarget) return;
    sfx('click');
    if (selectedTileTarget.kind === 'instance') {
      setInstances((prev) =>
        prev.map((i) => (i.id === selectedTileTarget.id ? { ...i, liveEnabled: !i.liveEnabled } : i))
      );
    } else {
      setTileOverrides((prev) => ({
        ...prev,
        [selectedTileTarget.id]: {
          ...prev[selectedTileTarget.id],
          liveEnabled: !selectedTileTarget.liveEnabled,
        },
      }));
    }
  };

  const handleAppBarEdit = () => {
    if (!selectedTileTarget) return;
    if (selectedTileTarget.kind === 'instance') {
      const inst = instances.find((i) => i.id === selectedTileTarget.id);
      if (inst) openEditInstance(inst);
    } else {
      setCustomizingSystemTileId(selectedTileTarget.id as SystemTileId);
      setSelectedTileId(null);
    }
  };

  const handleAppBarRemoveOrHide = () => {
    if (!selectedTileTarget) return;
    if (selectedTileTarget.kind === 'instance') {
      if (instances.length <= 1) {
        pushToast('Нельзя удалить', 'Должна остаться хотя бы одна сборка Minecraft.', '#D24726');
        return;
      }
      setInstances((prev) => prev.filter((i) => i.id !== selectedTileTarget.id));
      setSelectedTileId(null);
      pushToast('Плитка удалена', `Сборка «${selectedTileTarget.name}» удалена.`);
    } else {
      setTileOverrides((prev) => ({
        ...prev,
        [selectedTileTarget.id]: { ...prev[selectedTileTarget.id], hidden: true },
      }));
      setSelectedTileId(null);
      pushToast('Плитка скрыта', 'Вернуть её можно в «Центр настроек → Плитки и Пуск».');
    }
  };

  // Servers
  const handlePingAllServers = async () => {
    setPingingServers(true);
    const updated = await Promise.all(
      servers.map(async (s) => {
        const res = await pingServer(s.host, s.port);
        if (res.online) {
          return {
            ...s,
            online: true,
            latency: res.latency ?? s.latency,
            playersOnline: res.playersOnline ?? s.playersOnline,
            playersMax: res.playersMax ?? s.playersMax,
            motd: res.motd || s.motd,
            version: res.version || s.version,
          };
        }
        return { ...s, online: false, latency: 0, playersOnline: 0, motd: res.error || 'Недоступен' };
      })
    );
    setServers(updated);
    setPingingServers(false);
    pushToast('Серверы обновлены', `Проверено серверов: ${updated.length}.`);
  };

  const handleAddServer = async (e: React.FormEvent) => {
    e.preventDefault();
    const host = srvHost.trim();
    if (!host) return;
    const rawPort = Number.parseInt(srvPort, 10);
    const port = Number.isInteger(rawPort) && rawPort >= 1 && rawPort <= 65535 ? rawPort : 25565;
    const id = `srv-${Date.now()}`;
    const entry: ServerEntry = {
      id,
      name: srvName.trim() || host,
      host,
      port,
      online: false,
      latency: 0,
      playersOnline: 0,
      playersMax: 0,
      motd: 'Проверка статуса…',
      version: '',
    };
    setServers((prev) => [...prev, entry]);
    setSrvName('');
    setSrvHost('');
    setSrvPort('25565');
    setServerModalOpen(false);
    pushToast('Сервер добавлен', `${entry.name} добавлен. Выполняется опрос…`, '#00ABA9');

    const res = await pingServer(entry.host, entry.port);
    setServers((prev) =>
      prev.map((s) =>
        s.id === id
          ? res.online
            ? {
                ...s,
                online: true,
                latency: res.latency ?? 0,
                playersOnline: res.playersOnline ?? 0,
                playersMax: res.playersMax ?? 0,
                motd: res.motd || 'Minecraft Server',
                version: res.version || '',
              }
            : { ...s, online: false, motd: res.error || 'Недоступен' }
          : s
      )
    );
  };

  const handleAddAccount = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newUsername.trim();
    if (!/^[a-zA-Z0-9_]{3,16}$/.test(clean)) {
      setAccountError('Никнейм: 3–16 символов (латиница, цифры или _).');
      return;
    }
    setAccountError('');
    const acc: PlayerAccount = {
      id: `acc-${Date.now()}`,
      username: clean,
      type: 'offline',
      skinColor: '#D6A484',
      shirtColor: effectiveAccent,
      eyesColor: newEyesColor,
      hairColor: newHairColor,
      cape: 'Metro 2012',
    };
    setAccounts((prev) => [...prev, acc]);
    setActiveAccountId(acc.id);
    setNewUsername('');
    setAccountModalOpen(false);
    pushToast('Профиль переключён', `Добро пожаловать, ${acc.username}!`, effectiveAccent);
  };

  const handleDeleteAccount = (id: string) => {
    if (accounts.length <= 1 || id === activeAccount.id) return;
    setAccounts((prev) => prev.filter((a) => a.id !== id));
    pushToast('Профиль удалён', 'Оффлайн-профиль удалён из списка.');
  };

  const handleOpenGameDir = async () => {
    const res = await openGameDirectory(settings.gameDir);
    pushToast('Папка Minecraft', res.note || `Открыта папка: ${res.path}`);
  };

  const handleExportConfig = () => {
    const payload = JSON.stringify({ settings, tileOverrides, instances, servers }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `metrocraft-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('Экспорт завершён', 'Конфигурация и раскладка плиток сохранены в JSON.');
  };

  const handleImportConfig = (rawJson: string) => {
    try {
      const parsed = JSON.parse(rawJson);
      if (parsed.settings) setSettings({ ...DEFAULT_SETTINGS, ...parsed.settings });
      if (parsed.tileOverrides) setTileOverrides(parsed.tileOverrides);
      if (Array.isArray(parsed.instances) && parsed.instances.length) setInstances(parsed.instances);
      if (Array.isArray(parsed.servers)) setServers(parsed.servers);
      pushToast('Импорт выполнен', 'Настройки и плитки успешно восстановлены!', '#00B843');
    } catch {
      pushToast('Ошибка импорта', 'Некорректный JSON-файл конфигурации.', '#E51400');
    }
  };

  const handleCharmAction = (action: CharmAction) => {
    sfx('click');
    if (action === 'start') {
      setView('start');
      setActiveFlyout(null);
      setSelectedTileId(null);
    } else if (action === 'settings') {
      setActiveFlyout('settings');
    } else if (action === 'search') {
      setActiveFlyout('search');
    } else if (action === 'system') {
      setActiveFlyout('system');
    } else if (action === 'share') {
      const currentInst = instances.find((i) => i.id === activeInstanceId) || instances[0];
      const text = currentInst
        ? `MetroCraft 1.1 | Сборка: ${currentInst.name} (MC ${currentInst.version}, ${currentInst.loader}) | Тема: ${currentTheme.name}`
        : `MetroCraft 1.1 | Тема: ${currentTheme.name} | Игрок: ${activeAccount.username}`;
      navigator.clipboard?.writeText(text).catch(() => {});
      pushToast('Скопировано в буфер', 'Конфигурация лаунчера готова к отправке.');
    }
  };

  const pageTitleMap: Record<ActiveView, string> = {
    start: 'Пуск',
    versions: 'Все версии',
    servers: 'Серверы',
    mods: 'Моды и Modrinth',
    news: 'Новости Minecraft',
    console: 'Консоль',
    settings: 'Центр настроек',
  };

  const fabricGameSet = useMemo(() => new Set(fabricGames.map((g) => g.version)), [fabricGames]);
  const latestFabricLoader = fabricLoaders[0]?.version || '0.20.1';
  const enabledModsCount = mods.filter((m) => m.enabled).length;
  const shadersCount = mods.filter((m) => m.category === 'Шейдеры').length;
  const onlineServersCount = servers.filter((s) => s.online).length;
  const totalOnlinePlayers = servers.reduce((acc, s) => acc + (s.online ? s.playersOnline : 0), 0);

  const versionOptions = useMemo(() => {
    const list = settings.showSnapshots
      ? settings.showOldVersions
        ? versions
        : versions.filter((v) => v.type === 'release' || v.type === 'snapshot')
      : versions.filter((v) => v.type === 'release');
    return list.slice(0, 80);
  }, [versions, settings.showSnapshots, settings.showOldVersions]);

  const cornerRadiusPx =
    settings.cornerStyle === 'rounded'
      ? 14
      : settings.cornerStyle === 'soft'
        ? 6
        : currentTheme.tileRadius ?? 0;

  const resolvedDensity = useMemo(() => {
    if (settings.displayDensity !== 'auto') return settings.displayDensity;
    if (!settings.autoScale2k) return 'standard';
    if (viewportInfo.width >= 3200 || viewportInfo.height >= 1800) return 'uhd-4k';
    if (viewportInfo.width >= 2300 || viewportInfo.height >= 1200) return 'qhd-2k';
    if (viewportInfo.width <= 1200) return 'compact';
    return 'standard';
  }, [settings.displayDensity, settings.autoScale2k, viewportInfo.width, viewportInfo.height]);

  const effectivePanoramaRows = useMemo(() => {
    if (settings.panoramaRows !== 'auto') return settings.panoramaRows;
    if (resolvedDensity === 'uhd-4k') return 5;
    if (resolvedDensity === 'qhd-2k') return 4;
    return 3;
  }, [settings.panoramaRows, resolvedDensity]);

  const effectiveTileUnitPx = useMemo(() => {
    const base = settings.tileUnitPx || 128;
    if (resolvedDensity === 'uhd-4k') return Math.round(base * 1.32);
    if (resolvedDensity === 'qhd-2k') return Math.round(base * 1.18);
    if (resolvedDensity === 'compact') return Math.round(base * 0.92);
    return base;
  }, [settings.tileUnitPx, resolvedDensity]);

  const activeInstance = useMemo(
    () => instances.find((i) => i.id === activeInstanceId) || instances[0] || null,
    [instances, activeInstanceId]
  );

  const ramPercent = liveTelemetry.totalRamMb
    ? Math.min(100, Math.round((liveTelemetry.usedRamMb / liveTelemetry.totalRamMb) * 100))
    : 0;

  const shellClasses = [
    'metro-shell',
    currentTheme.specialClass || '',
    `density-${resolvedDensity}`,
    `corners-${settings.cornerStyle}`,
    settings.autoScale2k ? 'auto-2k-enabled' : '',
    settings.revealSpotlight ? 'reveal-enabled' : '',
    settings.ambientMeshMotion && !settings.reducedMotion ? 'ambient-motion' : '',
    settings.fontPreset !== 'segoe' ? `font-${settings.fontPreset}` : '',
    settings.highContrast ? 'high-contrast' : '',
    settings.reducedMotion ? 'reduced-motion' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const selectTileContext = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    sfx('select');
    setSelectedTileId((prev) => (prev === id ? null : id));
  };

  const renderSystemTile = (
    id: SystemTileId,
    badge: string | number | undefined,
    faces: React.ReactNode[],
    onAction: () => void,
    ariaLabel: string
  ) => {
    const cfg = getSysTile(id);
    if (cfg.hidden) return null;

    // Ensure at least 2 faces so ANY system tile can flip!
    const tileFaces =
      faces.length >= 2
        ? faces
        : [
            ...faces,
            <div
              key="back-custom"
              style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                gap: 4,
                height: '100%',
                paddingBottom: 20,
              }}
            >
              <div style={{ fontSize: 10, opacity: 0.72, textTransform: 'uppercase' }}>{cfg.label}</div>
              <div style={{ fontSize: 12.5, lineHeight: 1.35, opacity: 0.94 }}>{cfg.backNote}</div>
            </div>,
          ];

    return (
      <MetroTile
        key={id}
        color={cfg.color}
        size={cfg.size}
        label={cfg.label}
        badge={cfg.showBadge ? badge : undefined}
        selected={selectedTileId === id}
        liveEnabled={settings.liveTilesEnabled && cfg.liveEnabled}
        animation={cfg.animation}
        tileStyle={cfg.style}
        opacity={cfg.opacity}
        intervalMs={cfg.intervalMs}
        hoverFlip={settings.hoverFlipEnabled}
        showFlipButton={settings.showFlipButton}
        tiltEnabled={settings.tileTiltEnabled}
        showLabel={settings.showTileLabels}
        showBadge={settings.showTileBadges}
        reducedMotion={settings.reducedMotion}
        flipSignal={(flipSignals[id] || 0) + globalFlipTick}
        ariaLabel={`${ariaLabel}. ПКМ — настроить плитку.`}
        faces={tileFaces}
        onFlip={() => sfx('flip')}
        onClick={() => {
          if (selectedTileId) {
            setSelectedTileId(selectedTileId === id ? null : id);
          } else {
            sfx('click');
            onAction();
          }
        }}
        onContextMenu={selectTileContext(id)}
      />
    );
  };

  return (
    <div
      className={shellClasses}
      style={
        {
          '--metro-bg-start': currentTheme.bgStart,
          '--metro-bg-mid': currentTheme.bgMid || currentTheme.bgStart,
          '--metro-bg-end': currentTheme.bgEnd,
          '--metro-bg-mesh': currentTheme.bgMesh,
          '--metro-accent': effectiveAccent,
          '--metro-accent-fg': effectiveAccentFg,
          '--metro-accent-2': currentTheme.accentSecondary,
          '--metro-pattern': currentTheme.patternColor,
          '--metro-card-bg': currentTheme.cardBg,
          '--metro-card-border': currentTheme.cardBorder,
          '--metro-glow': currentTheme.glowColor,
          '--metro-rail-bg': currentTheme.railBg,
          '--metro-titlebar-bg': currentTheme.titlebarBg,
          '--metro-text': currentTheme.textColor,
          '--tile-unit': `${effectiveTileUnitPx}px`,
          '--tile-gap': `${settings.tileGapPx}px`,
          '--tile-radius': `${cornerRadiusPx}px`,
          '--tile-gloss': (settings.tileGloss / 100).toFixed(2),
          '--glass-blur': settings.glassBlur ? '14px' : '0px',
          '--ui-scale-factor': (settings.uiScale / 100).toFixed(2),
          '--panorama-rows': String(effectivePanoramaRows),
        } as React.CSSProperties
      }
      onClick={(e) => {
        if (selectedTileId && !(e.target as HTMLElement).closest('.metro-tile-wrap, .metro-appbar')) {
          setSelectedTileId(null);
        }
        if (quickThemeOpen && !(e.target as HTMLElement).closest('.theme-quick-popover, .theme-quick-trigger')) {
          setQuickThemeOpen(false);
        }
      }}
    >
      <div className="metro-bg-mesh" aria-hidden="true" />
      <StartScreenPattern patternId={settings.patternId} opacity={settings.patternOpacity} />

      {/* Top Window Chrome (Tauri v2 Native Drag) */}
      <div
        className="metro-titlebar"
        onMouseDown={(e) => {
          if (e.button === 0 && !(e.target as HTMLElement).closest('button')) {
            windowControls.startDragging();
          }
        }}
      >
        <div className="metro-titlebar-brand">
          <span style={{ fontWeight: 700, color: '#fff' }}>MetroCraft</span>
          <span className="metro-alpha-badge">2.0</span>
          <span className="metro-rust-pill">Rust Engine</span>
        </div>

        <div className="metro-titlebar-center">
          <button
            type="button"
            className="metro-cmd-trigger"
            onClick={() => setCmdOpen(true)}
            title="Открыть палитру команд (Ctrl+K)"
          >
            <Search size={12} />
            <span>Поиск сборок, тем и команд...</span>
            <span className="metro-kbd">Ctrl+K</span>
          </button>
        </div>

        <div className="metro-window-controls">
          {isElectronEnv() && (
            <>
              <button
                type="button"
                className="metro-win-btn"
                aria-label="Свернуть"
                onClick={() => windowControls.minimize()}
              >
                <Minus size={14} />
              </button>
              <button
                type="button"
                className="metro-win-btn"
                aria-label={isMaximized ? 'Восстановить' : 'Развернуть'}
                onClick={() => windowControls.maximize()}
              >
                {isMaximized ? <Copy size={12} /> : <Square size={12} />}
              </button>
              <button
                type="button"
                className="metro-win-btn close"
                aria-label="Закрыть"
                onClick={() => windowControls.close()}
              >
                <X size={15} />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Metro 2.0 Workspace: Left Navigation Rail + Stage */}
      <div className="metro-workspace">
        <aside
          className={`metro-rail ${settings.sidebarCollapsed ? 'is-collapsed' : ''}`}
          aria-label="Боковая навигация"
        >
          <div className="metro-rail-group">
            {!settings.sidebarCollapsed && <div className="metro-rail-section-label">Навигация</div>}
            {(
              [
                ['start', 'Пуск', <Home size={18} key="i" />, instances.length || undefined],
                ['versions', 'Версии', <Layers size={18} key="i" />, versions.length || undefined],
                ['mods', 'Modrinth', <Blocks size={18} key="i" />, enabledModsCount || undefined],
                ['servers', 'Серверы', <Server size={18} key="i" />, onlineServersCount || undefined],
                ['news', 'Новости', <Newspaper size={18} key="i" />, undefined],
                ['console', 'Консоль', <Terminal size={18} key="i" />, logs.length || undefined],
              ] as Array<[ActiveView, string, React.ReactNode, number | undefined]>
            ).map(([vId, label, icon, count]) => (
              <button
                key={vId}
                type="button"
                className={`metro-rail-btn ${view === vId ? 'is-active' : ''}`}
                title={label}
                onClick={() => {
                  sfx('click');
                  setView(vId);
                }}
              >
                {icon}
                {!settings.sidebarCollapsed && <span>{label}</span>}
                {!settings.sidebarCollapsed && count !== undefined && (
                  <span className="metro-rail-badge">{count}</span>
                )}
              </button>
            ))}

            {!settings.sidebarCollapsed && <div className="metro-rail-section-label">Быстро</div>}
            <button
              type="button"
              className="metro-rail-btn"
              title="Создать сборку"
              onClick={() => openCreateInstance()}
            >
              <Plus size={18} />
              {!settings.sidebarCollapsed && <span>Новая сборка</span>}
            </button>
            <button
              type="button"
              className="metro-rail-btn"
              title="Сканировать .minecraft"
              onClick={() => handleScanRealInstances()}
            >
              <FolderSearch size={18} />
              {!settings.sidebarCollapsed && <span>Сканировать ПК</span>}
            </button>
          </div>

          <div className="metro-rail-footer">
            <button
              type="button"
              className={`metro-rail-btn ${view === 'settings' ? 'is-active' : ''}`}
              title="Центр настроек (9 разделов)"
              onClick={() => openSettingsAt('themes')}
            >
              <SlidersHorizontal size={18} />
              {!settings.sidebarCollapsed && <span>Настройки</span>}
            </button>
            <button
              type="button"
              className="metro-rail-btn"
              title={settings.sidebarCollapsed ? 'Развернуть панель (Ctrl+B)' : 'Свернуть панель (Ctrl+B)'}
              onClick={() => updateSettings({ sidebarCollapsed: !settings.sidebarCollapsed })}
            >
              {settings.sidebarCollapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
              {!settings.sidebarCollapsed && <span>Свернуть</span>}
            </button>
          </div>
        </aside>

        <div className="metro-stage">
          {/* Metro Header */}
          <header className="metro-header">
            <div className="metro-header-left">
              {view !== 'start' && (
                <button
                  type="button"
                  className="metro-back-btn"
                  aria-label="Назад на экран Пуск"
                  onClick={() => {
                    sfx('click');
                    setView('start');
                  }}
                >
                  <ArrowLeft size={22} />
                </button>
              )}
              <h1 className="metro-page-title">{pageTitleMap[view]}</h1>
            </div>

            <div className="metro-header-right" style={{ position: 'relative' }}>
              {settings.showTelemetryStrip && (
                <div className="metro-telemetry-strip" title="Живая телеметрия системы через Rust sysinfo">
                  <div className="metro-telemetry-metric">
                    <Cpu size={13} style={{ color: 'var(--metro-accent)' }} />
                    <span>CPU {Math.round(liveTelemetry.cpuUsagePercent)}%</span>
                    <div className="metro-telemetry-bar">
                      <div
                        className="metro-telemetry-fill"
                        style={{ width: `${Math.min(100, Math.round(liveTelemetry.cpuUsagePercent))}%` }}
                      />
                    </div>
                  </div>
                  <div className="metro-telemetry-metric">
                    <span>RAM {ramPercent}%</span>
                    <div className="metro-telemetry-bar">
                      <div className="metro-telemetry-fill" style={{ width: `${ramPercent}%` }} />
                    </div>
                  </div>
                </div>
              )}

              <button
                type="button"
                className="metro-header-pill theme-quick-trigger"
                title="Быстрое переключение из 16 тем"
                onClick={() => setQuickThemeOpen((v) => !v)}
              >
                <Palette size={15} style={{ color: 'var(--metro-accent)' }} />
                <span>{currentTheme.name}</span>
              </button>

              {quickThemeOpen && (
                <div className="theme-quick-popover metro-scroll-area" role="menu">
                  {METRO_THEMES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      className={`theme-quick-item ${t.id === settings.themeId ? 'is-active' : ''}`}
                      onClick={() => {
                        updateSettings({ themeId: t.id, patternId: t.defaultPattern, customAccent: '' });
                        sfx('select');
                        setQuickThemeOpen(false);
                      }}
                    >
                      <ThemeIcon iconId={t.iconId} size={26} />
                      <div style={{ minWidth: 0 }}>
                        <div
                          style={{
                            fontSize: 12,
                            fontWeight: 600,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {t.name}
                        </div>
                        <div style={{ fontSize: 10, opacity: 0.65 }}>{t.badge || t.category}</div>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              <button
                type="button"
                className="metro-user-tile"
                aria-label="Открыть профиль игрока"
                onClick={() => setAccountModalOpen(true)}
              >
                <div>
                  <div className="metro-user-name">{activeAccount.username}</div>
                  <div className="metro-user-sub">
                    {activeAccount.type === 'microsoft' ? 'Microsoft аккаунт' : 'Оффлайн профиль'}
                  </div>
                </div>
                <PlayerHeadAvatar account={activeAccount} size={40} />
              </button>

              <button
                type="button"
                className="metro-icon-action"
                title="Перевернуть все живые плитки (Ctrl+F)"
                aria-label="Перевернуть все плитки"
                onClick={handleFlipAllTiles}
              >
                <RotateCw size={18} />
              </button>

              <button
                type="button"
                className="metro-icon-action"
                title="Панель Charms Bar"
                aria-label="Открыть панель Charms Bar"
                onClick={() => setCharmsOpen((v) => !v)}
              >
                <Menu size={18} />
              </button>
            </div>
          </header>

          {/* Main Content */}
          {view === 'start' && (
            <>
              {settings.showHeroBanner && (
                <div className="metro-hero-wrap">
                  <div className="metro-hero-banner">
                    <div className="metro-hero-main">
                      <MinecraftBlockIcon type={activeInstance?.iconType || 'grass'} size={52} />
                      <div style={{ minWidth: 0 }}>
                        <div className="metro-hero-title">
                          {activeInstance ? activeInstance.name : 'Готов к игре — выберите или найдите сборку'}
                        </div>
                        <div className="metro-hero-meta">
                          {activeInstance ? (
                            <>
                              <span className="metro-meta-chip">
                                {activeInstance.loader.toUpperCase()} {activeInstance.version}
                              </span>
                              <span className="metro-meta-chip">
                                RAM {(settings.ramMb / 1024).toFixed(1)} ГБ · {settings.gcPreset}
                              </span>
                              <span className="metro-meta-chip">
                                {settings.resolutionWidth}×{settings.resolutionHeight}
                              </span>
                            </>
                          ) : (
                            <span>
                              Нажмите «Сканировать .minecraft», чтобы импортировать реальные установки, или создайте
                              новую сборку.
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="metro-hero-actions">
                      {activeInstance ? (
                        <button
                          type="button"
                          className="metro-play-cta"
                          disabled={launchState.running}
                          onClick={() => handleLaunch(activeInstance)}
                        >
                          <Play size={17} fill="currentColor" />
                          {launchState.running ? `${launchState.progress}% · Запуск...` : 'Играть сейчас'}
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            className="metro-btn"
                            onClick={() => handleScanRealInstances()}
                            disabled={scanningInstances}
                          >
                            <FolderSearch size={15} />
                            {scanningInstances ? 'Сканирование...' : 'Сканировать .minecraft'}
                          </button>
                          <button
                            type="button"
                            className="metro-play-cta"
                            onClick={() => openCreateInstance()}
                          >
                            <Zap size={16} />
                            Создать сборку
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <main ref={scrollerRef} className="metro-start-scroller" aria-label="Экран Пуск с живыми плитками">
            {/* Group 1: Играть */}
            <section className="metro-group" aria-labelledby="group-play">
              {settings.showGroupHeaders && (
                <h2 id="group-play" className="metro-group-title">
                  Играть ({instances.length})
                </h2>
              )}
              <div className="metro-grid metro-grid-play">
                {instances.map((inst) => {
                  const isLaunchingThis = launchState.running && launchState.instanceId === inst.id;
                  const isLargeOrWide = inst.size === 'large' || inst.size === 'wide';

                  const faces = isLaunchingThis
                    ? [
                        <div key="launching" style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between' }}>
                          <div>
                            <div className="hero-version-tag">ЗАПУСК · {inst.version}</div>
                            <div style={{ fontSize: inst.size === 'large' ? 22 : 16, fontWeight: 300, marginTop: 4 }}>
                              {inst.name}
                            </div>
                          </div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 22 }}>
                            <div style={{ fontSize: 12, opacity: 0.92 }}>{launchState.stage}</div>
                            <div className="metro-progress-track">
                              <div className="metro-progress-fill" style={{ width: `${launchState.progress}%` }} />
                            </div>
                            <div className="metro-dots" aria-hidden="true">
                              <span className="metro-dot" />
                              <span className="metro-dot" />
                              <span className="metro-dot" />
                              <span className="metro-dot" />
                              <span className="metro-dot" />
                            </div>
                          </div>
                        </div>,
                      ]
                    : [
                        // Face 1: Iconic Artwork
                        <div
                          key="main"
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            height: '100%',
                          }}
                        >
                          {inst.size === 'large' ? (
                            <>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                <div>
                                  <div className="hero-version-tag">
                                    {inst.loader.toUpperCase()} · {inst.version}
                                  </div>
                                  <div className="hero-title">{inst.name}</div>
                                </div>
                                <MinecraftBlockIcon type={inst.iconType} size={74} />
                              </div>
                              <div style={{ marginBottom: 22 }}>
                                <span className="hero-play-cta">
                                  <Play size={15} fill="currentColor" />
                                  Играть сейчас
                                </span>
                              </div>
                            </>
                          ) : isLargeOrWide ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 14, height: '100%', paddingBottom: 14 }}>
                              <MinecraftBlockIcon type={inst.iconType} size={56} />
                              <div>
                                <div className="hero-version-tag">
                                  {inst.loader.toUpperCase()}
                                  {inst.loader === 'fabric' && inst.fabricLoaderVersion
                                    ? ` ${inst.fabricLoaderVersion}`
                                    : ''}
                                </div>
                                <div style={{ fontSize: 20, fontWeight: 300 }}>{inst.version}</div>
                                <div style={{ fontSize: 12, opacity: 0.8 }}>{inst.lastPlayed}</div>
                              </div>
                            </div>
                          ) : (
                            <div className="metro-tile-center-icon">
                              <MinecraftBlockIcon type={inst.iconType} size={54} />
                            </div>
                          )}
                        </div>,
                        // Face 2: Flipped Back Face with Stats & Custom Back Note
                        <div
                          key="stats"
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'center',
                            gap: inst.size === 'medium' ? 3 : 5,
                            height: '100%',
                            paddingTop: inst.size === 'medium' ? 12 : 0,
                            paddingBottom: 22,
                            overflow: 'hidden',
                          }}
                        >
                          <div style={{ fontSize: 10, textTransform: 'uppercase', opacity: 0.78 }}>
                            {inst.loader.toUpperCase()} · {inst.version}
                          </div>
                          <div style={{ fontSize: inst.size === 'large' ? 19 : 13, fontWeight: 600 }}>
                            {inst.lastPlayed}
                          </div>
                          <div style={{ fontSize: 11.5, opacity: 0.9 }}>
                            <strong>{inst.playTimeHours} ч</strong> · {inst.modsCount} мод.
                          </div>
                          {inst.backNote && (
                            <div style={{ fontSize: 11, opacity: 0.82, lineHeight: 1.25 }}>
                              {inst.backNote}
                            </div>
                          )}
                        </div>,
                      ];

                  return (
                    <MetroTile
                      key={inst.id}
                      color={inst.color}
                      size={inst.size}
                      label={inst.name}
                      badge={inst.size === 'medium' || inst.size === 'tall' ? undefined : inst.version}
                      topBadge={inst.size === 'medium' || inst.size === 'tall' ? inst.version : undefined}
                      selected={selectedTileId === inst.id}
                      liveEnabled={settings.liveTilesEnabled && inst.liveEnabled && !isLaunchingThis}
                      animation={inst.animation || settings.defaultTileAnimation}
                      tileStyle={inst.tileStyle || 'solid'}
                      intervalMs={inst.intervalMs || settings.tileFlipIntervalMs}
                      hoverFlip={settings.hoverFlipEnabled}
                      showFlipButton={settings.showFlipButton && !isLaunchingThis}
                      tiltEnabled={settings.tileTiltEnabled}
                      showLabel={settings.showTileLabels}
                      showBadge={settings.showTileBadges}
                      reducedMotion={settings.reducedMotion}
                      flipSignal={(flipSignals[inst.id] || 0) + globalFlipTick}
                      ariaLabel={`Запустить сборку ${inst.name}, версия ${inst.version}. ПКМ для настроек плитки.`}
                      faces={faces}
                      onFlip={() => sfx('flip')}
                      onClick={() => {
                        if (selectedTileId) {
                          setSelectedTileId(selectedTileId === inst.id ? null : inst.id);
                        } else {
                          handleLaunch(inst);
                        }
                      }}
                      onContextMenu={selectTileContext(inst.id)}
                    />
                  );
                })}

                {/* Empty state when no real instances exist yet */}
                {instances.length === 0 && (
                  <MetroTile
                    color="#0050EF"
                    size="large"
                    label="Нет установленных сборок"
                    liveEnabled={false}
                    animation="none"
                    tileStyle="gradient"
                    showFlipButton={false}
                    tiltEnabled={settings.tileTiltEnabled}
                    showLabel={settings.showTileLabels}
                    reducedMotion={settings.reducedMotion}
                    ariaLabel="Создать первую реальную сборку Minecraft"
                    faces={[
                      <div
                        key="empty-inst"
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          height: '100%',
                          paddingBottom: 26,
                        }}
                      >
                        <div>
                          <div className="hero-version-tag">ТОЛЬКО РЕАЛЬНЫЕ СБОРКИ</div>
                          <div className="hero-title">Сборки не найдены</div>
                          <div style={{ fontSize: 12.5, opacity: 0.9, marginTop: 8, lineHeight: 1.38 }}>
                            В папке .minecraft/versions пока нет версий. Создайте сборку или отсканируйте диск.
                          </div>
                        </div>
                        <span className="hero-play-cta">
                          <Plus size={15} />
                          Создать сборку
                        </span>
                      </div>,
                    ]}
                    onClick={() => {
                      sfx('click');
                      openCreateInstance();
                    }}
                  />
                )}

                {/* Scan Real .minecraft Directory Tile */}
                <MetroTile
                  color="#008299"
                  size="medium"
                  label={scanningInstances ? 'Сканирование…' : 'Сканировать .minecraft'}
                  liveEnabled={false}
                  animation="none"
                  showFlipButton={false}
                  tiltEnabled={settings.tileTiltEnabled}
                  showLabel={settings.showTileLabels}
                  reducedMotion={settings.reducedMotion}
                  ariaLabel="Сканировать реальные сборки в папке .minecraft"
                  faces={[
                    <div key="scan" className="metro-tile-center-icon">
                      <FolderSearch size={40} strokeWidth={1.6} />
                    </div>,
                  ]}
                  onClick={async () => {
                    sfx('click');
                    const found = await handleScanRealInstances();
                    pushToast(
                      'Сканирование завершено',
                      found.length > 0
                        ? `Найдено реальных сборок: ${found.length}.`
                        : 'Новых версий в папке .minecraft/versions не найдено.'
                    );
                  }}
                />

                {/* Add New Instance Tile */}
                <MetroTile
                  color="#2D2D30"
                  size="medium"
                  label="Новая сборка"
                  liveEnabled={false}
                  animation="none"
                  showFlipButton={false}
                  tiltEnabled={settings.tileTiltEnabled}
                  showLabel={settings.showTileLabels}
                  reducedMotion={settings.reducedMotion}
                  ariaLabel="Создать новую сборку Minecraft"
                  faces={[
                    <div key="add" className="metro-tile-center-icon">
                      <Plus size={44} strokeWidth={1.6} />
                    </div>,
                  ]}
                  onClick={() => {
                    sfx('click');
                    openCreateInstance();
                  }}
                />
              </div>
            </section>

            {/* Group 2: Живой мир */}
            <section className="metro-group" aria-labelledby="group-world">
              {settings.showGroupHeaders && (
                <h2 id="group-world" className="metro-group-title">
                  Живой мир
                </h2>
              )}
              <div className="metro-grid metro-grid-world">
                {renderSystemTile(
                  'sys-news',
                  newsSource === 'live' ? 'LIVE' : undefined,
                  newsItems.slice(0, 6).map((item) => (
                    <div key={item.id} style={{ display: 'flex', flexDirection: 'column', gap: 3, paddingBottom: 20 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, letterSpacing: '0.07em', opacity: 0.85 }}>
                        <span>{item.tag}</span>
                        <span>{item.date}</span>
                      </div>
                      <div style={{ fontSize: 14.5, fontWeight: 600, lineHeight: 1.22, overflowWrap: 'break-word' }}>
                        {item.title}
                      </div>
                      <div
                        style={{
                          fontSize: 11.5,
                          opacity: 0.9,
                          lineHeight: 1.3,
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                          overflowWrap: 'break-word',
                        }}
                      >
                        {item.subtitle}
                      </div>
                    </div>
                  )),
                  () => setView('news'),
                  'Открыть новости Minecraft'
                )}

                {renderSystemTile(
                  'sys-servers',
                  onlineServersCount,
                  [
                    <div key="srv-summary" style={{ display: 'flex', alignItems: 'center', gap: 14, height: '100%', paddingBottom: 14 }}>
                      <Server size={40} strokeWidth={1.5} />
                      <div>
                        <div style={{ fontSize: 28, fontWeight: 200, lineHeight: 1 }}>
                          {totalOnlinePlayers.toLocaleString('ru-RU')}
                        </div>
                        <div style={{ fontSize: 12, opacity: 0.85, marginTop: 4 }}>
                          игроков на {onlineServersCount} серверах
                        </div>
                      </div>
                    </div>,
                    ...servers.slice(0, 2).map((s) => (
                      <div key={s.id} style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', height: '100%', paddingBottom: 18 }}>
                        <div style={{ fontSize: 11, opacity: 0.8 }}>{s.host}</div>
                        <div style={{ fontSize: 18, fontWeight: 400 }}>{s.name}</div>
                        <div style={{ fontSize: 12, opacity: 0.9, marginTop: 2 }}>
                          {s.online ? `Онлайн: ${s.playersOnline.toLocaleString('ru-RU')} · ${s.latency} мс` : 'Сервер оффлайн'}
                        </div>
                      </div>
                    )),
                  ],
                  () => setView('servers'),
                  'Открыть список серверов Minecraft'
                )}

                {renderSystemTile(
                  'sys-gallery',
                  3,
                  [0, 1, 2].map((idx) => (
                    <div key={idx} style={{ position: 'absolute', inset: 0 }}>
                      <BiomeSceneArt variant={idx as 0 | 1 | 2} />
                      <div
                        style={{
                          position: 'absolute',
                          inset: 0,
                          background: 'linear-gradient(to top, rgba(0,0,0,0.62) 0%, transparent 55%)',
                        }}
                      />
                    </div>
                  )),
                  () => pushToast('Галерея миров', 'Скриншоты из .minecraft/screenshots будут отображаться здесь.', '#5133AB'),
                  'Галерея скриншотов миров'
                )}

                {renderSystemTile(
                  'sys-profile',
                  accounts.length,
                  [
                    <div key="head" className="metro-tile-center-icon">
                      <PlayerHeadAvatar account={activeAccount} size={56} />
                    </div>,
                    <div key="meta" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', height: '100%', paddingBottom: 18 }}>
                      <div style={{ fontSize: 10, opacity: 0.8 }}>ИГРОК</div>
                      <div style={{ fontSize: 15, fontWeight: 600 }}>{activeAccount.username}</div>
                      <div style={{ fontSize: 11, opacity: 0.85, marginTop: 4 }}>
                        Плащ: {activeAccount.cape || 'Нет'}
                      </div>
                    </div>,
                  ],
                  () => setAccountModalOpen(true),
                  'Настроить скин и профиль игрока'
                )}

                {renderSystemTile(
                  'sys-shaders',
                  shadersCount,
                  [
                    <div key="sh-front" className="metro-tile-center-icon">
                      <Sparkles size={40} strokeWidth={1.6} />
                    </div>,
                    <div key="sh-back" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', height: '100%', paddingBottom: 18 }}>
                      <div style={{ fontSize: 10, opacity: 0.78 }}>ГРАФИКА</div>
                      <div style={{ fontSize: 14, fontWeight: 600 }}>Iris + Shaders</div>
                      <div style={{ fontSize: 11, opacity: 0.85, marginTop: 3 }}>Активно: {shadersCount} паков</div>
                    </div>,
                  ],
                  () => setView('mods'),
                  'Шейдеры и ресурспаки'
                )}

                {renderSystemTile(
                  'sys-snapshots',
                  versions.find((v) => v.type === 'snapshot')?.id || '25w',
                  [
                    <div key="sn-front" className="metro-tile-center-icon">
                      <FlaskConical size={40} strokeWidth={1.6} />
                    </div>,
                    <div key="sn-back" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', height: '100%', paddingBottom: 18 }}>
                      <div style={{ fontSize: 10, opacity: 0.78 }}>ЛАБОРАТОРИЯ</div>
                      <div style={{ fontSize: 14, fontWeight: 600 }}>
                        {versions.find((v) => v.type === 'snapshot')?.id || '25w06a'}
                      </div>
                      <div style={{ fontSize: 11, opacity: 0.85, marginTop: 3 }}>Свежие снапшоты</div>
                    </div>,
                  ],
                  () => setView('versions'),
                  'Снапшоты Minecraft'
                )}
              </div>
            </section>

            {/* Group 3: Инструменты и Центр */}
            <section className="metro-group" aria-labelledby="group-tools">
              {settings.showGroupHeaders && (
                <h2 id="group-tools" className="metro-group-title">
                  Инструменты и Центр
                </h2>
              )}
              <div className="metro-grid metro-grid-tools">
                {renderSystemTile(
                  'sys-versions',
                  versions.length || undefined,
                  [
                    <div key="ver" className="metro-tile-center-icon">
                      <Layers size={42} strokeWidth={1.6} />
                    </div>,
                    <div key="ver-back" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', height: '100%', paddingBottom: 18 }}>
                      <div style={{ fontSize: 10, opacity: 0.78 }}>КАТАЛОГ MOJANG</div>
                      <div style={{ fontSize: 22, fontWeight: 200 }}>{versions.length || '…'}</div>
                      <div style={{ fontSize: 11, opacity: 0.85 }}>релизов и снапшотов</div>
                    </div>,
                  ],
                  () => setView('versions'),
                  'Открыть все версии Minecraft'
                )}

                {renderSystemTile(
                  'sys-mods',
                  enabledModsCount,
                  [
                    <div key="mods" className="metro-tile-center-icon">
                      <Blocks size={42} strokeWidth={1.6} />
                    </div>,
                    <div key="mods-back" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', height: '100%', paddingBottom: 18 }}>
                      <div style={{ fontSize: 10, opacity: 0.78 }}>MODRINTH</div>
                      <div style={{ fontSize: 20, fontWeight: 300 }}>{enabledModsCount} акт.</div>
                      <div style={{ fontSize: 11, opacity: 0.85 }}>Всего модов: {mods.length}</div>
                    </div>,
                  ],
                  () => setView('mods'),
                  'Каталог Modrinth и управление модами'
                )}

                {renderSystemTile(
                  'sys-java',
                  settings.gcPreset,
                  [
                    <div key="ram" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', height: '100%', paddingBottom: 18 }}>
                      <div style={{ fontSize: 26, fontWeight: 200, lineHeight: 1 }}>
                        {(settings.ramMb / 1024).toFixed(1)} ГБ
                      </div>
                      <div style={{ fontSize: 11, opacity: 0.85, marginTop: 4 }}>ОЗУ · {settings.gcPreset}</div>
                    </div>,
                    <div key="java" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', height: '100%', paddingBottom: 18 }}>
                      <Cpu size={22} style={{ marginBottom: 4 }} />
                      <div style={{ fontSize: 13.5, fontWeight: 600 }}>Java {systemInfo.javaVersion.split(' ')[0]}</div>
                      <div style={{ fontSize: 11, opacity: 0.8 }}>Готова к запуску</div>
                    </div>,
                  ],
                  () => openSettingsAt('java'),
                  'Параметры Java и памяти ОЗУ'
                )}

                {renderSystemTile(
                  'sys-folder',
                  undefined,
                  [
                    <div key="dir" className="metro-tile-center-icon">
                      <FolderOpen size={42} strokeWidth={1.6} />
                    </div>,
                  ],
                  handleOpenGameDir,
                  'Открыть папку Minecraft'
                )}

                {renderSystemTile(
                  'sys-console',
                  logs.length,
                  [
                    <div key="term" className="metro-tile-center-icon">
                      <Terminal size={40} strokeWidth={1.6} />
                    </div>,
                    <div key="last" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', height: '100%', paddingBottom: 18 }}>
                      <div style={{ fontSize: 10, opacity: 0.65 }}>ПОСЛЕДНИЙ ЛОГ</div>
                      <div className="live-log-clamp">
                        {logs[logs.length - 1]?.message || 'Ожидание…'}
                      </div>
                    </div>,
                  ],
                  () => setView('console'),
                  'Открыть консоль логов'
                )}

                {renderSystemTile(
                  'sys-personalize',
                  `${METRO_THEMES.length} тем`,
                  [
                    <div key="pal" className="metro-tile-center-icon">
                      <ThemeIcon iconId={currentTheme.iconId} size={52} />
                    </div>,
                    <div key="pal-back" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', height: '100%', paddingBottom: 18 }}>
                      <div style={{ fontSize: 10, opacity: 0.78 }}>ТЕКУЩАЯ ТЕМА</div>
                      <div style={{ fontSize: 14, fontWeight: 600 }}>{currentTheme.name}</div>
                      <div style={{ fontSize: 11, opacity: 0.85, marginTop: 3 }}>Нажмите для смены</div>
                    </div>,
                  ],
                  () => openSettingsAt('themes'),
                  'Открыть галерею тем и персонализацию'
                )}

                {renderSystemTile(
                  'sys-monitor',
                  `${systemInfo.cpuCount} CPU`,
                  [
                    <div key="mon-front" style={{ display: 'flex', alignItems: 'center', gap: 14, height: '100%', paddingBottom: 14 }}>
                      <Activity size={38} strokeWidth={1.6} />
                      <div>
                        <div style={{ fontSize: 22, fontWeight: 200 }}>
                          {Math.round(systemInfo.freeRamMb / 1024)} / {Math.round(systemInfo.totalRamMb / 1024)} ГБ
                        </div>
                        <div style={{ fontSize: 11.5, opacity: 0.85 }}>Свободно ОЗУ · {systemInfo.hostname}</div>
                      </div>
                    </div>,
                    <div key="mon-back" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', height: '100%', paddingBottom: 18 }}>
                      <div style={{ fontSize: 10, opacity: 0.78 }}>СИСТЕМА</div>
                      <div style={{ fontSize: 15, fontWeight: 600 }}>
                        {systemInfo.platform} ({systemInfo.arch}) · {systemInfo.cpuCount} потоков
                      </div>
                      <div style={{ fontSize: 11.5, opacity: 0.85, marginTop: 3 }}>
                        Приоритет CPU: {settings.cpuPriority} · GPU: {settings.gpuPreference}
                      </div>
                    </div>,
                  ],
                  () => setActiveFlyout('system'),
                  'Монитор системы и ресурсов ПК'
                )}

                {renderSystemTile(
                  'sys-backups',
                  'JSON',
                  [
                    <div key="bk-front" className="metro-tile-center-icon">
                      <Archive size={40} strokeWidth={1.6} />
                    </div>,
                    <div key="bk-back" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', height: '100%', paddingBottom: 18 }}>
                      <div style={{ fontSize: 10, opacity: 0.78 }}>БЭКАП</div>
                      <div style={{ fontSize: 13.5, fontWeight: 600 }}>Экспорт в JSON</div>
                      <div style={{ fontSize: 11, opacity: 0.85, marginTop: 3 }}>Нажмите для сохранения</div>
                    </div>,
                  ],
                  handleExportConfig,
                  'Экспорт конфигурации и резервное копирование'
                )}

                {renderSystemTile(
                  'sys-notes',
                  undefined,
                  [
                    <div key="nt-front" className="metro-tile-center-icon">
                      <StickyNote size={40} strokeWidth={1.6} />
                    </div>,
                    <div key="nt-back" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', height: '100%', paddingBottom: 18 }}>
                      <div style={{ fontSize: 10, opacity: 0.78 }}>ЗАМЕТКА</div>
                      <div className="live-log-clamp" style={{ fontFamily: 'inherit', fontSize: 11.5 }}>
                        {settings.quickNotes || 'Нет заметок'}
                      </div>
                    </div>,
                  ],
                  () => openSettingsAt('system'),
                  'Заметки и координаты миров'
                )}

                {renderSystemTile(
                  'sys-settings-hub',
                  '45+',
                  [
                    <div key="sh-1" style={{ display: 'flex', alignItems: 'center', gap: 14, height: '100%', paddingBottom: 14 }}>
                      <SlidersHorizontal size={38} strokeWidth={1.6} />
                      <div>
                        <div style={{ fontSize: 20, fontWeight: 300 }}>Центр настроек</div>
                        <div style={{ fontSize: 11.5, opacity: 0.85 }}>7 разделов · 14 тем · 3D-плитки</div>
                      </div>
                    </div>,
                    <div key="sh-2" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', height: '100%', paddingBottom: 18 }}>
                      <div style={{ fontSize: 10, opacity: 0.78 }}>GLOBAL UPDATE 1.0</div>
                      <div style={{ fontSize: 14, fontWeight: 600 }}>Полный контроль лаунчера</div>
                      <div style={{ fontSize: 11.5, opacity: 0.85, marginTop: 3 }}>
                        Темы, плитки, JVM, сеть, звук и бэкапы
                      </div>
                    </div>,
                  ],
                  () => openSettingsAt('themes'),
                  'Открыть расширенный Центр настроек'
                )}
              </div>
            </section>
          </main>

          {/* Bottom Semantic Zoom & Hint Bar */}
          <footer className="metro-bottom-hint">
            <span>ПКМ по любой плитке — настройка и 3D-переворот · Кнопка ↻ в углу плитки — ручной переворот</span>
            <button
              type="button"
              className="metro-zoom-btn"
              onClick={() => openSettingsAt('themes')}
            >
              <SlidersHorizontal size={14} />
              Центр настроек
            </button>
          </footer>
        </>
      )}

      {view === 'settings' && (
        <SettingsView
          initialTab={settingsTab}
          settings={settings}
          onUpdateSettings={updateSettings}
          systemInfo={systemInfo}
          viewportInfo={viewportInfo}
          tileOverrides={tileOverrides}
          onRestoreTile={(tileId) => {
            setTileOverrides((prev) => ({
              ...prev,
              [tileId]: { ...prev[tileId], hidden: false },
            }));
            pushToast('Плитка возвращена', 'Плитка снова отображается на экране «Пуск».');
          }}
          onResetAllTileOverrides={() => {
            setTileOverrides({});
            pushToast('Плитки сброшены', 'Все системные плитки возвращены к виду по умолчанию.');
          }}
          onFlipAllTiles={handleFlipAllTiles}
          onOpenGameDir={handleOpenGameDir}
          onExportConfig={handleExportConfig}
          onImportConfig={handleImportConfig}
          onResetSettings={() => {
            setSettings({
              ...DEFAULT_SETTINGS,
              onboardingCompleted: true,
              gameDir: systemInfo.defaultGameDir,
              javaPath: systemInfo.javaPath || 'java',
            });
            pushToast('Настройки сброшены', 'Восстановлены параметры по умолчанию.');
          }}
          onTestSound={() => playMetroSound('launch', true, settings.uiSoundVolume)}
          onRestartOnboarding={() => {
            updateSettings({ onboardingCompleted: false });
            setView('start');
          }}
        />
      )}

      {view === 'versions' && (
        <VersionsSubview
          versions={versions}
          fabricGameSet={fabricGameSet}
          latestFabricLoader={latestFabricLoader}
          source={manifestSource}
          loading={loadingManifest}
          onRefresh={refreshManifest}
          onCreateFromVersion={(verId, loader) => openCreateInstance(verId, loader)}
        />
      )}

      {view === 'servers' && (
        <ServersSubview
          servers={servers}
          pinging={pingingServers}
          onPingAll={handlePingAllServers}
          onOpenAddModal={() => setServerModalOpen(true)}
          onCopyAddress={(host) => {
            navigator.clipboard?.writeText(host).catch(() => {});
            pushToast('Адрес скопирован', host, '#008299');
          }}
          onDeleteServer={(id) => {
            setServers((prev) => prev.filter((s) => s.id !== id));
            pushToast('Сервер удалён', 'Сервер убран из списка.');
          }}
        />
      )}

      {view === 'mods' && (
        <ModsSubview
          mods={mods}
          gameDir={settings.gameDir}
          onToggleMod={(id) => {
            setMods((prev) => prev.map((m) => (m.id === id ? { ...m, enabled: !m.enabled } : m)));
          }}
          onDeleteMod={(id) => {
            setMods((prev) => prev.filter((m) => m.id !== id));
            pushToast('Мод удалён', 'Мод убран из списка установленных.');
          }}
          onModInstalled={(mod, note) => {
            setMods((prev) => {
              const exists = prev.some((m) => m.id === mod.id);
              return exists ? prev.map((m) => (m.id === mod.id ? mod : m)) : [mod, ...prev];
            });
            addLog('success', `Modrinth: ${mod.name} (${mod.version}) — ${note || 'установлен'}`);
            pushToast('Установлено с Modrinth', note || `${mod.name} готов к использованию.`, '#1BD96A');
          }}
        />
      )}

      {view === 'news' && (
        <NewsSubview
          news={newsItems}
          source={newsSource}
          loading={loadingNews}
          onRefresh={refreshWikiNews}
        />
      )}

      {view === 'console' && (
        <ConsoleSubview
          logs={logs}
          onClear={() => setLogs([])}
          onCopy={() => {
            const text = logs.map((l) => `[${l.timestamp}] [${l.level.toUpperCase()}] ${l.message}`).join('\n');
            navigator.clipboard?.writeText(text).catch(() => {});
            pushToast('Логи скопированы', `Скопировано строк: ${logs.length}.`);
          }}
        />
      )}

        </div>
      </div>

      {/* Command Palette (Ctrl+K) */}
      <CommandPalette
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        instances={instances}
        activeThemeId={settings.themeId}
        onLaunchInstance={handleLaunch}
        onSelectTheme={(themeId) => {
          const found = METRO_THEMES.find((t) => t.id === themeId);
          updateSettings({
            themeId,
            patternId: found ? found.defaultPattern : settings.patternId,
            customAccent: '',
          });
          sfx('select');
        }}
        onNavigate={(targetView) => {
          sfx('click');
          setView(targetView);
        }}
        onScanInstances={() => handleScanRealInstances()}
        onFlipAllTiles={handleFlipAllTiles}
        onOpenGameDir={handleOpenGameDir}
        onCreateInstance={() => openCreateInstance()}
      />

      {/* Live Rust Modrinth Download Progress */}
      {downloadProgress && (
        <div className="download-progress-banner" role="status" aria-live="polite">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12.5 }}>
            <strong style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 240 }}>
              {downloadProgress.fileName}
            </strong>
            <span>{downloadProgress.percent}%</span>
          </div>
          <div className="download-progress-track">
            <div className="download-progress-fill" style={{ width: `${downloadProgress.percent}%` }} />
          </div>
        </div>
      )}

      {/* Metro Bottom App Bar (works for ALL tiles!) */}
      <AppBar
        selectedTile={selectedTileTarget}
        onLaunchOrOpen={() => {
          if (selectedTileTarget?.kind === 'instance') {
            const inst = instances.find((i) => i.id === selectedTileTarget.id);
            if (inst) handleLaunch(inst);
          }
        }}
        onFlipNow={() => {
          if (selectedTileTarget) triggerTileFlip(selectedTileTarget.id);
        }}
        onCycleSize={handleAppBarCycleSize}
        onCycleAnimation={handleAppBarCycleAnim}
        onToggleLive={handleAppBarToggleLive}
        onEdit={handleAppBarEdit}
        onRemoveOrHide={handleAppBarRemoveOrHide}
        onClear={() => setSelectedTileId(null)}
      />

      {/* Metro Right-Edge Charms Bar */}
      <CharmsBar open={charmsOpen} onOpenChange={setCharmsOpen} onAction={handleCharmAction} />

      {/* Metro Right-Side Flyouts */}
      <Flyouts
        activeFlyout={activeFlyout}
        onClose={() => setActiveFlyout(null)}
        settings={settings}
        onUpdateSettings={updateSettings}
        systemInfo={systemInfo}
        instances={instances}
        servers={servers}
        versions={versions}
        onLaunchInstance={handleLaunch}
        onSelectVersionToCreate={(verId) => openCreateInstance(verId)}
        onSelectServer={() => setView('servers')}
        onOpenGameDir={handleOpenGameDir}
        onOpenFullSettings={() => openSettingsAt('themes')}
      />

      {/* System Tile Customizer Modal */}
      <TileCustomizerModal
        open={Boolean(customizingSystemTileId)}
        tileId={customizingSystemTileId}
        defaultConfig={customizingSystemTileId ? SYSTEM_TILE_DEFAULTS[customizingSystemTileId] : null}
        currentOverride={customizingSystemTileId ? tileOverrides[customizingSystemTileId] : undefined}
        onSave={(tileId, cfg) => {
          setTileOverrides((prev) => ({ ...prev, [tileId]: cfg }));
          pushToast('Плитка настроена', `Изменения для «${cfg.label || tileId}» сохранены.`, cfg.color);
        }}
        onReset={(tileId) => {
          setTileOverrides((prev) => {
            const next = { ...prev };
            delete next[tileId];
            return next;
          });
          pushToast('Плитка сброшена', 'Восстановлен стандартный вид плитки.');
        }}
        onClose={() => setCustomizingSystemTileId(null)}
      />

      {/* Create / Edit Instance Modal */}
      <MetroDialog
        open={instanceModalOpen}
        title={editingInstanceId ? 'Настройка плитки сборки' : 'Новая сборка Minecraft'}
        onClose={() => setInstanceModalOpen(false)}
      >
        <form onSubmit={handleSaveInstance}>
          <div className="metro-dialog-body">
            <div className="metro-field">
              <label htmlFor="inst-name">Название сборки</label>
              <input
                id="inst-name"
                className="metro-input"
                maxLength={40}
                placeholder="Например: Fabric 1.21.4 + Shaders"
                value={formName}
                autoFocus
                onChange={(e) => setFormName(e.target.value)}
              />
            </div>

            <div className="metro-field">
              <label htmlFor="inst-backnote">Заметка на обратной стороне (при перевороте)</label>
              <input
                id="inst-backnote"
                className="metro-input"
                maxLength={70}
                placeholder="Например: Мир выживания + Iris Shaders"
                value={formBackNote}
                onChange={(e) => setFormBackNote(e.target.value)}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 12 }}>
              <div className="metro-field">
                <label htmlFor="inst-ver">Версия Minecraft</label>
                <select
                  id="inst-ver"
                  className="metro-select"
                  value={formVersion}
                  onChange={(e) => setFormVersion(e.target.value)}
                >
                  {formVersion && !versionOptions.some((v) => v.id === formVersion) && (
                    <option value={formVersion}>{formVersion} (выбранная)</option>
                  )}
                  {versionOptions.length === 0 && !formVersion && <option value="1.21.4">1.21.4</option>}
                  {versionOptions.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.id} ({v.type})
                    </option>
                  ))}
                </select>
              </div>

              <div className="metro-field">
                <label htmlFor="inst-loader">Загрузчик</label>
                <select
                  id="inst-loader"
                  className="metro-select"
                  value={formLoader}
                  onChange={(e) => setFormLoader(e.target.value as LoaderType)}
                >
                  <option value="vanilla">Vanilla</option>
                  <option value="fabric">Fabric ({latestFabricLoader})</option>
                  <option value="forge">Forge</option>
                  <option value="neoforge">NeoForge</option>
                  <option value="quilt">Quilt</option>
                </select>
              </div>
            </div>

            {formLoader === 'fabric' && (
              <div className="metro-field">
                <label htmlFor="inst-fabric-loader">
                  Версия Fabric Loader{' '}
                  <span style={{ fontSize: 11, opacity: 0.78 }}>
                    {fabricGameSet.has(formVersion)
                      ? '· Поддерживается для ' + formVersion
                      : '· Экспериментально для ' + formVersion}
                  </span>
                </label>
                <select
                  id="inst-fabric-loader"
                  className="metro-select"
                  value={formFabricLoader}
                  onChange={(e) => setFormFabricLoader(e.target.value)}
                >
                  {fabricLoaders.map((fl) => (
                    <option key={fl.version} value={fl.version}>
                      Fabric Loader {fl.version} {fl.stable ? '(Стабильная)' : '(Beta)'}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 12 }}>
              <div className="metro-field">
                <label htmlFor="inst-icon">Иконка (16 видов)</label>
                <select
                  id="inst-icon"
                  className="metro-select"
                  value={formIcon}
                  onChange={(e) => setFormIcon(e.target.value as MinecraftIconType)}
                >
                  {(Object.keys(MINECRAFT_ICON_LABELS) as MinecraftIconType[]).map((key) => (
                    <option key={key} value={key}>
                      {MINECRAFT_ICON_LABELS[key]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="metro-field">
                <label htmlFor="inst-size">Размер плитки</label>
                <select
                  id="inst-size"
                  className="metro-select"
                  value={formSize}
                  onChange={(e) => setFormSize(e.target.value as TileSize)}
                >
                  <option value="medium">Средняя (1×1)</option>
                  <option value="wide">Широкая (2×1)</option>
                  <option value="tall">Высокая (1×2)</option>
                  <option value="large">Большая (2×2)</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 12 }}>
              <div className="metro-field">
                <label htmlFor="inst-anim">Анимация / Переворот</label>
                <select
                  id="inst-anim"
                  className="metro-select"
                  value={formAnim}
                  onChange={(e) => setFormAnim(e.target.value as LiveAnimation)}
                >
                  <option value="flip-y">3D Переворот (Горизонт. Y)</option>
                  <option value="flip">3D Переворот (Вертик. X)</option>
                  <option value="slide">Слайд вверх</option>
                  <option value="peek">Шторка (Peek)</option>
                  <option value="none">Статичная</option>
                </select>
              </div>

              <div className="metro-field">
                <label htmlFor="inst-style">Стиль плитки</label>
                <select
                  id="inst-style"
                  className="metro-select"
                  value={formStyle}
                  onChange={(e) => setFormStyle(e.target.value as TileVisualStyle)}
                >
                  <option value="solid">Классический Metro</option>
                  <option value="gradient">Объёмный градиент</option>
                  <option value="glass">Стекло (Aero Blur)</option>
                  <option value="neon">Неоновая рамка</option>
                  <option value="outline">Контурный</option>
                </select>
              </div>
            </div>

            <div className="metro-field">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label>Цвет плитки Metro</label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
                  Свой HEX:
                  <input
                    type="color"
                    value={formColor}
                    onChange={(e) => setFormColor(e.target.value)}
                    style={{ width: 28, height: 22, border: 'none', background: 'transparent', cursor: 'pointer' }}
                  />
                </label>
              </div>
              <div className="swatch-grid" style={{ gridTemplateColumns: 'repeat(10, 1fr)' }}>
                {METRO_TILE_COLORS.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    className={`swatch-btn ${formColor.toLowerCase() === c.value.toLowerCase() ? 'active' : ''}`}
                    style={{ background: c.value, height: 28 }}
                    title={c.name}
                    aria-label={`Цвет ${c.name}`}
                    onClick={() => setFormColor(c.value)}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="metro-dialog-actions">
            <button type="button" className="metro-btn" onClick={() => setInstanceModalOpen(false)}>
              Отмена
            </button>
            <button type="submit" className="metro-btn primary">
              {editingInstanceId ? 'Сохранить' : 'Закрепить на Пуск'}
            </button>
          </div>
        </form>
      </MetroDialog>

      {/* Account & Skin Switcher */}
      <MetroDialog
        open={accountModalOpen}
        title="Профили и скины"
        onClose={() => setAccountModalOpen(false)}
      >
        <div className="metro-dialog-body">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {accounts.map((acc) => {
              const isCurrent = acc.id === activeAccount.id;
              return (
                <div key={acc.id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveAccountId(acc.id);
                      pushToast('Аккаунт выбран', `Активный игрок: ${acc.username}`);
                    }}
                    style={{
                      flex: 1,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 14,
                      padding: 12,
                      border: isCurrent ? '2px solid var(--metro-accent)' : '2px solid transparent',
                      background: isCurrent ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.05)',
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <PlayerHeadAvatar account={acc} size={42} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 16, fontWeight: 600 }}>{acc.username}</div>
                      <div style={{ fontSize: 12, opacity: 0.72 }}>
                        {acc.type === 'microsoft' ? 'Microsoft аккаунт' : 'Оффлайн профиль'} · Плащ: {acc.cape || 'Нет'}
                      </div>
                    </div>
                    {isCurrent && (
                      <span style={{ fontSize: 11, background: 'var(--metro-accent)', padding: '2px 8px' }}>
                        АКТИВЕН
                      </span>
                    )}
                  </button>
                  {!isCurrent && acc.type === 'offline' && (
                    <button
                      type="button"
                      className="metro-btn danger"
                      style={{ padding: '10px 10px' }}
                      aria-label={`Удалить профиль ${acc.username}`}
                      onClick={() => handleDeleteAccount(acc.id)}
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <form
            onSubmit={handleAddAccount}
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
              borderTop: '1px solid rgba(255,255,255,0.12)',
              paddingTop: 14,
            }}
          >
            <div style={{ fontSize: 14, fontWeight: 600 }}>Добавить оффлайн-профиль</div>
            <div className="metro-field">
              <label htmlFor="new-nick">Никнейм игрока (3–16 символов)</label>
              <input
                id="new-nick"
                className="metro-input"
                maxLength={16}
                placeholder="Steve_Metro"
                value={newUsername}
                onChange={(e) => {
                  setNewUsername(e.target.value);
                  if (accountError) setAccountError('');
                }}
              />
              {accountError && <span style={{ fontSize: 12, color: '#ff8a80' }}>{accountError}</span>}
            </div>
            <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
              <label style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                Волосы:
                <input type="color" value={newHairColor} onChange={(e) => setNewHairColor(e.target.value)} />
              </label>
              <label style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                Глаза:
                <input type="color" value={newEyesColor} onChange={(e) => setNewEyesColor(e.target.value)} />
              </label>
              <button type="submit" className="metro-btn primary" style={{ marginLeft: 'auto' }}>
                <Plus size={15} />
                Создать
              </button>
            </div>
          </form>
        </div>
      </MetroDialog>

      {/* Add Server Modal */}
      <MetroDialog
        open={serverModalOpen}
        title="Добавить сервер Minecraft"
        onClose={() => setServerModalOpen(false)}
      >
        <form onSubmit={handleAddServer}>
          <div className="metro-dialog-body">
            <div className="metro-field">
              <label htmlFor="srv-name">Название</label>
              <input
                id="srv-name"
                className="metro-input"
                maxLength={40}
                placeholder="Мой Survival сервер"
                value={srvName}
                autoFocus
                onChange={(e) => setSrvName(e.target.value)}
              />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr)', gap: 12 }}>
              <div className="metro-field">
                <label htmlFor="srv-host">Адрес (IP или домен)</label>
                <input
                  id="srv-host"
                  className="metro-input"
                  required
                  placeholder="play.example.com"
                  value={srvHost}
                  onChange={(e) => setSrvHost(e.target.value)}
                />
              </div>
              <div className="metro-field">
                <label htmlFor="srv-port">Порт</label>
                <input
                  id="srv-port"
                  className="metro-input"
                  type="number"
                  min={1}
                  max={65535}
                  value={srvPort}
                  onChange={(e) => setSrvPort(e.target.value)}
                />
              </div>
            </div>
          </div>
          <div className="metro-dialog-actions">
            <button type="button" className="metro-btn" onClick={() => setServerModalOpen(false)}>
              Отмена
            </button>
            <button type="submit" className="metro-btn primary">
              Добавить
            </button>
          </div>
        </form>
      </MetroDialog>

      {/* Metro Toast Notifications */}
      <div className="metro-toast-stack" role="status" aria-live="polite">
        {toasts.map((t) => (
          <button
            key={t.id}
            type="button"
            className="metro-toast"
            style={{ borderLeftColor: t.accent || effectiveAccent }}
            onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
          >
            <div className="metro-toast-title">{t.title}</div>
            <div className="metro-toast-body">{t.body}</div>
          </button>
        ))}
      </div>

      {/* First-Run Onboarding Wizard (v1.1) */}
      <OnboardingWizard
        open={hydrated && !settings.onboardingCompleted}
        settings={settings}
        systemInfo={systemInfo}
        activeAccount={activeAccount}
        foundInstancesCount={instances.length}
        scanning={scanningInstances}
        onUpdateSettings={updateSettings}
        onUpdateAccount={(patch) => {
          setAccounts((prev) =>
            prev.map((a) => (a.id === activeAccount.id ? { ...a, ...patch } : a))
          );
        }}
        onScanInstances={() => handleScanRealInstances()}
        onFinish={() => {
          updateSettings({ onboardingCompleted: true });
          sfx('launch');
          pushToast('Добро пожаловать!', 'Первоначальная настройка завершена.', effectiveAccent);
        }}
      />
    </div>
  );
};
