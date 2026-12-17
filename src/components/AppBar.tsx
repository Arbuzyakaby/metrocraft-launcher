import React from 'react';
import {
  EyeOff,
  Maximize2,
  Play,
  Repeat,
  RotateCw,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { LiveAnimation, TileSize } from '../types/launcher';

export interface SelectedTileTarget {
  id: string;
  kind: 'instance' | 'system';
  name: string;
  subtitle: string;
  size: TileSize;
  liveEnabled: boolean;
  animation: LiveAnimation;
}

interface AppBarProps {
  selectedTile: SelectedTileTarget | null;
  onLaunchOrOpen: () => void;
  onFlipNow: () => void;
  onCycleSize: () => void;
  onCycleAnimation: () => void;
  onToggleLive: () => void;
  onEdit: () => void;
  onRemoveOrHide: () => void;
  onClear: () => void;
}

const SIZE_LABELS: Record<TileSize, string> = {
  medium: '1×1',
  wide: '2×1',
  tall: '1×2',
  large: '2×2',
};

const ANIM_LABELS: Record<LiveAnimation, string> = {
  'flip-y': '3D-Y',
  flip: '3D-X',
  slide: 'Слайд',
  peek: 'Шторка',
  none: 'Выкл',
};

export const AppBar: React.FC<AppBarProps> = ({
  selectedTile,
  onLaunchOrOpen,
  onFlipNow,
  onCycleSize,
  onCycleAnimation,
  onToggleLive,
  onEdit,
  onRemoveOrHide,
  onClear,
}) => {
  const isOpen = Boolean(selectedTile);

  return (
    <div
      className={`metro-appbar ${isOpen ? 'is-open' : ''}`}
      aria-hidden={!isOpen}
      role="region"
      aria-label="Панель действий плитки"
    >
      {selectedTile && (
        <>
          <div className="metro-appbar-group">
            {selectedTile.kind === 'instance' && (
              <button type="button" className="metro-appbar-btn" onClick={onLaunchOrOpen}>
                <span className="metro-appbar-circle">
                  <Play size={18} />
                </span>
                <span className="metro-appbar-label">Запустить</span>
              </button>
            )}

            <button type="button" className="metro-appbar-btn" onClick={onFlipNow}>
              <span className="metro-appbar-circle">
                <RotateCw size={18} />
              </span>
              <span className="metro-appbar-label">Перевернуть</span>
            </button>

            <button type="button" className="metro-appbar-btn" onClick={onCycleSize}>
              <span className="metro-appbar-circle">
                <Maximize2 size={18} />
              </span>
              <span className="metro-appbar-label">Размер ({SIZE_LABELS[selectedTile.size]})</span>
            </button>

            <button type="button" className="metro-appbar-btn" onClick={onCycleAnimation}>
              <span className="metro-appbar-circle">
                <Repeat size={18} />
              </span>
              <span className="metro-appbar-label">
                Анимация ({ANIM_LABELS[selectedTile.animation]})
              </span>
            </button>

            <button type="button" className="metro-appbar-btn" onClick={onToggleLive}>
              <span className="metro-appbar-circle">
                <Sparkles size={18} />
              </span>
              <span className="metro-appbar-label">
                {selectedTile.liveEnabled ? 'Выкл. живую' : 'Вкл. живую'}
              </span>
            </button>

            <button type="button" className="metro-appbar-btn" onClick={onEdit}>
              <span className="metro-appbar-circle">
                <SlidersHorizontal size={18} />
              </span>
              <span className="metro-appbar-label">Настроить</span>
            </button>

            <button type="button" className="metro-appbar-btn" onClick={onRemoveOrHide}>
              <span className="metro-appbar-circle">
                {selectedTile.kind === 'instance' ? <Trash2 size={18} /> : <EyeOff size={18} />}
              </span>
              <span className="metro-appbar-label">
                {selectedTile.kind === 'instance' ? 'Удалить' : 'Скрыть'}
              </span>
            </button>
          </div>

          <div className="metro-appbar-group">
            <div style={{ textAlign: 'right', marginRight: 8, maxWidth: 220, minWidth: 0 }}>
              <div
                style={{
                  fontSize: 15,
                  fontWeight: 600,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {selectedTile.name}
              </div>
              <div style={{ fontSize: 12, opacity: 0.72 }}>{selectedTile.subtitle}</div>
            </div>
            <button type="button" className="metro-appbar-btn" onClick={onClear}>
              <span className="metro-appbar-circle">
                <X size={18} />
              </span>
              <span className="metro-appbar-label">Снять</span>
            </button>
          </div>
        </>
      )}
    </div>
  );
};
