import React, { useEffect, useRef, useState } from 'react';
import { Check, RotateCw } from 'lucide-react';
import type { LiveAnimation, TileSize, TileVisualStyle } from '../types/launcher';

interface MetroTileProps {
  color: string;
  size?: TileSize;
  label?: string;
  badge?: string | number;
  topBadge?: string;
  selected?: boolean;
  liveEnabled?: boolean;
  animation?: LiveAnimation;
  tileStyle?: TileVisualStyle;
  opacity?: number;
  intervalMs?: number;
  hoverFlip?: boolean;
  showFlipButton?: boolean;
  tiltEnabled?: boolean;
  showLabel?: boolean;
  showBadge?: boolean;
  reducedMotion?: boolean;
  flipSignal?: number;
  faces: React.ReactNode[];
  ariaLabel: string;
  onClick: () => void;
  onContextMenu?: (e: React.MouseEvent) => void;
  onFlip?: () => void;
}

export const MetroTile: React.FC<MetroTileProps> = ({
  color,
  size = 'medium',
  label,
  badge,
  topBadge,
  selected = false,
  liveEnabled = true,
  animation = 'flip-y',
  tileStyle = 'solid',
  opacity = 1,
  intervalMs = 5600,
  hoverFlip = false,
  showFlipButton = true,
  tiltEnabled = true,
  showLabel = true,
  showBadge = true,
  reducedMotion = false,
  flipSignal = 0,
  faces,
  ariaLabel,
  onClick,
  onContextMenu,
  onFlip,
}) => {
  const tileRef = useRef<HTMLButtonElement | null>(null);
  const [faceIndex, setFaceIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hoverFlipped, setHoverFlipped] = useState(false);
  const [tiltTransform, setTiltTransform] = useState('');
  const [sysReducedMotion, setSysReducedMotion] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  const prevFlipSignalRef = useRef(flipSignal);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setSysReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const noMotion = reducedMotion || sysReducedMotion;
  const faceCount = faces.length;
  const safeFaceIndex = faceCount > 0 ? faceIndex % faceCount : 0;
  const displayIndex = hoverFlip && hoverFlipped && faceCount > 1 ? (safeFaceIndex + 1) % faceCount : safeFaceIndex;

  // External manual flip trigger (from AppBar or Settings)
  useEffect(() => {
    if (flipSignal !== prevFlipSignalRef.current) {
      prevFlipSignalRef.current = flipSignal;
      if (faceCount > 1) {
        setFaceIndex((prev) => (prev + 1) % faceCount);
      }
    }
  }, [flipSignal, faceCount]);

  const shouldCycle =
    liveEnabled && !noMotion && animation !== 'none' && faceCount > 1 && !paused;

  useEffect(() => {
    if (!shouldCycle) return;
    const jitter = Math.round(Math.random() * 1400);
    const timer = window.setInterval(() => {
      setFaceIndex((prev) => (prev + 1) % faceCount);
    }, Math.max(2000, intervalMs) + jitter);
    return () => window.clearInterval(timer);
  }, [shouldCycle, faceCount, intervalMs]);

  useEffect(() => {
    if (!liveEnabled && flipSignal === 0) {
      setFaceIndex(0);
    }
  }, [liveEnabled, flipSignal]);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 || noMotion || !tiltEnabled) return;
    const el = tileRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width - 0.5;
    const relY = (e.clientY - rect.top) / rect.height - 0.5;
    const rotY = relX * 14;
    const rotX = -relY * 14;
    setTiltTransform(
      `perspective(700px) rotateX(${rotX.toFixed(1)}deg) rotateY(${rotY.toFixed(1)}deg) scale(0.97)`
    );
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (noMotion) return;
    const el = tileRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${Math.round(e.clientX - rect.left)}px`);
    el.style.setProperty('--my', `${Math.round(e.clientY - rect.top)}px`);
  };

  const resetTilt = () => setTiltTransform('');

  const handleManualFlip = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (faceCount <= 1) return;
    setFaceIndex((prev) => (prev + 1) % faceCount);
    onFlip?.();
  };

  const is3DFlip = (animation === 'flip' || animation === 'flip-y') && faceCount > 1;
  const isFlippedState = displayIndex % 2 === 1;
  const frontFace = faces[displayIndex % 2 === 0 ? displayIndex : (displayIndex - 1 + faceCount) % faceCount];
  const backFace = faces[displayIndex % 2 === 1 ? displayIndex : (displayIndex + 1) % faceCount];

  return (
    <div
      className={`metro-tile-wrap size-${size}`}
      onPointerEnter={() => {
        setPaused(true);
        if (hoverFlip && faceCount > 1) {
          setHoverFlipped(true);
          onFlip?.();
        }
      }}
      onPointerLeave={() => {
        resetTilt();
        setPaused(false);
        if (hoverFlip) setHoverFlipped(false);
      }}
    >
      <button
        ref={tileRef}
        type="button"
        className={`metro-tile style-${tileStyle} ${selected ? 'is-selected' : ''}`}
        style={
          {
            '--tile-bg': color,
            opacity,
            transform: tiltTransform || undefined,
          } as React.CSSProperties
        }
        aria-label={ariaLabel}
        aria-pressed={selected || undefined}
        onClick={onClick}
        onContextMenu={onContextMenu}
        onPointerMove={handlePointerMove}
        onPointerDown={handlePointerDown}
        onPointerUp={resetTilt}
        onPointerCancel={resetTilt}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
      >
        {selected && (
          <span className="metro-tile-check" aria-hidden="true">
            <Check size={14} strokeWidth={3} />
          </span>
        )}

        {showBadge && topBadge && !selected && (
          <span className="metro-tile-top-badge">{topBadge}</span>
        )}

        <div className="live-tile-viewport">
          {is3DFlip ? (
            <div
              className={`live-tile-card3d ${animation === 'flip-y' ? 'axis-y' : 'axis-x'} ${
                isFlippedState ? 'is-flipped' : ''
              }`}
            >
              <div className="live-tile-face live-tile-card3d-front">{frontFace}</div>
              <div className="live-tile-face live-tile-card3d-back">{backFace}</div>
            </div>
          ) : animation === 'peek' && faceCount > 1 ? (
            <>
              <div className="live-tile-face">{faces[0]}</div>
              <div
                className="live-tile-face live-tile-peek-overlay"
                style={{
                  transform: displayIndex === 0 ? 'translateY(100%)' : 'translateY(0%)',
                }}
              >
                {faces[displayIndex === 0 ? 1 : displayIndex]}
              </div>
            </>
          ) : (
            <div
              className="live-tile-track-slide"
              style={{
                transform: `translateY(-${displayIndex * 100}%)`,
              }}
            >
              {faces.map((face, idx) => (
                <div key={idx} className="live-tile-face">
                  {face}
                </div>
              ))}
            </div>
          )}
        </div>

        {(showLabel || showBadge) && (label || badge !== undefined) && (
          <span className="metro-tile-footer">
            {showLabel && label && <span className="metro-tile-label">{label}</span>}
            {showBadge && badge !== undefined && <span className="metro-tile-badge">{badge}</span>}
          </span>
        )}
      </button>

      {showFlipButton && faceCount > 1 && !selected && (
        <button
          type="button"
          className="metro-tile-flip-btn"
          title="Перевернуть плитку"
          aria-label={`Перевернуть плитку ${label || ''}`}
          onClick={handleManualFlip}
        >
          <RotateCw size={12} />
        </button>
      )}
    </div>
  );
};
