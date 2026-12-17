import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, FolderSearch, Sparkles } from 'lucide-react';
import { METRO_THEMES } from '../data/themes';
import type { LauncherSettings, MinecraftInstance, PlayerAccount, SystemInfo } from '../types/launcher';
import { PlayerHeadAvatar } from './MinecraftArt';
import { ThemeIcon } from './ThemeIcons';

interface OnboardingWizardProps {
  open: boolean;
  settings: LauncherSettings;
  systemInfo: SystemInfo;
  activeAccount: PlayerAccount;
  foundInstancesCount: number;
  scanning: boolean;
  onUpdateSettings: (patch: Partial<LauncherSettings>) => void;
  onUpdateAccount: (patch: Partial<PlayerAccount>) => void;
  onScanInstances: () => Promise<MinecraftInstance[]>;
  onFinish: () => void;
}

export const OnboardingWizard: React.FC<OnboardingWizardProps> = ({
  open,
  settings,
  systemInfo,
  activeAccount,
  foundInstancesCount,
  scanning,
  onUpdateSettings,
  onUpdateAccount,
  onScanInstances,
  onFinish,
}) => {
  const [step, setStep] = useState<0 | 1 | 2 | 3>(0);
  const [nickDraft, setNickDraft] = useState(activeAccount.username);
  const [nickError, setNickError] = useState('');

  if (!open) return null;

  const maxRamMb = Math.max(2048, Math.min(24576, Math.floor((systemInfo.totalRamMb * 0.8) / 512) * 512));
  const clampedRamMb = Math.min(settings.ramMb, maxRamMb);
  const currentTheme = METRO_THEMES.find((t) => t.id === settings.themeId) || METRO_THEMES[0];

  const handleNext = () => {
    if (step === 0) {
      const clean = nickDraft.trim();
      if (!/^[a-zA-Z0-9_]{3,16}$/.test(clean)) {
        setNickError('Введите никнейм от 3 до 16 символов (латиница, цифры или _).');
        return;
      }
      setNickError('');
      onUpdateAccount({ username: clean });
      setStep(1);
    } else if (step === 1) {
      setStep(2);
    } else if (step === 2) {
      setStep(3);
    } else {
      onFinish();
    }
  };

  const stepTitles = [
    'Добро пожаловать в MetroCraft 1.1',
    'Выберите тему и стиль',
    'Папка Minecraft, сборки и ОЗУ',
    'Всё готово к запуску!',
  ];

  return (
    <div className="onboarding-overlay" role="dialog" aria-modal="true" aria-label="Первоначальная настройка">
      <div className="onboarding-card">
        <div className="onboarding-header">
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', opacity: 0.85, textTransform: 'uppercase' }}>
              Шаг {step + 1} из 4 · Первоначальная настройка
            </div>
            <h2>{stepTitles[step]}</h2>
          </div>
          <div className="onboarding-steps" aria-hidden="true">
            {[0, 1, 2, 3].map((idx) => (
              <span key={idx} className={`onboarding-step-dot ${idx <= step ? 'active' : ''}`} />
            ))}
          </div>
        </div>

        <div className="onboarding-body">
          {step === 0 && (
            <>
              <p style={{ margin: 0, fontSize: 14.5, opacity: 0.9 }}>
                Настроим ваш профиль игрока за пару секунд. Вы всегда сможете сменить никнейм, скин и добавить другие аккаунты позже.
              </p>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 20,
                  background: 'rgba(255,255,255,0.06)',
                  padding: 18,
                  borderLeft: '4px solid var(--metro-accent)',
                }}
              >
                <PlayerHeadAvatar account={{ ...activeAccount, username: nickDraft || activeAccount.username }} size={72} />
                <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div className="metro-field">
                    <label htmlFor="ob-nick">Ваш никнейм Minecraft</label>
                    <input
                      id="ob-nick"
                      className="metro-input"
                      maxLength={16}
                      value={nickDraft}
                      autoFocus
                      onChange={(e) => {
                        setNickDraft(e.target.value);
                        if (nickError) setNickError('');
                      }}
                    />
                    {nickError && <span style={{ fontSize: 12, color: '#ff8a80' }}>{nickError}</span>}
                  </div>
                  <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap' }}>
                    <label style={{ fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
                      Цвет волос:
                      <input
                        type="color"
                        value={activeAccount.hairColor}
                        onChange={(e) => onUpdateAccount({ hairColor: e.target.value })}
                      />
                    </label>
                    <label style={{ fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
                      Цвет глаз:
                      <input
                        type="color"
                        value={activeAccount.eyesColor}
                        onChange={(e) => onUpdateAccount({ eyesColor: e.target.value })}
                      />
                    </label>
                  </div>
                </div>
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <p style={{ margin: 0, fontSize: 14, opacity: 0.9 }}>
                Выберите оформление лаунчера — классику Metro или нестандартную тему. Фон обновится мгновенно:
              </p>
              <div className="onboarding-theme-grid">
                {METRO_THEMES.map((t) => {
                  const isActive = settings.themeId === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      className={`theme-card ${isActive ? 'is-active' : ''}`}
                      style={{
                        background: `linear-gradient(135deg, ${t.bgStart} 0%, ${t.bgMid || t.bgStart} 50%, ${t.bgEnd} 100%)`,
                        borderColor: isActive ? t.accent : 'rgba(255,255,255,0.18)',
                        padding: 10,
                      }}
                      onClick={() =>
                        onUpdateSettings({
                          themeId: t.id,
                          patternId: t.defaultPattern,
                          customAccent: '',
                        })
                      }
                    >
                      <div className="theme-card-top">
                        <ThemeIcon iconId={t.iconId} size={32} />
                        {t.badge && (
                          <span
                            className="theme-card-badge"
                            style={{ background: t.accent, color: t.accentText }}
                          >
                            {t.badge}
                          </span>
                        )}
                      </div>
                      <div className="theme-card-name" style={{ fontSize: 13 }}>{t.name}</div>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <p style={{ margin: 0, fontSize: 14, opacity: 0.9 }}>
                Укажите папку Minecraft — лаунчер покажет только ваши реальные установленные сборки без фейковых заглушек.
              </p>

              <div className="metro-field">
                <label htmlFor="ob-gamedir">Папка игры (.minecraft)</label>
                <div style={{ display: 'flex', gap: 10 }}>
                  <input
                    id="ob-gamedir"
                    className="metro-input"
                    value={settings.gameDir}
                    onChange={(e) => onUpdateSettings({ gameDir: e.target.value })}
                  />
                  <button
                    type="button"
                    className="metro-btn primary"
                    style={{ flexShrink: 0 }}
                    disabled={scanning}
                    onClick={() => onScanInstances()}
                  >
                    <FolderSearch size={16} />
                    {scanning ? 'Поиск…' : 'Сканировать'}
                  </button>
                </div>
                <div style={{ fontSize: 12.5, opacity: 0.85, marginTop: 4 }}>
                  Найдено реальных сборок: <strong>{foundInstancesCount}</strong>
                  {foundInstancesCount === 0
                    ? ' (вы сможете создать сборку прямо на экране «Пуск»)'
                    : ' — они уже добавлены на экран «Пуск»!'}
                </div>
              </div>

              <div className="metro-field">
                <label>
                  Оперативная память для Minecraft: <strong>{(clampedRamMb / 1024).toFixed(1)} ГБ</strong> (всего на ПК: {Math.round(systemInfo.totalRamMb / 1024)} ГБ)
                </label>
                <input
                  type="range"
                  min={1024}
                  max={maxRamMb}
                  step={512}
                  value={clampedRamMb}
                  onChange={(e) => onUpdateSettings({ ramMb: Number(e.target.value) })}
                  style={{ accentColor: 'var(--metro-accent)', width: '100%' }}
                />
              </div>
            </>
          )}

          {step === 3 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <Sparkles size={34} color="var(--metro-accent)" />
                <div>
                  <div style={{ fontSize: 20, fontWeight: 300 }}>Настройка завершена!</div>
                  <div style={{ fontSize: 13, opacity: 0.85 }}>
                    Правый клик по любой плитке открывает её полную настройку и 3D-переворот.
                  </div>
                </div>
              </div>

              <div className="settings-grid-3">
                <div style={{ background: 'rgba(255,255,255,0.06)', padding: 14, borderLeft: '3px solid var(--metro-accent)' }}>
                  <div style={{ fontSize: 11, opacity: 0.75 }}>ИГРОК</div>
                  <div style={{ fontSize: 16, fontWeight: 600, marginTop: 4 }}>{activeAccount.username}</div>
                </div>
                <div style={{ background: 'rgba(255,255,255,0.06)', padding: 14, borderLeft: '3px solid var(--metro-accent)' }}>
                  <div style={{ fontSize: 11, opacity: 0.75 }}>ТЕМА</div>
                  <div style={{ fontSize: 16, fontWeight: 600, marginTop: 4 }}>{currentTheme.name}</div>
                </div>
                <div style={{ background: 'rgba(255,255,255,0.06)', padding: 14, borderLeft: '3px solid var(--metro-accent)' }}>
                  <div style={{ fontSize: 11, opacity: 0.75 }}>ОЗУ / СБОРКИ</div>
                  <div style={{ fontSize: 16, fontWeight: 600, marginTop: 4 }}>
                    {(clampedRamMb / 1024).toFixed(1)} ГБ · {foundInstancesCount} сб.
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="onboarding-footer">
          <div>
            {step > 0 ? (
              <button type="button" className="metro-btn" onClick={() => setStep((s) => (s - 1) as 0 | 1 | 2 | 3)}>
                <ArrowLeft size={15} />
                Назад
              </button>
            ) : (
              <button type="button" className="metro-btn" style={{ opacity: 0.8 }} onClick={onFinish}>
                Пропустить
              </button>
            )}
          </div>
          <button type="button" className="metro-btn primary" onClick={handleNext}>
            {step < 3 ? (
              <>
                Далее
                <ArrowRight size={15} />
              </>
            ) : (
              <>
                <Check size={16} />
                Начать работу
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
