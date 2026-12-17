import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Terminal,
  Trash2,
} from 'lucide-react';
import {
  installModrinthProject,
  openExternalUrl,
  searchModrinth,
} from '../services/launcherBridge';
import type {
  FabricLoaderVersion,
  LoaderType,
  LogEntry,
  MinecraftInstance,
  ModItem,
  ModrinthSearchHit,
  MojangVersion,
  NewsItem,
  ServerEntry,
} from '../types/launcher';
import { MinecraftBlockIcon } from './MinecraftArt';

function getVersionVisuals(v: MojangVersion): {
  bg: string;
  icon: MinecraftInstance['iconType'];
  typeLabel: string;
} {
  if (v.type === 'snapshot') {
    return { bg: '#5B21B6', icon: 'ender', typeLabel: 'СНАПШОТ' };
  }
  if (v.type === 'old_beta') {
    return { bg: '#9A5B00', icon: 'grass', typeLabel: 'OLD BETA' };
  }
  if (v.type === 'old_alpha') {
    return { bg: '#7C2D12', icon: 'redstone', typeLabel: 'OLD ALPHA' };
  }
  // Releases colored by Minecraft era
  if (v.id.startsWith('26.') || v.id.startsWith('25.')) {
    return { bg: '#0078D7', icon: 'diamond', typeLabel: 'РЕЛИЗ' };
  }
  if (v.id.startsWith('1.21')) {
    return { bg: '#008A00', icon: 'grass', typeLabel: 'РЕЛИЗ' };
  }
  if (v.id.startsWith('1.20')) {
    return { bg: '#008299', icon: 'diamond', typeLabel: 'РЕЛИЗ' };
  }
  if (v.id.startsWith('1.19')) {
    return { bg: '#164E63', icon: 'ender', typeLabel: 'РЕЛИЗ' };
  }
  if (v.id.startsWith('1.18') || v.id.startsWith('1.17')) {
    return { bg: '#2D89EF', icon: 'diamond', typeLabel: 'РЕЛИЗ' };
  }
  if (v.id.startsWith('1.16')) {
    return { bg: '#991B1B', icon: 'nether', typeLabel: 'РЕЛИЗ' };
  }
  if (v.id.startsWith('1.12') || v.id.startsWith('1.8') || v.id.startsWith('1.7')) {
    return { bg: '#3F6212', icon: 'creeper', typeLabel: 'КЛАССИКА' };
  }
  return { bg: '#047857', icon: 'grass', typeLabel: 'РЕЛИЗ' };
}

/* ---------- 1. All Versions (Beautiful Windows 8 Version Tiles) ---------- */
export const VersionsSubview: React.FC<{
  versions: MojangVersion[];
  fabricGameSet: Set<string>;
  latestFabricLoader: string;
  source: 'live' | 'cache';
  loading: boolean;
  onRefresh: () => void;
  onCreateFromVersion: (versionId: string, loader?: LoaderType) => void;
}> = ({
  versions,
  fabricGameSet,
  latestFabricLoader,
  source,
  loading,
  onRefresh,
  onCreateFromVersion,
}) => {
  const [filter, setFilter] = useState<'all' | 'release' | 'snapshot' | 'old' | 'fabric'>('release');
  const [search, setSearch] = useState('');
  const [visibleLimit, setVisibleLimit] = useState(60);

  const allMatched = useMemo(() => {
    const q = search.trim().toLowerCase();
    return versions.filter((v) => {
      if (filter === 'release' && v.type !== 'release') return false;
      if (filter === 'snapshot' && v.type !== 'snapshot') return false;
      if (filter === 'old' && v.type !== 'old_beta' && v.type !== 'old_alpha') return false;
      if (filter === 'fabric' && !fabricGameSet.has(v.id)) return false;
      if (q && !v.id.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [versions, filter, search, fabricGameSet]);

  const filtered = useMemo(() => allMatched.slice(0, visibleLimit), [allMatched, visibleLimit]);

  useEffect(() => {
    setVisibleLimit(60);
  }, [filter, search]);

  return (
    <section className="metro-subview" aria-label="Все версии Minecraft">
      <div className="metro-toolbar">
        <button
          type="button"
          className={`metro-pill-tab ${filter === 'release' ? 'active' : ''}`}
          onClick={() => setFilter('release')}
        >
          Релизы
        </button>
        <button
          type="button"
          className={`metro-pill-tab ${filter === 'fabric' ? 'active' : ''}`}
          onClick={() => setFilter('fabric')}
        >
          Fabric ({latestFabricLoader})
        </button>
        <button
          type="button"
          className={`metro-pill-tab ${filter === 'snapshot' ? 'active' : ''}`}
          onClick={() => setFilter('snapshot')}
        >
          Снапшоты
        </button>
        <button
          type="button"
          className={`metro-pill-tab ${filter === 'old' ? 'active' : ''}`}
          onClick={() => setFilter('old')}
        >
          Beta / Alpha
        </button>
        <button
          type="button"
          className={`metro-pill-tab ${filter === 'all' ? 'active' : ''}`}
          onClick={() => setFilter('all')}
        >
          Все ({versions.length})
        </button>

        <div style={{ display: 'flex', alignItems: 'center', marginLeft: 'auto', gap: 10 }}>
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
            <Search
              size={15}
              aria-hidden="true"
              style={{ position: 'absolute', left: 10, color: '#333', pointerEvents: 'none' }}
            />
            <input
              type="search"
              className="metro-input"
              placeholder="Фильтр версий…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ width: 210, paddingLeft: 32 }}
            />
          </div>
          <button type="button" className="metro-btn" onClick={onRefresh} disabled={loading}>
            <RefreshCw size={15} />
            {loading ? 'Загрузка…' : source === 'live' ? 'Mojang API: Онлайн' : 'Обновить'}
          </button>
        </div>
      </div>

      <div className="metro-scroll-area">
        <div className="version-tiles-grid">
          {filtered.map((v) => {
            const visuals = getVersionVisuals(v);
            const supportsFabric = fabricGameSet.has(v.id);
            const dateText = v.releaseTime
              ? new Date(v.releaseTime).toLocaleDateString('ru-RU', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })
              : '';
            return (
              <article
                key={v.id}
                className="version-metro-tile"
                style={{ '--ver-bg': visuals.bg } as React.CSSProperties}
              >
                <div className="version-tile-watermark">
                  <MinecraftBlockIcon type={visuals.icon} size={84} />
                </div>

                <div>
                  <div className="version-tile-top">
                    <span className="version-type-pill">{visuals.typeLabel}</span>
                    {supportsFabric && <span className="version-fabric-pill">FABRIC</span>}
                  </div>
                  <div className="version-tile-id">{v.id}</div>
                  <div className="version-tile-date">{dateText}</div>
                </div>

                <div className="version-tile-actions">
                  <button
                    type="button"
                    className="version-tile-btn"
                    onClick={() => onCreateFromVersion(v.id, 'vanilla')}
                  >
                    <Plus size={13} />
                    Ванилла
                  </button>
                  {supportsFabric && (
                    <button
                      type="button"
                      className="version-tile-btn fabric"
                      onClick={() => onCreateFromVersion(v.id, 'fabric')}
                    >
                      <Sparkles size={13} />
                      + Fabric
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
        {allMatched.length > filtered.length && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 12, paddingBottom: 12 }}>
            <span style={{ fontSize: 12, opacity: 0.78 }}>
              Показано {filtered.length} из {allMatched.length} версий
            </span>
            <button
              type="button"
              className="metro-btn"
              onClick={() => setVisibleLimit((n) => n + 60)}
            >
              Показать ещё
            </button>
          </div>
        )}
      </div>
    </section>
  );
};

/* ---------- 2. Servers Hub ---------- */
export const ServersSubview: React.FC<{
  servers: ServerEntry[];
  pinging: boolean;
  onPingAll: () => void;
  onOpenAddModal: () => void;
  onCopyAddress: (host: string) => void;
  onDeleteServer: (id: string) => void;
}> = ({ servers, pinging, onPingAll, onOpenAddModal, onCopyAddress, onDeleteServer }) => (
  <section className="metro-subview" aria-label="Серверы Minecraft">
    <div className="metro-toolbar">
      <button type="button" className="metro-btn primary" onClick={onOpenAddModal}>
        <Plus size={16} />
        Добавить сервер
      </button>
      <button type="button" className="metro-btn" onClick={onPingAll} disabled={pinging}>
        <RefreshCw size={15} />
        {pinging ? 'Опрос серверов…' : 'Обновить статус'}
      </button>
    </div>

    <div className="metro-scroll-area">
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 12 }}>
        {servers.map((srv) => (
          <div
            key={srv.id}
            style={{
              background: 'rgba(0,0,0,0.32)',
              borderTop: `4px solid ${srv.online ? '#00A300' : '#A20025'}`,
              padding: 18,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div style={{ fontSize: 20, fontWeight: 300 }}>{srv.name}</div>
                <div style={{ fontSize: 12, opacity: 0.72 }}>
                  {srv.host}:{srv.port}
                </div>
              </div>
              <span
                style={{
                  background: srv.online ? '#008A00' : '#A20025',
                  padding: '3px 8px',
                  fontSize: 11,
                  fontWeight: 600,
                }}
              >
                {srv.online ? `${srv.latency} мс` : 'ОФФЛАЙН'}
              </span>
            </div>

            <div style={{ fontSize: 13, opacity: 0.85, minHeight: 34 }}>{srv.motd}</div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
              <div style={{ fontSize: 12, opacity: 0.78 }}>
                Игроки: <strong>{srv.playersOnline.toLocaleString('ru-RU')}</strong> /{' '}
                {srv.playersMax.toLocaleString('ru-RU')}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="metro-btn"
                  style={{ padding: '4px 10px', fontSize: 12 }}
                  onClick={() => onCopyAddress(srv.host)}
                >
                  <Copy size={13} />
                  IP
                </button>
                <button
                  type="button"
                  className="metro-btn danger"
                  style={{ padding: '4px 8px' }}
                  aria-label={`Удалить сервер ${srv.name}`}
                  onClick={() => onDeleteServer(srv.id)}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  </section>
);

/* ---------- 3. Mods, Shaders & Modrinth Catalog ---------- */
function formatDownloads(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}K`;
  return String(n);
}

export const ModsSubview: React.FC<{
  mods: ModItem[];
  gameDir: string;
  onToggleMod: (id: string) => void;
  onDeleteMod: (id: string) => void;
  onModInstalled: (mod: ModItem, note?: string) => void;
}> = ({ mods, gameDir, onToggleMod, onDeleteMod, onModInstalled }) => {
  const [tab, setTab] = useState<'modrinth' | 'installed'>('modrinth');
  const [cat, setCat] = useState<'Все' | ModItem['category']>('Все');

  // Modrinth state
  const [mrQuery, setMrQuery] = useState('');
  const [mrType, setMrType] = useState<'mod' | 'shader' | 'resourcepack'>('mod');
  const [mrLoader, setMrLoader] = useState<'fabric' | 'forge' | 'neoforge'>('fabric');
  const [mrHits, setMrHits] = useState<ModrinthSearchHit[]>([]);
  const [mrTotal, setMrTotal] = useState(0);
  const [mrLoading, setMrLoading] = useState(false);
  const [mrError, setMrError] = useState('');
  const [installingId, setInstallingId] = useState<string | null>(null);

  const runModrinthSearch = useCallback(
    async (queryText: string, type: 'mod' | 'shader' | 'resourcepack', loader: string) => {
      setMrLoading(true);
      setMrError('');
      try {
        const res = await searchModrinth({
          query: queryText,
          projectType: type,
          loader: type === 'mod' ? loader : undefined,
          limit: 18,
        });
        setMrHits(res.hits || []);
        setMrTotal(res.total_hits || 0);
      } catch (err) {
        setMrError(err instanceof Error ? err.message : 'Не удалось подключиться к Modrinth');
      } finally {
        setMrLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (tab === 'modrinth') {
      runModrinthSearch(mrQuery, mrType, mrLoader);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, mrType, mrLoader]);

  const handleInstallHit = async (hit: ModrinthSearchHit) => {
    setInstallingId(hit.project_id);
    const res = await installModrinthProject({
      projectId: hit.project_id,
      projectType: mrType,
      loader: mrType === 'mod' ? mrLoader : undefined,
      gameDir,
    });
    setInstallingId(null);

    if (!res.ok) {
      setMrError(res.error || 'Ошибка установки с Modrinth');
      return;
    }

    const category: ModItem['category'] =
      mrType === 'shader'
        ? 'Шейдеры'
        : hit.categories.includes('optimization')
        ? 'Оптимизация'
        : hit.categories.includes('utility')
        ? 'Утилиты'
        : 'Контент';

    const installed: ModItem = {
      id: `mr-${hit.project_id}`,
      modrinthId: hit.project_id,
      name: hit.title,
      author: hit.author,
      version: res.versionNumber || hit.latest_version || 'latest',
      loader: mrType === 'mod' ? mrLoader : 'fabric',
      enabled: true,
      category,
      description: hit.description,
      iconUrl: hit.icon_url || undefined,
      projectUrl: `https://modrinth.com/${mrType}/${hit.slug}`,
    };
    onModInstalled(
      installed,
      res.path ? `Скачано в ${res.path}` : res.note || `${hit.title} установлен из Modrinth.`
    );
  };

  const categories: Array<'Все' | ModItem['category']> = ['Все', 'Оптимизация', 'Контент', 'Шейдеры', 'Утилиты'];
  const visibleInstalled = cat === 'Все' ? mods : mods.filter((m) => m.category === cat);

  return (
    <section className="metro-subview" aria-label="Моды, шейдеры и Modrinth">
      <div className="metro-toolbar">
        <button
          type="button"
          className={`metro-pill-tab ${tab === 'modrinth' ? 'active' : ''}`}
          style={tab === 'modrinth' ? { background: '#1BD96A', color: '#0A1A10' } : undefined}
          onClick={() => setTab('modrinth')}
        >
          Каталог Modrinth
        </button>
        <button
          type="button"
          className={`metro-pill-tab ${tab === 'installed' ? 'active' : ''}`}
          onClick={() => setTab('installed')}
        >
          Установленные ({mods.length})
        </button>

        {tab === 'modrinth' ? (
          <>
            <div style={{ display: 'flex', gap: 6, marginLeft: 8 }}>
              <button
                type="button"
                className={`metro-pill-tab ${mrType === 'mod' ? 'active' : ''}`}
                onClick={() => setMrType('mod')}
              >
                Моды
              </button>
              <button
                type="button"
                className={`metro-pill-tab ${mrType === 'shader' ? 'active' : ''}`}
                onClick={() => setMrType('shader')}
              >
                Шейдеры
              </button>
              <button
                type="button"
                className={`metro-pill-tab ${mrType === 'resourcepack' ? 'active' : ''}`}
                onClick={() => setMrType('resourcepack')}
              >
                Ресурспаки
              </button>
            </div>

            {mrType === 'mod' && (
              <select
                aria-label="Загрузчик Modrinth"
                className="metro-select"
                style={{ width: 126, padding: '6px 10px' }}
                value={mrLoader}
                onChange={(e) => setMrLoader(e.target.value as 'fabric' | 'forge' | 'neoforge')}
              >
                <option value="fabric">Fabric</option>
                <option value="forge">Forge</option>
                <option value="neoforge">NeoForge</option>
              </select>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                runModrinthSearch(mrQuery, mrType, mrLoader);
              }}
              style={{ display: 'flex', alignItems: 'center', marginLeft: 'auto', gap: 8 }}
            >
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <Search
                  size={15}
                  aria-hidden="true"
                  style={{ position: 'absolute', left: 10, color: '#333', pointerEvents: 'none' }}
                />
                <input
                  type="search"
                  className="metro-input"
                  placeholder="Поиск на Modrinth…"
                  value={mrQuery}
                  onChange={(e) => setMrQuery(e.target.value)}
                  style={{ width: 220, paddingLeft: 32 }}
                />
              </div>
              <button type="submit" className="metro-btn primary" disabled={mrLoading}>
                {mrLoading ? 'Поиск…' : 'Найти'}
              </button>
            </form>
          </>
        ) : (
          <div style={{ display: 'flex', gap: 6, marginLeft: 'auto' }}>
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                className={`metro-pill-tab ${cat === c ? 'active' : ''}`}
                onClick={() => setCat(c)}
              >
                {c}
              </button>
            ))}
          </div>
        )}
      </div>

      {tab === 'modrinth' && (
        <div className="metro-scroll-area">
          {mrError && (
            <div style={{ background: '#A20025', padding: '10px 14px', marginBottom: 12, fontSize: 13 }}>
              {mrError}
            </div>
          )}
          <div style={{ fontSize: 12, opacity: 0.72, marginBottom: 10 }}>
            Modrinth API v2 · Найдено проектов: {mrTotal.toLocaleString('ru-RU')}
          </div>
          <div className="modrinth-grid">
            {mrHits.map((hit) => {
              const isInstalled = mods.some(
                (m) => m.modrinthId === hit.project_id || m.name.toLowerCase() === hit.title.toLowerCase()
              );
              const isBusy = installingId === hit.project_id;
              return (
                <article key={hit.project_id} className="modrinth-card">
                  <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                    {hit.icon_url ? (
                      <img src={hit.icon_url} alt="" className="modrinth-icon" loading="lazy" />
                    ) : (
                      <div className="modrinth-icon" />
                    )}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 17, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {hit.title}
                      </div>
                      <div style={{ fontSize: 12, opacity: 0.72 }}>
                        by {hit.author} · {formatDownloads(hit.downloads)} скач.
                      </div>
                    </div>
                  </div>

                  <div
                    style={{
                      fontSize: 12.5,
                      opacity: 0.86,
                      lineHeight: 1.38,
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {hit.description}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                    <button
                      type="button"
                      className="metro-btn"
                      style={{ padding: '4px 9px', fontSize: 11, borderColor: 'rgba(255,255,255,0.4)' }}
                      onClick={() => openExternalUrl(`https://modrinth.com/${mrType}/${hit.slug}`)}
                    >
                      <ExternalLink size={12} />
                      Modrinth
                    </button>

                    <button
                      type="button"
                      className={`metro-btn ${isInstalled ? '' : 'primary'}`}
                      style={{
                        padding: '5px 12px',
                        fontSize: 12,
                        background: isInstalled ? 'rgba(27,217,106,0.22)' : '#1BD96A',
                        borderColor: '#1BD96A',
                        color: isInstalled ? '#86EFAC' : '#0A1A10',
                      }}
                      disabled={isBusy}
                      onClick={() => handleInstallHit(hit)}
                    >
                      {isBusy ? (
                        'Загрузка…'
                      ) : isInstalled ? (
                        <>
                          <Check size={14} />
                          Установлен
                        </>
                      ) : (
                        <>
                          <Download size={14} />
                          Установить
                        </>
                      )}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'installed' && (
        <div className="metro-scroll-area">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: 12 }}>
            {visibleInstalled.map((m) => (
              <div
                key={m.id}
                style={{
                  background: 'rgba(0,0,0,0.32)',
                  borderLeft: `5px solid ${m.enabled ? '#00ABA9' : 'rgba(255,255,255,0.2)'}`,
                  padding: 16,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                  <div style={{ display: 'flex', gap: 10, minWidth: 0 }}>
                    {m.iconUrl && (
                      <img src={m.iconUrl} alt="" style={{ width: 38, height: 38, objectFit: 'cover', flexShrink: 0 }} />
                    )}
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 17, fontWeight: 400 }}>{m.name}</div>
                      <div style={{ fontSize: 12, opacity: 0.72 }}>
                        {m.author} · v{m.version} · {m.loader.toUpperCase()}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={m.enabled}
                    aria-label={`Переключить мод ${m.name}`}
                    className="metro-switch"
                    onClick={() => onToggleMod(m.id)}
                  >
                    <span className="metro-switch-fill" />
                    <span className="metro-switch-thumb" />
                  </button>
                </div>
                <div style={{ fontSize: 13, opacity: 0.84, lineHeight: 1.4 }}>{m.description}</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.06em', opacity: 0.6 }}>
                    {m.category}
                  </span>
                  <button
                    type="button"
                    className="metro-btn danger"
                    style={{ padding: '3px 8px', fontSize: 11 }}
                    aria-label={`Удалить мод ${m.name}`}
                    onClick={() => onDeleteMod(m.id)}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};

/* ---------- 4. ru.minecraft.wiki Live News Hub ---------- */
export const NewsSubview: React.FC<{
  news: NewsItem[];
  source: 'live' | 'cache';
  loading: boolean;
  onRefresh: () => void;
}> = ({ news, source, loading, onRefresh }) => (
  <section className="metro-subview" aria-label="Новости Minecraft с ru.minecraft.wiki">
    <div className="metro-toolbar">
      <button type="button" className="metro-btn primary" onClick={onRefresh} disabled={loading}>
        <RefreshCw size={15} />
        {loading ? 'Загрузка с ru.minecraft.wiki…' : 'Обновить новости'}
      </button>
      <button
        type="button"
        className="metro-btn"
        onClick={() => openExternalUrl('https://ru.minecraft.wiki/')}
      >
        <ExternalLink size={15} />
        Открыть ru.minecraft.wiki
      </button>
      <span style={{ marginLeft: 'auto', fontSize: 12, opacity: 0.78 }}>
        Источник: {source === 'live' ? 'ru.minecraft.wiki (Онлайн)' : 'Локальный кэш'}
      </span>
    </div>

    <div className="metro-scroll-area">
      <div className="wiki-news-grid">
        {news.map((item) => (
          <article
            key={item.id}
            className="wiki-news-card"
            style={{ '--news-accent': item.accent } as React.CSSProperties}
          >
            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: 11,
                  letterSpacing: '0.06em',
                  opacity: 0.78,
                  marginBottom: 8,
                }}
              >
                <span style={{ fontWeight: 700 }}>{item.tag}</span>
                <span>{item.date}</span>
              </div>
              <h3 style={{ margin: '0 0 8px 0', fontSize: 20, fontWeight: 300, lineHeight: 1.2 }}>
                {item.title}
              </h3>
              <p style={{ margin: 0, fontSize: 13.5, opacity: 0.88, lineHeight: 1.48 }}>
                {item.subtitle}
              </p>
            </div>
            {item.url && (
              <div>
                <button
                  type="button"
                  className="metro-btn"
                  style={{ padding: '5px 12px', fontSize: 12 }}
                  onClick={() => openExternalUrl(item.url!)}
                >
                  <ExternalLink size={13} />
                  Читать на Wiki
                </button>
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  </section>
);

/* ---------- 5. Console & Logs ---------- */
export const ConsoleSubview: React.FC<{
  logs: LogEntry[];
  onClear: () => void;
  onCopy: () => void;
}> = ({ logs, onClear, onCopy }) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [logs.length]);

  return (
    <section className="metro-subview" aria-label="Консоль логов">
      <div className="metro-toolbar">
        <button type="button" className="metro-btn" onClick={onCopy}>
          <Copy size={15} />
          Копировать лог
        </button>
        <button type="button" className="metro-btn danger" onClick={onClear}>
          <Trash2 size={15} />
          Очистить
        </button>
      </div>

      <div
        ref={scrollRef}
        className="metro-scroll-area"
        style={{
          background: 'rgba(0, 0, 0, 0.55)',
          border: '1px solid rgba(255,255,255,0.16)',
          padding: 16,
          fontFamily: 'Consolas, "Cascadia Mono", monospace',
          fontSize: 13,
          lineHeight: 1.55,
        }}
      >
        {logs.length === 0 ? (
          <div style={{ opacity: 0.6, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Terminal size={16} />
            Консоль пуста. Запустите сборку, чтобы увидеть вывод.
          </div>
        ) : (
          logs.map((l) => {
            const color =
              l.level === 'error'
                ? '#FF6B6B'
                : l.level === 'warn'
                ? '#FACC15'
                : l.level === 'success'
                ? '#4ADE80'
                : '#E2E8F0';
            return (
              <div key={l.id} style={{ color, marginBottom: 4, userSelect: 'text' }}>
                <span style={{ opacity: 0.55 }}>[{l.timestamp}]</span>{' '}
                <span style={{ fontWeight: 600 }}>[{l.level.toUpperCase()}]</span> {l.message}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
};

// Re-export type reference to keep FabricLoaderVersion easy to consume
export type { FabricLoaderVersion };
