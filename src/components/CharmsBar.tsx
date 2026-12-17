import React, { useEffect, useState } from 'react';
import { Cpu, LayoutGrid, Search, Settings, Share2 } from 'lucide-react';

export type CharmAction = 'search' | 'share' | 'start' | 'system' | 'settings';

interface CharmsBarProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAction: (action: CharmAction) => void;
}

export const CharmsBar: React.FC<CharmsBarProps> = ({ open, onOpenChange, onAction }) => {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    if (!open) return;
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 15000);
    return () => window.clearInterval(id);
  }, [open]);

  const timeStr = now.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  const weekday = now.toLocaleDateString('ru-RU', { weekday: 'long' });
  const dayMonth = now.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });

  const handleTrigger = (action: CharmAction) => {
    onOpenChange(false);
    onAction(action);
  };

  return (
    <>
      <div
        className="charms-hotspot"
        onMouseEnter={() => onOpenChange(true)}
        aria-hidden="true"
      />

      {open && (
        <div
          className="charms-backdrop"
          aria-hidden="true"
          onClick={() => onOpenChange(false)}
        />
      )}

      {open && (
        <div className="charms-clock" aria-live="polite">
          <div className="charms-clock-time">{timeStr}</div>
          <div className="charms-clock-date">
            <div style={{ textTransform: 'capitalize' }}>{weekday}</div>
            <div>{dayMonth}</div>
          </div>
        </div>
      )}

      <aside
        className={`charms-bar ${open ? 'is-open' : ''}`}
        aria-label="Панель чудо-кнопок Windows 8"
        aria-hidden={!open}
        onMouseLeave={() => onOpenChange(false)}
      >
        <button
          type="button"
          className="charm-btn"
          tabIndex={open ? 0 : -1}
          onClick={() => handleTrigger('search')}
        >
          <Search size={24} strokeWidth={1.6} />
          <span>Поиск</span>
        </button>
        <button
          type="button"
          className="charm-btn"
          tabIndex={open ? 0 : -1}
          onClick={() => handleTrigger('share')}
        >
          <Share2 size={24} strokeWidth={1.6} />
          <span>Поделиться</span>
        </button>
        <button
          type="button"
          className="charm-btn"
          tabIndex={open ? 0 : -1}
          onClick={() => handleTrigger('start')}
        >
          <LayoutGrid size={24} strokeWidth={1.6} />
          <span>Пуск</span>
        </button>
        <button
          type="button"
          className="charm-btn"
          tabIndex={open ? 0 : -1}
          onClick={() => handleTrigger('system')}
        >
          <Cpu size={24} strokeWidth={1.6} />
          <span>Система</span>
        </button>
        <button
          type="button"
          className="charm-btn"
          tabIndex={open ? 0 : -1}
          onClick={() => handleTrigger('settings')}
        >
          <Settings size={24} strokeWidth={1.6} />
          <span>Параметры</span>
        </button>
      </aside>
    </>
  );
};
