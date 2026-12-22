import { invoke } from '@tauri-apps/api/core';
import { listen, type UnlistenFn } from '@tauri-apps/api/event';
import { getCurrentWindow } from '@tauri-apps/api/window';
import type {
  DownloadProgress,
  FabricGameVersion,
  FabricLoaderVersion,
  JavaInstallation,
  LauncherSettings,
  LiveTelemetry,
  LogEntry,
  MinecraftInstance,
  ModrinthSearchHit,
  MojangManifest,
  NewsItem,
  PersistedState,
  PlayerAccount,
  SystemInfo,
} from '../types/launcher';

const STORAGE_KEY = 'metrocraft_launcher_state_v2';
const LEGACY_STORAGE_KEY = 'metrocraft_launcher_state_v1';

const FALLBACK_MANIFEST: MojangManifest = {
  latest: { release: '1.21.4', snapshot: '25w06a' },
  versions: [
    { id: '1.21.4', type: 'release', url: '', time: '2024-12-03T10:00:00+00:00', releaseTime: '2024-12-03T10:00:00+00:00' },
    { id: '25w06a', type: 'snapshot', url: '', time: '2025-02-05T10:00:00+00:00', releaseTime: '2025-02-05T10:00:00+00:00' },
    { id: '1.21.3', type: 'release', url: '', time: '2024-10-23T10:00:00+00:00', releaseTime: '2024-10-23T10:00:00+00:00' },
    { id: '1.21.1', type: 'release', url: '', time: '2024-08-08T10:00:00+00:00', releaseTime: '2024-08-08T10:00:00+00:00' },
    { id: '1.20.6', type: 'release', url: '', time: '2024-04-29T10:00:00+00:00', releaseTime: '2024-04-29T10:00:00+00:00' },
    { id: '1.20.4', type: 'release', url: '', time: '2023-12-07T10:00:00+00:00', releaseTime: '2023-12-07T10:00:00+00:00' },
    { id: '1.20.1', type: 'release', url: '', time: '2023-06-12T10:00:00+00:00', releaseTime: '2023-06-12T10:00:00+00:00' },
    { id: '1.19.4', type: 'release', url: '', time: '2023-03-14T10:00:00+00:00', releaseTime: '2023-03-14T10:00:00+00:00' },
    { id: '1.18.2', type: 'release', url: '', time: '2022-02-28T10:00:00+00:00', releaseTime: '2022-02-28T10:00:00+00:00' },
    { id: '1.16.5', type: 'release', url: '', time: '2021-01-15T10:00:00+00:00', releaseTime: '2021-01-15T10:00:00+00:00' },
    { id: '1.12.2', type: 'release', url: '', time: '2017-09-18T10:00:00+00:00', releaseTime: '2017-09-18T10:00:00+00:00' },
    { id: '1.8.9', type: 'release', url: '', time: '2015-12-09T10:00:00+00:00', releaseTime: '2015-12-09T10:00:00+00:00' },
    { id: '1.7.10', type: 'release', url: '', time: '2014-05-14T10:00:00+00:00', releaseTime: '2014-05-14T10:00:00+00:00' },
    { id: 'b1.7.3', type: 'old_beta', url: '', time: '2011-07-08T10:00:00+00:00', releaseTime: '2011-07-08T10:00:00+00:00' },
    { id: 'a1.2.6', type: 'old_alpha', url: '', time: '2010-12-03T10:00:00+00:00', releaseTime: '2010-12-03T10:00:00+00:00' },
  ],
};

export const isTauriEnv = (): boolean =>
  typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

// Keep legacy alias so components referencing it continue working cleanly
export const isElectronEnv = isTauriEnv;

export async function getSystemInfo(): Promise<SystemInfo> {
  if (isTauriEnv()) {
    return await invoke<SystemInfo>('get_system_info');
  }
  return {
    platform: 'windows',
    arch: 'x86_64',
    hostname: 'METRO-2K-WORKSTATION',
    totalRamMb: 32768,
    freeRamMb: 18420,
    cpuCount: navigator.hardwareConcurrency || 12,
    cpuBrand: 'Desktop CPU (Web Preview)',
    defaultGameDir: 'C:\\Users\\Player\\AppData\\Roaming\\.minecraft',
    javaVersion: '21.0.12 (Eclipse Adoptium)',
    javaPath: 'C:\\Program Files\\Eclipse Adoptium\\jdk-21\\bin\\java.exe',
    backend: 'Rust + Tauri v2 (Web Preview)',
  };
}

export async function getLiveTelemetry(): Promise<LiveTelemetry> {
  if (isTauriEnv()) {
    return await invoke<LiveTelemetry>('get_live_telemetry');
  }
  const totalRamMb = 32768;
  const usedRamMb = Math.round(11800 + Math.sin(Date.now() / 4000) * 900);
  return {
    cpuUsagePercent: Math.round((14 + Math.abs(Math.sin(Date.now() / 3200)) * 22) * 10) / 10,
    usedRamMb,
    totalRamMb,
    freeRamMb: totalRamMb - usedRamMb,
    processCount: 148,
  };
}

export async function detectJavaInstallations(): Promise<JavaInstallation[]> {
  if (isTauriEnv()) {
    return await invoke<JavaInstallation[]>('detect_java_installations');
  }
  return [
    {
      path: 'C:\\Program Files\\Eclipse Adoptium\\jdk-21\\bin\\java.exe',
      version: '21.0.12',
      vendor: 'Eclipse Adoptium',
    },
    {
      path: 'C:\\Program Files\\Eclipse Adoptium\\jdk-17\\bin\\java.exe',
      version: '17.0.14',
      vendor: 'Eclipse Adoptium',
    },
  ];
}

export async function loadPersistedState(): Promise<PersistedState | null> {
  if (isTauriEnv()) {
    return await invoke<PersistedState | null>('load_config');
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as PersistedState) : null;
  } catch {
    return null;
  }
}

export async function savePersistedState(state: PersistedState): Promise<void> {
  if (isTauriEnv()) {
    await invoke('save_config', { data: state });
    return;
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors in preview
  }
}

export async function fetchMojangManifest(): Promise<{ manifest: MojangManifest; source: 'live' | 'cache' }> {
  try {
    if (isTauriEnv()) {
      const data = await invoke<MojangManifest>('get_mojang_manifest');
      return { manifest: data, source: 'live' };
    }
    const res = await fetch('https://piston-meta.mojang.com/mc/game/version_manifest_v2.json', {
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = (await res.json()) as MojangManifest;
    return { manifest: data, source: 'live' };
  } catch {
    return { manifest: FALLBACK_MANIFEST, source: 'cache' };
  }
}

export async function scanRealInstances(gameDir?: string): Promise<{
  ok: boolean;
  instances: MinecraftInstance[];
  scannedDir: string;
  error?: string;
}> {
  if (isTauriEnv()) {
    return await invoke('scan_instances', { gameDir: gameDir || null });
  }
  return {
    ok: true,
    instances: [],
    scannedDir: gameDir || '.minecraft/versions',
  };
}

export async function openGameDirectory(dirPath: string): Promise<{ ok: boolean; path: string; note?: string }> {
  if (isTauriEnv()) {
    const res = await invoke<{ ok: boolean; path?: string; error?: string }>('open_game_dir', {
      dirPath,
    });
    return { ok: res.ok, path: res.path || dirPath, note: res.error };
  }
  return {
    ok: true,
    path: dirPath,
    note: 'В веб-превью папка не открывается в Проводнике. Запустите Rust-версию (`npm run tauri:dev`).',
  };
}

export async function pingServer(host: string, port = 25565) {
  if (isTauriEnv()) {
    return await invoke<{
      online: boolean;
      latency?: number;
      playersOnline?: number;
      playersMax?: number;
      version?: string;
      motd?: string;
      error?: string;
    }>('ping_minecraft_server', { host, port });
  }
  await new Promise((r) => setTimeout(r, 320 + Math.random() * 280));
  if (host === '127.0.0.1' || host === 'localhost') {
    return { online: false, error: 'Локальный сервер не отвечает' };
  }
  return {
    online: true,
    latency: Math.round(24 + Math.random() * 38),
    playersOnline: Math.round(1400 + Math.random() * 36000),
    playersMax: 100000,
    version: '1.8 - 1.21.4',
    motd: `${host} — онлайн (веб-превью)`,
  };
}

export async function launchMinecraft(payload: {
  instance: MinecraftInstance;
  settings: LauncherSettings;
  account: PlayerAccount;
}) {
  if (isTauriEnv()) {
    return await invoke<{ launched: boolean; mode: string; pid?: number; error?: string }>(
      'launch_minecraft',
      { payload }
    );
  }
  return { launched: true, mode: 'alpha-preview' };
}

export function subscribeNativeLogs(cb: (entry: Omit<LogEntry, 'id'>) => void): () => void {
  if (!isTauriEnv()) return () => {};
  let unlisten: UnlistenFn | null = null;
  let cancelled = false;
  listen<Omit<LogEntry, 'id'>>('mc:log', (event) => {
    if (!cancelled) cb(event.payload);
  }).then((fn) => {
    if (cancelled) {
      fn();
    } else {
      unlisten = fn;
    }
  });
  return () => {
    cancelled = true;
    unlisten?.();
  };
}

export function subscribeDownloadProgress(cb: (progress: DownloadProgress) => void): () => void {
  if (!isTauriEnv()) return () => {};
  let unlisten: UnlistenFn | null = null;
  let cancelled = false;
  listen<DownloadProgress>('download:progress', (event) => {
    if (!cancelled) cb(event.payload);
  }).then((fn) => {
    if (cancelled) {
      fn();
    } else {
      unlisten = fn;
    }
  });
  return () => {
    cancelled = true;
    unlisten?.();
  };
}

export async function openExternalUrl(url: string): Promise<void> {
  if (!url.startsWith('https://')) return;
  if (isTauriEnv()) {
    await invoke('open_external_url', { url });
    return;
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}

export async function fetchFabricData(): Promise<{
  loaders: FabricLoaderVersion[];
  games: FabricGameVersion[];
  source: 'live' | 'cache';
}> {
  const fallbackLoaders: FabricLoaderVersion[] = [
    { version: '0.20.1', stable: true },
    { version: '0.16.10', stable: true },
    { version: '0.16.9', stable: true },
  ];
  const fallbackGames: FabricGameVersion[] = [
    { version: '1.21.4', stable: true },
    { version: '1.21.3', stable: true },
    { version: '1.21.1', stable: true },
    { version: '1.20.6', stable: true },
    { version: '1.20.4', stable: true },
    { version: '1.20.1', stable: true },
  ];

  try {
    if (isTauriEnv()) {
      const [loaders, games] = await Promise.all([
        invoke<FabricLoaderVersion[]>('get_fabric_loaders'),
        invoke<FabricGameVersion[]>('get_fabric_games'),
      ]);
      return { loaders: loaders.slice(0, 25), games, source: 'live' };
    }
    const [loadersRes, gamesRes] = await Promise.all([
      fetch('https://meta.fabricmc.net/v2/versions/loader', { signal: AbortSignal.timeout(8000) }),
      fetch('https://meta.fabricmc.net/v2/versions/game', { signal: AbortSignal.timeout(8000) }),
    ]);
    if (!loadersRes.ok || !gamesRes.ok) throw new Error('Fabric Meta API error');
    const loaders = (await loadersRes.json()) as FabricLoaderVersion[];
    const games = (await gamesRes.json()) as FabricGameVersion[];
    return { loaders: loaders.slice(0, 25), games, source: 'live' };
  } catch {
    return { loaders: fallbackLoaders, games: fallbackGames, source: 'cache' };
  }
}

export async function installFabricProfile(payload: {
  gameVersion: string;
  loaderVersion: string;
  gameDir: string;
}): Promise<{ ok: boolean; profileId?: string; path?: string; note?: string; error?: string }> {
  if (isTauriEnv()) {
    return await invoke('install_fabric_profile', { payload });
  }
  try {
    const url = `https://meta.fabricmc.net/v2/versions/loader/${encodeURIComponent(
      payload.gameVersion
    )}/${encodeURIComponent(payload.loaderVersion)}/profile/json`;
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`Fabric Meta HTTP ${res.status}`);
    const data = (await res.json()) as { id?: string };
    return {
      ok: true,
      profileId: data.id || `fabric-loader-${payload.loaderVersion}-${payload.gameVersion}`,
      note: 'Профиль Fabric проверен через meta.fabricmc.net (для записи JSON на диск запустите Rust-версию).',
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

export async function searchModrinth(params: {
  query: string;
  projectType: 'mod' | 'shader' | 'resourcepack';
  loader?: string;
  limit?: number;
}): Promise<{ hits: ModrinthSearchHit[]; total_hits: number }> {
  if (isTauriEnv()) {
    return await invoke('search_modrinth', { params });
  }
  const facets: string[][] = [[`project_type:${params.projectType}`]];
  if (params.loader && params.projectType === 'mod') {
    facets.push([`categories:${params.loader}`]);
  }
  const url = new URL('https://api.modrinth.com/v2/search');
  if (params.query.trim()) url.searchParams.set('query', params.query.trim());
  url.searchParams.set('facets', JSON.stringify(facets));
  url.searchParams.set('limit', String(params.limit || 18));

  const res = await fetch(url.toString(), { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`Modrinth HTTP ${res.status}`);
  return (await res.json()) as { hits: ModrinthSearchHit[]; total_hits: number };
}

export async function installModrinthProject(payload: {
  projectId: string;
  projectType: 'mod' | 'shader' | 'resourcepack';
  loader?: string;
  gameDir: string;
}): Promise<{ ok: boolean; fileName?: string; versionNumber?: string; path?: string; note?: string; error?: string }> {
  if (isTauriEnv()) {
    return await invoke('install_modrinth_project', { payload });
  }
  try {
    const verUrl = new URL(`https://api.modrinth.com/v2/project/${encodeURIComponent(payload.projectId)}/version`);
    if (payload.projectType === 'mod' && payload.loader) {
      verUrl.searchParams.set('loaders', JSON.stringify([payload.loader]));
    }
    const res = await fetch(verUrl.toString(), { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`Modrinth HTTP ${res.status}`);
    let versions = (await res.json()) as Array<{
      version_number?: string;
      files?: Array<{ filename: string; primary?: boolean }>;
    }>;
    if (!versions.length) {
      const fb = await fetch(`https://api.modrinth.com/v2/project/${encodeURIComponent(payload.projectId)}/version`, {
        signal: AbortSignal.timeout(8000),
      });
      if (fb.ok) versions = await fb.json();
    }
    const latest = versions[0];
    const file = latest?.files?.find((f) => f.primary) || latest?.files?.[0];
    return {
      ok: true,
      fileName: file?.filename,
      versionNumber: latest?.version_number || 'latest',
      note: 'Добавлено из Modrinth (скачивание файла на диск доступно в Rust-версии).',
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

const WIKI_ACCENTS = ['#0078D7', '#008A00', '#00ABA9', '#6A00FF', '#D24726', '#B91D47'];

function parseWikiNewsHtml(html: string): NewsItem[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  const entries = Array.from(doc.querySelectorAll('.mcw-news-entry'));
  const items: NewsItem[] = [];

  for (let i = 0; i < Math.min(12, entries.length); i++) {
    const entry = entries[i];
    const dateEl = entry.querySelector('.mcw-news-entry-date');
    const textEl = entry.querySelector('.mcw-news-entry-text');
    const date = (dateEl?.textContent || '').replace(/\s+/g, ' ').trim();
    const fullText = (textEl?.textContent || '').replace(/\s+/g, ' ').trim();
    if (!fullText) continue;

    const boldEl = textEl?.querySelector('b');
    const firstLink = textEl?.querySelector('a[href]');
    const rawHref = firstLink?.getAttribute('href') || '';
    const url = rawHref.startsWith('/w/')
      ? `https://ru.minecraft.wiki${rawHref}`
      : rawHref.startsWith('https://')
      ? rawHref
      : 'https://ru.minecraft.wiki/w/%D0%97%D0%B0%D0%B3%D0%BB%D0%B0%D0%B2%D0%BD%D0%B0%D1%8F_%D1%81%D1%82%D1%80%D0%B0%D0%BD%D0%B8%D1%86%D0%B0';

    const titleCandidate = (boldEl?.textContent || firstLink?.textContent || '').trim();
    const title =
      titleCandidate.length >= 4 && titleCandidate.length <= 64
        ? titleCandidate
        : fullText.length > 56
        ? `${fullText.slice(0, 54).trim()}…`
        : fullText;

    const lower = fullText.toLowerCase();
    const tag = lower.includes('снапшот') || lower.includes('snapshot')
      ? 'СНАПШОТ'
      : lower.includes('дроп') || lower.includes('выпуск') || lower.includes('релиз')
      ? 'РЕЛИЗ'
      : lower.includes('bedrock')
      ? 'BEDROCK'
      : 'WIKI НОВОСТИ';

    items.push({
      id: `wiki-news-${i}`,
      title,
      subtitle: fullText,
      tag,
      date: date || 'ru.minecraft.wiki',
      accent: WIKI_ACCENTS[i % WIKI_ACCENTS.length],
      url,
      source: 'wiki',
    });
  }

  return items;
}

export async function fetchWikiNews(): Promise<{ items: NewsItem[]; source: 'live' | 'cache' }> {
  try {
    let html = '';
    if (isTauriEnv()) {
      const res = await invoke<{ ok: boolean; html?: string; error?: string }>('get_wiki_news_html');
      if (res.ok && res.html) html = res.html;
    } else {
      const url =
        'https://ru.minecraft.wiki/api.php?action=parse&text=%7B%7B%D0%9D%D0%BE%D0%B2%D0%BE%D1%81%D1%82%D0%B8%7D%7D&prop=text&format=json&origin=*';
      const res = await fetch(url, { signal: AbortSignal.timeout(9000) });
      if (res.ok) {
        const data = (await res.json()) as { parse?: { text?: { '*'?: string } } };
        html = data?.parse?.text?.['*'] || '';
      }
    }
    if (html) {
      const parsed = parseWikiNewsHtml(html);
      if (parsed.length > 0) {
        return { items: parsed, source: 'live' };
      }
    }
  } catch {
    // Fall through to cache
  }
  return { items: [], source: 'cache' };
}

export const windowControls = {
  minimize: async () => {
    if (isTauriEnv()) await getCurrentWindow().minimize();
  },
  maximize: async () => {
    if (!isTauriEnv()) return false;
    const win = getCurrentWindow();
    await win.toggleMaximize();
    return await win.isMaximized();
  },
  isMaximized: async () => {
    if (!isTauriEnv()) return false;
    return await getCurrentWindow().isMaximized();
  },
  startDragging: async () => {
    if (isTauriEnv()) await getCurrentWindow().startDragging();
  },
  onMaximizedChange: (cb: (isMax: boolean) => void) => {
    if (!isTauriEnv()) return () => {};
    let unlisten: UnlistenFn | null = null;
    let cancelled = false;
    const win = getCurrentWindow();
    win.onResized(async () => {
      if (cancelled) return;
      const isMax = await win.isMaximized();
      cb(isMax);
    }).then((fn) => {
      if (cancelled) {
        fn();
      } else {
        unlisten = fn;
      }
    });
    return () => {
      cancelled = true;
      unlisten?.();
    };
  },
  close: async () => {
    if (isTauriEnv()) await getCurrentWindow().close();
  },
};
