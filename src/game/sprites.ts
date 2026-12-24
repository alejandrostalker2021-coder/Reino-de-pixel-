import type { ClassName, Item, NPC, Player, RaceName } from './types';
import { RACES, RC } from './data';
import { getUpgradeGlowMeta, getWeaponArtDef, resolveWeaponRoleColor } from './weaponArt';

// Legacy ASCII art keys preserved as type/identity references across engine & data
export const HUM = [
  '......hhhh......',
  '.....hhhhhh.....',
  '....hhhhhhhh....',
  '....hssssssh....',
  '....ssessess....',
  '....ssssssss....',
  '.....ssssss.....',
  '....daaaaaad....',
  '..daaaaaaaaaad..',
  '..daadaaaadaadw.',
  '..da.daaaad.adw.',
  '..ss.aaaaaa.sswl',
  '..ss.ddddddsssw.',
  '.....aaaaaa...w.',
  '.....aad.aa.....',
  '.....aa..aa.....',
  '.....aa..aa.....',
  '.....dd..dd.....',
  '.....bb..bb.....',
  '....bbb..bbb....',
];

export const SLM = [
  '................',
  '.....aaaaaa.....',
  '...aallaaaaaa...',
  '..aallaaaaaaaa..',
  '.aaaaaaaaaaaaaa.',
  '.aaeeaaaaaeeaaa.',
  'aaaeeaaaaaeeaaaa',
  'aaaaaaaaaaaaaaaa',
  'aaaaaddddddaaaaa',
  '.dddddddddddddd.',
];

export const WLF = [
  '...........a..a.',
  '...........aaaa.',
  '..........aaeaa.',
  'a.........aaaaaa',
  'aa...aaaaaaaadd.',
  '.aaaaaaaaaaaa...',
  '..aaaaaaaaaaa...',
  '..daaddddaaad...',
  '..da.da..da.da..',
  '..d..d....d..d..',
];

export const DRG = [
  'aa............aa',
  'aaaa........aaaa',
  'aaaaa..ll..aaaaa',
  'aaaaaa.aa.aaaaaa',
  '.aaaaadeedaaaaa.',
  '..aa.aaaaaa.aa..',
  '.....addddaa....',
  '.....addddaaaa..',
  '.....aa..aa..aa.',
  '....ddd..ddd...a',
];

export const CHI = [
  '....hhhhhhhh....',
  '..hhhhhhhhhhhh..',
  '.hhhhhhhhhhhhhh.',
  '.hhsssssssssshh.',
  '.hsssssssssssssh',
  '.hsseessssseessh',
  '.sseessssseesss.',
  '..ssssssssssss..',
  '...ssssssssss...',
  '....daaaaaad....',
  '..sddaaaaaaddsw.',
  '..s.daaaaaad.sww',
  '.....dddddd...w.',
  '.....aa..aa.....',
  '.....bb..bb.....',
  '....bbb..bbb....',
];

export const CHI2 = [...CHI.slice(0, 13), '....aa....aa....', '....bb....bb....', '...bbb....bbb...'];

export const pal = (a: string, d: string, s = '#f1c27d', h = '#6b4423', w = '#dfe6e9'): Record<string, string> => ({
  a,
  d,
  s,
  h,
  w,
  l: '#fff',
  e: '#000',
  b: '#3d2b1f',
});

// ---- 32-bit Color Shading Utilities ----
function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.slice(0, 6);
  const num = parseInt(full || '888888', 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const cl = (n: number) => Math.max(0, Math.min(255, n | 0)).toString(16).padStart(2, '0');
  return `#${cl(r)}${cl(g)}${cl(b)}`;
}

function mixHex(hex: string, target: string, amount: number): string {
  const [r1, g1, b1] = hexToRgb(hex);
  const [r2, g2, b2] = hexToRgb(target);
  return rgbToHex(r1 + (r2 - r1) * amount, g1 + (g2 - g1) * amount, b1 + (b2 - b1) * amount);
}

const hi = (c: string, amt = 0.28) => mixHex(c, '#fff6df', amt);
const lo = (c: string, amt = 0.30) => mixHex(c, '#120e1c', amt);
const deep = (c: string, amt = 0.52) => mixHex(c, '#0b0812', amt);

// Crisp 1px dark-ink outline around any offscreen pixel canvas (fast 4-offset blit, no slow filter)
const darkTintCache = new Map<HTMLCanvasElement, HTMLCanvasElement>();
function dark(img: HTMLCanvasElement): HTMLCanvasElement {
  let c = darkTintCache.get(img);
  if (!c) {
    c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const x = c.getContext('2d')!;
    x.drawImage(img, 0, 0);
    x.globalCompositeOperation = 'source-atop';
    x.fillStyle = '#0f0c16';
    x.fillRect(0, 0, c.width, c.height);
    darkTintCache.set(img, c);
  }
  return c;
}

function outlineAndShade(src: HTMLCanvasElement, rimLight = true): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = src.width + 2;
  out.height = src.height + 2;
  const o = out.getContext('2d')!;
  o.imageSmoothingEnabled = false;
  const ink = dark(src);
  o.drawImage(ink, 0, 1);
  o.drawImage(ink, 2, 1);
  o.drawImage(ink, 1, 0);
  o.drawImage(ink, 1, 2);
  o.drawImage(src, 1, 1);
  if (rimLight) {
    const grad = o.createLinearGradient(0, 0, out.width, out.height);
    grad.addColorStop(0, 'rgba(255,244,210,0.22)');
    grad.addColorStop(0.42, 'rgba(255,255,255,0)');
    grad.addColorStop(1, 'rgba(14,16,38,0.28)');
    o.globalCompositeOperation = 'source-atop';
    o.fillStyle = grad;
    o.fillRect(0, 0, out.width, out.height);
    o.globalCompositeOperation = 'source-over';
  }
  return out;
}

// Fast shaded bevel rectangle helper for 32-bit pixel art
function pxRect(
  x: CanvasRenderingContext2D,
  px: number,
  py: number,
  w: number,
  h: number,
  col: string,
  topCol?: string,
  botCol?: string
) {
  const rx = Math.round(px);
  const ry = Math.round(py);
  const rw = Math.round(w);
  const rh = Math.round(h);
  if (rw <= 0 || rh <= 0) return;
  x.fillStyle = col;
  x.fillRect(rx, ry, rw, rh);
  if (topCol && rh >= 2) {
    x.fillStyle = topCol;
    x.fillRect(rx, ry, rw, 1);
  }
  if (botCol && rh >= 3) {
    x.fillStyle = botCol;
    x.fillRect(rx, ry + rh - 1, rw, 1);
  }
}

function plateBlock(
  x: CanvasRenderingContext2D,
  px: number,
  py: number,
  w: number,
  h: number,
  base: string,
  rivetCol?: string
) {
  pxRect(x, px, py, w, h, base, hi(base, 0.34), deep(base, 0.42));
  if (w >= 4 && h >= 4) {
    x.fillStyle = hi(base, 0.18);
    x.fillRect(Math.round(px) + 1, Math.round(py) + 1, Math.max(1, Math.round(w / 2) - 1), Math.max(1, Math.round(h) - 3));
    x.fillStyle = lo(base, 0.28);
    x.fillRect(Math.round(px + w - 2), Math.round(py) + 1, 2, Math.max(1, Math.round(h) - 2));
  }
  if (rivetCol && w >= 6 && h >= 5) {
    x.fillStyle = rivetCol;
    x.fillRect(Math.round(px) + 1, Math.round(py) + 1, 1, 1);
    x.fillRect(Math.round(px + w) - 2, Math.round(py) + 1, 1, 1);
  }
}

// Legacy hd upscale used for ASCII fallback sprites
function shade(x: CanvasRenderingContext2D, c: HTMLCanvasElement) {
  const a = x.createLinearGradient(0, 0, c.width, c.height);
  a.addColorStop(0, '#fff0c444');
  a.addColorStop(0.45, '#fff0');
  a.addColorStop(1, '#1a1a5e55');
  x.globalCompositeOperation = 'source-atop';
  x.fillStyle = a;
  x.fillRect(0, 0, c.width, c.height);
  x.globalCompositeOperation = 'source-over';
}

function hd(c: HTMLCanvasElement): HTMLCanvasElement {
  try {
    const w = c.width;
    const h = c.height;
    const srcCtx = c.getContext('2d');
    if (!srcCtx) return c;
    const a = new Uint32Array(srcCtx.getImageData(0, 0, w, h).data.buffer);
    const o = document.createElement('canvas');
    o.width = w * 2;
    o.height = h * 2;
    const x = o.getContext('2d');
    if (!x) return c;
    const im = x.createImageData(w * 2, h * 2);
    const b = new Uint32Array(im.data.buffer);
    const at = (i: number, j: number) => (i < 0 || j < 0 || i >= w || j >= h ? 0 : a[j * w + i]);

    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const p = at(i, j);
        const U = at(i, j - 1);
        const L = at(i - 1, j);
        const Rt = at(i + 1, j);
        const Dn = at(i, j + 1);
        const q = 2 * j * w * 2 + 2 * i;
        b[q] = L === U && L !== Dn && U !== Rt ? U : p;
        b[q + 1] = U === Rt && U !== L && Rt !== Dn ? Rt : p;
        b[q + w * 2] = Dn === L && Dn !== Rt && L !== U ? L : p;
        b[q + w * 2 + 1] = Rt === Dn && Rt !== U && Dn !== L ? Rt : p;
      }
    }
    x.putImageData(im, 0, 0);
    shade(x, o);
    return o;
  } catch {
    return c;
  }
}

const spriteCache: Record<string, HTMLCanvasElement> = {};
export function sprite(art: string[], palette: Record<string, string>): HTMLCanvasElement {
  const key = art.join('') + JSON.stringify(palette);
  if (spriteCache[key]) return spriteCache[key];
  const c = document.createElement('canvas');
  c.width = 18;
  c.height = art.length + 2;
  const x = c.getContext('2d');
  if (!x) return c;
  const at = (i: number, j: number) => (art[j] && art[j][i] && art[j][i] !== '.' ? art[j][i] : '');
  for (let j = -1; j <= art.length; j++) {
    for (let i = -1; i <= 16; i++) {
      const k = at(i, j);
      const col = k
        ? palette[k] || '#000'
        : at(i + 1, j) || at(i - 1, j) || at(i, j + 1) || at(i, j - 1)
          ? '#120e17'
          : '';
      if (col) {
        x.fillStyle = col;
        x.fillRect(i + 1, j + 1, 1, 1);
      }
    }
  }
  return (spriteCache[key] = hd(c));
}

// ---- 8 Iconic Armor Archetypes + 4 Derived Class Palettes ----
// [primary, secondary, trim, helmType, shoulderTier, isRobe, capeColor, glowAccent]
const SETS: Record<string, [string, string, string, string, number, number, string | 0, string | 0]> = {
  rogue: ['#3c354c', '#1e1a2b', '#8d5b42', 'hood', 1, 0, '#272236', 0],
  hunter: ['#426e36', '#4a3522', '#c8a33a', 'ranger', 2, 0, '#2e5124', 0],
  tank: ['#9ea9b5', '#586270', '#d4af37', 'knight', 3, 0, '#464d59', 0],
  dps: ['#5a535e', '#281e24', '#c92a2a', 'horned', 3, 0, '#78141a', '#ff4d4d'],
  fire: ['#9f2218', '#52110b', '#f5b025', 'flame', 3, 1, '#6f140d', '#ff8b1a'],
  ice: ['#79c2e8', '#2a5f8f', '#e5f8ff', 'crystal', 3, 1, '#4c99cc', '#74e8ff'],
  heal: ['#f3ede0', '#c7b483', '#eab839', 'halo', 2, 1, '#fff9ed', '#ffe066'],
  pala: ['#ece6d8', '#7d7768', '#f2bf2c', 'winged', 3, 0, '#f4efe2', '#ffe88a'],
  lancer: ['#2d5ba4', '#162f5c', '#d5e6ff', 'knight', 3, 0, '#1e4280', '#74c0fc'],
  corsair: ['#8b421c', '#2a1d1f', '#f4c430', 'tricorn', 2, 0, '#621922', 0],
  chrono: ['#248283', '#271a56', '#96f2d7', 'crystal', 2, 1, '#34246c', '#63e6be'],
  inquis: ['#421920', '#1d0d11', '#f2cf78', 'horned', 3, 1, '#7a1c24', '#ff922b'],
};

const LOOK: Record<ClassName, [string, string?, string?, string?]> = {
  Pícaro: ['rogue'],
  Asesino: ['rogue', '#292238', '#15101e', '#c92a2a'],
  Arquero: ['hunter'],
  Corsario: ['corsair'],
  Guerrero: ['tank'],
  Berserker: ['dps'],
  Lancero: ['lancer'],
  Mago: ['fire'],
  Elementalista: ['ice'],
  Nigromante: ['ice', '#4a2b6c', '#201032', '#69db7c'],
  Cronomante: ['chrono'],
  Sacerdote: ['heal'],
  Druida: ['heal', '#517a36', '#334d21', '#d4b44a'],
  Inquisidor: ['inquis'],
  Paladín: ['pala'],
  Monje: ['rogue', '#c95e1a', '#632907', '#f5cb86'],
};

// High-density 64x80 32-bit pixel art Hero Renderer (4x pixel richness!)
const chibiCache = new Map<string, HTMLCanvasElement>();
export function chibi(
  cls: ClassName,
  race: RaceName,
  dir: number,
  f: number,
  tr: Partial<Record<'h' | 'a' | 'p' | 'b' | 's', string>>
): HTMLCanvasElement {
  const key = [cls, race, dir, f, tr.h || '', tr.a || '', tr.p || '', tr.b || '', tr.s || ''].join(',');
  const existing = chibiCache.get(key);
  if (existing) return existing;

  const L = LOOK[cls] || ['tank'];
  const S = SETS[L[0]];
  const M = L[1] || S[0];
  const K = L[2] || S[1];
  const T = L[3] || S[2];
  const [, , , helm, sh, robe, cape, glow] = S;
  const sk = RACES[race][0];
  const ang = (dir * Math.PI) / 4;
  const si = Math.sin(ang);
  const co = Math.cos(ang);
  const front = co > -0.35;
  const cx = 32;
  const turn = Math.round(si * 5);
  const bw = Math.round(22 - Math.abs(si) * 5);
  const x0 = cx - (bw >> 1);
  const step = f === 1 ? 2 : f === 3 ? -2 : 0;

  const cv = document.createElement('canvas');
  cv.width = 64;
  cv.height = 80;
  const x = cv.getContext('2d')!;
  x.imageSmoothingEnabled = false;

  const drawCape = () => {
    if (!cape) return;
    const sway = step;
    const col = cape;
    // Layered shadowed cape folds
    pxRect(x, x0 - 4, 34, bw + 8, 22, lo(col, 0.16), hi(col, 0.15), deep(col, 0.45));
    pxRect(x, x0 - 7 + sway * 0.4, 52, bw + 14, 15, col, lo(col, 0.1), deep(col, 0.5));
    // Vertical drapery folds
    for (let i = 0; i < 4; i++) {
      const fx = x0 - 4 + Math.round(((bw + 6) * i) / 3);
      pxRect(x, fx, 36, 2, 29, i % 2 === 0 ? deep(col, 0.35) : hi(col, 0.14));
    }
    // Tattered hem for rogue/dps/inquisitor or gold trim for paladin/heal/fire
    if (L[0] === 'rogue' || L[0] === 'dps' || L[0] === 'inquis') {
      for (let i = 0; i < 5; i++) {
        pxRect(x, x0 - 6 + i * 7, 67, 4, 3 + (i % 2) * 3, deep(col, 0.4));
      }
    } else {
      pxRect(x, x0 - 7 + sway * 0.4, 65, bw + 14, 2, T, hi(T, 0.35), lo(T, 0.3));
    }
  };

  // Back cape when facing forward
  if (front) drawCape();

  // Legs / Greaves / Trousers
  const legL = 22;
  const legR = 34;
  if (!robe) {
    // Articulated thighs & shins
    plateBlock(x, legL, 54, 8, 14, K);
    plateBlock(x, legR, 54, 8, 14, K);
    // Knee plates
    if (L[0] === 'tank' || L[0] === 'dps' || L[0] === 'pala' || L[0] === 'lancer') {
      const gc = tr.p || M;
      plateBlock(x, legL - 1, 59 - (step > 0 ? 1 : 0), 10, 8, gc, T);
      plateBlock(x, legR - 1, 59 - (step < 0 ? 1 : 0), 10, 8, gc, T);
      pxRect(x, legL + 2, 60 - (step > 0 ? 1 : 0), 4, 2, T);
      pxRect(x, legR + 2, 60 - (step < 0 ? 1 : 0), 4, 2, T);
    } else {
      // Leather leg wraps / straps
      pxRect(x, legL, 60 - (step > 0 ? 1 : 0), 8, 2, T);
      pxRect(x, legR, 60 - (step < 0 ? 1 : 0), 8, 2, T);
    }
  }

  // Boots with cuffed tops & toe highlight
  const bootCol = tr.b || (L[0] === 'pala' || L[0] === 'heal' ? '#c8ad68' : L[0] === 'ice' ? '#3d6f9e' : '#3d281b');
  pxRect(x, legL - 2, 68 - (step > 0 ? 2 : 0), 10, 7, bootCol, hi(bootCol, 0.28), deep(bootCol, 0.5));
  pxRect(x, legR - 1, 68 - (step < 0 ? 2 : 0), 10, 7, bootCol, hi(bootCol, 0.28), deep(bootCol, 0.5));
  // Boot cuffs
  pxRect(x, legL - 2, 67 - (step > 0 ? 2 : 0), 10, 2, hi(bootCol, 0.25), T);
  pxRect(x, legR - 1, 67 - (step < 0 ? 2 : 0), 10, 2, hi(bootCol, 0.25), T);
  // Boot soles
  pxRect(x, legL - 2, 74 - (step > 0 ? 2 : 0), 10, 2, '#181214');
  pxRect(x, legR - 1, 74 - (step < 0 ? 2 : 0), 10, 2, '#181214');

  // Torso / Cuirass / Robes
  if (robe) {
    // Flowing layered robe silhouette (matching #5 Fire Mage, #6 Ice Mage, #7 Priest)
    pxRect(x, x0, 35, bw, 18, M, hi(M, 0.25), lo(M, 0.2));
    pxRect(x, x0 - 2, 51, bw + 4, 10, M, hi(M, 0.1), lo(M, 0.2));
    pxRect(x, x0 - 5, 60, bw + 10, 12, lo(M, 0.1), M, deep(M, 0.45));
    // Vertical fabric shading folds
    for (let q = -1; q <= 1; q++) {
      pxRect(x, cx + q * 7, 52, 2, 18, q === 0 ? hi(M, 0.15) : deep(M, 0.35));
    }
    // Ornate bottom hem & central embroidered runner
    pxRect(x, x0 - 5, 70, bw + 10, 2, T, hi(T, 0.4), lo(T, 0.25));
    if (front) {
      pxRect(x, cx + turn - 3, 37, 6, 33, lo(K, 0.15), hi(K, 0.2));
      pxRect(x, cx + turn - 1, 38, 2, 31, T, hi(T, 0.4));
      // Decorative diamonds down the robe center
      for (let dy = 44; dy <= 66; dy += 8) {
        pxRect(x, cx + turn - 2, dy, 4, 4, glow || T);
        pxRect(x, cx + turn - 1, dy + 1, 2, 2, '#fff8d6');
      }
    }
  } else {
    // Sculpted cuirass / leather tunic
    plateBlock(x, x0, 35, bw, 18, tr.a || M, T);
    // Abdominal armor segments / leather cross-straps
    if (L[0] === 'tank' || L[0] === 'dps' || L[0] === 'pala' || L[0] === 'lancer') {
      pxRect(x, x0 + 2, 46, bw - 4, 2, lo(M, 0.35));
      pxRect(x, x0 + 2, 50, bw - 4, 2, lo(M, 0.35));
      if (front) {
        // Chest emblem (eagle/sun for paladin, crimson vein for dps, cross for tank)
        const ex = cx + turn;
        if (L[0] === 'pala') {
          pxRect(x, ex - 4, 38, 8, 5, T, hi(T, 0.45));
          pxRect(x, ex - 2, 39, 4, 6, hi(T, 0.3));
        } else if (L[0] === 'dps') {
          pxRect(x, ex - 1, 38, 2, 9, glow || T);
          pxRect(x, ex - 4, 41, 8, 2, glow || T);
        } else {
          pxRect(x, ex - 3, 39, 6, 4, hi(M, 0.45), '#fff');
          pxRect(x, ex - 1, 38, 2, 6, T);
        }
      }
      // Armored waist tassets / battle skirt
      plateBlock(x, x0 - 1, 53, 8, 9, tr.p || M, T);
      plateBlock(x, x0 + bw - 7, 53, 8, 9, tr.p || M, T);
      if (front) pxRect(x, cx + turn - 3, 53, 6, 11, L[0] === 'dps' ? '#7a1c1c' : K, T, deep(K, 0.4));
    } else {
      // Leather crossed chest harness (Rogue / Hunter / Corsair)
      if (front) {
        pxRect(x, x0 + 2, 37, bw - 4, 3, T);
        for (let i = 0; i < 6; i++) {
          pxRect(x, x0 + 3 + i * 2, 38 + i * 2, 3, 2, lo(T, 0.2));
          pxRect(x, x0 + bw - 6 - i * 2, 38 + i * 2, 3, 2, lo(T, 0.2));
        }
        // Brass buckle
        pxRect(x, cx + turn - 2, 43, 4, 4, '#f2cf78');
        pxRect(x, cx + turn - 1, 44, 2, 2, K);
      }
      // Tunic hem flaps
      pxRect(x, x0 - 2, 52, bw + 4, 7, M, hi(M, 0.15), deep(M, 0.35));
      pxRect(x, cx - 2, 53, 4, 6, deep(M, 0.45));
    }
  }

  // Ornate belt with buckle & side utility pouches
  pxRect(x, x0 - 1, 50, bw + 2, 4, tr.p || '#4a301e', hi('#4a301e', 0.25), '#1b110b');
  if (front) {
    pxRect(x, cx + turn - 3, 49, 6, 6, T, hi(T, 0.45), lo(T, 0.4));
    pxRect(x, cx + turn - 1, 51, 2, 2, '#1f1916');
    // Side pouches for rogue/hunter
    if (L[0] === 'rogue' || L[0] === 'hunter' || L[0] === 'corsair') {
      pxRect(x, x0 - 3, 52, 5, 6, '#6b4423', '#a06a3c', '#2b1a0e');
      pxRect(x, x0 + bw - 2, 52, 5, 6, '#6b4423', '#a06a3c', '#2b1a0e');
    }
  }

  // Arms & Gauntlets
  const armCol = L[0] === 'tank' || L[0] === 'pala' || L[0] === 'lancer' ? M : K;
  plateBlock(x, x0 - 6, 39 + step, 6, 13, armCol);
  plateBlock(x, x0 + bw, 39 - step, 6, 13, armCol);
  // Forearm bracer trim
  pxRect(x, x0 - 6, 48 + step, 6, 3, T, hi(T, 0.35));
  pxRect(x, x0 + bw, 48 - step, 6, 3, T, hi(T, 0.35));
  // Hands / Gloves
  const handCol = L[0] === 'rogue' || L[0] === 'dps' || L[0] === 'tank' || L[0] === 'pala' ? deep(armCol, 0.3) : sk;
  pxRect(x, x0 - 6, 51 + step, 6, 5, handCol, hi(handCol, 0.25), deep(handCol, 0.3));
  pxRect(x, x0 + bw, 51 - step, 6, 5, handCol, hi(handCol, 0.25), deep(handCol, 0.3));

  // Signature Layered Pauldrons (matching armor sheet!)
  const sc = tr.s || (sh === 1 ? '#5c3f2e' : M);
  if (sh) {
    if (L[0] === 'fire') {
      // Blazing Flame Pauldrons (#5 Fire Mage)
      pxRect(x, x0 - 11, 34, 12, 8, '#c92a2a', '#ff922b', '#5a100c');
      pxRect(x, x0 + bw - 1, 34, 12, 8, '#c92a2a', '#ff922b', '#5a100c');
      for (let q = 0; q < 3; q++) {
        const fh = 4 + ((q + f) % 2) * 3;
        pxRect(x, x0 - 10 + q * 4, 34 - fh, 3, fh + 2, q % 2 ? '#ffe066' : '#ff6b1a');
        pxRect(x, x0 + bw + q * 4, 34 - fh, 3, fh + 2, q % 2 ? '#ffe066' : '#ff6b1a');
      }
    } else if (L[0] === 'ice') {
      // Jagged Crystal Shoulder Spikes (#6 Ice Mage)
      pxRect(x, x0 - 11, 34, 12, 8, sc, '#d0f4ff', lo(sc, 0.3));
      pxRect(x, x0 + bw - 1, 34, 12, 8, sc, '#d0f4ff', lo(sc, 0.3));
      // Ice shards protruding outward & upward
      pxRect(x, x0 - 14, 28, 4, 9, '#a5e8ff', '#fff');
      pxRect(x, x0 - 9, 25, 4, 10, '#e5f8ff', '#fff');
      pxRect(x, x0 + bw + 10, 28, 4, 9, '#a5e8ff', '#fff');
      pxRect(x, x0 + bw + 5, 25, 4, 10, '#e5f8ff', '#fff');
    } else if (L[0] === 'hunter') {
      // Forest Fur Mantle + Leather Pauldrons (#2 Hunter)
      pxRect(x, x0 - 9, 34, 10, 8, '#7d5a3b', '#b88f64', '#3b2818');
      pxRect(x, x0 + bw - 1, 34, 10, 8, '#7d5a3b', '#b88f64', '#3b2818');
      pxRect(x, x0 - 6, 33, bw + 12, 4, '#a88966', '#d8c2a6', '#5e4630');
    } else if (L[0] === 'pala') {
      // Winged Golden Pauldrons (#8 Paladin)
      plateBlock(x, x0 - 11, 33, 12, 9, sc, '#f2bf2c');
      plateBlock(x, x0 + bw - 1, 33, 12, 9, sc, '#f2bf2c');
      pxRect(x, x0 - 14, 28, 5, 4, '#fff9db', '#fff');
      pxRect(x, x0 - 12, 32, 4, 3, '#ffe066');
      pxRect(x, x0 + bw + 9, 28, 5, 4, '#fff9db', '#fff');
      pxRect(x, x0 + bw + 8, 32, 4, 3, '#ffe066');
    } else if (L[0] === 'heal') {
      // Layered Ivory & Gold Shoulder Mantle (#7 Priest)
      pxRect(x, x0 - 9, 34, bw + 18, 7, M, '#fff', lo(M, 0.18));
      pxRect(x, x0 - 9, 40, bw + 18, 2, T, hi(T, 0.45));
    } else {
      // Riveted Plate or Spiked Pauldrons (#1 Rogue / #3 Tank / #4 DPS)
      plateBlock(x, x0 - 10, 34, 11, 6 + sh, sc, T);
      plateBlock(x, x0 + bw - 1, 34, 11, 6 + sh, sc, T);
      pxRect(x, x0 - 10, 34, 11, 2, T, hi(T, 0.4));
      pxRect(x, x0 + bw - 1, 34, 11, 2, T, hi(T, 0.4));
      if (L[0] === 'dps' || L[0] === 'inquis') {
        // Curved armor spikes
        pxRect(x, x0 - 12, 29, 3, 6, '#e9ecef', '#fff');
        pxRect(x, x0 - 8, 27, 3, 7, T, hi(T, 0.35));
        pxRect(x, x0 + bw + 9, 29, 3, 6, '#e9ecef', '#fff');
        pxRect(x, x0 + bw + 5, 27, 3, 7, T, hi(T, 0.35));
      }
    }
  }

  // Back cape + Quiver when facing away
  if (!front) {
    drawCape();
    if (helm === 'ranger') {
      pxRect(x, 38, 33, 7, 22, '#6b4226', '#9e6b43', '#2e1b0f');
      pxRect(x, 37, 28, 2, 6, '#f8f9fa');
      pxRect(x, 40, 27, 2, 7, '#ff6b6b');
      pxRect(x, 43, 28, 2, 6, '#f8f9fa');
    }
  } else if (helm === 'ranger') {
    // Quiver tips peeking behind right shoulder
    pxRect(x, 42, 24, 3, 10, '#6b4226', '#a06a3c');
    pxRect(x, 41, 20, 2, 5, '#f8f9fa');
    pxRect(x, 44, 19, 2, 6, '#e8590c');
  }

  // Head & Face
  pxRect(x, 20, 11, 24, 24, sk, hi(sk, 0.22), lo(sk, 0.2));
  pxRect(x, 18, 15, 28, 17, sk, hi(sk, 0.16), lo(sk, 0.16));
  // Subtle chin shading
  pxRect(x, 22, 33, 20, 2, lo(sk, 0.25));
  if (race === 'Elfo') {
    pxRect(x, 12, 20, 6, 3, sk, hi(sk, 0.25));
    pxRect(x, 10, 19, 3, 2, sk);
    pxRect(x, 46, 20, 6, 3, sk, hi(sk, 0.25));
    pxRect(x, 51, 19, 3, 2, sk);
  }
  if (front) {
    const ex = cx + turn;
    const eyeCol = race === 'No-Muerto' ? '#7bff7b' : L[0] === 'dps' ? '#ff4d4d' : L[0] === 'ice' ? '#96f2ff' : '#1b1d2b';
    // Expressive shaded eyes
    [ex - 7, ex + 3].forEach((vx) => {
      if (vx > 18 && vx < 43) {
        pxRect(x, vx, 21, 5, 6, '#ffffff');
        pxRect(x, vx + 1, 22, 4, 5, eyeCol);
        pxRect(x, vx + 1, 22, 2, 2, '#ffffff');
      }
    });
    // Eyebrows
    pxRect(x, ex - 8, 19, 6, 2, deep(sk, 0.45));
    pxRect(x, ex + 2, 19, 6, 2, deep(sk, 0.45));
    // Nose & Mouth
    pxRect(x, ex - 1, 26, 2, 2, lo(sk, 0.25));
    pxRect(x, ex - 2, 30, 5, 2, '#7d3f31');
    if (race === 'Orco') {
      pxRect(x, ex - 4, 28, 2, 4, '#fff9db');
      pxRect(x, ex + 3, 28, 2, 4, '#fff9db');
    } else if (race !== 'No-Muerto') {
      pxRect(x, ex - 10, 27, 4, 2, 'rgba(240,120,120,0.45)');
      pxRect(x, ex + 6, 27, 4, 2, 'rgba(240,120,120,0.45)');
    }
  }

  // Headgear / Helm / Hood (matching armor sheet!)
  const hc = tr.h || M;
  if (helm === 'knight' || helm === 'horned' || helm === 'winged') {
    // Full sculpted Greathelm / Visor
    plateBlock(x, 18, 6, 28, 10, hc, T);
    plateBlock(x, 16, 10, 32, 12, hc, T);
    // Side cheek guards
    plateBlock(x, 16, 20, 7, 15, hc);
    plateBlock(x, 41, 20, 7, 15, hc);
    // Chin / Faceplate
    if (front) {
      const fx = cx + turn;
      // Dark recessed visor slit
      pxRect(x, 20, 19, 24, 6, '#0d0d14');
      if (helm === 'horned') {
        // Glowing crimson visor eyes (#4 Warrior DPS)
        pxRect(x, fx - 7, 21, 5, 3, glow || '#ff4d4d');
        pxRect(x, fx + 2, 21, 5, 3, glow || '#ff4d4d');
      } else if (helm === 'winged') {
        // Warm golden paladin glow behind T-visor (#8 Paladin)
        pxRect(x, fx - 6, 21, 4, 2, '#ffe88a');
        pxRect(x, fx + 2, 21, 4, 2, '#ffe88a');
      }
      // Vertical steel grille/noseguard
      pxRect(x, fx - 2, 6, 4, 26, T, hi(T, 0.45), lo(T, 0.35));
      pxRect(x, 20, 26, 24, 8, hc, hi(hc, 0.25), deep(hc, 0.4));
      pxRect(x, 23, 28, 2, 4, '#0d0d14');
      pxRect(x, 28, 28, 2, 4, '#0d0d14');
      pxRect(x, 34, 28, 2, 4, '#0d0d14');
      pxRect(x, 39, 28, 2, 4, '#0d0d14');
    } else {
      plateBlock(x, 16, 16, 32, 20, hc, T);
      pxRect(x, 30, 5, 4, 28, T, hi(T, 0.45));
    }
    if (helm === 'horned') {
      // Swept curved ivory horns (#4 Warrior DPS)
      pxRect(x, 10, 4, 6, 12, '#d8c8a0', '#fff7e0', '#6d5e42');
      pxRect(x, 7, 0, 5, 7, '#f1e6c9', '#fff');
      pxRect(x, 48, 4, 6, 12, '#d8c8a0', '#fff7e0', '#6d5e42');
      pxRect(x, 52, 0, 5, 7, '#f1e6c9', '#fff');
    }
    if (helm === 'winged') {
      // Majestic golden-ivory helm wings (#8 Paladin)
      pxRect(x, 4, 5, 13, 5, '#fff9db', '#fff', T);
      pxRect(x, 7, 10, 10, 4, '#ffe88a', '#fff', lo(T, 0.2));
      pxRect(x, 10, 14, 7, 3, T);
      pxRect(x, 47, 5, 13, 5, '#fff9db', '#fff', T);
      pxRect(x, 47, 10, 10, 4, '#ffe88a', '#fff', lo(T, 0.2));
      pxRect(x, 47, 14, 7, 3, T);
    }
    if (L[0] === 'lancer') {
      // Tall cobalt knight plume crest
      pxRect(x, 29, 0, 6, 7, '#74c0fc', '#e7f5ff', '#1c7ed6');
      pxRect(x, 33, 2, 7, 5, '#339af0');
    }
  } else {
    // Hoods / Circlets / Tricorn
    pxRect(x, 17, 5, 30, 10, hc, hi(hc, 0.3), lo(hc, 0.25));
    pxRect(x, 13, 9, 38, 10, hc, hi(hc, 0.22), lo(hc, 0.25));
    pxRect(x, 13, 17, 7, 19, hc, hi(hc, 0.14), deep(hc, 0.38));
    pxRect(x, 44, 17, 7, 19, hc, hi(hc, 0.14), deep(hc, 0.38));
    // Gold/leather inner trim rim along hood opening
    pxRect(x, 19, 14, 26, 2, T, hi(T, 0.45));
    if (front) {
      pxRect(x, 19, 16, 26, 3, 'rgba(10,8,18,0.52)');
    } else {
      pxRect(x, 13, 12, 38, 25, hc, hi(hc, 0.12), deep(hc, 0.4));
    }

    if (helm === 'hood' && front && cls !== 'Monje') {
      // Shadowed leather face mask for Rogue / Assassin (#1)
      pxRect(x, 19 + Math.round(si * 3), 26, 26, 8, K, lo(K, 0.1), deep(K, 0.4));
      pxRect(x, 21 + Math.round(si * 3), 26, 22, 1, T);
    }
    if (helm === 'ranger') {
      // Pointed green ranger hood peak + feather (#2 Hunter)
      pxRect(x, 26, 2, 12, 5, hc, hi(hc, 0.3));
      pxRect(x, 44, 1, 4, 12, '#f59f00', '#fff3bf');
      pxRect(x, 46, 0, 3, 9, '#d9480f');
    }
    if (helm === 'tricorn') {
      // Corsair feathered tricorn hat
      pxRect(x, 9, 11, 46, 5, '#2b1d20', '#5c3a3e', '#140c0e');
      pxRect(x, 16, 5, 32, 7, '#3d252a', T);
      pxRect(x, 43, 0, 5, 11, '#fff9db', '#fff', '#ffd43b');
      pxRect(x, 46, 2, 4, 8, '#e03131');
    }
    if (helm === 'flame') {
      // Animated ember crown along hood (#5 Fire Mage)
      for (let q = 0; q < 5; q++) {
        const h = ((q + f) % 2) * 3;
        pxRect(x, 17 + q * 6, h, 4, 8, '#ff6b1a');
        pxRect(x, 18 + q * 6, h + 3, 2, 4, '#ffe066');
      }
    }
    if (helm === 'crystal') {
      // Floating frost crystal crown spikes (#6 Ice Mage / Chrono)
      pxRect(x, 16, 0, 5, 10, T, '#fff');
      pxRect(x, 29, 0, 6, 8, T, '#fff');
      pxRect(x, 43, 0, 5, 10, T, '#fff');
      if (glow) pxRect(x, 30, 3, 4, 3, glow);
    }
    if (helm === 'halo') {
      // Radiant golden floating Halo + winged circlet (#7 Priest)
      pxRect(x, 18, 0, 28, 3, '#ffe066', '#fff9db', '#c99622');
      pxRect(x, 14, 2, 5, 2, '#ffe066');
      pxRect(x, 45, 2, 5, 2, '#ffe066');
      pxRect(x, 20, 12, 24, 3, T, '#fff3bf');
      pxRect(x, 30, 11, 4, 4, '#fff9db');
    }
  }

  // Heraldic Kite Shield for Warrior Tank (#3)
  if (L[0] === 'tank' && front && !(si < -0.35)) {
    pxRect(x, 3, 41, 18, 17, '#d4af37', '#fff3bf', '#6e5210');
    pxRect(x, 5, 43, 14, 15, M, hi(M, 0.3), deep(M, 0.4));
    pxRect(x, 7, 58, 10, 4, M, lo(M, 0.1), deep(M, 0.4));
    pxRect(x, 10, 62, 4, 3, '#d4af37');
    // Shield heraldic cross
    pxRect(x, 11, 45, 2, 15, '#f2cf78');
    pxRect(x, 7, 49, 10, 2, '#f2cf78');
  }

  const out = outlineAndShade(cv, true);
  if (chibiCache.size > 400) chibiCache.clear();
  chibiCache.set(key, out);
  return out;
}

// ---- High-Detail 32-bit NPC Sprites (unique per merchant/role!) ----
const npcCache = new Map<string, HTMLCanvasElement>();
export function npcSprite(kind: NPC['k'], color = '#f1c40f', step = 0): HTMLCanvasElement {
  const key = `${kind}-${color}-${step}`;
  const existing = npcCache.get(key);
  if (existing) return existing;

  const cv = document.createElement('canvas');
  cv.width = 44;
  cv.height = 56;
  const x = cv.getContext('2d')!;
  x.imageSmoothingEnabled = false;

  const sk = '#f1c27d';
  const main = color;
  const darkC = lo(main, 0.35);
  const trim = '#f2cf78';

  // Boots
  pxRect(x, 14, 48 - (step ? 1 : 0), 7, 5, '#3b281a', '#6b4a30', '#1c120b');
  pxRect(x, 23, 48 + (step ? 1 : 0), 7, 5, '#3b281a', '#6b4a30', '#1c120b');

  // Role-specific tunic/robe/apron
  if (kind === 'pot') {
    // Alchemist in flowing purple robe with potion belt
    pxRect(x, 10, 26, 24, 23, main, hi(main, 0.25), deep(main, 0.45));
    pxRect(x, 20, 27, 4, 21, trim, hi(trim, 0.35));
    pxRect(x, 10, 36, 24, 3, '#4a301e', '#7c5332');
    // Glowing potions hanging on belt
    pxRect(x, 12, 39, 4, 5, '#ff6b6b', '#ffc9c9');
    pxRect(x, 28, 39, 4, 5, '#69db7c', '#d3f9d8');
  } else if (kind === 'wpn') {
    // Muscular Blacksmith with leather apron & soot bands
    pxRect(x, 11, 26, 22, 16, '#5c3c28', '#8a5a3c', '#2b1a10');
    pxRect(x, 13, 28, 18, 21, '#3d2518', '#63412b', '#1c110a');
    pxRect(x, 14, 36, 16, 2, '#d4ab4e');
    // Rolled muscular arms
    pxRect(x, 6, 28, 6, 10, sk, hi(sk, 0.25), lo(sk, 0.2));
    pxRect(x, 32, 28, 6, 10, sk, hi(sk, 0.25), lo(sk, 0.2));
  } else if (kind === 'arm') {
    // Armorer in steel plate & navy tabard
    plateBlock(x, 11, 26, 22, 20, '#8d99ae', '#f2cf78');
    pxRect(x, 17, 29, 10, 19, '#1f4e79', '#4a85bf', '#0d253d');
    pxRect(x, 21, 30, 2, 16, '#f2cf78');
    plateBlock(x, 6, 26, 7, 7, '#adb5bd', '#f2cf78');
    plateBlock(x, 31, 26, 7, 7, '#adb5bd', '#f2cf78');
  } else if (kind === 'mkt') {
    // Ornate Guild Merchant in crimson-gold layered coat
    pxRect(x, 10, 26, 24, 23, '#7a1c29', '#b83244', '#3b0b12');
    pxRect(x, 14, 27, 16, 21, '#261a24', '#4d3549');
    pxRect(x, 14, 27, 3, 21, trim, '#fff3bf');
    pxRect(x, 27, 27, 3, 21, trim, '#fff3bf');
    pxRect(x, 10, 36, 24, 3, trim, '#fff3bf');
    pxRect(x, 20, 35, 4, 5, '#63e6be', '#e6fcf5');
  } else {
    // Quest Captain / Survivor with weathered cloak
    pxRect(x, 9, 27, 26, 22, darkC, main, deep(darkC, 0.4));
    plateBlock(x, 12, 26, 20, 16, main, trim);
    pxRect(x, 10, 37, 24, 3, '#4a301e', '#7c5332');
    pxRect(x, 20, 36, 4, 5, trim);
  }

  // Arms/hands for non-smiths
  if (kind !== 'wpn') {
    pxRect(x, 7, 30, 5, 10, darkC, main);
    pxRect(x, 32, 30, 5, 10, darkC, main);
    pxRect(x, 7, 39, 5, 4, sk);
    pxRect(x, 32, 39, 5, 4, sk);
  }

  // Head & expressive face
  pxRect(x, 13, 9, 18, 17, sk, hi(sk, 0.25), lo(sk, 0.2));
  pxRect(x, 17, 16, 3, 4, '#1c1824');
  pxRect(x, 17, 16, 1, 1, '#fff');
  pxRect(x, 25, 16, 3, 4, '#1c1824');
  pxRect(x, 25, 16, 1, 1, '#fff');
  pxRect(x, 20, 22, 5, 2, '#8b4a3a');

  // Role headgear & beards
  if (kind === 'pot') {
    // Pointed alchemist witch/wizard hat
    pxRect(x, 8, 9, 28, 4, '#4c2673', '#8b52c9', '#200f33');
    pxRect(x, 13, 3, 18, 7, '#5d2e8c', '#9c66d6');
    pxRect(x, 17, 0, 10, 4, '#703ba6');
    pxRect(x, 12, 9, 20, 2, '#ffd43b');
  } else if (kind === 'wpn') {
    // Red iron bandana + thick dark beard
    pxRect(x, 12, 7, 20, 5, '#b02a1a', '#e8590c');
    pxRect(x, 13, 21, 18, 7, '#3d281a', '#63412b', '#1c110a');
  } else if (kind === 'arm') {
    // Steel sallet helm with brass crest
    plateBlock(x, 11, 5, 22, 8, '#adb5bd', '#f2cf78');
    pxRect(x, 20, 2, 4, 5, '#d9480f', '#ff922b');
  } else if (kind === 'mkt') {
    // Ornate Merchant Turban with emerald jewel & white feather
    pxRect(x, 10, 4, 24, 9, '#f3ede0', '#ffffff', '#b8ad94');
    pxRect(x, 12, 6, 20, 2, '#d4ab4e');
    pxRect(x, 20, 5, 4, 5, '#3bc9db', '#c5f6fa');
    pxRect(x, 28, 0, 3, 7, '#ffd43b', '#fff');
    // Neatly trimmed beard
    pxRect(x, 15, 22, 14, 5, '#2b1e1b');
  } else {
    // Noble quest captain circlet & hair
    pxRect(x, 11, 6, 22, 7, '#6b4226', '#9e6b43', '#3b2212');
    pxRect(x, 12, 10, 20, 2, trim, '#fff3bf');
    pxRect(x, 20, 9, 4, 3, '#74c0fc');
  }

  const out = outlineAndShade(cv, true);
  npcCache.set(key, out);
  return out;
}

// ---- High-Detail 32-bit Mob Sprites (by archetype & name!) ----
const mobCache = new Map<string, HTMLCanvasElement>();
export function mobSprite(name: string, art: string[], p: Record<string, string>, frame = 0): HTMLCanvasElement {
  const main = p.a || '#888888';
  const darkC = p.d || lo(main, 0.35);
  const skin = p.s || '#8fbc8f';
  const key = `${name}-${main}-${darkC}-${frame}`;
  const existing = mobCache.get(key);
  if (existing) return existing;

  // Massive 32-bit Boss Dragon ("Dragón Ígneo")
  if (art === DRG || name.includes('Dragón')) {
    const cv = document.createElement('canvas');
    cv.width = 72;
    cv.height = 60;
    const x = cv.getContext('2d')!;
    x.imageSmoothingEnabled = false;
    const wingY = frame ? -3 : 1;

    // Sweeping fiery dragon wings
    const drawWing = (flip: number) => {
      x.save();
      x.translate(36, 28 + wingY);
      x.scale(flip, 1);
      pxRect(x, 6, -22, 26, 5, '#3b150e', '#7a2c16');
      pxRect(x, 12, -17, 22, 12, '#a62612', '#e8590c', '#4f0d05');
      pxRect(x, 14, -6, 18, 10, '#7a1a0d', '#c92a2a', '#3b0904');
      pxRect(x, 28, -24, 3, 28, '#2b0d09');
      pxRect(x, 18, -18, 2, 20, '#ffa94d');
      x.restore();
    };
    drawWing(-1);
    drawWing(1);

    // Muscular tail & legs
    pxRect(x, 24, 42, 9, 13, '#8a1e0e', '#d9480f', '#3b0b05');
    pxRect(x, 39, 42, 9, 13, '#8a1e0e', '#d9480f', '#3b0b05');
    pxRect(x, 22, 52, 12, 4, '#2b1a14', '#ffd43b');
    pxRect(x, 38, 52, 12, 4, '#2b1a14', '#ffd43b');
    pxRect(x, 46, 39, 18, 6, '#a62612', '#ff6b1a');
    pxRect(x, 60, 35, 6, 8, '#ff922b', '#ffe066');

    // Plated dragon torso & magma belly scales
    pxRect(x, 22, 22, 28, 23, '#b02a1a', '#ff6b1a', '#4f0e06');
    for (let q = 0; q < 4; q++) {
      pxRect(x, 27, 26 + q * 4, 18, 3, '#ffa94d', '#ffe066', '#c95c0c');
    }

    // Horned crested dragon skull
    pxRect(x, 24, 10, 24, 15, '#c92a2a', '#ff6b1a', '#5c0e08');
    pxRect(x, 19, 3, 6, 9, '#e6d5a8', '#fff');
    pxRect(x, 47, 3, 6, 9, '#e6d5a8', '#fff');
    pxRect(x, 27, 15, 5, 4, '#ffe066', '#fff');
    pxRect(x, 40, 15, 5, 4, '#ffe066', '#fff');
    pxRect(x, 27, 16, 2, 2, '#000');
    pxRect(x, 42, 16, 2, 2, '#000');
    // Glowing fiery jaws
    pxRect(x, 29, 21, 14, 3, '#ff922b', '#fff3bf');

    const out = outlineAndShade(cv, true);
    mobCache.set(key, out);
    return out;
  }

  // Glossy 32-bit Slime
  if (art === SLM || name === 'Slime') {
    const cv = document.createElement('canvas');
    cv.width = 40;
    cv.height = 32;
    const x = cv.getContext('2d')!;
    x.imageSmoothingEnabled = false;
    pxRect(x, 8, 12, 24, 15, main, hi(main, 0.35), deep(main, 0.35));
    pxRect(x, 5, 16, 30, 11, main, hi(main, 0.2), deep(main, 0.4));
    pxRect(x, 11, 8, 18, 6, hi(main, 0.3), '#e6fcf5');
    // Internal glossy bubbles & sheen
    pxRect(x, 12, 10, 6, 4, '#e6fcf5');
    pxRect(x, 10, 14, 3, 3, '#e6fcf5');
    pxRect(x, 26, 20, 4, 4, hi(main, 0.4));
    // Expressive dark core eyes
    pxRect(x, 12, 17, 5, 6, '#142b19');
    pxRect(x, 13, 18, 2, 2, '#fff');
    pxRect(x, 23, 17, 5, 6, '#142b19');
    pxRect(x, 24, 18, 2, 2, '#fff');
    // Bottom rim shadow
    pxRect(x, 6, 25, 28, 3, darkC, lo(main, 0.25));
    const out = outlineAndShade(cv, true);
    mobCache.set(key, out);
    return out;
  }

  // 32-bit Wolf ("Lobo")
  if (art === WLF || name === 'Lobo') {
    const cv = document.createElement('canvas');
    cv.width = 48;
    cv.height = 36;
    const x = cv.getContext('2d')!;
    x.imageSmoothingEnabled = false;
    const legOff = frame ? 2 : -1;
    // Tail
    pxRect(x, 3, 14, 9, 5, main, hi(main, 0.25), darkC);
    pxRect(x, 1, 12, 5, 4, hi(main, 0.3));
    // Legs
    pxRect(x, 10, 22 + legOff, 5, 10, darkC, main);
    pxRect(x, 17, 23 - legOff, 5, 9, main);
    pxRect(x, 28, 22 - legOff, 5, 10, darkC, main);
    pxRect(x, 34, 23 + legOff, 5, 9, main);
    // Muscular fur body
    pxRect(x, 9, 13, 28, 12, main, hi(main, 0.25), darkC);
    pxRect(x, 27, 11, 11, 11, hi(main, 0.12), hi(main, 0.35), darkC);
    // Head, ears, snout & amber eye
    pxRect(x, 31, 6, 12, 10, main, hi(main, 0.3), darkC);
    pxRect(x, 32, 2, 3, 5, darkC);
    pxRect(x, 37, 2, 3, 5, darkC);
    pxRect(x, 41, 10, 6, 5, hi(main, 0.2), '#fff', darkC);
    pxRect(x, 45, 11, 2, 2, '#111');
    pxRect(x, 37, 9, 3, 3, '#ffe066');
    const out = outlineAndShade(cv, true);
    mobCache.set(key, out);
    return out;
  }

  // Massive 32-bit Coloso Atómico Boss
  if (name === 'Coloso Atómico') {
    const cv = document.createElement('canvas');
    cv.width = 64;
    cv.height = 64;
    const x = cv.getContext('2d')!;
    x.imageSmoothingEnabled = false;
    plateBlock(x, 14, 42, 14, 18, '#3d4548', '#40c057');
    plateBlock(x, 36, 42, 14, 18, '#3d4548', '#40c057');
    plateBlock(x, 10, 18, 44, 26, '#4c575c', '#d8ff5c');
    // Glowing atomic reactor chest core
    pxRect(x, 23, 24, 18, 14, '#182420', '#69db7c');
    pxRect(x, 26, 27, 12, 8, '#40c057', '#e6fcf5');
    // Giant fists & shoulders
    plateBlock(x, 2, 16, 12, 14, '#59666b', '#40c057');
    plateBlock(x, 50, 16, 12, 14, '#59666b', '#40c057');
    plateBlock(x, 4, 29, 9, 18, '#384044');
    plateBlock(x, 51, 29, 9, 18, '#384044');
    // Armored head & toxic visor
    plateBlock(x, 20, 4, 24, 15, '#59666b', '#ffd43b');
    pxRect(x, 24, 10, 16, 4, '#d8ff5c', '#fff');
    const out = outlineAndShade(cv, true);
    mobCache.set(key, out);
    return out;
  }

  // ---- High-Detail 32-bit Humanoid Mobs (44x56) ----
  const cv = document.createElement('canvas');
  cv.width = 44;
  cv.height = 56;
  const x = cv.getContext('2d')!;
  x.imageSmoothingEnabled = false;
  const legOff = frame ? 2 : 0;

  if (name === 'Guardián Dracónico' || name === 'Demonio') {
    // Crimson-steel horned knight (inspired by armor sheet #4 Warrior DPS!)
    pxRect(x, 9, 25, 26, 24, '#520f16', '#9e1c26', '#210508');
    plateBlock(x, 12, 23, 20, 18, main, '#ff922b');
    pxRect(x, 13, 41, 8, 10 - legOff, darkC, '#ff4d4d');
    pxRect(x, 23, 41, 8, 10 + legOff, darkC, '#ff4d4d');
    plateBlock(x, 4, 22, 10, 9, darkC, '#ff922b');
    plateBlock(x, 30, 22, 10, 9, darkC, '#ff922b');
    // Horned helm with glowing ember visor
    plateBlock(x, 12, 7, 20, 16, main, '#ffa94d');
    pxRect(x, 7, 2, 5, 8, '#e6d5a8', '#fff');
    pxRect(x, 32, 2, 5, 8, '#e6d5a8', '#fff');
    pxRect(x, 16, 14, 12, 4, '#111');
    pxRect(x, 17, 15, 4, 2, '#ffe066');
    pxRect(x, 23, 15, 4, 2, '#ffe066');
    // Glowing heavy sword at side
    pxRect(x, 36, 16, 4, 28, '#e9ecef', '#fff', '#495057');
    pxRect(x, 34, 30, 8, 3, '#f2cf78');
  } else if (name === 'Espectro') {
    // Floating frost-violet ghost wraith with tattered spectral tail
    pxRect(x, 12, 24, 20, 18, main, '#c5f6fa', deep(main, 0.4));
    for (let i = 0; i < 4; i++) {
      pxRect(x, 11 + i * 6, 40, 4, 6 + ((i + frame) % 2) * 5, i % 2 ? '#96f2d7' : main);
    }
    pxRect(x, 6, 26, 7, 12, main, '#c5f6fa');
    pxRect(x, 31, 26, 7, 12, main, '#c5f6fa');
    pxRect(x, 12, 8, 20, 17, darkC, '#a5d8ff');
    pxRect(x, 16, 14, 4, 4, '#74e8ff', '#fff');
    pxRect(x, 24, 14, 4, 4, '#74e8ff', '#fff');
  } else if (name === 'Bandido') {
    // Masked leather bandit (inspired by armor sheet #1 Rogue!)
    pxRect(x, 10, 26, 24, 20, '#2b2430', '#4a3d52');
    pxRect(x, 13, 25, 18, 17, main, hi(main, 0.2), darkC);
    pxRect(x, 14, 42, 7, 9 - legOff, '#3d281a');
    pxRect(x, 23, 42, 7, 9 + legOff, '#3d281a');
    pxRect(x, 13, 9, 18, 15, skin);
    pxRect(x, 11, 5, 22, 8, '#362d3d', '#5c4e66');
    pxRect(x, 13, 18, 18, 6, '#1f1924');
    pxRect(x, 16, 14, 3, 3, '#111');
    pxRect(x, 25, 14, 3, 3, '#111');
    // Dagger
    pxRect(x, 35, 32, 3, 11, '#e9ecef', '#fff');
    pxRect(x, 33, 33, 7, 2, '#d4ab4e');
  } else if (name === 'Goblin') {
    // Fierce green goblin with pointed ears & spiked club
    pxRect(x, 14, 28, 16, 14, main, hi(main, 0.2), darkC);
    pxRect(x, 15, 42, 6, 9 - legOff, skin, hi(skin, 0.2));
    pxRect(x, 23, 42, 6, 9 + legOff, skin, hi(skin, 0.2));
    pxRect(x, 13, 14, 18, 14, skin, hi(skin, 0.25), lo(skin, 0.2));
    pxRect(x, 6, 16, 8, 4, skin);
    pxRect(x, 30, 16, 8, 4, skin);
    pxRect(x, 16, 19, 4, 4, '#ffe066');
    pxRect(x, 24, 19, 4, 4, '#ffe066');
    // Wooden spiked club
    pxRect(x, 34, 22, 5, 16, '#6b4226', '#9e6b43');
    pxRect(x, 33, 24, 2, 2, '#fff');
    pxRect(x, 39, 28, 2, 2, '#fff');
  } else {
    // Detailed Zombie / Ghoul / Hombre Lobo / Wasteland mobs
    pxRect(x, 12, 25, 20, 18, main, hi(main, 0.2), darkC);
    pxRect(x, 14, 43, 7, 9 - legOff, darkC);
    pxRect(x, 23, 43, 7, 9 + legOff, darkC);
    pxRect(x, 7, 27, 6, 13, skin, hi(skin, 0.15), lo(skin, 0.25));
    pxRect(x, 31, 27, 6, 13, skin, hi(skin, 0.15), lo(skin, 0.25));
    pxRect(x, 13, 9, 18, 16, skin, hi(skin, 0.2), lo(skin, 0.2));
    pxRect(x, 12, 6, 20, 6, p.h || '#332b29');
    if (name === 'Hombre Lobo') {
      pxRect(x, 12, 2, 4, 6, main);
      pxRect(x, 28, 2, 4, 6, main);
      pxRect(x, 16, 14, 4, 3, '#ff922b');
      pxRect(x, 24, 14, 4, 3, '#ff922b');
    } else {
      pxRect(x, 16, 15, 4, 4, '#111');
      pxRect(x, 24, 15, 4, 4, '#111');
      pxRect(x, 17, 16, 2, 2, '#a9e34b');
      pxRect(x, 25, 16, 2, 2, '#a9e34b');
    }
    pxRect(x, 17, 21, 10, 2, '#2b1c19');
  }

  const out = outlineAndShade(cv, true);
  mobCache.set(key, out);
  return out;
}

export function getOutfit(
  p: Pick<Player, 'cls' | 'race' | 'eq'>,
  dir: number,
  extra?: Item | null,
  f = 0
): { img: HTMLCanvasElement; w: Item | null | undefined } {
  const e = extra ? { ...p.eq, [extra.t]: extra } : p.eq;
  const tr: Partial<Record<'h' | 'a' | 'p' | 'b' | 's', string>> = {};
  for (const k of ['h', 'a', 's', 'p', 'b'] as const) {
    const it = e[k];
    if (it) tr[k] = it.up >= 10 ? '#fff3bf' : RC[it.r] || '#9e9e9e';
  }
  return { img: chibi(p.cls, p.race, dir, f, tr), w: e.w };
}

const PATH_CACHE = new Map<string, Path2D>();
function getCachedPath(d: string): Path2D {
  let p = PATH_CACHE.get(d);
  if (!p) {
    p = new Path2D(d);
    PATH_CACHE.set(d, p);
  }
  return p;
}

export function getWeaponGlowColor(w: Item | null | undefined, cls?: ClassName): string {
  if (!w) return '#ffe066';
  // Upgrade +7..+10 amplifies glow vividly (gold/white flare at +9/+10, rarity color at +7/+8)
  if (w.up >= 10) return '#fff3bf';
  if (w.up >= 9) return w.r >= 4 ? '#ff6b6b' : '#ffd43b';
  if (w.up >= 7) return RC[w.r] || '#3bc9db';
  // Rarity always determines the primary visual color of weapons & gear
  if (w.r >= 1) return RC[w.r] || '#e9ecef';
  if (cls === 'Nigromante') return '#69db7c';
  if (cls === 'Elementalista') return '#74c0fc';
  if (cls === 'Cronomante') return '#63e6be';
  if (cls === 'Inquisidor' || cls === 'Paladín' || cls === 'Sacerdote') return '#ffe066';
  if (cls === 'Druida') return '#a9e34b';
  return '#ced4da';
}

export function drawWeapon(
  c: CanvasRenderingContext2D,
  w: Item | null | undefined,
  x: number,
  y: number,
  s: number,
  cls?: ClassName,
  timeMs?: number,
  lowQ?: boolean
) {
  if (!w) return;
  const def = getWeaponArtDef(w);
  const tMs = timeMs ?? Date.now();
  const pulse = lowQ ? 0.55 : 0.5 + 0.5 * Math.sin(tMs / 210);
  const rarity = Math.max(0, Math.min(4, w.r || 0));
  const glowMeta = getUpgradeGlowMeta(w.up || 0, rarity);
  const glowCol = glowMeta.glows ? glowMeta.color : getWeaponGlowColor(w, cls);
  const [gx, gy] = def.glowPos;
  const floatOff =
    w.wt === 'Grimorio' || w.wt === 'Esfera'
      ? lowQ
        ? 0
        : Math.sin(tMs / 320) * 1.4
      : 0;

  c.save();
  c.translate(x, y + floatOff);
  c.rotate(def.holdAngle);
  const finalScale = s * def.scale * 0.9;
  c.scale(finalScale, finalScale);

  // Move origin near handle (bottom-left of 24x24 weapon art)
  c.translate(-8, -18);

  // +7..+10 Upgrade luminous aura (also gentle aura on rare/legendary/mythic & magic weapons)
  const shouldHalo = glowMeta.glows || rarity >= 2 || w.wt === 'Bastón' || w.wt === 'Esfera' || w.wt === 'Grimorio' || w.wt === 'Varita' || w.wt === 'Vara';
  if (shouldHalo) {
    const baseRad = glowMeta.glows ? 9 + glowMeta.intensity * 9 : rarity >= 4 ? 11 : rarity >= 3 ? 9 : 7;
    if (lowQ) {
      c.fillStyle = glowCol + (glowMeta.glows ? '55' : '2c');
      c.beginPath();
      c.arc(gx, gy, baseRad * 0.85, 0, Math.PI * 2);
      c.fill();
    } else {
      const grad = c.createRadialGradient(gx, gy, 0.8, gx, gy, baseRad + pulse * 2.5);
      grad.addColorStop(0, glowCol + (glowMeta.glows ? 'dd' : '80'));
      grad.addColorStop(0.55, (RC[rarity] || glowCol) + (glowMeta.glows ? '55' : '2a'));
      grad.addColorStop(1, glowCol + '00');
      c.fillStyle = grad;
      c.beginPath();
      c.arc(gx, gy, baseRad + pulse * 2.5, 0, Math.PI * 2);
      c.fill();
    }
    // Crisp bright halo ring specifically for +7..+10 ("alumbran")
    if (glowMeta.glows) {
      c.save();
      c.strokeStyle = glowCol;
      c.globalAlpha = (lowQ ? 0.45 : 0.4 + pulse * 0.45) * glowMeta.intensity;
      c.lineWidth = w.up >= 9 ? 1.4 : 0.9;
      c.beginPath();
      c.arc(gx, gy, 6.2 + pulse * 1.4 + (w.up >= 9 ? 1.5 : 0), 0, Math.PI * 2);
      c.stroke();
      c.restore();
    }
  }

  // Draw crisp AnimA ARPG layered weapon silhouette with dark ink outline
  c.lineJoin = 'round';
  c.lineCap = 'round';
  for (let i = 0; i < def.layers.length; i++) {
    const lyr = def.layers[i];
    const p = getCachedPath(lyr.d);
    if (lyr.opacity !== undefined) c.globalAlpha = lyr.opacity;
    const fillCol = resolveWeaponRoleColor(lyr.role, rarity);
    if (lyr.strokeOnly) {
      c.strokeStyle = '#090b10';
      c.lineWidth = (lyr.strokeWidth || 1.2) + 1.2;
      c.stroke(p);
      c.strokeStyle = fillCol;
      c.lineWidth = lyr.strokeWidth || 1.2;
      c.stroke(p);
    } else {
      c.strokeStyle = '#090b10';
      c.lineWidth = 2.1;
      c.stroke(p);
      c.fillStyle = fillCol;
      c.fill(p);
    }
    c.globalAlpha = 1;
  }

  // Crisp metallic glint across tip/center
  if (!lowQ) {
    c.save();
    c.globalAlpha = glowMeta.glows ? 0.7 + pulse * 0.3 : 0.45;
    c.fillStyle = '#ffffff';
    c.fillRect(gx - 0.8, gy - 0.8, 1.6, 1.6);
    c.restore();
  }

  // Orbiting light sparks for +7..+10 upgraded weapons (and mythic gear)
  const sparkCount = glowMeta.glows ? glowMeta.sparks : rarity === 4 ? 2 : 0;
  if (!lowQ && sparkCount > 0) {
    for (let i = 0; i < sparkCount; i++) {
      const ang = tMs / 340 + (i * Math.PI * 2) / sparkCount;
      const ox = gx + Math.cos(ang) * (5.8 + (w.up >= 9 ? 1.8 : 0));
      const oy = gy + Math.sin(ang) * (3.8 + (w.up >= 9 ? 1.2 : 0));
      c.fillStyle = i % 2 === 0 ? '#ffffff' : glowCol;
      c.fillRect(ox - 0.9, oy - 0.9, 1.8, 1.8);
    }
  }

  c.restore();
}

// ---- High-Detail 32-bit Pixel Art Trees & Rocks (used across all maps!) ----
const treeCache: HTMLCanvasElement[] = [];
export function treeImg(v: number): HTMLCanvasElement {
  if (treeCache[v]) return treeCache[v];
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 84;
  const x = c.getContext('2d')!;
  x.imageSmoothingEnabled = false;

  if (v === 3) {
    // Detailed 32-bit granite boulder cluster
    pxRect(x, 12, 46, 40, 26, '#5c5863', '#9d97a6', '#2e2b33');
    pxRect(x, 18, 36, 28, 16, '#7a7582', '#c8c2cf', '#46424d');
    pxRect(x, 22, 32, 16, 8, '#b0aab8', '#ece8f0');
    pxRect(x, 8, 56, 16, 14, '#4c4854', '#857f8f', '#28252e');
    // Moss accents
    pxRect(x, 18, 38, 10, 4, '#5a9440', '#8cd164');
    pxRect(x, 42, 50, 8, 4, '#447830');
  } else if (v === 4) {
    // Snow-dusted Pine Tree (for Tundra quadrant!)
    pxRect(x, 28, 58, 8, 22, '#5c3a22', '#8a5834', '#2e1b0f');
    const tiers = [
      [62, 26, '#274d52', '#4c8085', '#dff3ff'],
      [46, 22, '#2d5c61', '#5a979e', '#eef9ff'],
      [30, 17, '#346d72', '#6ab0b8', '#ffffff'],
      [16, 11, '#3e7f84', '#84ccd4', '#ffffff'],
    ] as const;
    for (const [ty, w, dCol, lCol, snow] of tiers) {
      for (let r = 0; r < 14; r++) {
        const hw = Math.round((w * r) / 14) + 2;
        pxRect(x, 32 - hw, ty - 14 + r, hw, 2, lCol);
        pxRect(x, 32, ty - 14 + r, hw, 2, dCol);
      }
      // Thick crisp snow caps resting on branch tips
      pxRect(x, 32 - w * 0.72, ty - 4, w * 1.44, 4, snow, '#ffffff', '#b8dcf0');
    }
  } else if (v === 5) {
    // Desert Oasis Palm Tree!
    for (let i = 0; i < 8; i++) {
      const sway = Math.round(Math.sin(i * 0.4) * 5);
      pxRect(x, 28 + sway, 72 - i * 6, 8, 7, '#7c5332', '#b07b4a', '#422916');
    }
    const fronds = [
      [-26, -6, 26, 7],
      [6, -6, 26, 7],
      [-22, -16, 22, 6],
      [4, -16, 22, 6],
      [-10, -24, 20, 6],
    ];
    for (const [dx, dy, w, h] of fronds) {
      pxRect(x, 32 + dx, 24 + dy, w, h, '#4f8f36', '#8ccf5c', '#234a1c');
    }
    // Coconuts
    pxRect(x, 28, 22, 4, 4, '#5c381f', '#9c663c');
    pxRect(x, 33, 23, 4, 4, '#5c381f', '#9c663c');
  } else if (v === 1) {
    // Lush 32-bit layered Pine Tree
    pxRect(x, 28, 56, 9, 24, '#5e3920', '#8c5a32', '#2e1a0d');
    const tiers = [
      [60, 26, '#21542c', '#459449'],
      [44, 22, '#276333', '#52ab52'],
      [28, 17, '#2f753a', '#63c25b'],
      [15, 11, '#398a42', '#7ed96f'],
    ] as const;
    for (const [ty, w, dCol, lCol] of tiers) {
      for (let r = 0; r < 14; r++) {
        const hw = Math.round((w * r) / 14) + 2;
        pxRect(x, 32 - hw, ty - 14 + r, hw, 2, lCol);
        pxRect(x, 32, ty - 14 + r, hw, 2, dCol);
      }
      // Highlighted needle fringes
      pxRect(x, 32 - w + 1, ty - 2, 4, 3, '#94e37b');
      pxRect(x, 32 + w - 5, ty - 2, 4, 3, '#1a4224');
    }
  } else {
    // Rich 32-bit Leafy Oak Canopy (clustered shaded pixel foliage!)
    pxRect(x, 27, 50, 10, 30, '#5e3920', '#8f5b34', '#2e1a0d');
    pxRect(x, 24, 72, 16, 6, '#4a2b17', '#754728');
    const cMain = v === 2 ? '#6da838' : '#3f8c3a';
    const cHi = v === 2 ? '#a9e062' : '#7dd65c';
    const cLo = v === 2 ? '#3e6e24' : '#245728';
    const cDeep = '#17381b';
    const puffs: [number, number, number, number, string][] = [
      [10, 26, 44, 28, cLo],
      [6, 30, 24, 22, cMain],
      [34, 30, 24, 22, cDeep],
      [14, 14, 36, 24, cMain],
      [12, 18, 22, 14, cHi],
      [22, 8, 20, 12, cHi],
      [32, 20, 20, 18, cLo],
    ];
    for (const [px, py, w, h, col] of puffs) {
      pxRect(x, px, py, w, h, col, hi(col, 0.2), lo(col, 0.2));
    }
    // Crisp leaf sparkle clusters
    pxRect(x, 20, 12, 6, 4, '#c7f587');
    pxRect(x, 14, 22, 5, 4, '#b2eb73');
    pxRect(x, 38, 18, 4, 4, cHi);
  }

  return (treeCache[v] = outlineAndShade(c, false));
}
