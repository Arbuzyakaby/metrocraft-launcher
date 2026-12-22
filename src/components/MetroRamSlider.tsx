import React from 'react';

interface MetroRamSliderProps {
  id?: string;
  label: string;
  valueMb: number;
  minMb: number;
  maxMb: number;
  stepMb?: number;
  totalSystemRamMb?: number;
  showPresets?: boolean;
  showRecommendation?: boolean;
  onChange: (valueMb: number) => void;
}

const DEFAULT_PRESETS = [1024, 2048, 4096, 6144, 8192, 12288, 16384, 24576, 32768];

function getRamStatus(valueMb: number, totalSystemRamMb?: number) {
  const ratio = totalSystemRamMb && totalSystemRamMb > 0 ? valueMb / totalSystemRamMb : 0;
  if (valueMb < 2048) {
    return { label: 'Минимум', color: '#e85d04', bg: 'rgba(232, 93, 4, 0.2)' };
  }
  if (ratio > 0.78) {
    return { label: 'Высокая нагрузка', color: '#e51400', bg: 'rgba(229, 20, 0, 0.22)' };
  }
  if (valueMb <= 3584) {
    return { label: 'Ванилла', color: '#38bdf8', bg: 'rgba(56, 189, 248, 0.18)' };
  }
  if (valueMb <= 8192) {
    return { label: 'Оптимально', color: '#10b981', bg: 'rgba(16, 185, 129, 0.2)' };
  }
  return { label: 'Тяжёлые моды', color: '#a855f7', bg: 'rgba(168, 85, 247, 0.2)' };
}

export const MetroRamSlider: React.FC<MetroRamSliderProps> = ({
  id,
  label,
  valueMb,
  minMb,
  maxMb,
  stepMb = 512,
  totalSystemRamMb,
  showPresets = true,
  showRecommendation = true,
  onChange,
}) => {
  const safeMax = Math.max(minMb + stepMb, maxMb);
  const clamped = Math.min(safeMax, Math.max(minMb, valueMb));
  const pct = ((clamped - minMb) / (safeMax - minMb)) * 100;
  const gbText = (clamped / 1024).toFixed(clamped % 1024 === 0 ? 0 : 1);
  const sysPct =
    totalSystemRamMb && totalSystemRamMb > 0
      ? Math.min(100, Math.round((clamped / totalSystemRamMb) * 100))
      : null;

  const status = showRecommendation ? getRamStatus(clamped, totalSystemRamMb) : null;
  const presets = DEFAULT_PRESETS.filter((p) => p >= minMb && p <= safeMax).slice(0, 6);

  const tickCount = Math.min(8, Math.max(3, Math.floor((safeMax - minMb) / 2048) + 1));
  const ticks = Array.from({ length: tickCount }, (_, i) => {
    const ratio = i / (tickCount - 1);
    const mb = Math.round((minMb + (safeMax - minMb) * ratio) / 512) * 512;
    return { ratio, label: `${(mb / 1024).toFixed(mb % 1024 === 0 ? 0 : 1)}` };
  });

  return (
    <div className="metro-ram-control">
      <div className="metro-ram-header">
        <div className="metro-ram-title-block">
          <label htmlFor={id} className="metro-ram-label">
            {label}
          </label>
          <div className="metro-ram-meta">
            <span>{clamped} МБ</span>
            {sysPct !== null && <span>· {sysPct}% от ОЗУ ПК</span>}
            {totalSystemRamMb ? (
              <span>· всего {(totalSystemRamMb / 1024).toFixed(0)} ГБ</span>
            ) : null}
          </div>
        </div>

        <div className="metro-ram-readout">
          {status && (
            <span
              className="metro-ram-badge"
              style={{
                borderColor: status.color,
                background: status.bg,
                color: '#ffffff',
              }}
            >
              {status.label}
            </span>
          )}
          <div className="metro-ram-value">
            <span className="metro-ram-value-num">{gbText}</span>
            <span className="metro-ram-value-unit">ГБ</span>
          </div>
        </div>
      </div>

      <div className="metro-ram-track-wrap">
        <div className="metro-ram-track" aria-hidden="true">
          <div className="metro-ram-fill" style={{ width: `${pct}%` }} />
          <div className="metro-ram-segments">
            {Array.from({ length: 16 }).map((_, idx) => (
              <span key={idx} className="metro-ram-seg" />
            ))}
          </div>
          <div className="metro-ram-thumb" style={{ left: `${pct}%` }} />
        </div>

        <input
          id={id}
          type="range"
          className="metro-ram-native-input"
          min={minMb}
          max={safeMax}
          step={stepMb}
          value={clamped}
          aria-label={label}
          onChange={(e) => onChange(Number(e.target.value))}
        />
      </div>

      <div className="metro-ram-ticks" aria-hidden="true">
        {ticks.map((t, idx) => (
          <span key={idx} style={{ left: `${t.ratio * 100}%` }}>
            {t.label} ГБ
          </span>
        ))}
      </div>

      {showPresets && presets.length > 0 && (
        <div className="metro-ram-presets">
          {presets.map((preset) => {
            const active = clamped === preset;
            return (
              <button
                key={preset}
                type="button"
                className={`metro-ram-preset-btn ${active ? 'active' : ''}`}
                onClick={() => onChange(preset)}
              >
                {preset / 1024} ГБ
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
