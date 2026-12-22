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
  | 'sunset-synth'
  | 'rust-forge'
  | 'nordic-aurora';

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
  bgMesh: string;
  accent: string;
  accentText: string;
  accentSecondary: string;
  patternColor: string;
  defaultPattern: PatternId;
  surfaceBg: string;
  cardBg: string;
  cardBorder: string;
  glowColor: string;
  railBg: string;
  titlebarBg: string;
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

export interface DownloadProgress {
  projectId: string;
  fileName: string;
  downloadedBytes: number;
  totalBytes: number;
  percent: number;
}

export interface JavaInstallation {
  path: string;
  version: string;
  vendor: string;
}

export interface LiveTelemetry {
  cpuUsagePercent: number;
  usedRamMb: number;
  totalRamMb: number;
  freeRamMb: number;
  processCount: number;
}

export type GcPreset = 'G1GC' | 'ZGC' | 'Shenandoah' | 'ParallelGC' | 'default';
export type FontFamilyPreset = 'segoe' | 'mono' | 'geometric' | 'pixel';
export type CornerStyle = 'sharp' | 'soft' | 'rounded';
export type PostLaunchAction = 'keep' | 'minimize' | 'close';
export type ProxyMode = 'none' | 'http' | 'socks5';
export type LogVerbosity = 'info' | 'debug' | 'warn' | 'error';
export type DisplayDensity = 'auto' | 'compact' | 'standard' | 'qhd-2k' | 'uhd-4k';
export type PerformanceProfile = 'balanced' | 'esports' | 'shaders-2k' | 'low-end';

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
  revealSpotlight: boolean;
  ambientMeshMotion: boolean;

  // Display & 2K / HiDPI Adaptation
  displayDensity: DisplayDensity;
  autoScale2k: boolean;
  panoramaRows: 'auto' | 3 | 4 | 5;
  sidebarCollapsed: boolean;
  showHeroBanner: boolean;
  showTelemetryStrip: boolean;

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
  performanceProfile: PerformanceProfile;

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

  // Controls, Automation & System
  wheelScrollSpeed: number;
  confirmBeforeDelete: boolean;
  autoScanOnStartup: boolean;
  telemetryIntervalSec: number;
  preLaunchCommand: string;
  postLaunchCommand: string;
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
  cpuBrand?: string;
  defaultGameDir: string;
  javaVersion: string;
  javaPath: string;
  backend?: string;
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
