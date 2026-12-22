import React from 'react';
import type { ThemeIconId } from '../types/launcher';

export const ThemeIcon: React.FC<{ iconId: ThemeIconId; size?: number }> = ({
  iconId,
  size = 44,
}) => {
  switch (iconId) {
    case 'metro-teal':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
          <rect x="4" y="4" width="18" height="18" fill="#00D8D6" />
          <rect x="26" y="4" width="18" height="18" fill="#00ABA9" />
          <rect x="4" y="26" width="18" height="18" fill="#008299" />
          <rect x="26" y="26" width="18" height="18" fill="#4AEDD9" />
        </svg>
      );
    case 'emerald-craft':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
          <polygon points="24,4 38,14 38,34 24,44 10,34 10,14" fill="#00B843" />
          <polygon points="24,10 33,17 33,31 24,38 15,31 15,17" fill="#5CE67A" />
          <polygon points="24,10 33,17 24,24 15,17" fill="#B8FFCA" opacity="0.7" />
        </svg>
      );
    case 'cyberpunk':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
          <polygon points="6,10 34,10 42,18 42,38 14,38 6,30" fill="#1A0633" stroke="#FCEE09" strokeWidth="2.5" />
          <polygon points="26,12 16,26 24,26 20,37 33,22 25,22" fill="#FCEE09" />
          <rect x="10" y="34" width="12" height="3" fill="#FF007F" />
          <rect x="30" y="12" width="8" height="3" fill="#00F0FF" />
        </svg>
      );
    case 'frutiger-aero':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
          <defs>
            <radialGradient id="aeroOrb" cx="35%" cy="28%" r="70%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="35%" stopColor="#6CE5FF" />
              <stop offset="100%" stopColor="#0066CC" />
            </radialGradient>
          </defs>
          <circle cx="24" cy="24" r="19" fill="url(#aeroOrb)" />
          <ellipse cx="19" cy="14" rx="9" ry="5" fill="#FFFFFF" opacity="0.75" />
          <path d="M12 31 Q24 22 36 30 Q26 39 12 31Z" fill="#7CFF6B" opacity="0.85" />
        </svg>
      );
    case 'blueprint':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
          <rect x="4" y="4" width="40" height="40" fill="#0B3570" stroke="#66D9FF" strokeWidth="1.5" />
          <path d="M4 16 H44 M4 28 H44 M16 4 V44 M28 4 V44" stroke="#66D9FF" strokeOpacity="0.35" strokeWidth="1" />
          <polygon points="24,10 37,18 24,26 11,18" fill="none" stroke="#FFFFFF" strokeWidth="2" />
          <polyline points="11,18 11,32 24,40 37,32 37,18" fill="none" stroke="#66D9FF" strokeWidth="2" />
          <line x1="24" y1="26" x2="24" y2="40" stroke="#66D9FF" strokeWidth="1.5" strokeDasharray="2 2" />
        </svg>
      );
    case 'hologram':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
          <defs>
            <linearGradient id="holoGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#22D3EE" />
              <stop offset="50%" stopColor="#A855F7" />
              <stop offset="100%" stopColor="#F472B6" />
            </linearGradient>
          </defs>
          <polygon points="24,5 43,39 5,39" fill="url(#holoGrad)" opacity="0.92" />
          <polygon points="24,14 35,35 13,35" fill="#FFFFFF" opacity="0.28" />
          <line x1="2" y1="24" x2="46" y2="18" stroke="#FFFFFF" strokeWidth="1.8" opacity="0.85" />
        </svg>
      );
    case 'art-deco':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
          <rect x="4" y="4" width="40" height="40" fill="#14110B" stroke="#D4AF37" strokeWidth="2" />
          <polygon points="24,8 40,24 24,40 8,24" fill="none" stroke="#D4AF37" strokeWidth="2" />
          <polygon points="24,14 34,24 24,34 14,24" fill="#D4AF37" opacity="0.3" />
          <path d="M24 8 V40 M8 24 H40" stroke="#F7E08B" strokeWidth="1.4" />
          <circle cx="24" cy="24" r="4" fill="#F7E08B" />
        </svg>
      );
    case 'retro-crt':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
          <rect x="4" y="7" width="40" height="30" rx="4" fill="#1C1202" stroke="#FFB000" strokeWidth="2.5" />
          <rect x="16" y="38" width="16" height="4" fill="#FFB000" />
          <polyline points="11,17 17,22 11,27" fill="none" stroke="#FFB000" strokeWidth="2.5" />
          <rect x="21" y="25" width="12" height="3" fill="#FFB000" />
          <line x1="6" y1="13" x2="42" y2="13" stroke="#FFB000" strokeOpacity="0.25" />
          <line x1="6" y1="31" x2="42" y2="31" stroke="#FFB000" strokeOpacity="0.25" />
        </svg>
      );
    case 'matrix-code':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
          <rect x="4" y="4" width="40" height="40" fill="#03160A" stroke="#00FF66" strokeWidth="1.8" />
          <rect x="10" y="9" width="4" height="10" fill="#00FF66" opacity="0.5" />
          <rect x="10" y="22" width="4" height="16" fill="#00FF66" />
          <rect x="18" y="13" width="4" height="22" fill="#00FF66" opacity="0.85" />
          <rect x="26" y="8" width="4" height="14" fill="#00FF66" />
          <rect x="26" y="26" width="4" height="12" fill="#00FF66" opacity="0.4" />
          <rect x="34" y="16" width="4" height="22" fill="#00FF66" opacity="0.7" />
        </svg>
      );
    case 'sunset-synth':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
          <defs>
            <linearGradient id="synthSun" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFE600" />
              <stop offset="55%" stopColor="#FF5E62" />
              <stop offset="100%" stopColor="#F72585" />
            </linearGradient>
          </defs>
          <circle cx="24" cy="22" r="15" fill="url(#synthSun)" />
          <rect x="8" y="24" width="32" height="2.5" fill="#190538" />
          <rect x="8" y="29" width="32" height="3" fill="#190538" />
          <path d="M4 38 H44 M10 42 H38" stroke="#4CC9F0" strokeWidth="2" />
        </svg>
      );
    case 'obsidian-magma':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
          <rect x="6" y="6" width="36" height="36" fill="#1E0812" stroke="#FF4D00" strokeWidth="2" />
          <path d="M6 26 L18 20 L26 28 L36 16 L42 22" fill="none" stroke="#FF4D00" strokeWidth="3.5" />
          <path d="M12 36 L22 30 L32 38" fill="none" stroke="#FFB703" strokeWidth="2.5" />
          <circle cx="16" cy="14" r="3" fill="#FFB703" />
        </svg>
      );
    case 'arctic-frost':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
          <g stroke="#67E8F9" strokeWidth="2.5" strokeLinecap="square">
            <line x1="24" y1="6" x2="24" y2="42" />
            <line x1="8" y1="15" x2="40" y2="33" />
            <line x1="40" y1="15" x2="8" y2="33" />
          </g>
          <polygon points="24,16 31,20 31,28 24,32 17,28 17,20" fill="#A5F3FC" opacity="0.65" />
        </svg>
      );
    case 'sakura-vapor':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
          <g fill="#FF70A6">
            <ellipse cx="24" cy="13" rx="6" ry="9" />
            <ellipse cx="35" cy="21" rx="6" ry="9" transform="rotate(72 35 21)" />
            <ellipse cx="31" cy="34" rx="6" ry="9" transform="rotate(144 31 34)" />
            <ellipse cx="17" cy="34" rx="6" ry="9" transform="rotate(216 17 34)" />
            <ellipse cx="13" cy="21" rx="6" ry="9" transform="rotate(288 13 21)" />
          </g>
          <circle cx="24" cy="24" r="5" fill="#FFE6EE" />
        </svg>
      );
    case 'rust-forge':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
          <circle cx="24" cy="24" r="18" fill="#1C0B06" stroke="#F46623" strokeWidth="3" />
          <circle cx="24" cy="24" r="11" fill="none" stroke="#FFB35C" strokeWidth="2.5" strokeDasharray="5 3" />
          <polygon points="24,13 33,24 24,35 15,24" fill="#F46623" />
          <circle cx="24" cy="24" r="4" fill="#FFF5EE" />
        </svg>
      );
    case 'nordic-aurora':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
          <defs>
            <linearGradient id="auroraGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#2DFFC4" />
              <stop offset="55%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#818CF8" />
            </linearGradient>
          </defs>
          <rect x="4" y="4" width="40" height="40" rx="6" fill="#061726" stroke="#2DFFC4" strokeWidth="1.8" />
          <path d="M6 28 Q16 10 26 22 T42 16 L42 36 L6 36 Z" fill="url(#auroraGrad)" opacity="0.88" />
          <circle cx="14" cy="12" r="1.8" fill="#FFFFFF" />
          <circle cx="34" cy="11" r="1.4" fill="#CFFAFE" />
        </svg>
      );
    case 'deep-void':
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
          <circle cx="24" cy="24" r="16" fill="#180E33" stroke="#8B5CF6" strokeWidth="2.5" />
          <ellipse cx="24" cy="24" rx="22" ry="7" fill="none" stroke="#34D399" strokeWidth="2" transform="rotate(-24 24 24)" />
          <circle cx="24" cy="24" r="6" fill="#A78BFA" />
          <circle cx="38" cy="12" r="2.2" fill="#FFFFFF" />
        </svg>
      );
  }
};
