import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FolderOpen,
  FolderSearch,
  Layers,
  Palette,
  Play,
  RotateCw,
  Search,
  Server,
  SlidersHorizontal,
  Sparkles,
  Terminal,
  Blocks,
} from 'lucide-react';
import { METRO_THEMES } from '../data/themes';
import type { MinecraftInstance } from '../types/launcher';

export interface CommandItem {
  id: string;
  group: 'Сборки' | 'Навигация' | 'Темы' | 'Действия';
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  shortcut?: string;
  run: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  instances: MinecraftInstance[];
  activeThemeId: string;
  onLaunchInstance: (inst: MinecraftInstance) => void;
  onSelectTheme: (themeId: string) => void;
  onNavigate: (view: 'start' | 'versions' | 'servers' | 'mods' | 'news' | 'console' | 'settings') => void;
  onScanInstances: () => void;
  onFlipAllTiles: () => void;
  onOpenGameDir: () => void;
  onCreateInstance: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onClose,
  instances,
  activeThemeId,
  onLaunchInstance,
  onSelectTheme,
  onNavigate,
  onScanInstances,
  onFlipAllTiles,
  onOpenGameDir,
  onCreateInstance,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const items = useMemo<CommandItem[]>(() => {
    const list: CommandItem[] = [];

    for (const inst of instances) {
      list.push({
        id: `launch-${inst.id}`,
        group: 'Сборки',
        title: `Запустить ${inst.name}`,
        subtitle: `Minecraft ${inst.version} · ${inst.loader.toUpperCase()}`,
        icon: <Play size={16} />,
        run: () => onLaunchInstance(inst),
      });
    }

    list.push(
      {
        id: 'act-create',
        group: 'Действия',
        title: 'Создать новую сборку',
        subtitle: 'Добавить профиль Vanilla / Fabric / Forge / NeoForge',
        icon: <Sparkles size={16} />,
        run: onCreateInstance,
      },
      {
        id: 'act-scan',
        group: 'Действия',
        title: 'Сканировать .minecraft/versions',
        subtitle: 'Найти установленные клиенты Minecraft на диске',
        icon: <FolderSearch size={16} />,
        run: onScanInstances,
      },
      {
        id: 'act-flip',
        group: 'Действия',
        title: 'Перевернуть все живые плитки',
        subtitle: 'Запустить синхронный 3D-переворот на экране Пуск',
        icon: <RotateCw size={16} />,
        shortcut: 'Ctrl+F',
        run: onFlipAllTiles,
      },
      {
        id: 'act-folder',
        group: 'Действия',
        title: 'Открыть папку .minecraft',
        subtitle: 'Открыть директорию игры в проводнике ОС',
        icon: <FolderOpen size={16} />,
        run: onOpenGameDir,
      },
      {
        id: 'nav-start',
        group: 'Навигация',
        title: 'Экран «Пуск»',
        subtitle: 'Живые плитки, быстрый запуск и телеметрия',
        icon: <Layers size={16} />,
        run: () => onNavigate('start'),
      },
      {
        id: 'nav-mods',
        group: 'Навигация',
        title: 'Каталог Modrinth',
        subtitle: 'Моды, шейдеры и ресурспаки в 1 клик',
        icon: <Blocks size={16} />,
        run: () => onNavigate('mods'),
      },
      {
        id: 'nav-servers',
        group: 'Навигация',
        title: 'Серверы Minecraft',
        subtitle: 'Нативный Rust SLP-пинг и онлайн игроков',
        icon: <Server size={16} />,
        run: () => onNavigate('servers'),
      },
      {
        id: 'nav-console',
        group: 'Навигация',
        title: 'Консоль JVM и логи Rust',
        subtitle: 'Просмотр вывода процесса и отладка',
        icon: <Terminal size={16} />,
        shortcut: 'Ctrl+`',
        run: () => onNavigate('console'),
      },
      {
        id: 'nav-settings',
        group: 'Навигация',
        title: 'Центр настроек (9 разделов)',
        subtitle: '16 тем, 2K/HiDPI, Java, производительность и горячие клавиши',
        icon: <SlidersHorizontal size={16} />,
        run: () => onNavigate('settings'),
      }
    );

    for (const theme of METRO_THEMES) {
      list.push({
        id: `theme-${theme.id}`,
        group: 'Темы',
        title: `Тема: ${theme.name}`,
        subtitle: theme.id === activeThemeId ? `Активна · ${theme.subtitle}` : theme.subtitle,
        icon: <Palette size={16} style={{ color: theme.accent }} />,
        run: () => onSelectTheme(theme.id),
      });
    }

    return list;
  }, [
    instances,
    activeThemeId,
    onLaunchInstance,
    onSelectTheme,
    onNavigate,
    onScanInstances,
    onFlipAllTiles,
    onOpenGameDir,
    onCreateInstance,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 14);
    return items
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.group.toLowerCase().includes(q)
      )
      .slice(0, 18);
  }, [items, query]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (filtered.length ? (prev + 1) % filtered.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (filtered.length ? (prev - 1 + filtered.length) % filtered.length : 0));
    } else if (e.key === 'Enter' && filtered[selectedIndex]) {
      e.preventDefault();
      filtered[selectedIndex].run();
      onClose();
    }
  };

  return (
    <div
      className="cmd-palette-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Палитра команд MetroCraft"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="cmd-palette-modal" onKeyDown={handleKeyDown}>
        <div className="cmd-palette-input-row">
          <Search size={18} style={{ opacity: 0.72 }} />
          <input
            ref={inputRef}
            className="cmd-palette-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Поиск сборок, тем, разделов или действий..."
          />
          <span className="metro-kbd">ESC</span>
        </div>

        <div className="cmd-palette-list metro-scroll-area">
          {filtered.length === 0 ? (
            <div style={{ padding: '24px 16px', textAlign: 'center', opacity: 0.65, fontSize: 13 }}>
              Ничего не найдено по запросу «{query}»
            </div>
          ) : (
            filtered.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                className={`cmd-palette-item ${idx === selectedIndex ? 'is-selected' : ''}`}
                onMouseEnter={() => setSelectedIndex(idx)}
                onClick={() => {
                  item.run();
                  onClose();
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                  <span style={{ opacity: 0.9, flexShrink: 0 }}>{item.icon}</span>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 13.5, fontWeight: 600 }}>{item.title}</div>
                    <div
                      style={{
                        fontSize: 11.5,
                        opacity: 0.68,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {item.subtitle}
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                  <span style={{ fontSize: 10.5, opacity: 0.55, textTransform: 'uppercase' }}>
                    {item.group}
                  </span>
                  {item.shortcut && <span className="metro-kbd">{item.shortcut}</span>}
                </div>
              </button>
            ))
          )}
        </div>

        <div className="cmd-palette-footer">
          <span>↑↓ навигация · Enter выполнить</span>
          <span>MetroCraft 2.1 · Rust Engine</span>
        </div>
      </div>
    </div>
  );
};
