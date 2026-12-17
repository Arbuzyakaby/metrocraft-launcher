import React from 'react';
import type { MinecraftIconType, PatternId, PlayerAccount } from '../types/launcher';

export const MINECRAFT_ICON_LABELS: Record<MinecraftIconType, string> = {
  grass: 'Блок травы',
  diamond: 'Алмазная руда',
  creeper: 'Крипер',
  redstone: 'Редстоун',
  ender: 'Око Края',
  nether: 'Портал Незера',
  tnt: 'Динамит TNT',
  obsidian: 'Обсидиан',
  emerald: 'Изумруд',
  gold: 'Золотой блок',
  amethyst: 'Аметист',
  beacon: 'Маяк',
  sword: 'Алмазный меч',
  pickaxe: 'Кирка',
  command: 'Командный блок',
  sculk: 'Скалк-сенсор',
};

export const MinecraftBlockIcon: React.FC<{
  type: MinecraftIconType;
  size?: number;
}> = ({ type, size = 64 }) => {
  switch (type) {
    case 'grass':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
          <polygon points="32,6 58,20 32,34 6,20" fill="#63B834" />
          <polygon points="32,6 45,13 32,20 19,13" fill="#77CC44" opacity="0.55" />
          <polygon points="6,20 32,34 32,58 6,44" fill="#7A5230" />
          <polygon points="32,34 58,20 58,44 32,58" fill="#5D3D23" />
          <polygon points="6,20 32,34 32,42 26,39 26,35 18,31 18,35 12,32 12,28 6,25" fill="#4E9A27" />
          <polygon points="32,34 58,20 58,26 52,29 52,33 44,37 44,32 38,35 38,40 32,42" fill="#3D7D1E" />
        </svg>
      );
    case 'diamond':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
          <polygon points="32,6 58,20 32,34 6,20" fill="#8E969A" />
          <polygon points="6,20 32,34 32,58 6,44" fill="#6F777B" />
          <polygon points="32,34 58,20 58,44 32,58" fill="#555C60" />
          <rect x="26" y="15" width="7" height="5" fill="#4AEDD9" />
          <rect x="38" y="20" width="5" height="4" fill="#7CF7E8" />
          <rect x="14" y="32" width="6" height="6" fill="#4AEDD9" />
          <rect x="22" y="42" width="5" height="5" fill="#23C9B7" />
          <rect x="40" y="36" width="7" height="6" fill="#4AEDD9" />
          <rect x="48" y="29" width="4" height="5" fill="#7CF7E8" />
        </svg>
      );
    case 'creeper':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
          <rect x="8" y="8" width="48" height="48" fill="#49A835" />
          <rect x="8" y="8" width="16" height="16" fill="#5EC247" opacity="0.5" />
          <rect x="40" y="24" width="16" height="16" fill="#3C8E2B" opacity="0.5" />
          <rect x="16" y="18" width="10" height="10" fill="#111111" />
          <rect x="38" y="18" width="10" height="10" fill="#111111" />
          <rect x="26" y="28" width="12" height="10" fill="#111111" />
          <rect x="20" y="34" width="24" height="12" fill="#111111" />
          <rect x="20" y="42" width="6" height="10" fill="#111111" />
          <rect x="38" y="42" width="6" height="10" fill="#111111" />
        </svg>
      );
    case 'redstone':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
          <polygon points="32,6 58,20 32,34 6,20" fill="#E6392E" />
          <polygon points="6,20 32,34 32,58 6,44" fill="#B71C1C" />
          <polygon points="32,34 58,20 58,44 32,58" fill="#8E0F0F" />
          <polygon points="32,12 46,20 32,28 18,20" fill="#FF6B5B" opacity="0.55" />
          <rect x="15" y="34" width="8" height="6" fill="#FF5252" opacity="0.6" />
          <rect x="41" y="37" width="8" height="6" fill="#FF5252" opacity="0.45" />
        </svg>
      );
    case 'ender':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
          <rect x="10" y="10" width="44" height="44" fill="#132A2E" />
          <rect x="14" y="14" width="36" height="36" fill="#0F4C4C" />
          <rect x="20" y="20" width="24" height="24" fill="#2DD4BF" />
          <rect x="28" y="18" width="8" height="28" fill="#0A1718" />
          <rect x="29" y="24" width="3" height="6" fill="#A7F3D0" />
        </svg>
      );
    case 'tnt':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
          <rect x="8" y="8" width="48" height="48" fill="#D92B2B" />
          <rect x="8" y="22" width="48" height="20" fill="#F2F2F2" />
          <rect x="13" y="26" width="10" height="3" fill="#141414" />
          <rect x="16.5" y="26" width="3" height="12" fill="#141414" />
          <rect x="27" y="26" width="3" height="12" fill="#141414" />
          <polygon points="27,26 30,26 37,38 34,38" fill="#141414" />
          <rect x="34" y="26" width="3" height="12" fill="#141414" />
          <rect x="41" y="26" width="10" height="3" fill="#141414" />
          <rect x="44.5" y="26" width="3" height="12" fill="#141414" />
        </svg>
      );
    case 'obsidian':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
          <polygon points="32,6 58,20 32,34 6,20" fill="#2C1D42" />
          <polygon points="6,20 32,34 32,58 6,44" fill="#1B112B" />
          <polygon points="32,34 58,20 58,44 32,58" fill="#110A1C" />
          <rect x="16" y="30" width="7" height="7" fill="#5B21B6" opacity="0.65" />
          <rect x="38" y="36" width="8" height="6" fill="#7C3AED" opacity="0.55" />
          <rect x="27" y="16" width="9" height="5" fill="#4C1D95" opacity="0.8" />
        </svg>
      );
    case 'emerald':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
          <polygon points="32,6 50,18 50,46 32,58 14,46 14,18" fill="#00C853" />
          <polygon points="32,12 44,21 44,43 32,52 20,43 20,21" fill="#69F0AE" />
          <polygon points="32,12 44,21 32,30 20,21" fill="#B9F6CA" opacity="0.7" />
        </svg>
      );
    case 'gold':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
          <polygon points="32,6 58,20 32,34 6,20" fill="#FFD54F" />
          <polygon points="6,20 32,34 32,58 6,44" fill="#FFB300" />
          <polygon points="32,34 58,20 58,44 32,58" fill="#E68900" />
          <polygon points="32,12 46,20 32,28 18,20" fill="#FFF59D" opacity="0.65" />
        </svg>
      );
    case 'amethyst':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
          <polygon points="32,8 42,26 36,54 28,54 22,26" fill="#A855F7" />
          <polygon points="18,22 26,34 24,54 14,54 12,34" fill="#9333EA" />
          <polygon points="46,20 52,36 48,54 40,54 38,34" fill="#C084FC" />
          <polygon points="32,12 37,26 32,34 27,26" fill="#F3E8FF" opacity="0.7" />
        </svg>
      );
    case 'beacon':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
          <rect x="8" y="8" width="48" height="48" fill="rgba(165, 243, 252, 0.32)" stroke="#A5F3FC" strokeWidth="3" />
          <rect x="18" y="18" width="28" height="24" fill="#67E8F9" />
          <rect x="24" y="23" width="16" height="14" fill="#FFFFFF" />
          <rect x="12" y="44" width="40" height="10" fill="#1E1B4B" />
        </svg>
      );
    case 'sword':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
          <polygon points="48,10 54,10 54,16 30,40 24,34" fill="#4AEDD9" />
          <polygon points="48,10 52,12 28,36 26,34" fill="#A5F3FC" />
          <rect x="16" y="32" width="16" height="6" transform="rotate(45 24 35)" fill="#0F766E" />
          <polygon points="20,40 24,44 14,54 10,50" fill="#8B5A2B" />
          <rect x="8" y="50" width="6" height="6" fill="#4AEDD9" />
        </svg>
      );
    case 'pickaxe':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
          <path d="M16 14 H42 L50 22 V48 H42 V26 L38 22 H16 Z" fill="#4AEDD9" />
          <polygon points="38,26 42,30 16,56 12,52" fill="#8B5A2B" />
        </svg>
      );
    case 'command':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
          <rect x="8" y="8" width="48" height="48" fill="#C67D4F" stroke="#7C4A2B" strokeWidth="3" />
          <rect x="18" y="18" width="28" height="28" fill="#4A4A4A" />
          <rect x="22" y="22" width="8" height="8" fill="#22C55E" />
          <rect x="34" y="22" width="8" height="8" fill="#3B82F6" />
          <rect x="22" y="34" width="8" height="8" fill="#EF4444" />
          <rect x="34" y="34" width="8" height="8" fill="#FACC15" />
        </svg>
      );
    case 'sculk':
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
          <rect x="8" y="28" width="48" height="28" fill="#06292E" />
          <rect x="12" y="32" width="40" height="8" fill="#0F4C5C" />
          <rect x="14" y="12" width="6" height="18" fill="#14B8A6" />
          <rect x="44" y="12" width="6" height="18" fill="#14B8A6" />
          <rect x="24" y="18" width="5" height="12" fill="#2DD4BF" />
          <rect x="35" y="18" width="5" height="12" fill="#2DD4BF" />
          <circle cx="17" cy="12" r="3" fill="#5EEAD4" />
          <circle cx="47" cy="12" r="3" fill="#5EEAD4" />
        </svg>
      );
    case 'nether':
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
          <rect x="8" y="8" width="48" height="48" fill="#2A1238" />
          <rect x="16" y="14" width="32" height="36" fill="#7C3AED" />
          <rect x="22" y="20" width="20" height="24" fill="#C084FC" opacity="0.7" />
          <rect x="27" y="25" width="10" height="14" fill="#F5D0FE" opacity="0.75" />
        </svg>
      );
  }
};

export const PlayerHeadAvatar: React.FC<{
  account: PlayerAccount;
  size?: number;
}> = ({ account, size = 40 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 8 8"
    shapeRendering="crispEdges"
    aria-hidden="true"
    style={{ display: 'block', flexShrink: 0 }}
  >
    <rect width="8" height="8" fill={account.skinColor} />
    <rect x="0" y="0" width="8" height="2" fill={account.hairColor} />
    <rect x="0" y="2" width="1" height="2" fill={account.hairColor} />
    <rect x="7" y="2" width="1" height="2" fill={account.hairColor} />
    <rect x="1" y="4" width="1" height="1" fill="#FFFFFF" />
    <rect x="2" y="4" width="1" height="1" fill={account.eyesColor} />
    <rect x="5" y="4" width="1" height="1" fill={account.eyesColor} />
    <rect x="6" y="4" width="1" height="1" fill="#FFFFFF" />
    <rect x="3" y="5" width="2" height="1" fill="rgba(0,0,0,0.18)" />
    <rect x="2" y="6" width="4" height="1" fill="rgba(0,0,0,0.28)" />
  </svg>
);

export const BiomeSceneArt: React.FC<{ variant: 0 | 1 | 2 }> = ({ variant }) => {
  if (variant === 0) {
    return (
      <svg viewBox="0 0 260 132" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="sky0" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1D4ED8" />
            <stop offset="65%" stopColor="#F97316" />
            <stop offset="100%" stopColor="#FACC15" />
          </linearGradient>
        </defs>
        <rect width="260" height="132" fill="url(#sky0)" />
        <rect x="186" y="18" width="26" height="26" fill="#FEF08A" />
        <rect x="24" y="22" width="44" height="10" fill="rgba(255,255,255,0.75)" />
        <rect x="108" y="34" width="38" height="8" fill="rgba(255,255,255,0.6)" />
        <rect x="0" y="88" width="260" height="44" fill="#3F7A28" />
        <rect x="0" y="96" width="260" height="36" fill="#2E5B1C" />
        <rect x="46" y="66" width="10" height="28" fill="#5C3A21" />
        <rect x="32" y="46" width="38" height="24" fill="#228B22" />
        <rect x="38" y="38" width="26" height="10" fill="#2EA42E" />
      </svg>
    );
  }
  if (variant === 1) {
    return (
      <svg viewBox="0 0 260 132" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect width="260" height="132" fill="#0F172A" />
        <rect x="34" y="18" width="18" height="18" fill="#E2E8F0" />
        <rect x="90" y="16" width="3" height="3" fill="#FFF" />
        <rect x="148" y="24" width="3" height="3" fill="#FFF" />
        <rect x="210" y="14" width="3" height="3" fill="#FFF" />
        <polygon points="0,132 76,56 150,132" fill="#334155" />
        <polygon points="50,82 76,56 102,82" fill="#F8FAFC" />
        <polygon points="105,132 192,46 260,114 260,132" fill="#1E293B" />
        <polygon points="166,72 192,46 218,72" fill="#F1F5F9" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 260 132" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="260" height="132" fill="#3B0712" />
      <rect x="0" y="96" width="260" height="36" fill="#EA580C" />
      <rect x="20" y="102" width="46" height="8" fill="#FACC15" opacity="0.8" />
      <rect x="140" y="108" width="60" height="8" fill="#FACC15" opacity="0.7" />
      <rect x="40" y="40" width="22" height="58" fill="#451A2B" />
      <rect x="160" y="34" width="26" height="64" fill="#451A2B" />
      <rect x="34" y="40" width="160" height="16" fill="#581C34" />
      <rect x="86" y="56" width="48" height="40" fill="#7C3AED" opacity="0.85" />
    </svg>
  );
};

export const StartScreenPattern: React.FC<{
  patternId: PatternId;
  opacity?: number;
}> = ({ patternId, opacity = 0.9 }) => {
  if (patternId === 'none') return null;
  return (
    <svg
      className="metro-bg-pattern"
      width="100%"
      height="100%"
      style={{ opacity }}
      aria-hidden="true"
    >
      <defs>
        {patternId === 'waves' && (
          <pattern id="metro-waves" width="180" height="180" patternUnits="userSpaceOnUse">
            <path d="M0 90 Q45 30 90 90 T180 90" fill="none" stroke="var(--metro-pattern)" strokeWidth="26" />
            <path d="M0 150 Q45 90 90 150 T180 150" fill="none" stroke="var(--metro-pattern)" strokeWidth="12" />
          </pattern>
        )}
        {patternId === 'chevrons' && (
          <pattern id="metro-chevrons" width="120" height="120" patternUnits="userSpaceOnUse">
            <polyline points="0,60 60,12 120,60" fill="none" stroke="var(--metro-pattern)" strokeWidth="18" />
            <polyline points="0,112 60,64 120,112" fill="none" stroke="var(--metro-pattern)" strokeWidth="10" />
          </pattern>
        )}
        {patternId === 'circuits' && (
          <pattern id="metro-circuits" width="140" height="140" patternUnits="userSpaceOnUse">
            <path
              d="M10 20 H60 L80 40 H130 M20 110 H50 L70 90 H120 M80 40 V90"
              fill="none"
              stroke="var(--metro-pattern)"
              strokeWidth="4"
            />
            <circle cx="60" cy="20" r="5" fill="var(--metro-pattern)" />
            <circle cx="120" cy="90" r="5" fill="var(--metro-pattern)" />
          </pattern>
        )}
        {patternId === 'blocks' && (
          <pattern id="metro-blocks" width="96" height="96" patternUnits="userSpaceOnUse">
            <rect x="6" y="6" width="38" height="38" fill="var(--metro-pattern)" />
            <rect x="52" y="52" width="38" height="38" fill="var(--metro-pattern)" />
          </pattern>
        )}
        {patternId === 'synthgrid' && (
          <pattern id="metro-synthgrid" width="64" height="64" patternUnits="userSpaceOnUse">
            <path d="M 64 0 L 0 0 0 64" fill="none" stroke="var(--metro-pattern)" strokeWidth="1.5" />
            <path d="M 0 32 H 64 M 32 0 V 64" fill="none" stroke="var(--metro-pattern)" strokeWidth="0.6" opacity="0.6" />
          </pattern>
        )}
        {patternId === 'hexagons' && (
          <pattern id="metro-hexagons" width="84" height="72" patternUnits="userSpaceOnUse">
            <polygon
              points="21,2 63,2 82,36 63,70 21,70 2,36"
              fill="none"
              stroke="var(--metro-pattern)"
              strokeWidth="2"
            />
          </pattern>
        )}
        {patternId === 'stars' && (
          <pattern id="metro-stars" width="160" height="160" patternUnits="userSpaceOnUse">
            <circle cx="24" cy="30" r="2.2" fill="var(--metro-pattern)" />
            <circle cx="112" cy="20" r="1.5" fill="var(--metro-pattern)" />
            <circle cx="78" cy="84" r="2.8" fill="var(--metro-pattern)" />
            <circle cx="140" cy="118" r="2" fill="var(--metro-pattern)" />
            <circle cx="38" cy="134" r="1.6" fill="var(--metro-pattern)" />
            <path d="M78 74 V94 M68 84 H88" stroke="var(--metro-pattern)" strokeWidth="1" opacity="0.7" />
          </pattern>
        )}
        {patternId === 'topography' && (
          <pattern id="metro-topography" width="160" height="160" patternUnits="userSpaceOnUse">
            <path d="M0 40 C40 10, 120 70, 160 40" fill="none" stroke="var(--metro-pattern)" strokeWidth="2.5" />
            <path d="M0 95 C50 65, 110 125, 160 95" fill="none" stroke="var(--metro-pattern)" strokeWidth="2" />
            <path d="M0 145 C45 120, 115 165, 160 145" fill="none" stroke="var(--metro-pattern)" strokeWidth="1.5" />
          </pattern>
        )}
        {patternId === 'scanlines' && (
          <pattern id="metro-scanlines" width="8" height="6" patternUnits="userSpaceOnUse">
            <line x1="0" y1="0" x2="8" y2="0" stroke="var(--metro-pattern)" strokeWidth="2" />
          </pattern>
        )}
      </defs>
      <rect width="100%" height="100%" fill={`url(#metro-${patternId})`} />
    </svg>
  );
};
