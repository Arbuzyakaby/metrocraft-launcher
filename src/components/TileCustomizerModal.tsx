import React, { useEffect, useState } from 'react';
import { EyeOff, RotateCcw } from 'lucide-react';
import { METRO_TILE_COLORS } from '../data/themes';
import type {
  LiveAnimation,
  TileCustomConfig,
  TileSize,
  TileVisualStyle,
} from '../types/launcher';
import { MetroDialog } from './MetroDialog';

interface TileCustomizerModalProps {
  open: boolean;
  tileId: string | null;
  defaultConfig: Required<
    Pick<TileCustomConfig, 'label' | 'color' | 'size' | 'animation' | 'liveEnabled' | 'style' | 'backNote'>
  > | null;
  currentOverride?: TileCustomConfig;
  onSave: (tileId: string, config: TileCustomConfig) => void;
  onReset: (tileId: string) => void;
  onClose: () => void;
}

export const TileCustomizerModal: React.FC<TileCustomizerModalProps> = ({
  open,
  tileId,
  defaultConfig,
  currentOverride,
  onSave,
  onReset,
  onClose,
}) => {
  const [label, setLabel] = useState('');
  const [color, setColor] = useState('#0078D7');
  const [size, setSize] = useState<TileSize>('medium');
  const [animation, setAnimation] = useState<LiveAnimation>('flip-y');
  const [liveEnabled, setLiveEnabled] = useState(true);
  const [style, setStyle] = useState<TileVisualStyle>('solid');
  const [backNote, setBackNote] = useState('');
  const [intervalMs, setIntervalMs] = useState(5600);
  const [opacity, setOpacity] = useState(1);
  const [showBadge, setShowBadge] = useState(true);

  useEffect(() => {
    if (!open || !defaultConfig) return;
    setLabel(currentOverride?.label ?? defaultConfig.label);
    setColor(currentOverride?.color ?? defaultConfig.color);
    setSize(currentOverride?.size ?? defaultConfig.size);
    setAnimation(currentOverride?.animation ?? defaultConfig.animation);
    setLiveEnabled(currentOverride?.liveEnabled ?? defaultConfig.liveEnabled);
    setStyle(currentOverride?.style ?? defaultConfig.style);
    setBackNote(currentOverride?.backNote ?? defaultConfig.backNote);
    setIntervalMs(currentOverride?.intervalMs ?? 5600);
    setOpacity(currentOverride?.opacity ?? 1);
    setShowBadge(currentOverride?.showBadge ?? true);
  }, [open, defaultConfig, currentOverride]);

  if (!tileId || !defaultConfig) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(tileId, {
      label: label.trim() || defaultConfig.label,
      color,
      size,
      animation,
      liveEnabled,
      style,
      backNote: backNote.trim(),
      intervalMs,
      opacity,
      showBadge,
      hidden: false,
    });
    onClose();
  };

  return (
    <MetroDialog open={open} title={`Настройка плитки: ${defaultConfig.label}`} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <div className="metro-dialog-body">
          <div className="metro-field">
            <label htmlFor="tile-custom-label">Название плитки</label>
            <input
              id="tile-custom-label"
              className="metro-input"
              maxLength={32}
              value={label}
              onChange={(e) => setLabel(e.target.value)}
            />
          </div>

          <div className="metro-field">
            <label htmlFor="tile-custom-backnote">Текст обратной стороны (при перевороте)</label>
            <input
              id="tile-custom-backnote"
              className="metro-input"
              maxLength={80}
              placeholder="Отображается на обороте живой плитки…"
              value={backNote}
              onChange={(e) => setBackNote(e.target.value)}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 12 }}>
            <div className="metro-field">
              <label htmlFor="tile-custom-size">Размер</label>
              <select
                id="tile-custom-size"
                className="metro-select"
                value={size}
                onChange={(e) => setSize(e.target.value as TileSize)}
              >
                <option value="medium">Средняя (1×1)</option>
                <option value="wide">Широкая (2×1)</option>
                <option value="tall">Высокая (1×2)</option>
                <option value="large">Большая (2×2)</option>
              </select>
            </div>

            <div className="metro-field">
              <label htmlFor="tile-custom-anim">Анимация</label>
              <select
                id="tile-custom-anim"
                className="metro-select"
                value={animation}
                onChange={(e) => setAnimation(e.target.value as LiveAnimation)}
              >
                <option value="flip-y">3D Переворот (Горизонт. Y)</option>
                <option value="flip">3D Переворот (Вертик. X)</option>
                <option value="slide">Слайд вверх</option>
                <option value="peek">Шторка (Peek)</option>
                <option value="none">Статичная</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 12 }}>
            <div className="metro-field">
              <label htmlFor="tile-custom-style">Стиль поверхности</label>
              <select
                id="tile-custom-style"
                className="metro-select"
                value={style}
                onChange={(e) => setStyle(e.target.value as TileVisualStyle)}
              >
                <option value="solid">Классический Metro</option>
                <option value="gradient">Объёмный градиент</option>
                <option value="glass">Стекло (Aero / Blur)</option>
                <option value="neon">Неоновая рамка</option>
                <option value="outline">Контурный (Wireframe)</option>
              </select>
            </div>

            <div className="metro-field">
              <label htmlFor="tile-custom-interval">
                Интервал: {(intervalMs / 1000).toFixed(1)} сек
              </label>
              <input
                id="tile-custom-interval"
                type="range"
                min={2500}
                max={12000}
                step={500}
                value={intervalMs}
                onChange={(e) => setIntervalMs(Number(e.target.value))}
                style={{ accentColor: 'var(--metro-accent)', width: '100%' }}
              />
            </div>
          </div>

          <div className="metro-field">
            <label htmlFor="tile-custom-opacity">
              Непрозрачность плитки: {Math.round(opacity * 100)}%
            </label>
            <input
              id="tile-custom-opacity"
              type="range"
              min={0.45}
              max={1}
              step={0.05}
              value={opacity}
              onChange={(e) => setOpacity(Number(e.target.value))}
              style={{ accentColor: 'var(--metro-accent)', width: '100%' }}
            />
          </div>

          <div className="metro-field">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label>Цвет плитки</label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
                Свой HEX:
                <input
                  type="color"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  style={{ width: 28, height: 22, border: 'none', background: 'transparent', cursor: 'pointer' }}
                />
              </label>
            </div>
            <div className="swatch-grid" style={{ gridTemplateColumns: 'repeat(10, 1fr)' }}>
              {METRO_TILE_COLORS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  className={`swatch-btn ${color.toLowerCase() === c.value.toLowerCase() ? 'active' : ''}`}
                  style={{ background: c.value, height: 28 }}
                  title={c.name}
                  aria-label={`Цвет ${c.name}`}
                  onClick={() => setColor(c.value)}
                />
              ))}
            </div>
          </div>

          <div className="metro-toggle-row">
            <span>Авто-анимация живой плитки</span>
            <button
              type="button"
              role="switch"
              aria-checked={liveEnabled}
              className="metro-switch"
              onClick={() => setLiveEnabled((v) => !v)}
            >
              <span className="metro-switch-fill" />
              <span className="metro-switch-thumb" />
            </button>
          </div>

          <div className="metro-toggle-row">
            <span>Показывать счётчик / бейдж</span>
            <button
              type="button"
              role="switch"
              aria-checked={showBadge}
              className="metro-switch"
              onClick={() => setShowBadge((v) => !v)}
            >
              <span className="metro-switch-fill" />
              <span className="metro-switch-thumb" />
            </button>
          </div>
        </div>

        <div className="metro-dialog-actions" style={{ justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="metro-btn"
              style={{ padding: '7px 12px', fontSize: 12 }}
              onClick={() => {
                onReset(tileId);
                onClose();
              }}
            >
              <RotateCcw size={14} />
              Сброс
            </button>
            <button
              type="button"
              className="metro-btn danger"
              style={{ padding: '7px 12px', fontSize: 12 }}
              onClick={() => {
                onSave(tileId, { ...currentOverride, hidden: true });
                onClose();
              }}
            >
              <EyeOff size={14} />
              Скрыть
            </button>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="metro-btn" onClick={onClose}>
              Отмена
            </button>
            <button type="submit" className="metro-btn primary">
              Сохранить
            </button>
          </div>
        </div>
      </form>
    </MetroDialog>
  );
};
