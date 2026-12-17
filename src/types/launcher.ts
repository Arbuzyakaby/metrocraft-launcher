export type LoaderType = 'vanilla' | 'fabric' | 'forge' | 'neoforge' | 'quilt';
export type TileSize = 'medium' | 'wide' | 'large' | 'tall';
export type LiveAnimation = 'slide' | 'flip' | 'flip-y' | 'peek' | 'none';
export type TileVisualStyle = 'solid' | 'gradient' | 'glass' | 'neon' | 'outline';

export type MinecraftIconType =
  | 'grass'
  | 'diamond'
  | 'creeper'
  | 'redstone'
  | 'ender'
  | 'nether'
  | 'tnt'
  | 'obsidian'
  | 'emerald'
  | 'gold'
  | 'amethyst'
  | 'beacon'
  | 'sword'
  | 'pickaxe'
  | 'command'
  | 'sculk';

export type PatternId =
  | 'waves'
  | 'chevrons'
  | 'circuits'
  | 'blocks'
  | 'synthgrid'
  | 'hexagons'
  | 'stars'
  | 'topography'
  | 'scanlines'
  | 'none';

export type ThemeCategory = 'classic' | 'nonstandard' | 'atmospheric' | 'retro';

export type ThemeIconId =
  | 'metro-teal'
  | 'cyberpunk'
  | 'frutiger-aero'
  | 'retro-crt'
  | 'blueprint'
  | 'hologram'
  | 'obsidian-magma'
  | 'arctic-frost'
  | 'sakura-vapor'
  | 'art-deco'
  | 'matrix-code'
  | 'deep-void'
  | 'emerald-craft'
  | 'sunset-synth';

export interface MetroTheme {
  id: string;
  name: string;
  subtitle: string;
  category: ThemeCategory;
  badge?: string;
  iconId: ThemeIconId;
  bgStart: string;
  bgMid?: string;
  bgEnd: string;
  accent: string;
  accentText: string;
  accentSecondary: string;
  patternColor: string;
  defaultPattern: PatternId;
  surfaceBg: string;
  textColor: string;
  tileRadius?: number;
  specialClass?: string;
}

export interface TileCustomConfig {
  label?: string;
  color?: string;
  size?: TileSize;
  liveEnabled?: boolean;
  animation?: LiveAnimation;
  intervalMs?: number;
  style?: TileVisualStyle;
  backNote?: string;
  opacity?: number;
  hidden?: boolean;
  showBadge?: boolean;
}

export interface MinecraftInstance {
  id: string;
  name: string;
  version: string;
  loader: LoaderType;
  fabricLoaderVersion?: string;
  color: string;
  size: TileSize;
  liveEnabled: boolean;
  animation?: LiveAnimation;
  tileStyle?: TileVisualStyle;
  backNote?: string;
  intervalMs?: number;
  lastPlayed: string;
  playTimeHours: number;
  modsCount: number;
  iconType: MinecraftIconType;
  pinned: boolean;
}

export interface PlayerAccount {
  id: string;
  username: string;
  type: 'offline' | 'microsoft';
  skinColor: string;
  shirtColor: string;
  eyesColor: string;
  hairColor: string;
  cape: string | null;
}

export interface ServerEntry {
  id: string;
  name: string;
  host: string;
  port: number;
  online: boolean;
  latency: number;
  playersOnline: number;
  playersMax: number;
  motd: string;
  version: string;
}

export interface NewsItem {
  id: string;
  title: string;
  subtitle: string;
  tag: string;
  date: string;
  accent: string;
  url?: string;
  source?: 'wiki' | 'local';
}

export interface ModItem {
  id: string;
  modrinthId?: string;
  name: string;
  author: string;
  version: string;
  loader: LoaderType;
  enabled: boolean;
  category: 'Оптимизация' | 'Контент' | 'Шейдеры' | 'Утилиты';
  description: string;
  iconUrl?: string;
  projectUrl?: string;
}

export interface FabricLoaderVersion {
  version: string;
  stable: boolean;
}

export interface FabricGameVersion {
  version: string;
  stable: boolean;
}

export interface ModrinthSearchHit {
  project_id: string;
  slug: string;
  title: string;
  description: string;
  author: string;
  project_type: 'mod' | 'shader' | 'resourcepack' | 'modpack';
  downloads: number;
  follows: number;
  icon_url: string | null;
  categories: string[];
  versions: string[];
  latest_version?: string;
}

export type GcPreset = 'G1GC' | 'ZGC' | 'Shenandoah' | 'ParallelGC' | 'default';
export type FontFamilyPreset = 'segoe' | 'mono' | 'geometric' | 'pixel';
export type CornerStyle = 'sharp' | 'soft' | 'rounded';
export type PostLaunchAction = 'keep' | 'minimize' | 'close';
export type ProxyMode = 'none' | 'http' | 'socks5';
export type LogVerbosity = 'info' | 'debug' | 'warn' | 'error';

export interface LauncherSettings {
  // Appearance & Themes
  themeId: string;
  patternId: PatternId;
  patternOpacity: number;
  customAccent: string;
  fontPreset: FontFamilyPreset;
  uiScale: number;
  cornerStyle: CornerStyle;
  tileGloss: number;
  glassBlur: boolean;
  reducedMotion: boolean;
  highContrast: boolean;

  // Tiles & Start Screen
  liveTilesEnabled: boolean;
  defaultTileAnimation: LiveAnimation;
  tileFlipIntervalMs: number;
  hoverFlipEnabled: boolean;
  showFlipButton: boolean;
  tileTiltEnabled: boolean;
  tileUnitPx: number;
  tileGapPx: number;
  showTileBadges: boolean;
  showTileLabels: boolean;
  showGroupHeaders: boolean;

  // Java & Performance
  ramMb: number;
  minRamMb: number;
  javaPath: string;
  gcPreset: GcPreset;
  jvmArgs: string;
  cpuPriority: 'normal' | 'high' | 'realtime';
  gpuPreference: 'auto' | 'dedicated' | 'integrated';

  // Game & Display
  gameDir: string;
  separateInstanceDirs: boolean;
  resolutionWidth: number;
  resolutionHeight: number;
  fullscreen: boolean;
  borderlessWindow: boolean;
  closeOnLaunch: boolean;
  postLaunchAction: PostLaunchAction;
  showSnapshots: boolean;
  showOldVersions: boolean;
  autoConnectServer: string;

  // Network & Downloads
  downloadThreads: number;
  downloadSpeedLimitMb: number;
  autoPingServers: boolean;
  serverPingIntervalSec: number;
  autoRefreshNews: boolean;
  proxyMode: ProxyMode;
  proxyHost: string;
  proxyPort: number;
  modrinthChannel: 'release' | 'beta' | 'all';

  // Audio & Notifications
  uiSoundsEnabled: boolean;
  uiSoundVolume: number;
  toastsEnabled: boolean;
  toastDurationMs: number;
  notifyOnLaunch: boolean;
  discordRpcEnabled: boolean;

  // System & Console
  logVerbosity: LogVerbosity;
  maxLogLines: number;
  openConsoleOnError: boolean;
  hardwareAcceleration: boolean;
  quickNotes: string;
  onboardingCompleted: boolean;
}

export interface SystemInfo {
  platform: string;
  arch: string;
  hostname: string;
  totalRamMb: number;
  freeRamMb: number;
  cpuCount: number;
  defaultGameDir: string;
  javaVersion: string;
  javaPath: string;
}

export interface MojangVersion {
  id: string;
  type: 'release' | 'snapshot' | 'old_beta' | 'old_alpha';
  url: string;
  time: string;
  releaseTime: string;
}

export interface MojangManifest {
  latest: {
    release: string;
    snapshot: string;
  };
  versions: MojangVersion[];
}

export interface LogEntry {
  id: string;
  timestamp: string;
  level: 'info' | 'warn' | 'error' | 'success';
  message: string;
}

export interface ToastMessage {
  id: string;
  title: string;
  body: string;
  accent?: string;
}

export interface PersistedState {
  instances: MinecraftInstance[];
  activeInstanceId: string;
  accounts: PlayerAccount[];
  activeAccountId: string;
  servers: ServerEntry[];
  mods: ModItem[];
  settings: LauncherSettings;
  tileOverrides?: Record<string, TileCustomConfig>;
}

declare global {
  interface Window {
    metroApi?: {
      isElectron: boolean;
      window: {
        minimize: () => Promise<void>;
        maximize: () => Promise<boolean>;
        isMaximized: () => Promise<boolean>;
        onMaximizedChange: (callback: (isMax: boolean) => void) => () => void;
        close: () => Promise<void>;
      };
      system: {
        getInfo: () => Promise<SystemInfo>;
      };
      config: {
        load: () => Promise<PersistedState | null>;
        save: (data: PersistedState) => Promise<{ ok: boolean; error?: string }>;
      };
      fs: {
        openGameDir: (dirPath?: string) => Promise<{ ok: boolean; path: string; error?: string }>;
        openExternal: (url: string) => Promise<{ ok: boolean; error?: string }>;
      };
      fabric: {
        getLoaders: () => Promise<FabricLoaderVersion[]>;
        getGames: () => Promise<FabricGameVersion[]>;
        installProfile: (payload: {
          gameVersion: string;
          loaderVersion: string;
          gameDir?: string;
        }) => Promise<{ ok: boolean; profileId?: string; path?: string; error?: string }>;
      };
      modrinth: {
        search: (params: {
          query: string;
          projectType: 'mod' | 'shader' | 'resourcepack';
          loader?: string;
          limit?: number;
        }) => Promise<{ hits: ModrinthSearchHit[]; total_hits: number }>;
        install: (payload: {
          projectId: string;
          projectType: 'mod' | 'shader' | 'resourcepack';
          loader?: string;
          gameVersion?: string;
          gameDir?: string;
        }) => Promise<{ ok: boolean; fileName?: string; versionNumber?: string; path?: string; error?: string }>;
      };
      news: {
        getWikiHtml: () => Promise<{ ok: boolean; html?: string; error?: string }>;
      };
      mc: {
        getManifest: () => Promise<MojangManifest>;
        scanInstances: (gameDir?: string) => Promise<{
          ok: boolean;
          instances: MinecraftInstance[];
          scannedDir: string;
          error?: string;
        }>;
        pingServer: (
          host: string,
          port?: number
        ) => Promise<{
          online: boolean;
          latency?: number;
          playersOnline?: number;
          playersMax?: number;
          version?: string;
          motd?: string;
          error?: string;
        }>;
        launch: (payload: {
          instance: MinecraftInstance;
          settings: LauncherSettings;
          account: PlayerAccount;
        }) => Promise<{ launched: boolean; mode: string; pid?: number; error?: string }>;
        onLog: (callback: (entry: Omit<LogEntry, 'id'>) => void) => () => void;
      };
    };
  }
}
