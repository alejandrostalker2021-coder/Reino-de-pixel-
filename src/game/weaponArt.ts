import type { Item } from './types';

export type WeaponRole = 'metal' | 'edge' | 'trim' | 'wood' | 'dark' | 'gem' | 'string' | 'paper' | 'hi';

export interface WeaponLayer {
  d: string;
  role: WeaponRole;
  strokeOnly?: boolean;
  strokeWidth?: number;
  opacity?: number;
}

export interface WeaponArtDef {
  layers: WeaponLayer[];
  holdAngle: number; // default hand angle in radians (in-world)
  scale: number; // visual scale multiplier on hero hand
  glowPos: [number, number]; // local 24x24 point where +7 glow & spark centers
}

export const RARITY_METAL: Record<number, { metal: string; edge: string; trim: string; gem: string; glow: string }> = {
  0: { metal: '#adb5bd', edge: '#e9ecef', trim: '#868e96', gem: '#ced4da', glow: '#e9ecef' }, // Común (Acero gris)
  1: { metal: '#4dabf7', edge: '#d0ebff', trim: '#1971c2', gem: '#74c0fc', glow: '#3b9eff' }, // Mágico (Zafiro)
  2: { metal: '#fcc419', edge: '#fff3bf', trim: '#c97a0e', gem: '#ffe066', glow: '#ffd43b' }, // Raro (Oro)
  3: { metal: '#ff922b', edge: '#ffe8cc', trim: '#c2410c', gem: '#ffa94d', glow: '#ff922b' }, // Legendario (Ámbar ígneo)
  4: { metal: '#ff4d4d', edge: '#ffd6d6', trim: '#8f1111', gem: '#ff8787', glow: '#ff4d4d' }, // Mítico (Carmesí)
};

export const getUpgradeGlowMeta = (up = 0, rarity = 0): { glows: boolean; color: string; intensity: number; sparks: number } => {
  const base = RARITY_METAL[Math.max(0, Math.min(4, rarity))]?.glow || '#ffd43b';
  if (up >= 10) return { glows: true, color: '#fff3bf', intensity: 1.0, sparks: 5 };
  if (up >= 9) return { glows: true, color: rarity >= 4 ? '#ff6b6b' : '#ffd43b', intensity: 0.88, sparks: 4 };
  if (up >= 8) return { glows: true, color: base, intensity: 0.72, sparks: 3 };
  if (up >= 7) return { glows: true, color: base, intensity: 0.56, sparks: 2 };
  return { glows: false, color: base, intensity: 0, sparks: 0 };
};

/**
 * Hand-crafted AnimA ARPG-inspired weapon art definitions (24x24 viewBox, upright tip toward top-right or top).
 * Weapons not directly featured in AnimA (Katar, Guadaña, Grimorio, Esfera, Guantes) draw from classic ARPG/MMO silhouettes.
 */
export const WEAPON_ART: Record<string, WeaponArtDef> = {
  // 1. Espada — Knightly gothic longsword with fuller & winged crossguard
  Espada: {
    holdAngle: 0.42,
    scale: 1.24,
    glowPos: [16, 7],
    layers: [
      { d: 'M18.8 3.2 L19.8 4.2 L10.2 15.2 L8.2 13.2 Z', role: 'metal' },
      { d: 'M19.8 4.2 L19.3 6.2 L10.8 15.8 L9.8 14.8 Z', role: 'edge' },
      { d: 'M17.2 5.4 L10.6 13.2', role: 'dark', strokeOnly: true, strokeWidth: 0.9, opacity: 0.7 },
      { d: 'M6.2 11.4 L12.6 17.8 L11.4 19.0 L5.0 12.6 Z', role: 'trim' },
      { d: 'M5.2 17.4 L7.6 15.0 L9.0 16.4 L6.6 18.8 Z', role: 'wood' },
      { d: 'M4.0 19.6 L5.6 18.0 L6.8 19.2 L5.2 20.8 Z', role: 'gem' },
    ],
  },

  // 2. Mandoble — Colossal gothic greatsword / claymore with spiked ricasso
  Mandoble: {
    holdAngle: 0.48,
    scale: 1.48,
    glowPos: [16, 6],
    layers: [
      { d: 'M20.5 2.0 L21.0 5.5 L11.2 16.5 L7.5 12.8 Z', role: 'metal' },
      { d: 'M20.5 2.0 L21.2 5.6 L11.4 16.7 L10.2 15.5 Z', role: 'edge' },
      { d: 'M17.8 5.2 L10.5 13.5', role: 'dark', strokeOnly: true, strokeWidth: 1.3, opacity: 0.75 },
      { d: 'M12.5 10.2 L13.8 11.4 L12.2 13.0 Z', role: 'hi', opacity: 0.85 },
      { d: 'M4.8 11.6 L12.4 19.2 L11.1 20.5 L3.5 12.9 Z', role: 'trim' },
      { d: 'M3.2 19.0 L6.8 15.4 L8.4 17.0 L4.8 20.6 Z', role: 'wood' },
      { d: 'M2.1 21.0 L3.9 19.2 L5.2 20.5 L3.4 22.3 Z', role: 'gem' },
      { d: 'M8.0 14.5 L9.3 13.2 L10.3 14.2 L9.0 15.5 Z', role: 'gem' },
    ],
  },

  // 3. Hacha — Heavy double-bitted executioner battleaxe
  Hacha: {
    holdAngle: 0.45,
    scale: 1.32,
    glowPos: [15, 7],
    layers: [
      { d: 'M5.0 19.5 L18.5 6.0 L19.8 7.3 L6.3 20.8 Z', role: 'wood' },
      { d: 'M13.2 2.4 C18.5 2.6 21.6 6.2 21.2 11.6 L17.6 9.8 L15.2 7.4 Z', role: 'metal' },
      { d: 'M14.2 3.2 C18.4 3.6 20.5 6.6 20.2 10.8', role: 'edge', strokeOnly: true, strokeWidth: 1.3 },
      { d: 'M6.8 8.6 C10.4 4.8 13.8 4.4 15.6 6.6 L13.0 10.2 L10.2 12.8 Z', role: 'metal' },
      { d: 'M7.8 8.8 C10.5 5.8 13.2 5.4 14.6 7.0', role: 'edge', strokeOnly: true, strokeWidth: 1.1 },
      { d: 'M14.5 7.5 L16.5 5.5 L18.0 7.0 L16.0 9.0 Z', role: 'trim' },
      { d: 'M4.0 19.5 L6.0 17.5 L7.5 19.0 L5.5 21.0 Z', role: 'trim' },
    ],
  },

  // 4. Lanza — Ornate winged halberd/partizan spear with pennant
  Lanza: {
    holdAngle: -0.35,
    scale: 1.5,
    glowPos: [18, 4],
    layers: [
      { d: 'M3.0 21.0 L17.4 6.6 L18.5 7.7 L4.1 22.1 Z', role: 'wood' },
      { d: 'M14.0 8.8 L16.2 11.0 L15.0 14.5 L12.4 10.8 Z', role: 'gem', opacity: 0.9 },
      { d: 'M21.2 2.4 L18.2 9.2 L15.2 6.2 Z', role: 'metal' },
      { d: 'M21.2 2.4 L19.4 7.8 L17.4 6.0 Z', role: 'edge' },
      { d: 'M14.2 5.6 L16.0 6.8 L14.8 8.2 L13.2 6.6 Z', role: 'trim' },
      { d: 'M16.8 9.2 L18.4 8.0 L19.0 9.8 L17.4 10.2 Z', role: 'trim' },
      { d: 'M2.6 20.6 L4.2 19.0 L5.2 20.0 L3.6 21.6 Z', role: 'trim' },
    ],
  },

  // 5. Maza — Flanged gothic war-mace
  Maza: {
    holdAngle: 0.44,
    scale: 1.24,
    glowPos: [16, 7],
    layers: [
      { d: 'M4.5 19.5 L14.6 9.4 L16.2 11.0 L6.1 21.1 Z', role: 'wood' },
      { d: 'M12.5 5.2 L18.8 11.5 L16.2 12.8 L11.2 7.8 Z', role: 'trim' },
      { d: 'M13.5 3.6 L20.4 10.5 L18.6 12.4 L11.6 5.4 Z', role: 'metal' },
      { d: 'M17.2 2.6 L18.6 5.2 L15.8 5.2 Z', role: 'edge' },
      { d: 'M21.4 6.8 L18.8 5.4 L18.8 8.2 Z', role: 'edge' },
      { d: 'M14.8 6.4 L17.6 9.2 L16.4 10.4 L13.6 7.6 Z', role: 'gem' },
      { d: 'M3.8 19.2 L5.8 17.2 L7.2 18.6 L5.2 20.6 Z', role: 'trim' },
    ],
  },

  // 6. Martillo — Colossal paladin warhammer / maul
  Martillo: {
    holdAngle: 0.44,
    scale: 1.38,
    glowPos: [16, 6],
    layers: [
      { d: 'M4.0 20.0 L15.6 8.4 L17.2 10.0 L5.6 21.6 Z', role: 'wood' },
      { d: 'M11.6 2.8 L21.2 12.4 L17.6 16.0 L8.0 6.4 Z', role: 'metal' },
      { d: 'M12.6 2.2 L21.8 11.4 L20.4 12.8 L11.2 3.6 Z', role: 'edge' },
      { d: 'M8.0 6.4 L11.4 3.0 L12.8 4.4 L9.4 7.8 Z', role: 'trim' },
      { d: 'M16.2 14.6 L19.6 11.2 L21.0 12.6 L17.6 16.0 Z', role: 'trim' },
      { d: 'M13.5 7.4 L16.4 10.3 L15.2 11.5 L12.3 8.6 Z', role: 'gem' },
      { d: 'M3.2 19.6 L5.4 17.4 L6.8 18.8 L4.6 21.0 Z', role: 'trim' },
    ],
  },

  // 7. Daga — Curved assassin dirk / stiletto
  Daga: {
    holdAngle: 0.35,
    scale: 1.12,
    glowPos: [16, 8],
    layers: [
      { d: 'M18.0 4.6 C18.5 8.5 16.2 11.6 11.6 14.2 L9.8 12.4 C13.2 9.4 15.8 6.8 18.0 4.6 Z', role: 'metal' },
      { d: 'M18.0 4.6 C17.8 8.0 15.6 10.8 11.8 13.4', role: 'edge', strokeOnly: true, strokeWidth: 1.2 },
      { d: 'M8.0 11.4 L12.8 16.2 L11.8 17.2 L7.0 12.4 Z', role: 'trim' },
      { d: 'M6.4 16.6 L9.0 14.0 L10.2 15.2 L7.6 17.8 Z', role: 'wood' },
      { d: 'M5.2 18.2 L6.6 16.8 L7.6 17.8 L6.2 19.2 Z', role: 'gem' },
    ],
  },

  // 8. Katar — Classic RO/ARPG twin-bar triangular punching claw blade
  Katar: {
    holdAngle: 0.3,
    scale: 1.16,
    glowPos: [17, 6],
    layers: [
      { d: 'M20.2 3.8 L15.2 13.4 L10.6 8.8 Z', role: 'metal' },
      { d: 'M20.2 3.8 L15.2 13.4 L14.0 12.2 Z', role: 'edge' },
      { d: 'M17.2 6.8 L12.8 11.2', role: 'gem', strokeOnly: true, strokeWidth: 1.1 },
      { d: 'M9.8 8.2 L16.0 14.4 L14.8 15.6 L8.6 9.4 Z', role: 'trim' },
      { d: 'M5.2 13.6 L9.8 9.0 L10.8 10.0 L6.2 14.6 Z', role: 'dark' },
      { d: 'M9.6 18.0 L14.2 13.4 L15.2 14.4 L10.6 19.0 Z', role: 'dark' },
      { d: 'M6.8 14.8 L9.4 17.4 L8.4 18.4 L5.8 15.8 Z', role: 'wood' },
    ],
  },

  // 9. Espadas Dobles — Matched crossed twin scimitars
  'Espadas Dobles': {
    holdAngle: 0.38,
    scale: 1.18,
    glowPos: [12, 8],
    layers: [
      // Left-leaning blade
      { d: 'M4.5 3.5 C6.8 6.8 9.2 10.5 13.8 15.0 L12.4 16.4 C7.8 11.8 5.2 8.2 4.5 3.5 Z', role: 'metal' },
      { d: 'M4.5 3.5 C7.0 7.2 9.4 10.6 13.4 14.6', role: 'edge', strokeOnly: true, strokeWidth: 1.1 },
      // Right-leaning blade
      { d: 'M19.5 3.5 C17.2 6.8 14.8 10.5 10.2 15.0 L11.6 16.4 C16.2 11.8 18.8 8.2 19.5 3.5 Z', role: 'metal' },
      { d: 'M19.5 3.5 C17.0 7.2 14.6 10.6 10.6 14.6', role: 'edge', strokeOnly: true, strokeWidth: 1.1 },
      // Crossguards & hilts
      { d: 'M10.4 13.6 L15.4 18.6 L14.2 19.8 L9.2 14.8 Z', role: 'trim' },
      { d: 'M13.6 13.6 L8.6 18.6 L9.8 19.8 L14.8 14.8 Z', role: 'trim' },
      { d: 'M14.8 19.0 L17.6 16.2 L18.8 17.4 L16.0 20.2 Z', role: 'wood' },
      { d: 'M9.2 19.0 L6.4 16.2 L5.2 17.4 L8.0 20.2 Z', role: 'wood' },
    ],
  },

  // 10. Arco — Recurve fantasy bow with horn tips, glowing string & nocked arrow
  Arco: {
    holdAngle: -0.1,
    scale: 1.32,
    glowPos: [14, 12],
    layers: [
      { d: 'M8.0 2.5 C15.8 5.2 18.2 10.0 18.2 12.0 C18.2 14.0 15.8 18.8 8.0 21.5 L6.8 19.8 C12.8 17.4 15.0 13.8 15.0 12.0 C15.0 10.2 12.8 6.6 6.8 4.2 Z', role: 'wood' },
      { d: 'M8.0 2.5 C13.5 4.4 16.5 7.8 17.4 10.2', role: 'trim', strokeOnly: true, strokeWidth: 1.3 },
      { d: 'M8.0 21.5 C13.5 19.6 16.5 16.2 17.4 13.8', role: 'trim', strokeOnly: true, strokeWidth: 1.3 },
      { d: 'M7.4 3.4 L7.4 20.6', role: 'string', strokeOnly: true, strokeWidth: 0.9 },
      // Nocked arrow
      { d: 'M5.5 12.0 L20.0 12.0', role: 'edge', strokeOnly: true, strokeWidth: 1.1 },
      { d: 'M21.8 12.0 L18.4 10.2 L18.4 13.8 Z', role: 'metal' },
      { d: 'M15.8 10.2 L17.6 10.2 L17.6 13.8 L15.8 13.8 Z', role: 'gem' },
    ],
  },

  // 11. Ballesta — Heavy mechanical arbalest crossbow
  Ballesta: {
    holdAngle: 0.05,
    scale: 1.24,
    glowPos: [17, 9],
    layers: [
      { d: 'M3.5 16.8 L17.5 6.8 L19.2 8.8 L5.2 18.8 Z', role: 'wood' },
      { d: 'M10.5 3.6 C14.5 5.4 17.8 8.6 19.6 13.6 L17.8 14.4 C16.0 10.2 13.2 7.4 9.6 5.6 Z', role: 'metal' },
      { d: 'M10.0 4.6 L18.7 13.9', role: 'string', strokeOnly: true, strokeWidth: 0.9 },
      { d: 'M10.4 12.6 L18.8 6.6', role: 'edge', strokeOnly: true, strokeWidth: 1.2 },
      { d: 'M20.6 5.2 L17.2 6.0 L18.8 8.4 Z', role: 'gem' },
      { d: 'M14.4 8.2 L16.2 10.0 L14.8 11.4 L13.0 9.6 Z', role: 'trim' },
    ],
  },

  // 12. Bastón — Ornate sorcerer staff with floating arcane crystal
  Bastón: {
    holdAngle: 0.38,
    scale: 1.44,
    glowPos: [17.5, 6],
    layers: [
      { d: 'M4.0 21.0 L15.2 9.8 L16.6 11.2 L5.4 22.4 Z', role: 'wood' },
      { d: 'M13.6 9.6 C12.0 6.8 13.8 3.2 17.2 2.8 L16.6 5.2 C15.0 5.4 14.6 7.0 15.6 8.4 Z', role: 'trim' },
      { d: 'M16.2 11.8 C19.4 11.8 21.6 9.2 21.2 6.0 L19.2 6.6 C19.4 8.2 18.2 9.6 16.4 9.8 Z', role: 'trim' },
      { d: 'M17.5 3.4 L20.0 6.0 L17.5 8.8 L15.0 6.0 Z', role: 'gem' },
      { d: 'M17.5 4.4 L18.7 6.0 L17.5 7.4 L16.3 6.0 Z', role: 'hi', opacity: 0.9 },
      { d: 'M3.2 20.6 L5.2 18.6 L6.4 19.8 L4.4 21.8 Z', role: 'trim' },
    ],
  },

  // 13. Varita — Slender spiral mage wand with star tip
  Varita: {
    holdAngle: 0.42,
    scale: 1.18,
    glowPos: [18, 6],
    layers: [
      { d: 'M5.5 18.5 L16.2 7.8 L17.3 8.9 L6.6 19.6 Z', role: 'wood' },
      { d: 'M13.6 8.4 L16.8 11.6 L15.8 12.6 L12.6 9.4 Z', role: 'trim' },
      { d: 'M18.2 2.2 L19.2 5.2 L22.0 6.2 L19.2 7.2 L18.2 10.2 L17.2 7.2 L14.4 6.2 L17.2 5.2 Z', role: 'gem' },
      { d: 'M18.2 4.2 L19.4 6.2 L18.2 8.2 L17.0 6.2 Z', role: 'hi', opacity: 0.95 },
    ],
  },

  // 14. Grimorio — Gothic hovering spellbook with glowing rune
  Grimorio: {
    holdAngle: 0.0,
    scale: 1.18,
    glowPos: [12, 11],
    layers: [
      { d: 'M4.2 5.2 L17.8 3.6 L19.8 17.6 L6.2 19.8 Z', role: 'trim' },
      { d: 'M5.6 6.4 L16.8 5.0 L18.4 16.4 L7.2 18.4 Z', role: 'metal' },
      { d: 'M6.2 19.8 L19.8 17.6 L20.4 19.6 L6.8 21.6 Z', role: 'paper' },
      { d: 'M12.0 7.6 L14.8 11.6 L12.0 15.4 L9.2 11.6 Z', role: 'gem' },
      { d: 'M12.0 9.6 L13.4 11.6 L12.0 13.6 L10.6 11.6 Z', role: 'hi', opacity: 0.9 },
      { d: 'M16.8 10.4 L19.8 10.0 L20.1 12.2 L17.1 12.6 Z', role: 'trim' },
    ],
  },

  // 15. Esfera — Astrolabe arcane orb with orbiting metallic rings
  Esfera: {
    holdAngle: 0.0,
    scale: 1.16,
    glowPos: [12, 12],
    layers: [
      { d: 'M4.5 14.5 C3.5 9.8 11.5 4.8 18.2 7.5 C21.8 9.0 19.5 16.2 11.0 17.8 C7.0 18.5 5.2 17.2 4.5 14.5 Z', role: 'trim', strokeOnly: true, strokeWidth: 1.6 },
      { d: 'M12 5.8 C15.4 5.8 18.2 8.6 18.2 12.0 C18.2 15.4 15.4 18.2 12.0 18.2 C8.6 18.2 5.8 15.4 5.8 12.0 C5.8 8.6 8.6 5.8 12.0 5.8 Z', role: 'gem' },
      { d: 'M12 7.6 C14.4 7.6 16.4 9.6 16.4 12.0 C16.4 13.8 15.2 15.3 13.6 16.0 C14.4 13.8 13.2 10.0 9.8 8.8 C10.4 8.0 11.2 7.6 12.0 7.6 Z', role: 'hi', opacity: 0.72 },
      { d: 'M3.8 9.2 C7.8 4.4 16.2 4.4 20.2 9.2', role: 'edge', strokeOnly: true, strokeWidth: 1.2 },
    ],
  },

  // 16. Vara — Ceremonial priestly sun-scepter with golden halo
  Vara: {
    holdAngle: 0.38,
    scale: 1.38,
    glowPos: [17, 6.5],
    layers: [
      { d: 'M4.5 20.5 L15.5 9.5 L16.8 10.8 L5.8 21.8 Z', role: 'wood' },
      { d: 'M13.2 5.8 C14.6 3.2 18.6 3.2 20.2 5.8 C21.8 8.4 19.6 11.4 16.6 11.4 C13.6 11.4 11.8 8.4 13.2 5.8 Z', role: 'trim', strokeOnly: true, strokeWidth: 1.8 },
      { d: 'M16.8 3.6 L18.2 6.8 L21.0 7.2 L18.2 8.2 L16.8 11.0 L15.4 8.2 L12.6 7.2 L15.4 6.8 Z', role: 'gem' },
      { d: 'M16.8 5.6 L17.8 7.2 L16.8 8.8 L15.8 7.2 Z', role: 'hi', opacity: 0.9 },
      { d: 'M3.8 20.2 L5.8 18.2 L7.0 19.4 L5.0 21.4 Z', role: 'trim' },
    ],
  },

  // 17. Guadaña — Grim Necromancer war-scythe with curved crescent blade
  Guadaña: {
    holdAngle: 0.32,
    scale: 1.5,
    glowPos: [11, 5.5],
    layers: [
      { d: 'M4.8 21.5 L17.8 6.5 L19.1 7.6 L6.1 22.6 Z', role: 'wood' },
      { d: 'M19.8 6.6 C14.8 1.2 7.2 1.8 2.8 8.2 C7.8 5.8 13.6 5.6 18.0 8.8 Z', role: 'metal' },
      { d: 'M19.4 6.8 C14.8 2.4 7.8 2.8 3.8 8.0', role: 'edge', strokeOnly: true, strokeWidth: 1.5 },
      { d: 'M16.6 5.8 L19.4 8.2 L17.8 10.0 L15.0 7.6 Z', role: 'trim' },
      { d: 'M17.2 6.8 L18.6 8.0 L17.6 9.0 L16.2 7.8 Z', role: 'gem' },
      { d: 'M3.8 20.6 L6.2 18.6 L7.4 19.8 L5.0 21.8 Z', role: 'trim' },
    ],
  },

  // 18. Guantes — Armored martial cestus / spiked gauntlets
  Guantes: {
    holdAngle: 0.0,
    scale: 1.12,
    glowPos: [12, 9],
    layers: [
      { d: 'M6.0 13.5 L17.5 13.5 L18.5 19.2 L5.0 19.2 Z', role: 'wood' },
      { d: 'M6.0 7.5 C6.0 5.6 18.0 5.6 18.0 7.5 L18.0 13.8 L6.0 13.8 Z', role: 'metal' },
      { d: 'M6.2 10.6 L17.8 10.6 L17.8 12.6 L6.2 12.6 Z', role: 'trim' },
      { d: 'M8.0 5.0 L9.4 7.8 L6.6 7.8 Z', role: 'edge' },
      { d: 'M12.0 4.4 L13.4 7.8 L10.6 7.8 Z', role: 'edge' },
      { d: 'M16.0 5.0 L17.4 7.8 L14.6 7.8 Z', role: 'edge' },
      { d: 'M9.8 15.2 L14.2 15.2 L14.2 17.6 L9.8 17.6 Z', role: 'gem' },
    ],
  },
};

export function resolveWeaponRoleColor(role: WeaponRole, rarity: number): string {
  const pal = RARITY_METAL[Math.max(0, Math.min(4, rarity))] || RARITY_METAL[0];
  switch (role) {
    case 'metal':
      return pal.metal;
    case 'edge':
      return pal.edge;
    case 'trim':
      return pal.trim;
    case 'gem':
      return pal.gem;
    case 'wood':
      return '#6d472b';
    case 'dark':
      return '#1a1e26';
    case 'string':
      return rarity >= 2 ? pal.edge : '#e9ecef';
    case 'paper':
      return '#f2e8cf';
    case 'hi':
      return '#ffffff';
  }
}

export function getWeaponArtDef(w?: Pick<Item, 'wt'> | string | null): WeaponArtDef {
  const key = typeof w === 'string' ? w : w?.wt || 'Espada';
  return WEAPON_ART[key] || WEAPON_ART.Espada;
}
