import React from 'react';
import type { SkillDmgType, SkillIconKey } from '../game/types';

interface SkillIconProps {
  icon: SkillIconKey;
  accent: string;
  bg: [string, string];
  dmgType?: SkillDmgType;
  size?: number;
  className?: string;
}

const DMG_PIP_COLOR: Record<SkillDmgType, string> = {
  phys: '#ff922b',
  mag: '#c77dff',
  true: '#f8f9fa',
};

const renderGlyph = (icon: SkillIconKey, accent: string) => {
  switch (icon) {
    case 'slash':
      return (
        <>
          <path d="M7 25C10 15 17 8 26 6C20 13 15 18 11 26Z" fill={accent} stroke="#0a0d14" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M8 24C12 16 18 10 25 7" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" fill="none" />
          <path d="M6 21L13 27" stroke="#d4ab4e" strokeWidth="2.2" strokeLinecap="round" />
        </>
      );
    case 'whirl':
      return (
        <>
          <path d="M16 6C22 6 26 10 26 15C26 20 21 23 16 23" stroke={accent} strokeWidth="3.2" strokeLinecap="round" fill="none" />
          <path d="M16 26C10 26 6 22 6 17C6 12 11 9 16 9" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          <polygon points="16,3 20,8 14,8" fill={accent} />
          <polygon points="16,29 12,24 18,24" fill="#fff" />
        </>
      );
    case 'meteor':
      return (
        <>
          <path d="M6 22L20 6L26 12L12 26Z" fill={accent} opacity="0.55" />
          <path d="M10 19L23 6" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="11" cy="21" r="6.2" fill={accent} stroke="#0a0d14" strokeWidth="1.6" />
          <circle cx="9.5" cy="19.5" r="2.2" fill="#fff6cc" />
        </>
      );
    case 'dash':
      return (
        <>
          <path d="M5 12H16M4 16H14M6 20H13" stroke={accent} strokeWidth="2.2" strokeLinecap="round" opacity="0.7" />
          <path d="M14 8L26 16L14 24L17 16Z" fill={accent} stroke="#0a0d14" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M18 16H24" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
        </>
      );
    case 'chain':
      return (
        <>
          <rect x="6" y="13" width="9" height="6" rx="3" stroke={accent} strokeWidth="2.4" fill="none" transform="rotate(-35 10.5 16)" />
          <rect x="17" y="13" width="9" height="6" rx="3" stroke="#fff" strokeWidth="2.2" fill="none" transform="rotate(-35 21.5 16)" />
          <line x1="12" y1="18" x2="20" y2="14" stroke="#ffe066" strokeWidth="2" strokeLinecap="round" />
        </>
      );
    case 'banner':
      return (
        <>
          <line x1="9" y1="5" x2="9" y2="27" stroke="#f4efe6" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M9 7H24L20 12.5L24 18H9Z" fill={accent} stroke="#0a0d14" strokeWidth="1.5" strokeLinejoin="round" />
          <polygon points="15,10 17,12.5 15,15 13,12.5" fill="#fff6cc" />
        </>
      );
    case 'dagger':
      return (
        <>
          <path d="M25 6L12 19L15 22L26 8Z" fill={accent} stroke="#0a0d14" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M24 7L14 18" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M9 17L17 25" stroke="#d4ab4e" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="7" y1="25" x2="12" y2="20" stroke="#f4efe6" strokeWidth="2.6" strokeLinecap="round" />
        </>
      );
    case 'fan':
      return (
        <>
          <polygon points="16,25 6,12 10,9" fill={accent} stroke="#0a0d14" strokeWidth="1.2" />
          <polygon points="16,25 14,6 18,6" fill="#fff" stroke="#0a0d14" strokeWidth="1.2" />
          <polygon points="16,25 22,9 26,12" fill={accent} stroke="#0a0d14" strokeWidth="1.2" />
          <circle cx="16" cy="24" r="2.2" fill="#d4ab4e" />
        </>
      );
    case 'trap':
      return (
        <>
          <ellipse cx="16" cy="18" rx="10" ry="6.5" fill="none" stroke={accent} strokeWidth="2.4" />
          <path d="M8 17L10 12L12.5 16L16 11L19.5 16L22 12L24 17" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round" fill="none" />
          <circle cx="16" cy="18" r="2.3" fill={accent} />
        </>
      );
    case 'shadow':
      return (
        <>
          <path d="M16 5C10 5 6 10 6 16C6 21 9 25 13 26L16 22L19 26C23 25 26 21 26 16C26 10 22 5 16 5Z" fill="#0b0912" stroke={accent} strokeWidth="2" />
          <ellipse cx="12.5" cy="14" rx="2.2" ry="1.4" fill="#fff" />
          <ellipse cx="19.5" cy="14" rx="2.2" ry="1.4" fill="#fff" />
        </>
      );
    case 'ricochet':
      return (
        <>
          <polyline points="5,22 13,8 20,21 27,9" stroke={accent} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="13" cy="8" r="2.4" fill="#fff" />
          <circle cx="20" cy="21" r="2.4" fill="#fff" />
          <polygon points="27,5 29,12 23,10" fill={accent} />
        </>
      );
    case 'veil':
      return (
        <>
          <path d="M6 21C9 12 13 7 16 7C19 7 23 12 26 21C22 19 19 22 16 24C13 22 10 19 6 21Z" fill={accent} opacity="0.85" stroke="#0a0d14" strokeWidth="1.5" />
          <path d="M11 14C13 11 19 11 21 14" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" fill="none" />
        </>
      );
    case 'orb':
      return (
        <>
          <circle cx="16" cy="16" r="8.5" fill={accent} stroke="#0a0d14" strokeWidth="1.6" />
          <circle cx="13" cy="13" r="3" fill="#fff" opacity="0.9" />
          <ellipse cx="16" cy="16" rx="12" ry="4.5" stroke="#fff" strokeWidth="1.4" fill="none" transform="rotate(-24 16 16)" opacity="0.85" />
        </>
      );
    case 'nova':
      return (
        <>
          <polygon
            points="16,3 19,11 28,9 22,16 28,23 19,21 16,29 13,21 4,23 10,16 4,9 13,11"
            fill={accent}
            stroke="#0a0d14"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          <circle cx="16" cy="16" r="4.2" fill="#fff" />
        </>
      );
    case 'blink':
      return (
        <>
          <path d="M8 10L16 6L24 10L20 16L24 22L16 26L8 22L12 16Z" fill={accent} opacity="0.7" stroke="#0a0d14" strokeWidth="1.4" />
          <path d="M16 7V25M8 16H24" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
        </>
      );
    case 'bolt':
      return (
        <polygon
          points="19,4 8,17 15,17 13,28 24,14 17,14"
          fill={accent}
          stroke="#0a0d14"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      );
    case 'rune':
      return (
        <>
          <polygon points="16,4 26,10 26,22 16,28 6,22 6,10" fill="none" stroke={accent} strokeWidth="2.2" />
          <polygon points="16,9 22,16 16,23 10,16" fill={accent} opacity="0.8" stroke="#fff" strokeWidth="1.2" />
          <circle cx="16" cy="16" r="2" fill="#fff" />
        </>
      );
    case 'judgment':
      return (
        <>
          <path d="M14 4H18V20H14Z" fill={accent} stroke="#0a0d14" strokeWidth="1.3" />
          <path d="M9 19H23L16 28Z" fill="#fff6cc" stroke="#0a0d14" strokeWidth="1.4" strokeLinejoin="round" />
          <line x1="10" y1="10" x2="22" y2="10" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
        </>
      );
    case 'halo':
      return (
        <>
          <ellipse cx="16" cy="11" rx="9" ry="3.5" stroke={accent} strokeWidth="2.6" fill="none" />
          <path d="M16 16V26M11 21H21" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" />
        </>
      );
    case 'pillar':
      return (
        <>
          <rect x="11" y="4" width="10" height="22" fill={accent} opacity="0.85" stroke="#0a0d14" strokeWidth="1.2" />
          <rect x="14" y="4" width="4" height="22" fill="#fff" opacity="0.9" />
          <ellipse cx="16" cy="25" rx="10" ry="3.2" fill="none" stroke="#fff" strokeWidth="1.8" />
        </>
      );
    case 'wings':
      return (
        <>
          <path d="M15 20C10 19 5 14 4 7C9 9 13 12 15 16Z" fill={accent} stroke="#0a0d14" strokeWidth="1.3" />
          <path d="M17 20C22 19 27 14 28 7C23 9 19 12 17 16Z" fill={accent} stroke="#0a0d14" strokeWidth="1.3" />
          <circle cx="16" cy="19" r="3.4" fill="#fff6cc" stroke="#0a0d14" strokeWidth="1.2" />
        </>
      );
    case 'link':
      return (
        <>
          <circle cx="9" cy="21" r="4" fill={accent} stroke="#0a0d14" strokeWidth="1.4" />
          <circle cx="23" cy="11" r="4" fill={accent} stroke="#0a0d14" strokeWidth="1.4" />
          <path d="M12 19L20 13" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeDasharray="2 2.5" />
          <circle cx="16" cy="16" r="2.2" fill="#fff" />
        </>
      );
    case 'prayer':
      return (
        <>
          <path d="M16 5L19 12L27 13L21 18L23 26L16 22L9 26L11 18L5 13L13 12Z" fill={accent} stroke="#0a0d14" strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="16" cy="16" r="3" fill="#fff" />
        </>
      );
    case 'hammer':
      return (
        <>
          <line x1="9" y1="25" x2="18" y2="12" stroke="#d4ab4e" strokeWidth="3" strokeLinecap="round" />
          <rect x="11" y="5" width="14" height="8" rx="1.5" fill={accent} stroke="#0a0d14" strokeWidth="1.6" transform="rotate(32 18 9)" />
          <path d="M15 7L22 11" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" />
        </>
      );
    case 'spear':
      return (
        <>
          <line x1="6" y1="26" x2="21" y2="11" stroke="#d4ab4e" strokeWidth="2.6" strokeLinecap="round" />
          <polygon points="27,5 17,9 23,15" fill={accent} stroke="#0a0d14" strokeWidth="1.5" strokeLinejoin="round" />
          <line x1="20" y1="11" x2="25" y2="7" stroke="#fff" strokeWidth="1.3" />
        </>
      );
    case 'arrow':
      return (
        <>
          <line x1="6" y1="25" x2="24" y2="8" stroke="#f4efe6" strokeWidth="2.4" strokeLinecap="round" />
          <polygon points="27,5 19,8 24,13" fill={accent} stroke="#0a0d14" strokeWidth="1.3" />
          <path d="M6 21L10 25M5 24L8 27" stroke={accent} strokeWidth="2" strokeLinecap="round" />
        </>
      );
    case 'volley':
      return (
        <>
          <line x1="5" y1="15" x2="16" y2="5" stroke="#f4efe6" strokeWidth="2" strokeLinecap="round" />
          <line x1="8" y1="23" x2="22" y2="9" stroke={accent} strokeWidth="2.4" strokeLinecap="round" />
          <line x1="15" y1="26" x2="27" y2="14" stroke="#f4efe6" strokeWidth="2" strokeLinecap="round" />
          <polygon points="24,7 19,9 22,12" fill="#fff" />
        </>
      );
    case 'anchor':
      return (
        <>
          <circle cx="16" cy="7.5" r="2.6" stroke="#fff" strokeWidth="2" fill="none" />
          <line x1="16" y1="10" x2="16" y2="25" stroke={accent} strokeWidth="2.8" strokeLinecap="round" />
          <line x1="11" y1="14" x2="21" y2="14" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M7 19C8 24 12 26 16 26C20 26 24 24 25 19" stroke={accent} strokeWidth="2.6" strokeLinecap="round" fill="none" />
        </>
      );
    case 'skull':
      return (
        <>
          <path d="M16 5C10 5 7 9 7 14C7 17.5 8.5 19.5 11 20.5V25H21V20.5C23.5 19.5 25 17.5 25 14C25 9 22 5 16 5Z" fill={accent} stroke="#0a0d14" strokeWidth="1.6" />
          <circle cx="12.5" cy="14" r="2.4" fill="#0a0d14" />
          <circle cx="19.5" cy="14" r="2.4" fill="#0a0d14" />
          <line x1="14" y1="22" x2="14" y2="25" stroke="#0a0d14" strokeWidth="1.4" />
          <line x1="18" y1="22" x2="18" y2="25" stroke="#0a0d14" strokeWidth="1.4" />
        </>
      );
    case 'flame':
      return (
        <>
          <path d="M16 4C18 10 24 11 24 18C24 23 20.5 27 16 27C11.5 27 8 23 8 18C8 14 10.5 11 12 10C12 12 13.5 13 14 13C13 9 14.5 6 16 4Z" fill={accent} stroke="#0a0d14" strokeWidth="1.5" />
          <path d="M16 14C17.5 17 19.5 18 19.5 21C19.5 23.2 18 25 16 25C14 25 12.5 23.2 12.5 21C12.5 18.8 14.5 17 16 14Z" fill="#fff3bf" />
        </>
      );
    case 'frost':
      return (
        <>
          <line x1="16" y1="4" x2="16" y2="28" stroke={accent} strokeWidth="2.4" strokeLinecap="round" />
          <line x1="6" y1="10" x2="26" y2="22" stroke={accent} strokeWidth="2.4" strokeLinecap="round" />
          <line x1="26" y1="10" x2="6" y2="22" stroke={accent} strokeWidth="2.4" strokeLinecap="round" />
          <polygon points="16,11 20,16 16,21 12,16" fill="#fff" stroke="#0a0d14" strokeWidth="1.2" />
        </>
      );
    case 'chrono':
      return (
        <>
          <path d="M9 6H23L16 16L23 26H9L16 16Z" fill={accent} opacity="0.85" stroke="#0a0d14" strokeWidth="1.6" strokeLinejoin="round" />
          <line x1="7" y1="6" x2="25" y2="6" stroke="#f2cf78" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="7" y1="26" x2="25" y2="26" stroke="#f2cf78" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="16" cy="21" r="2" fill="#fff" />
        </>
      );
    case 'fist':
      return (
        <>
          <rect x="8" y="10" width="16" height="14" rx="4" fill={accent} stroke="#0a0d14" strokeWidth="1.6" />
          <path d="M12 10V15M16 10V15M20 10V15" stroke="#0a0d14" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M6 12L4 7M26 12L28 7" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
        </>
      );
    case 'claw':
      return (
        <>
          <path d="M8 6C10 13 9 20 7 26" stroke={accent} strokeWidth="2.8" strokeLinecap="round" fill="none" />
          <path d="M16 5C18 12 17 20 15 27" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" fill="none" />
          <path d="M24 6C25 13 24 20 22 26" stroke={accent} strokeWidth="2.8" strokeLinecap="round" fill="none" />
        </>
      );
    case 'vine':
      return (
        <>
          <path d="M7 26C8 17 15 17 16 10C17 7 21 6 24 7" stroke={accent} strokeWidth="2.8" strokeLinecap="round" fill="none" />
          <ellipse cx="12" cy="14" rx="4" ry="2.2" fill="#8ce99a" stroke="#0a0d14" strokeWidth="1.2" transform="rotate(-30 12 14)" />
          <ellipse cx="21" cy="18" rx="4" ry="2.2" fill="#8ce99a" stroke="#0a0d14" strokeWidth="1.2" transform="rotate(28 21 18)" />
        </>
      );
    case 'shield':
      return (
        <>
          <path d="M16 4L26 8V15C26 21 21.5 25.5 16 28C10.5 25.5 6 21 6 15V8Z" fill={accent} stroke="#0a0d14" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M16 8V24M10 14H22" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
        </>
      );
    case 'execute':
      return (
        <>
          <path d="M6 26L26 6M6 6L26 26" stroke={accent} strokeWidth="3.2" strokeLinecap="round" />
          <polygon points="16,9 23,16 16,23 9,16" fill="#0a0d14" stroke="#fff" strokeWidth="1.8" />
          <circle cx="16" cy="16" r="2.6" fill="#ff6b6b" />
        </>
      );
    case 'heal':
      return (
        <>
          <rect x="12.5" y="6" width="7" height="20" rx="1.5" fill={accent} stroke="#0a0d14" strokeWidth="1.4" />
          <rect x="6" y="12.5" width="20" height="7" rx="1.5" fill={accent} stroke="#0a0d14" strokeWidth="1.4" />
          <rect x="14.5" y="9" width="3" height="14" rx="1" fill="#fff" opacity="0.7" />
        </>
      );
  }
};

export const SkillIcon: React.FC<SkillIconProps> = ({
  icon,
  accent,
  bg,
  dmgType,
  size = 44,
  className = '',
}) => {
  const gradId = `sg-${icon}-${bg[0].replace('#', '')}-${bg[1].replace('#', '')}`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      className={`block shrink-0 ${className}`}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={gradId} cx="50%" cy="38%" r="70%">
          <stop offset="0%" stopColor={bg[1]} />
          <stop offset="100%" stopColor={bg[0]} />
        </radialGradient>
      </defs>
      <rect x="0" y="0" width="32" height="32" fill={`url(#${gradId})`} />
      {/* Subtle inner frame */}
      <rect x="1" y="1" width="30" height="30" fill="none" stroke={accent} strokeOpacity="0.32" strokeWidth="1" />
      {renderGlyph(icon, accent)}
      {dmgType && (
        dmgType === 'true' ? (
          <polygon
            points="27,23 30,26 27,29 24,26"
            fill={DMG_PIP_COLOR.true}
            stroke="#0a0d14"
            strokeWidth="1"
          />
        ) : (
          <circle
            cx="27"
            cy="26"
            r="2.7"
            fill={DMG_PIP_COLOR[dmgType]}
            stroke="#0a0d14"
            strokeWidth="1"
          />
        )
      )}
    </svg>
  );
};
