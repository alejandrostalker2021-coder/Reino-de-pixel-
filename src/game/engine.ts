import { sound } from './audio';
import {
  ANVIL_RATES,
  baseOf,
  calcAtk,
  calcCrit,
  calcDef,
  calcEvade,
  calcGearScore,
  canUseItem,
  CLS,
  createItem,
  createNewPlayer,
  dist,
  eqStat,
  getQuests,
  getWeaponSpec,
  hasRole,
  homeOf,
  isAscendedBase,
  isRanged,
  isSpecialized,
  levelDiffDmgMult,
  levelDiffXpMult,
  MAP_NAMES,
  MAP_SIZES,
  MARKET_ITEMS,
  MAT,
  migratePlayer,
  mhp,
  mmp,
  mobStats,
  NPCS,
  p3,
  PL,
  playerSkills,
  price,
  pt,
  PV,
  questProgress,
  R,
  RACES,
  RC,
  RN,
  rnd,
  sdmg,
  SUB,
  xpNeed,
} from './data';
import { CHI, CHI2, DRG, drawWeapon, getOutfit, getWeaponGlowColor, HUM, mobSprite, npcSprite, pal, SLM, sprite, treeImg, WLF } from './sprites';
import { getUpgradeGlowMeta } from './weaponArt';
import type {
  ActiveQuest,
  AppScreen,
  AttrKey,
  BaseClassName,
  ClassName,
  GameConfig,
  HudSnapshot,
  Item,
  MarketItemDef,
  Mob,
  ModalView,
  NPC,
  Player,
  RaceName,
  SkillDmgType,
} from './types';

// ---------- Geometry Helpers ----------
const poly = (s: string): [number, number][] =>
  s.split(' ').map((p) => {
    const [a, b] = p.split(',').map(Number);
    return [a, b];
  });

const inside = (x: number, y: number, p: [number, number][]) =>
  p.reduce((c, [a, b], i) => {
    const [d, e] = p[(i + 1) % p.length];
    return b > y !== e > y && x < ((d - a) * (y - b)) / (e - b) + a ? !c : c;
  }, false);

function seg(x: number, y: number, [a, b]: [number, number], [c, d]: [number, number]) {
  const denom = (c - a) ** 2 + (d - b) ** 2 || 1;
  const t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / denom));
  return Math.hypot(x - a - t * (c - a), y - b - t * (d - b));
}

const scr = (x: number, y: number): [number, number] => [(x - y) * 24, (x + y) * 12];

// ---------- Static Map Data ----------
const GRASS = [
  '0,-60 520,-60 545,40 360,140 260,100 180,55 0,30',
  '520,-60 1050,-60 830,60 690,170 520,130 450,100 545,40',
  '815,235 985,140 1210,260 1210,420 1080,440 890,495 940,420 890,400 900,290',
  '1040,100 1200,20 1200,200',
  '-60,170 50,200 0,250 -60,260',
  '-60,390 60,375 125,450 0,515 -60,520',
  '80,660 250,515 340,545 520,530 770,555 650,610 690,720 60,720',
].map(poly);

const DIRT = ['-40,640 195,543 228,562 20,670', '170,72 215,52 262,72 215,94'].map(poly);
const POND = poly('390,343 455,305 495,308 548,342 495,362 470,383 430,376');

interface DecoObj {
  x: number;
  y: number;
  k: number;
  dx?: number;
  dy?: number;
}

const DECO: DecoObj[] = [];
const addDeco = (px: number, py: number, k: number, e?: { dx?: number; dy?: number }) =>
  DECO.push({ ...pt(px, py), k, ...e });

[
  [72, 360],
  [360, 322],
  [504, 252],
  [504, 395],
  [648, 322],
  [864, 395],
].forEach(([a, b]) => addDeco(a, b, 20));
[
  [433, 142],
  [8, 320],
  [865, 357],
  [972, 447],
  [505, 537],
  [685, 590],
  [1150, 428],
].forEach(([a, b]) => addDeco(a, b, 5));
addDeco(288, 620, 0);
addDeco(60, 680, 1);
addDeco(720, 215, 21);
addDeco(1044, 610, 23);
['0,-5 180,48', '250,82 360,138', '360,138 545,42', '545,42 420,-30'].forEach((l) => {
  const [[a, b], [c, d]] = poly(l);
  const n = Math.ceil(Math.hypot(c - a, d - b) / 34);
  for (let i = 0; i <= n; i++) {
    addDeco(a + ((c - a) * i) / n, b + ((d - b) * i) / n, 22, i < n ? { dx: (c - a) / n, dy: (d - b) / n } : {});
  }
});

const DECO_W: DecoObj[] = [];
for (let y = 84; y <= 97; y += 1.4) DECO_W.push({ x: 54, y, k: 22, dx: y < 95.6 ? -33.6 : 0, dy: 16.8 });

const PONDS: [number, number, number][][] = [
  [],
  [
    [36, 70, 6],
    [72, 38, 7],
    [30, 24, 5],
    [93, 62, 4],
  ],
  [],
  [],
];

const ROAD = new Uint8Array(9604);
const TALL = new Uint8Array(9604);
const BLOCK = new Uint8Array(9604);
const EDGE = new Uint8Array(9604);
const ROCKY = new Uint8Array(9604);
const CAVES: [number, number][] = [
  [38.5, 71],
  [29, 52],
  [59.5, 67],
  [47, 31],
];
const LINES = [
  '49,97 49,78 28,64 30,40 64,22 88,9',
  '49,78 70,56 64,22',
  '28,64 8,88',
  '70,56 88,88',
  '30,40 9,9',
  '64,22 49,4',
].map(poly);
const CLEAR: [number, number][] = [
  [49, 93],
  [49, 78],
  [28, 64],
  [70, 56],
  [30, 40],
  [64, 22],
  [8, 88],
  [88, 88],
  [9, 9],
  [88, 9],
  [49, 5],
];

for (let i = 0; i < 98; i++) {
  for (let j = 0; j < 98; j++) {
    const n = i * 98 + j;
    const x = i + Math.sin(j / 3);
    const y = j + Math.sin(i / 4);
    let d = 99;
    LINES.forEach((l) => l.slice(1).forEach((p, q) => (d = Math.min(d, seg(x, y, l[q], p)))));
    ROAD[n] = d < 1.8 ? 1 : 0;
    TALL[n] = d > 2.5 && (i * 13 + j * 7) % 5 < 3 && Math.sin(i / 3.1) + Math.cos(j / 2.7) > 1.1 ? 1 : 0;
    BLOCK[n] = d > 3.4 && CLEAR.every(([a, b]) => Math.hypot(i - a, j - b) > 8) ? 1 : 0;
    ROCKY[n] = CAVES.some(([a, b]) => Math.hypot(i - a, j - b) < 8) ? 1 : 0;
  }
}
for (let n = 99; n < 9505; n++) {
  EDGE[n] = BLOCK[n] && [1, -1, 98, -98].some((k) => !BLOCK[n + k]) ? 1 : 0;
}

// Map 3: Fortaleza de los Cuatro Biomas (Arena del Dragón)
// 0:meadow 1:road 2:blue-river 3:snow 4:volcanic-ash 5:desert-sand
// 6:arena-flagstone 7:lava 8:pine-forest 9:bridge 10:frozen-river 11:oasis 12:courtyard-stone
const COL = [
  '#518d3a',
  '#b48d56',
  '#2f7ec0',
  '#dceaf2',
  '#45393a',
  '#d8b26a',
  '#9e9687',
  '#e8590c',
  '#2c5f2f',
  '#8a5a30',
  '#8ed4ee',
  '#22a69c',
  '#878277',
];
const T3 = new Uint8Array(10000);
const W3: DecoObj[] = [];

(() => {
  const L = (a: string) => a.split('|').map(poly);
  // Winding rivers: Forest blue river (NW), Frozen ice river (NE), Molten lava branches (SW)
  const FOREST_RIV = L(
    '470,-80 435,70 390,190 320,255 215,320 90,340 -80,350|320,255 270,350 250,415'
  );
  const ICE_RIV = L(
    '880,-80 945,65 1030,150 1125,205 1235,280 1430,305|1030,150 940,255 885,330'
  );
  const LAVA_RIV = L(
    '-80,530 120,560 220,610 340,660 440,790|180,680 220,610 285,540 385,500|120,560 175,470 230,435'
  );
  // Cardinal & radial roads linking Campamento Humano, Campamento Orco, Tundra, Volcano & Central Fortress
  const RD = L(
    '672,820 672,560|672,200 672,-80|-80,380 465,380|878,380 1430,380|215,180 355,260 505,315|840,315 1015,215 1170,130|495,465 340,545 215,645|845,465 1015,540 1155,630'
  );
  // 4 distinct biome regions (Snow NE, Volcano SW, Desert SE, Forest NW)
  const [SW, VO, SA, FO] = L(
    '735,-120 1460,-120 1460,355 1090,365 895,295 795,120|-120,415 310,415 470,545 555,860 -120,860|860,425 1460,410 1460,860 790,860 785,605|-120,-120 555,-120 510,160 420,310 -120,375'
  );
  const near = (x: number, y: number, set: [number, number][][], w: number) =>
    set.some((l) => l.slice(1).some((p, i) => seg(x, y, l[i], p) < w));

  // Helper: octagonal distance for the central double-walled fortress
  const octDist = (x: number, y: number, rx: number, ry: number) => {
    const dx = Math.abs(x - 672) / rx;
    const dy = Math.abs(y - 380) / ry;
    return Math.max(dx, dy, (dx + dy) * 0.72);
  };

  const humanCamp = (x: number, y: number) => Math.hypot((x - 190) / 128, (y - 155) / 96);
  const orcCamp = (x: number, y: number) => Math.hypot((x - 1165) / 128, (y - 635) / 94);
  const oasis1 = (x: number, y: number) => Math.hypot((x - 955) / 60, (y - 660) / 40);
  const oasis2 = (x: number, y: number) => Math.hypot((x - 1290) / 48, (y - 495) / 34);

  for (let i = 0; i < 100; i++) {
    for (let j = 0; j < 100; j++) {
      const x = (i - j) * 15 + 672;
      const y = (i + j + 1 - 100) * 7.5 + 378;
      const octOuter = octDist(x, y, 224, 192);
      const octInner = octDist(x, y, 134, 118);
      const frv = near(x, y, FOREST_RIV, 18);
      const irv = near(x, y, ICE_RIV, 18);
      const lrv = near(x, y, LAVA_RIV, 16);
      const rd = near(x, y, RD, 21);
      const n = (i * 37 + j * 91 + i * j * 17) % 101;
      const inHuman = humanCamp(x, y) < 1;
      const inOrc = orcCamp(x, y) < 1;

      let t = inside(x, y, SW) ? 3 : inside(x, y, VO) ? 4 : inside(x, y, SA) ? 5 : inside(x, y, FO) ? 8 : 0;
      if (inHuman) t = 1;
      if (inOrc) t = 5;
      if (rd) t = 1;
      if (frv) t = rd ? 9 : 2;
      if (irv) t = rd ? 9 : 10;
      if (lrv && octOuter > 1.04) t = rd ? 9 : 7;
      if (oasis1(x, y) < 1 || oasis2(x, y) < 1) t = 11;
      // Central double-walled octagonal fortress floor
      if (octOuter < 1) t = 12;
      if (octInner < 1) t = 6;
      T3[i * 100 + j] = t;

      // Skip random flora inside fortress, camps, roads, rivers, oases
      if (
        octOuter < 1.08 ||
        rd ||
        frv ||
        irv ||
        lrv ||
        oasis1(x, y) < 1.25 ||
        oasis2(x, y) < 1.25 ||
        inHuman ||
        inOrc
      ) {
        continue;
      }

      const o = { x: i + 0.5, y: j + 0.5 };
      if (t === 3) {
        // Snowy tundra: snow-dusted pines, cyan crystals & jagged snow peaks
        if (n < 12) W3.push({ ...o, k: 37 });
        else if (n === 13 || n === 14) W3.push({ ...o, k: 23 });
        else if (n > 95 && y < 180) W3.push({ ...o, k: 31 });
      } else if (t === 4) {
        // Volcanic wasteland: charred trees & obsidian lava spires
        if (n < 9) W3.push({ ...o, k: 27 });
        else if (n > 93) W3.push({ ...o, k: 28 });
      } else if (t === 5) {
        // Golden desert: red-gold mesas, cacti & rare ribcage fossils
        if (n < 6) W3.push({ ...o, k: 51 });
        else if (n === 50) W3.push({ ...o, k: 50 });
        else if (n > 95) W3.push({ ...o, k: 39 });
      } else if (t === 0 || t === 8) {
        // Lush forest: dense pine & oak canopies
        if (n < (t === 8 ? 28 : 13)) W3.push({ ...o, k: n % 3 === 0 ? 29 : n % 2 });
      }
    }
  }

  const put = (px: number, py: number, k: number) => W3.push({ ...p3(px, py), k });

  // ---- Central Octagonal Fortress: Outer Crenellated Wall + 8 Corner Watchtowers with Braziers ----
  const octPts = (rx: number, ry: number): [number, number][] => {
    const cx = 672;
    const cy = 380;
    const k = 0.44;
    return [
      [cx - rx * k, cy - ry],
      [cx + rx * k, cy - ry],
      [cx + rx, cy - ry * k],
      [cx + rx, cy + ry * k],
      [cx + rx * k, cy + ry],
      [cx - rx * k, cy + ry],
      [cx - rx, cy + ry * k],
      [cx - rx, cy - ry * k],
    ];
  };

  const placeOctWall = (rx: number, ry: number, segs: number, gateGap: number, towers: boolean) => {
    const verts = octPts(rx, ry);
    for (let e = 0; e < 8; e++) {
      const [ax, ay] = verts[e];
      const [bx, by] = verts[(e + 1) % 8];
      if (towers) {
        put(ax, ay, 53); // Stone Corner Tower with blazing brazier!
      }
      for (let s = 1; s < segs; s++) {
        const t = s / segs;
        const px = ax + (bx - ax) * t;
        const py = ay + (by - ay) * t;
        // Leave wide cardinal gates at N/E/S/W midpoints (edges 0, 2, 4, 6)
        const isCardinalGate = e % 2 === 0 && Math.abs(t - 0.5) < gateGap;
        if (isCardinalGate) continue;
        put(px, py, 24);
      }
    }
  };
  placeOctWall(220, 188, 10, 0.24, true);
  placeOctWall(132, 114, 7, 0.28, false);

  // Courtyard braziers & tiny timber guard huts between outer & inner walls
  [
    [522, 340],
    [822, 340],
    [522, 420],
    [822, 420],
    [618, 224],
    [726, 224],
    [618, 536],
    [726, 536],
  ].forEach(([a, b]) => put(a, b, 20));
  [
    [785, 295],
    [556, 468],
  ].forEach(([a, b]) => put(a, b, 55));

  // ---- Campamento Humano (NW Forest) ----
  for (let a = 0; a < 42; a++) {
    const q = (a / 42) * Math.PI * 2;
    if (a < 8 || a > 12) put(190 + 124 * Math.cos(q), 155 + 92 * Math.sin(q), 22);
  }
  put(190, 155, 33); // crackling campfire
  put(190, 92, 34); // glowing blue camp portal
  [
    [118, 145],
    [262, 140],
    [245, 205],
  ].forEach(([a, b]) => put(a, b, 25)); // canvas tents
  [
    [98, 92],
    [282, 96],
  ].forEach(([a, b]) => put(a, b, 36)); // timber watchtowers

  // ---- Campamento Orco (SE Desert) ----
  for (let a = 0; a < 42; a++) {
    const q = (a / 42) * Math.PI * 2;
    if (a < 22 || a > 26) put(1165 + 124 * Math.cos(q), 635 + 90 * Math.sin(q), 22);
  }
  put(1165, 635, 33); // roaring campfire
  put(1165, 575, 54); // glowing green orc portal
  [
    [1095, 625],
    [1235, 620],
    [1220, 682],
  ].forEach(([a, b]) => put(a, b, 52)); // tribal hide tents
  [
    [1110, 568],
    [1220, 568],
  ].forEach(([a, b]) => put(a, b, 45)); // horned red war banners

  // ---- Iconic Landmarks per Biome ----
  // Towering erupting volcano peak (SW Volcanic corner)
  put(95, 665, 38);
  // Desert oasis palm trees
  [
    [912, 648],
    [996, 650],
    [955, 622],
    [1262, 480],
    [1318, 492],
  ].forEach(([a, b]) => put(a, b, 35));
  // Ancient mossy/frosted temple ruins
  [
    [475, 78],
    [525, 65],
    [965, 88],
    [1015, 72],
    [1060, 95],
    [760, 625],
    [825, 640],
  ].forEach(([a, b]) => put(a, b, 26));
  // Giant fossil ribcage in desert & snow peaks in far NE
  put(1035, 595, 50);
  put(1170, 55, 31);
  put(1265, 115, 31);
  put(1300, 215, 31);

  // ---- Fortress Cardinal Stone Gate Arches (N, S, W, E) ----
  [
    [672, 192],
    [672, 568],
    [452, 380],
    [892, 380],
  ].forEach(([a, b]) => put(a, b, 58));

  // ---- Timber Camp Gatehouses (passable entrances) ----
  put(274, 210, 57); // Human camp gate
  put(1055, 595, 57); // Orc camp gate

  // ---- Ancient Ruin Archways per Biome ----
  [
    [445, 118], // Forest mossy arch
    [1005, 108], // Snow frosted arch
    [805, 650], // Desert weathered arch
  ].forEach(([a, b]) => put(a, b, 56));

  // ---- Courtyard Timber Market / Guard Stalls ----
  [
    [595, 295],
    [752, 465],
    [765, 265],
    [582, 495],
  ].forEach(([a, b]) => put(a, b, 59));

  // ---- Volcanic Magma Fumaroles / Craters (SW) ----
  [
    [175, 595],
    [260, 685],
    [365, 620],
    [160, 495],
  ].forEach(([a, b]) => put(a, b, 60));

  // ---- Desert Bone & Skull Scatters (SE) ----
  [
    [925, 560],
    [1080, 520],
    [1260, 575],
    [875, 695],
  ].forEach(([a, b]) => put(a, b, 61));

  // ---- Riverbank Reeds & Lily Pads near blue rivers & oases ----
  [
    [418, 95],
    [372, 212],
    [298, 282],
    [200, 336],
    [118, 355],
    [920, 678],
    [992, 676],
    [1256, 512],
    [1312, 515],
  ].forEach(([a, b]) => put(a, b, 62));
})();

// Map 4: Yermo
const T4 = new Uint8Array(6400);
const W4: DecoObj[] = [];
for (let i = 0; i < 80; i++) {
  for (let j = 0; j < 80; j++) {
    const n = (i * 37 + j * 91 + i * j * 17) % 101;
    const road = Math.abs(i - 40) < 2 || Math.abs(j - 40) < 2;
    const pool = [
      [20, 22],
      [60, 58],
      [58, 18],
      [22, 60],
    ].some(([a, b]) => Math.hypot(i - a, j - b) < 5 + Math.sin(i + j));
    T4[i * 80 + j] = road ? 11 : pool ? 12 : Math.sin(i / 4) + Math.cos(j / 5) > 1.2 ? 4 : 10;
    if (!road && !pool && n < 6 && Math.hypot(i - 40, j - 72) > 6) {
      W4.push({ x: i + 0.5, y: j + 0.5, k: [26, 27, 9, 30, 26, 27][n] });
    }
  }
}

const MOB_SPAWNS: Record<string, [string[], Record<string, string>, number, number, number, number, number]> = {
  Slime: [SLM, pal('#55d66b', '#2d8a40'), 1, 3, 1.4, 49, 78],
  Zombie: [HUM, pal('#5d6d4a', '#3b472f', '#8fbc8f', '#333', '#8fbc8f'), 4, 7, 1, 28, 64],
  Ghoul: [HUM, pal('#6c5b7b', '#40354a', '#c8b6d6', '#222', '#c8b6d6'), 8, 11, 2.6, 70, 56],
  Lobo: [WLF, pal('#95a5a6', '#636e72'), 12, 15, 3.4, 30, 40],
  'Hombre Lobo': [HUM, pal('#6e4b2a', '#3e2a17', '#8d6239', '#3e2a17', '#eee'), 16, 20, 3, 64, 22],
};

const BOSS_SPAWNS: [string, string, number, number, number][] = [
  ['Ignis', '#e74c3c', 8, 8, 88],
  ['Glacies', '#74b9ff', 12, 88, 88],
  ['Umbra', '#8e44ad', 16, 9, 9],
  ['Rex', '#f1c40f', 20, 88, 9],
];

interface FxItem {
  k?: string;
  x: number;
  y: number;
  a?: number;
  b?: number;
  r?: number;
  t?: string;
  c?: string;
  l: number;
  dur?: number;
}

interface Particle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  active: boolean;
}

interface DropItem {
  x: number;
  y: number;
  c: string;
  t: number;
  f: () => void;
}

interface Projectile {
  x: number;
  y: number;
  sx: number;
  sy: number;
  target: Mob;
  speed: number;
  dmgMult: number;
  dmgType: 'phys' | 'mag';
  kind: string;
  color: string;
  rColor: string;
  life: number;
  maxLife: number;
}

interface ZoneHazard {
  x: number;
  y: number;
  r: number;
  t: number;
  maxT: number;
  d: number;
}

interface GroundCache {
  c: HTMLCanvasElement;
  x: number;
  y: number;
  map: number;
  veg: DecoObj[];
  lq: [number, number, number, number][];
}

const IS_LOW_END = (() => {
  if (typeof navigator === 'undefined') return false;
  const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory;
  const cores = navigator.hardwareConcurrency || 8;
  return Boolean((mem && mem <= 4) || cores <= 4);
})();

interface MobSpawn {
  name: string;
  art: string[];
  p: Record<string, string>;
  lv: number;
  spd: number;
  x: number;
  y: number;
  boss?: number;
  mob?: Mob | null;
  respawnAt?: number;
}

const DEFAULT_CFG: GameConfig = {
  fps: IS_LOW_END ? 45 : 60,
  res: IS_LOW_END ? 0.75 : 1,
  q: IS_LOW_END ? 0 : 1,
  touch: 'auto',
  handed: 'left',
  autoSave: true,
  hudStyle: 'nations',
  hudScale: 1,
  hudOpacity: 0.9,
  showMini: true,
  showQuestHud: true,
  showAutoBtn: true,
  hudShowLabels: true,
  shadows: true,
};

const MAX_PARTICLES = 64;

export class GameEngine {
  private cv: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private g: CanvasRenderingContext2D;
  private miniCv: HTMLCanvasElement | null = null;
  private rafId: number | null = null;

  private W = 800;
  private H = 600;
  private Z = 1.25;
  private GC: GroundCache | null = null;
  private AT: { c: HTMLCanvasElement; key: string } | null = null;
  private LQ: [number, number, number, number][] = [];
  private PATH: (Set<number> | undefined)[] = [];
  private SOL: (Set<number> | undefined)[] = [];

  public cfg: GameConfig;
  public screen: AppScreen = 'lobby';
  public P: Player | null = null;
  public map = 0;
  public mobs: Mob[] = [];
  private mobSpawns: MobSpawn[] = [];
  private spawnSyncT = 0;
  private fx: FxItem[] = [];
  private zones: ZoneHazard[] = [];
  private drops: DropItem[] = [];
  private projectiles: Projectile[] = [];
  private particles: Particle[] = [];
  private target: Mob | null = null;
  private near: NPC | null = null;
  private foe: { e: Mob; d: number; tot: number; t: number } | null = null;
  private banner: { text: string; color: string; until: number } | null = null;

  // Input state
  public joy = { x: 0, y: 0 };
  private keys = new Set<string>();
  private holdingAttack = false;
  private attackBuffered = 0;
  private autoEngage = false;
  public autoHunt = false;
  private hd8 = 0;

  // Game feel (no screen shake by user preference)
  private hitstop = 0;

  // Timing & real-time auto-save
  private lastT = 0;
  private miniT = 0;
  private hudT = 0;
  private autoSaveT = 0;
  private saveTimer: number | null = null;
  public lastSavedAt = 0;
  private frames = 0;
  private fpsT = 0;
  private fps = 60;
  private eliteT = 20;
  private rev = 0;

  // Modal pause flag
  private modalPaused = false;
  private onSnapshot: (snap: HudSnapshot) => void;
  private onModalRequest: (view: ModalView) => void;

  // Waypoint cache
  private _w: { x: number; y: number } | null = null;
  private _wt = 0;
  private _wMap = -1;

  // Shop item cache
  public shopStock: Record<string, Item> = {};
  public anvilMsg = '';

  constructor(
    canvas: HTMLCanvasElement,
    onSnapshot: (snap: HudSnapshot) => void,
    onModalRequest: (view: ModalView) => void
  ) {
    this.cv = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not initialize 2D context');
    this.ctx = ctx;
    this.g = ctx;
    this.onSnapshot = onSnapshot;
    this.onModalRequest = onModalRequest;

    this.cfg = { ...DEFAULT_CFG };
    try {
      const saved = localStorage.getItem('graf');
      if (saved) Object.assign(this.cfg, JSON.parse(saved));
    } catch {
      // ignore
    }

    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles.push({
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        size: 3,
        color: '#fff',
        life: 0,
        maxLife: 1,
        active: false,
      });
    }

    this.prep(0);
    this.resize();
    this.attachEvents();
    this.lastT = performance.now();
    this.loop(this.lastT);
  }

  public setMiniCanvas(cv: HTMLCanvasElement | null) {
    this.miniCv = cv;
    if (cv && this.screen === 'playing') this.drawMini();
  }

  public setModalPaused(paused: boolean) {
    this.modalPaused = paused;
    if (paused) {
      this.joy.x = 0;
      this.joy.y = 0;
      this.holdingAttack = false;
      this.keys.clear();
    }
  }

  public setJoystick(x: number, y: number) {
    this.joy.x = x;
    this.joy.y = y;
  }

  public setHoldingAttack(hold: boolean) {
    this.holdingAttack = hold;
    if (hold) {
      sound.unlock();
      this.autoEngage = true;
      this.basic();
    } else {
      this.autoEngage = false;
    }
  }

  private scheduleAutoSave() {
    if (this.cfg.autoSave === false || this.screen !== 'playing' || !this.P) return;
    if (this.saveTimer !== null) return;
    this.saveTimer = window.setTimeout(() => {
      this.saveTimer = null;
      this.save();
    }, 350);
  }

  public saveNow(): boolean {
    const ok = this.save();
    if (ok) this.emitHud();
    return ok;
  }

  public bumpRev() {
    this.rev++;
    this.scheduleAutoSave();
    this.emitHud();
  }

  // ---------- Storage ----------
  public listCharacters(): Player[] {
    try {
      const raw = localStorage.getItem('reinos_chars');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
      const old = localStorage.getItem('reinos');
      if (old) {
        const o = JSON.parse(old);
        if (o && o.cls) {
          o.id = 1;
          return [o];
        }
      }
    } catch {
      // ignore
    }
    return [];
  }

  public deleteCharacter(id: number): Player[] {
    const list = this.listCharacters().filter((c) => c.id !== id);
    try {
      localStorage.setItem('reinos_chars', JSON.stringify(list));
    } catch {
      // ignore
    }
    return list;
  }

  public save(): boolean {
    if (this.screen !== 'playing' || !this.P) return false;
    this.P.pos = { m: this.map, x: this.P.x, y: this.P.y };
    try {
      const list = this.listCharacters();
      this.P.id = this.P.id || Date.now();
      const idx = list.findIndex((c) => c.id === this.P!.id);
      if (idx < 0) list.push(this.P);
      else list[idx] = this.P;
      localStorage.setItem('reinos_chars', JSON.stringify(list));
      this.lastSavedAt = Date.now();
      return true;
    } catch {
      return false;
    }
  }

  public exportCode(): string {
    if (!this.P) return '';
    this.save();
    return btoa(unescape(encodeURIComponent(JSON.stringify(this.P))));
  }

  public importCode(raw: string): { ok: boolean; error?: string; player?: Player } {
    const t = raw.trim();
    if (!t) return { ok: false, error: 'Pega un código válido.' };
    try {
      const o = JSON.parse(decodeURIComponent(escape(atob(t))));
      if (!CLS[o.cls as ClassName] || !RACES[o.race as RaceName] || !Array.isArray(o.inv)) {
        return { ok: false, error: 'El código no tiene un personaje válido.' };
      }
      o.name = String(o.name || 'Héroe').replace(/[<>&]/g, '').slice(0, 12);
      o.id = o.id || Date.now();
      const p = migratePlayer(o);
      this.enterWorld(p);
      this.save();
      return { ok: true, player: p };
    } catch {
      return { ok: false, error: 'No se pudo leer el código de respaldo.' };
    }
  }

  public setConfig(patch: Partial<GameConfig>) {
    this.cfg = { ...this.cfg, ...patch };
    try {
      localStorage.setItem('graf', JSON.stringify(this.cfg));
    } catch {
      // ignore
    }
    this.resize();
    this.bumpRev();
  }

  public toggleMute(): boolean {
    const m = sound.toggleMute();
    this.emitHud();
    return m;
  }

  // ---------- Lifecycle ----------
  public createAndEnter(name: string, race: RaceName, cls: BaseClassName) {
    sound.unlock();
    const p = createNewPlayer(name, race, cls);
    this.enterWorld(p);
    this.save();
  }

  public enterWorld(rawPlayer: Player) {
    sound.unlock();
    const p = migratePlayer(rawPlayer);
    this.P = p;
    this.screen = 'playing';
    this.modalPaused = false;
    this.foe = null;
    this.target = null;
    this.fx = [];
    this.zones = [];
    this.drops = [];
    this.projectiles = [];
    this.banner = null;

    const pos = p.pos;
    this.loadMap(pos ? pos.m : 0, true);
    if (pos) {
      p.x = pos.x;
      p.y = pos.y;
    } else {
      const start = pt(432, 285);
      p.x = start.x;
      p.y = start.y;
    }
    if (this.map === 1 && this.wet(p.x, p.y)) {
      p.x = 49;
      p.y = 93;
    }
    p.hp = mhp(p);
    p.mp = mmp(p);

    sound.startMusic(() => this.map);
    this.showBanner(MAP_NAMES[this.map], '#f2cf78', 2.4);
    this.drawMini();
    this.emitHud();
  }

  public returnToLobby() {
    this.save();
    sound.stopMusic();
    this.screen = 'lobby';
    this.modalPaused = false;
    this.keys.clear();
    this.holdingAttack = false;
    this.joy.x = 0;
    this.joy.y = 0;
    this.loadMap(0, true);
    this.emitHud();
  }

  public goTown() {
    if (!this.P || this.map === 0) return;
    sound.sfx('portal');
    this.loadMap(0);
    const home = pt(432, 285);
    this.P.x = home.x;
    this.P.y = home.y;
    this.spawnBurst(this.P.x, this.P.y, '#a29bfe', 16);
    this.showBanner('Ciudad', '#81ecec', 2);
    this.emitHud();
  }

  private resize = () => {
    this.W = window.innerWidth;
    this.H = window.innerHeight;
    this.cv.width = Math.max(1, (this.W * this.cfg.res) | 0);
    this.cv.height = Math.max(1, (this.H * this.cfg.res) | 0);
    this.cv.style.width = `${this.W}px`;
    this.cv.style.height = `${this.H}px`;
    this.GC = null;
    this.AT = null;
    this.Z = Math.max(0.95, Math.min(1.9, Math.min(this.W, this.H) / 360));
    this.ctx.imageSmoothingEnabled = false;
  };

  private onKeyDown = (e: KeyboardEvent) => {
    if (this.screen !== 'playing' || !this.P) return;
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
      e.preventDefault();
    }
    sound.unlock();

    if (k === 'escape') {
      if (this.modalPaused) {
        this.onModalRequest(null);
      } else {
        this.onModalRequest({ type: 'pause' });
      }
      return;
    }

    if (k === 'i' || k === 'b') {
      this.onModalRequest({ type: 'bag' });
      return;
    }
    if (k === 'c') {
      this.onModalRequest({ type: 'stats' });
      return;
    }
    if (k === 'k') {
      this.onModalRequest({ type: 'skills' });
      return;
    }
    if (k === 'l') {
      this.onModalRequest({ type: 'quests' });
      return;
    }

    if (this.modalPaused) return;

    this.keys.add(k);

    if (k === ' ' || k === 'j') {
      this.holdingAttack = true;
      this.attackBuffered = 0.14;
      this.basic();
    } else if (k === '1') this.cast(0);
    else if (k === '2') this.cast(1);
    else if (k === '3') this.cast(2);
    else if (k === '4') this.cast(3);
    else if (k === 'q') this.drink(0);
    else if (k === 'e') this.drink(1);
    else if (k === 'f') this.interactNear();
  };

  private onKeyUp = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    this.keys.delete(k);
    if (k === ' ' || k === 'j') this.holdingAttack = false;
  };

  private onBlur = () => {
    this.keys.clear();
    this.holdingAttack = false;
    this.joy.x = 0;
    this.joy.y = 0;
  };

  private onCanvasPointer = (e: PointerEvent) => {
    sound.unlock();
    if (this.screen !== 'playing' || !this.P || this.modalPaused) return;
    const [cx, cy] = scr(this.P.x, this.P.y);
    const x = (e.clientX - this.W / 2) / this.Z + cx;
    const y = (e.clientY - this.H / 2) / this.Z + cy;
    const isOn = (o: { x: number; y: number; boss?: number }) => {
      const [a, b] = scr(o.x, o.y);
      return Math.abs(x - a) < 32 && y > b - (o.boss ? 90 : 54) && y < b + 14;
    };
    const m = this.mobs.find((o) => !o.dead && isOn(o));
    if (m) {
      this.target = m;
      this.foe = { e: m, d: 0, tot: this.foe && this.foe.e === m ? this.foe.tot : 0, t: Date.now() };
      this.emitHud();
      return;
    }
    const n = NPCS[this.map].find((o) => isOn(o));
    if (n && dist(this.P, n) < 3.4) {
      this.useNpc(n);
    }
  };

  private attachEvents() {
    window.addEventListener('resize', this.resize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    this.cv.addEventListener('pointerdown', this.onCanvasPointer);
  }

  public dispose() {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.resize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    this.cv.removeEventListener('pointerdown', this.onCanvasPointer);
    sound.dispose();
  }

  // ---------- World & Pathing ----------
  private SZ(): number {
    return MAP_SIZES[this.map];
  }

  private prep(m: number) {
    if (this.PATH[m]) return;
    const n = MAP_SIZES[m];
    const path = (this.PATH[m] = new Set<number>());
    const sol = (this.SOL[m] = new Set<number>());

    const link = (a: { x: number; y: number }, b: { x: number; y: number }) => {
      const steps = Math.ceil(dist(a, b) * 3) || 1;
      for (let q = 0; q <= steps; q++) {
        const x = a.x + ((b.x - a.x) * q) / steps;
        const y = a.y + ((b.y - a.y) * q) / steps;
        for (let i = -1; i <= 1; i++) {
          for (let j = -1; j <= 1; j++) {
            if (Math.hypot(i, j) < 1.3) path.add(((x | 0) + i) * n + ((y | 0) + j));
          }
        }
      }
    };

    if (m === 0) {
      const h = pt(432, 285);
      NPCS[0].forEach((o) => link(h, o));
    } else if (m === 1) {
      LINES.forEach((l) => l.slice(1).forEach((p, q) => link({ x: l[q][0], y: l[q][1] }, { x: p[0], y: p[1] })));
      NPCS[1].forEach((o) => link({ x: 49, y: o.y < 40 ? 5 : 93 }, o));
    } else if (m === 2) {
      const c = p3(672, 365);
      const h = p3(672, 655);
      link(h, c);
      NPCS[2].forEach((o) => link(h, o));
      [
        [170, 145],
        [1180, 645],
        [1120, 150],
        [200, 610],
      ].forEach(([a, b]) => link(c, p3(a, b)));
    } else if (m === 3) {
      const c = { x: 40, y: 40 };
      [
        ...NPCS[3],
        ...[
          [40, 73],
          [20, 52],
          [58, 62],
          [62, 28],
          [22, 28],
          [40, 10],
        ].map(([x, y]) => ({ x, y })),
      ].forEach((o) => link(c, o));
    }

    const addSol = (i: number, j: number) => {
      if (!path.has(i * n + j) && NPCS[m].every((o) => Math.hypot(i + 0.5 - o.x, j + 0.5 - o.y) > 1.5)) {
        sol.add(i * n + j);
      }
    };

    const decoList = [DECO, [], W3, W4][m];
    decoList.forEach((o) => {
      // Exclude decorative/passable landmarks (braziers, camp gates, fortress gate arches, bone scatter, reeds)
      if (o.k !== 20 && o.k !== 57 && o.k !== 58 && o.k !== 61 && o.k !== 62) {
        addSol(o.x | 0, o.y | 0);
      }
    });

    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const k = (i * 37 + j * 91 + i * j * 17) % 101;
        const ix = (i - j) * 24 + 576;
        const iy = (i + j) * 12 - 336;
        if (m === 1 && k === 1 && !BLOCK[i * n + j]) addSol(i, j);
        if (m === 0 && k < 12 && !(ix > -150 && ix < 1300 && iy > -120 && iy < 780)) addSol(i, j);
      }
    }
  }

  private wet(x: number, y: number): boolean {
    const i = x | 0;
    const j = y | 0;
    const n = this.SZ();
    const id = i * n + j;
    this.prep(this.map);
    if (this.PATH[this.map]!.has(id)) return false;
    if (this.SOL[this.map]!.has(id)) return true;
    if (this.map > 1) {
      const t = this.map === 2 ? T3[i * 100 + j] : T4[i * 80 + j];
      if (this.map === 2) return t === 2 || t === 7 || t === 11;
      return t === 2 || t === 7 || t === 12;
    }
    if (this.map === 1) {
      return Boolean(BLOCK[i * 98 + j]) || PONDS[1].some(([a, b, c]) => Math.hypot(i - a, j - b) < c);
    }
    return inside((i - j) * 24 + 576, (i + j + 1) * 12 - 348, POND);
  }

  private freeSpot(x: number, y: number): [number, number] {
    if (!this.wet(x, y)) return [x, y];
    const sz = this.SZ();
    for (let d = 1; d < 12; d += 0.5) {
      for (let q = 0; q < 16; q++) {
        const a = x + Math.cos(q * 0.393) * d;
        const b = y + Math.sin(q * 0.393) * d;
        if (a > 1 && b > 1 && a < sz - 1 && b < sz - 1 && !this.wet(a, b)) return [a, b];
      }
    }
    return [x, y];
  }

  private mkMob(
    name: string,
    art: string[],
    p: Record<string, string>,
    lv: number,
    spd: number,
    x: number,
    y: number,
    boss = 0
  ): Mob {
    const [fx, fy] = this.freeSpot(x, y);
    const ms = mobStats(lv, boss, name);
    return {
      name,
      art,
      p,
      lv,
      spd,
      x: fx,
      y: fy,
      hx: fx,
      hy: fy,
      boss,
      hp: ms.hp,
      max: ms.hp,
      atk: ms.atk,
      cd: 0,
      aoe: 3.4,
      dead: 0,
      ag: 0,
    };
  }

  private addMobSpawn(
    name: string,
    art: string[],
    p: Record<string, string>,
    lv: number,
    spd: number,
    x: number,
    y: number,
    boss = 0
  ) {
    this.mobSpawns.push({ name, art, p, lv, spd, x, y, boss, mob: null, respawnAt: 0 });
  }

  private syncVisibleMobs(force = false) {
    const P = this.P;
    if (!P || this.map === 0) {
      if (this.mobs.length) this.mobs = [];
      return;
    }
    const [cx, cy] = scr(P.x, P.y);
    const halfW = this.W / Math.max(0.5, this.Z) / 2;
    const halfH = this.H / Math.max(0.5, this.Z) / 2;
    // Only instantiate mobs near the player's visible screen; unload far off-screen mobs
    const loadW = halfW + 130;
    const loadH = halfH + 150;
    const unloadW = halfW + 250;
    const unloadH = halfH + 270;
    const now = Date.now();
    let changed = force;

    for (let i = 0; i < this.mobSpawns.length; i++) {
      const sp = this.mobSpawns[i];
      const refX = sp.mob ? sp.mob.x : sp.x;
      const refY = sp.mob ? sp.mob.y : sp.y;
      const [sx, sy] = scr(refX, refY);
      const dx = Math.abs(sx - cx);
      const dy = Math.abs(sy - cy);

      if (!sp.mob) {
        if (dx <= loadW && dy <= loadH && now >= (sp.respawnAt || 0)) {
          sp.mob = this.mkMob(sp.name, sp.art, sp.p, sp.lv, sp.spd, sp.x, sp.y, sp.boss || 0);
          changed = true;
        }
      } else {
        const busy = sp.mob === this.target || (sp.mob.ag && dx <= unloadW + 90 && dy <= unloadH + 90);
        if (!busy && (dx > unloadW || dy > unloadH)) {
          if (sp.mob.dead > 0) {
            sp.respawnAt = now + sp.mob.dead * 1000;
          }
          if (this.foe?.e === sp.mob) this.foe = null;
          sp.mob = null;
          changed = true;
        }
      }
    }

    if (changed) {
      const next: Mob[] = [];
      for (let i = 0; i < this.mobSpawns.length; i++) {
        const m = this.mobSpawns[i].mob;
        if (m) next.push(m);
      }
      this.mobs = next;
    }
  }

  public toggleAutoHunt(): boolean {
    if (this.map === 0) {
      this.showBanner('Sal de la ciudad para usar Auto-Caza', '#ffd43b', 1.8);
      return false;
    }
    this.autoHunt = !this.autoHunt;
    if (!this.autoHunt) this.autoEngage = false;
    this.showBanner(
      this.autoHunt ? 'Auto-Caza activada' : 'Auto-Caza desactivada',
      this.autoHunt ? '#69db7c' : '#ced4da',
      1.6
    );
    this.emitHud();
    return this.autoHunt;
  }

  public loadMap(m: number, silent = false) {
    if (!silent) {
      this.drops.forEach((d) => d.f());
    }
    this.drops = [];
    this.projectiles = [];
    this.map = m;
    this.GC = null;
    this.AT = null;
    this._w = null;
    this._wMap = m;
    this.prep(m);
    this.mobs = [];
    this.mobSpawns = [];
    this.zones = [];
    this.target = null;
    this.foe = null;
    this.autoEngage = false;
    this.eliteT = 20;
    this.spawnSyncT = 0;

    if (m === 0) {
      this.autoHunt = false;
      return;
    }
    if (m === 2) {
      this.spawnMap3();
      this.syncVisibleMobs(true);
      return;
    }
    if (m === 3) {
      this.spawnMap4();
      this.syncVisibleMobs(true);
      return;
    }
    for (const n in MOB_SPAWNS) {
      const [a, p, l1, l2, s, x, y] = MOB_SPAWNS[n];
      for (let i = 0; i < 12; i++) {
        this.addMobSpawn(n, a, p, l1 + rnd(l2 - l1 + 1), s, x + R() * 11 - 5.5, y + R() * 11 - 5.5);
      }
    }
    BOSS_SPAWNS.forEach(([n, c, l, x, y]) => {
      this.addMobSpawn('Estílis ' + n, HUM, pal(c, '#2d1b2e', '#eee', c, c), l, 1.6, x, y, 1);
      for (let q = 0; q < 6; q++) {
        this.addMobSpawn(
          'Esbirro',
          HUM,
          pal(c, '#222', '#c8b6d6', '#222'),
          l - 1,
          2.8,
          x + Math.cos(q) * 4,
          y + Math.sin(q) * 4
        );
      }
    });
    this.syncVisibleMobs(true);
  }

  private spawnMap3() {
    // Map 2 (3rd map, levels 20–40): Level scales strictly HIGHER closer to the center fortress (672, 380)
    const lvByCenter = (px: number, py: number, jitter = 1): number => {
      const nd = Math.min(1, Math.hypot((px - 672) / 610, (py - 380) / 375));
      const base = Math.round(39 - nd * 19); // ~20 at far outer edges → ~39 right inside fortress
      return Math.max(20, Math.min(39, base + rnd(jitter * 2 + 1) - jitter));
    };

    const spawnCluster = (
      name: string,
      art: string[],
      p: Record<string, string>,
      spd: number,
      px: number,
      py: number,
      count: number,
      radius = 3.5,
      fixedRange?: [number, number]
    ) => {
      const o = p3(px, py);
      for (let i = 0; i < count; i++) {
        const q = (i / Math.max(1, count)) * 6.283 + R() * 0.45;
        const d = count === 1 ? 0 : 1.5 + R() * radius;
        const tx = Math.max(4, Math.min(95, o.x + d * Math.cos(q)));
        const ty = Math.max(4, Math.min(95, o.y + d * Math.sin(q)));
        // Keep mobs out of Human & Orc camp safe circles
        const worldX = (tx - ty) * 15 + 672;
        const worldY = (tx + ty + 1 - 100) * 7.5 + 378;
        if (Math.hypot((worldX - 190) / 136, (worldY - 155) / 104) < 1) continue;
        if (Math.hypot((worldX - 1165) / 136, (worldY - 635) / 102) < 1) continue;
        const lv = fixedRange ? fixedRange[0] + rnd(fixedRange[1] - fixedRange[0] + 1) : lvByCenter(worldX, worldY, 1);
        this.addMobSpawn(name, art, p, lv, spd, tx, ty);
      }
    };

    // Palettes per biome
    const pBandit = pal('#7a5c3a', '#4a3522', '#e0ac69', '#222');
    const pWolf = pal('#78878f', '#424c52');
    const pGoblin = pal('#8a6d3b', '#5c4525', '#6ab04c', '#3f7d2a');
    const pOrcR = pal('#9e2a2b', '#4a1717', '#6c9a40', '#2b1b12', '#f08c00');
    const pSpectre = pal('#5b4b8a', '#2f2650', '#9fd8d0', '#dff', '#9fd8d0');
    const pFrostWolf = pal('#b8e2f8', '#5c8aa8');
    const pDemon = pal('#8e1b1b', '#4a0d0d', '#e0563f', '#222', '#ffa94d');
    const pImp = pal('#c93b14', '#4d140a', '#ff7b29', '#222', '#ffe066');
    const pGuard = pal('#c0392b', '#5c1a12', '#e67e22', '#3b0d0d');

    // ---- OUTER LATERAL FLANKS (Nv. 20–26, furthest from center) ----
    // Far West / NW Forest flank
    spawnCluster('Bandido', HUM, pBandit, 2.4, 80, 320, 6, 4);
    spawnCluster('Lobo del Bosque', WLF, pWolf, 3.2, 115, 425, 5, 3.8);
    spawnCluster('Bandido', HUM, pBandit, 2.4, 340, 85, 6, 4);
    spawnCluster('Lobo del Bosque', WLF, pWolf, 3.2, 540, 52, 5, 3.5);
    // Far North / NE Snow flank
    spawnCluster('Lobo Glacial', WLF, pFrostWolf, 3.2, 825, 55, 6, 4);
    spawnCluster('Espectro', HUM, pSpectre, 2.6, 1110, 85, 6, 4.2);
    spawnCluster('Espectro', HUM, pSpectre, 2.6, 1285, 255, 6, 4);
    // Far East / SE Desert flank
    spawnCluster('Goblin', HUM, pGoblin, 3.0, 1300, 415, 6, 4);
    spawnCluster('Saqueador Orco', HUM, pOrcR, 2.6, 1285, 545, 5, 3.8);
    spawnCluster('Goblin', HUM, pGoblin, 3.0, 965, 725, 6, 4);
    spawnCluster('Saqueador Orco', HUM, pOrcR, 2.6, 785, 725, 5, 3.5);
    // Far South / SW Volcanic flank
    spawnCluster('Diablillo Ígneo', HUM, pImp, 3.0, 565, 715, 5, 3.8);
    spawnCluster('Demonio', HUM, pDemon, 2.8, 395, 710, 6, 4);
    spawnCluster('Diablillo Ígneo', HUM, pImp, 3.0, 165, 645, 5, 3.8);
    spawnCluster('Demonio', HUM, pDemon, 2.8, 95, 515, 5, 3.6);

    // ---- MID-LATERAL ZONES (Nv. 26–33, approaching the fortress) ----
    spawnCluster('Bandido', HUM, pBandit, 2.4, 285, 245, 8, 4);
    spawnCluster('Lobo del Bosque', WLF, pWolf, 3.2, 295, 375, 5, 3.2);
    spawnCluster('Bandido', HUM, pBandit, 2.4, 495, 165, 6, 3.5);
    spawnCluster('Espectro', HUM, pSpectre, 2.6, 1085, 210, 8, 4);
    spawnCluster('Lobo Glacial', WLF, pFrostWolf, 3.2, 1015, 345, 5, 3.5);
    spawnCluster('Espectro', HUM, pSpectre, 2.6, 865, 160, 6, 3.2);
    spawnCluster('Goblin', HUM, pGoblin, 3.0, 1035, 615, 8, 4);
    spawnCluster('Saqueador Orco', HUM, pOrcR, 2.6, 995, 475, 6, 3.6);
    spawnCluster('Demonio', HUM, pDemon, 2.8, 305, 565, 8, 4);
    spawnCluster('Diablillo Ígneo', HUM, pImp, 3.0, 395, 485, 5, 3.2);
    spawnCluster('Demonio', HUM, pDemon, 2.8, 525, 600, 6, 3.2);

    // ---- INNER CARDINAL GATE APPROACHES & FORTRESS RING (Nv. 34–39) ----
    spawnCluster('Guardián Dracónico', HUM, pGuard, 2.3, 672, 130, 3, 2.4, [34, 36]);
    spawnCluster('Guardián Dracónico', HUM, pGuard, 2.3, 672, 625, 3, 2.4, [34, 36]);
    spawnCluster('Guardián Dracónico', HUM, pGuard, 2.3, 390, 380, 3, 2.4, [34, 36]);
    spawnCluster('Guardián Dracónico', HUM, pGuard, 2.3, 955, 380, 3, 2.4, [34, 36]);

    // Inner arena royal guards right around the boss
    const center = p3(672, 380);
    for (let i = 0; i < 8; i++) {
      const q = (i / 8) * 6.283;
      this.addMobSpawn('Guardián Dracónico', HUM, pGuard, 37 + rnd(3), 2.2, center.x + 5 * Math.cos(q), center.y + 5 * Math.sin(q));
    }

    // Center Raid Boss
    const bossPos = p3(672, 365);
    this.addMobSpawn('Dragón Ígneo', DRG, pal('#d9480f', '#ffa94d'), 40, 1.4, bossPos.x, bossPos.y, 1);
  }

  private spawnMap4() {
    const groups: [string, string, number, number, number, number][] = [
      ['Chatarrero', '#8d6e4a', 40, 44, 20, 52],
      ['Mutante', '#5c940d', 43, 47, 58, 62],
      ['Necrófago radiactivo', '#94d82d', 46, 50, 62, 28],
      ['Centinela oxidado', '#a0522d', 49, 53, 22, 28],
    ];
    groups.forEach(([n, c, a, b, x, y]) => {
      for (let q = 0; q < 11; q++) {
        this.addMobSpawn(
          n,
          HUM,
          pal(c, '#2b2b2b', '#c0c8a0', '#222', '#ff922b'),
          a + rnd(b - a + 1),
          2.8,
          x + R() * 12 - 6,
          y + R() * 12 - 6
        );
      }
    });
    this.addMobSpawn('Coloso Atómico', HUM, pal('#40c057', '#111', '#d8ff5c', '#111', '#ffd43b'), 55, 1.5, 40, 10, 1);
  }

  private move(o: { x: number; y: number }, dx: number, dy: number) {
    const n = this.SZ() - 1;
    const a = Math.max(1, Math.min(n, o.x + dx));
    const b = Math.max(1, Math.min(n, o.y + dy));
    const stuck = this.wet(o.x, o.y);
    if (stuck || !this.wet(a, o.y)) o.x = a;
    if (stuck || !this.wet(o.x, b)) o.y = b;
  }

  // ---------- Particles & Feedback ----------
  private float(x: number, y: number, t: string, c = '#fff') {
    const cap = this.cfg.q ? 32 : 14;
    if (this.fx.length >= cap) {
      const idx = this.fx.findIndex((f) => f.t && !f.k);
      if (idx >= 0) this.fx.splice(idx, 1);
    }
    this.fx.push({ x, y, t, c, l: 0.95 });
  }

  private showBanner(text: string, color = '#f2cf78', sec = 2.2) {
    this.banner = { text, color, until: Date.now() + sec * 1000 };
    this.emitHud();
  }

  private spawnBurst(x: number, y: number, color: string, count = 6) {
    // Blizzard/WoW visual clarity: crisp, restrained particle bursts so silhouettes & telegraphs always win
    const cap = this.cfg.q ? 6 : 3;
    if (count > cap) count = cap;
    let spawned = 0;
    for (let i = 0; i < this.particles.length && spawned < count; i++) {
      const p = this.particles[i];
      if (p.active) continue;
      const ang = R() * Math.PI * 2;
      const spd = 0.8 + R() * 2.4;
      p.active = true;
      p.x = x;
      p.y = y;
      p.z = 10 + R() * 14;
      p.vx = Math.cos(ang) * spd;
      p.vy = Math.sin(ang) * spd;
      p.vz = 32 + R() * 38;
      p.size = 2 + R() * 2.5;
      p.color = color;
      p.maxLife = 0.35 + R() * 0.35;
      p.life = p.maxLife;
      spawned++;
    }
  }

  private anim(k: string, o: { x: number; y: number }, d: number, from?: { x: number; y: number }, c?: string) {
    if (!this.P) return;
    const f = from || this.P;
    const maxFx = this.cfg.q ? 38 : 18;
    if (this.fx.length >= maxFx) this.fx.shift();
    this.fx.push({ k, x: o.x, y: o.y, a: f.x, b: f.y, l: d, dur: d, c });
  }

  // ---------- Gameplay Actions ----------
  private alive(o: { x: number; y: number }, r: number): Mob[] {
    return this.mobs.filter((e) => !e.dead && dist(o, e) <= r);
  }

  private findNearestMob(maxRange = 12): Mob | null {
    if (!this.P) return null;
    return this.alive(this.P, maxRange).sort((a, b) => dist(this.P!, a) - dist(this.P!, b))[0] || null;
  }

  private pickTarget(r: number): Mob | null {
    if (!this.P) return null;
    if (this.target && !this.target.dead && dist(this.P, this.target) <= r) return this.target;
    const found = this.findNearestMob(r);
    this.target = found;
    return found;
  }

  public basic() {
    const P = this.P;
    if (!P || this.modalPaused) return;
    const w = P.eq.w;
    const spec = getWeaponSpec(w?.wt);
    const reach = spec.range + (P.cls === 'Lancero' ? 0.65 : 0);

    // Always auto-select nearest living mob up to 12 tiles on Attack press
    const nearest = this.findNearestMob(12);
    if (!nearest) return;
    this.target = nearest;
    this.foe = { e: nearest, d: this.foe?.e === nearest ? this.foe.d : 0, tot: this.foe?.e === nearest ? this.foe.tot : 0, t: 3.5 };
    const dToTarget = dist(P, nearest);
    const dx = nearest.x - P.x;
    const dy = nearest.y - P.y;
    const sx = dx - dy;
    const sy = (dx + dy) * 0.5;
    if (Math.hypot(sx, sy) > 0.01) {
      this.hd8 = Math.round(Math.atan2(sx, sy) / (Math.PI / 4)) & 7;
    }

    if (dToTarget > reach) {
      // Enable smooth auto-chase toward the nearest mob
      this.autoEngage = true;
      return;
    }
    if (P.cd > 0) return;
    P.cd = (0.8 / (1 + eqStat(P, 'spd') / 100 + (P.at.agi + eqStat(P, 'agi')) * 0.006)) * spec.cdMult;
    const e = nearest;
    const wt = w?.wt || 'Espada';
    const wCol = getWeaponGlowColor(w, P.cls);
    const rCol = RC[w?.r || 0] || '#e9ecef';
    P.sw = Date.now();

    if (spec.isRanged) {
      // Real traveling ranged projectile (physical arrows/bolts or arcane orbs/runes)
      const isPhysRanged = wt === 'Arco' || wt === 'Ballesta';
      const spd = spec.projSpeed || (isPhysRanged ? 16 : 12.5);
      const maxLife = Math.max(0.45, (dToTarget + 1.5) / spd);
      this.projectiles.push({
        x: P.x,
        y: P.y,
        sx: P.x,
        sy: P.y,
        target: e,
        speed: spd,
        dmgMult: spec.dmgMult,
        dmgType: isPhysRanged ? 'phys' : 'mag',
        kind: wt,
        color: spec.projColor || wCol,
        rColor: rCol,
        life: maxLife,
        maxLife,
      });
      this.anim(spec.kind === 'bow' ? 'w_bow' : spec.kind === 'bolt' ? 'w_bolt' : 'w_magic', e, 0.16);
      sound.sfx('p');
      return;
    }

    // Distinct melee attack FX & secondary weapon mechanics
    const fxKey =
      wt === 'Mandoble'
        ? 'w_mandoble'
        : wt === 'Hacha'
          ? 'w_hacha'
          : wt === 'Guadaña'
            ? 'w_guadana'
            : 'w_' + spec.kind;
    this.anim(fxKey, e, wt === 'Mandoble' || wt === 'Hacha' || wt === 'Guadaña' ? 0.28 : 0.22);
    sound.sfx('m');

    if (wt === 'Maza' && R() < 0.15) {
      e.stun = 1.0;
      this.float(e.x, e.y, 'ATURDIDO', '#ffe066');
    }
    if (wt === 'Martillo' && R() < 0.22) {
      e.stun = 1.3;
      this.float(e.x, e.y, 'ATURDIDO', '#ffe066');
    }
    if (wt === 'Mandoble') {
      const q = dist(P, e) || 1;
      this.move(e, ((e.x - P.x) / q) * 0.55, ((e.y - P.y) / q) * 0.55);
      e.air = 0.24;
    }
    this.hitMob(e, spec.dmgMult, undefined, 'phys');

    // Guadaña reaping cleave hits up to 2 nearby enemies around the target
    if (wt === 'Guadaña') {
      const extra = this.mobs
        .filter((o) => !o.dead && o !== e && dist(o, e) <= 2.4)
        .sort((a, b) => dist(a, e) - dist(b, e))
        .slice(0, 2);
      extra.forEach((o) => {
        this.hitMob(o, spec.dmgMult * 0.6, undefined, 'phys');
        this.spawnBurst(o.x, o.y, rCol, this.cfg.q ? 5 : 2);
      });
    }
  }

  public cast(i: number) {
    const P = this.P;
    if (!P || this.modalPaused) return;
    const s = playerSkills(P)[i];
    if (!s || !s.on || P.cds[i] > 0 || P.mp < s.mp) return;
    const has = (k: string) => s.e.includes(k);
    const m = 1 + ((P.sk[s.id] || 1) - 1) * 0.15;
    const from = { x: P.x, y: P.y };

    let e = this.pickTarget(isRanged(P) ? 7 : s.sh === 3 ? 7 : 2.8);
    let list: Mob[] = [];
    if (s.sh === 1 || s.sh === 5) {
      list = this.alive(P, s.sh === 5 ? 4 : 3);
    } else {
      if (!e) return;
      if (s.sh === 0) list = [e];
      if (s.sh === 2) list = this.alive(e, 2.2);
      if (s.sh === 4) {
        list = this.alive(e, 4)
          .sort((a, b) => dist(e!, a) - dist(e!, b))
          .slice(0, 4);
      }
      if (s.sh === 3) {
        const d = dist(P, e) || 1;
        const a = e.x + (P.x - e.x) / d;
        const b = e.y + (P.y - e.y) / d;
        if (!this.wet(a, b)) {
          P.x = a;
          P.y = b;
        }
        list = this.alive(P, 2);
      }
    }

    P.mp -= s.mp;
    const classCdr = (SUB as Record<string, { cdr?: number }>)[P.cls]?.cdr || 0;
    P.cds[i] =
      s.cd *
      (1 - Math.min(40, eqStat(P, 'cdr')) / 100) *
      (1 - classCdr) *
      (hasRole(P, 2) ? 0.9 : 1);
    const dmgCol = s.dmgType === 'true' ? '#f8f9fa' : s.dmgType === 'mag' ? '#c77dff' : '#ff922b';
    this.anim(s.k, s.sh === 1 || s.sh === 5 || s.sh === 3 ? P : e!, 0.52, from, dmgCol);
    // Crisp MOBA AoE indicator ring (zero shadowBlur)
    if (s.sh === 1 || s.sh === 5) {
      this.fx.push({ x: P.x, y: P.y, r: s.sh === 5 ? 3.8 : 2.8, c: dmgCol, l: 0.34 });
    } else if (s.sh === 2 && e) {
      this.fx.push({ x: e.x, y: e.y, r: 2.2, c: dmgCol, l: 0.38 });
    }
    sound.sfx(s.k);
    this.hitstop = Math.max(this.hitstop, 0.024);

    list.forEach((o) => {
      let d = sdmg(P, s, o);
      let execBonus = false;
      if (has('exec')) {
        const multExec = 2 - o.hp / Math.max(1, o.max);
        d *= multExec;
        execBonus = o.hp < o.max * 0.45;
      }
      if (has('crit')) d *= 1.4;
      const dot = d * 0.15;
      if (has('burn')) {
        o.burn = 4;
        o.bd = dot;
      }
      if (has('bleed')) o.bleed = 5;
      if (has('vuln')) {
        o.vuln = 6;
        this.float(o.x, o.y, 'EXPUESTO', '#ffd43b');
      }
      if (has('stun')) {
        o.stun = 1.5;
        o.silence = Math.max(o.silence || 0, 2.0);
        this.float(o.x, o.y, 'ATURDIDO', '#ffe066');
      }
      if (has('reset')) {
        o.silence = Math.max(o.silence || 0, 2.8);
        this.float(o.x, o.y, 'SILENCIO', '#66d9e8');
      }
      if (has('weak')) o.weak = 6;
      if (has('slow')) {
        o.slow = 4;
        this.float(o.x, o.y, 'LENTO', '#74c0fc');
      }
      if (has('root')) {
        o.root = 2.5;
        this.float(o.x, o.y, 'INMÓVIL', '#69db7c');
      }
      if (has('knock') || has('pull')) {
        const q = dist(P, o) || 1;
        const v = has('knock') ? 2.1 : -Math.min(2, q - 1);
        this.move(o, ((o.x - P.x) / q) * v, ((o.y - P.y) / q) * v);
        if (has('knock')) {
          o.air = 0.42;
          this.float(o.x, o.y, 'EMPUJE', '#ffc078');
        } else {
          this.float(o.x, o.y, 'ATRAÍDO', '#b197fc');
        }
      }

      this.hitMob(o, 0, d, s.dmgType, execBonus ? 'exec' : undefined);

      // MOBA 3-Stack Mark detonation -> bonus TRUE damage!
      if (!o.dead) {
        o.marks = (o.marks || 0) + 1;
        o.markT = 6;
        if (o.marks >= 3) {
          o.marks = 0;
          const burst = Math.round(calcAtk(P) * 0.85 + Math.min(o.max * 0.08, calcAtk(P) * 2.2));
          this.fx.push({ x: o.x, y: o.y, r: 1.45, c: '#f8f9fa', l: 0.3 });
          this.float(o.x, o.y, '¡DETONA!', '#ffe066');
          this.spawnBurst(o.x, o.y, '#f8f9fa', this.cfg.q ? 12 : 5);
          sound.sfx('crit');
          this.hitMob(o, 0, burst, 'true');
        }
      }

      if (has('leech')) {
        const hAmt = Math.round(d * 0.12);
        P.hp = Math.min(mhp(P), P.hp + hAmt);
      }
    });

    const sup = m * (hasRole(P, 2) ? 1.25 : 1) * (isAscendedBase(P) && P.cls === 'Sacerdote' ? 1.25 : 1);
    const maxH = mhp(P);
    if (has('fury')) P.buff = 5;
    if (has('guard')) P.guard = 6;
    if (has('thorn')) P.thorn = 6;
    if (has('haste')) P.haste = 5;
    if (has('regen')) P.regen = 8;
    if (has('shield')) P.shield = Math.round(maxH * 0.2 * sup);
    if (has('heal')) {
      const h = Math.round((maxH * 0.18 + eqStat(P, 'pow')) * sup);
      P.hp = Math.min(maxH, P.hp + h);
      this.float(P.x, P.y, '+' + h, '#55efc4');
      this.spawnBurst(P.x, P.y, '#55efc4', this.cfg.q ? 8 : 4);
    }
    if (has('mana')) P.mp = Math.min(mmp(P), P.mp + mmp(P) * 0.12 * sup);
    if (has('reset')) P.cds = P.cds.map((c, q) => (q === i ? c : Math.max(0, c - 3)));
    this.emitHud();
  }

  public drink(k: 0 | 1) {
    const P = this.P;
    if (!P) return;
    const a = P.pot[k];
    for (let i = 4; i >= 0; i--) {
      if (a[i] && PL[i] <= P.lv) {
        a[i]--;
        sound.sfx('pot');
        if (k) {
          P.mp = Math.min(mmp(P), P.mp + PV[i]);
          this.float(P.x, P.y, `+${PV[i]} MP`, '#74c0fc');
          this.spawnBurst(P.x, P.y, '#3b9eff', 8);
        } else {
          P.hp = Math.min(mhp(P), P.hp + PV[i]);
          this.float(P.x, P.y, `+${PV[i]} HP`, '#69db7c');
          this.spawnBurst(P.x, P.y, '#e74c3c', 8);
        }
        this.emitHud();
        return;
      }
    }
    this.float(P.x, P.y, 'Sin pociones', '#ffb347');
  }

  private giveItem(it: Item) {
    const P = this.P;
    if (!P) return;
    if (P.inv.length < 40) {
      P.inv.push(it);
      this.float(P.x, P.y, '¡' + RN[it.r] + '!', RC[it.r]);
      if (it.r >= 2) this.showBanner(`${it.name}`, RC[it.r], 2.2);
    } else {
      const val = (price(it) / 3) | 0;
      P.gold += val;
      this.float(P.x, P.y, `Bolsa llena: +${val} oro`, '#fdcb6e');
    }
    this.bumpRev();
  }

  private dropLoot(e: { x: number; y: number }, c: string, f: () => void) {
    this.drops.push({ x: e.x + R() * 1.6 - 0.8, y: e.y + R() * 1.6 - 0.8, c, f, t: 0.7 });
  }

  private gainXp(n: number) {
    const P = this.P;
    if (!P) return;
    const boostMult = P.xpBoost && P.xpBoost > 0 ? 2 : 1;
    P.xp += Math.round(n * (P.race === 'Humano' ? 1.1 : 1) * boostMult);
    let leveled = false;
    while (P.lv < 60 && P.xp >= xpNeed(P)) {
      P.xp -= xpNeed(P);
      P.lv++;
      P.free += 4;
      P.sp++;
      P.tp++;
      P.hp = mhp(P);
      P.mp = mmp(P);
      leveled = true;
    }
    if (leveled) {
      this.float(P.x, P.y, '¡NIVEL ' + P.lv + '!', '#ffeaa7');
      this.showBanner(`¡Nivel ${P.lv}! +4 puntos de atributo`, '#ffeaa7', 2.8);
      sound.sfx('up');
      this.anim('b', P, 1.2);
      this.spawnBurst(P.x, P.y, '#ffd43b', this.cfg.q ? 20 : 8);
      window.setTimeout(() => this.save(), 0);
      this.bumpRev();
    }
  }

  private hitMob(e: Mob, mult: number, flat?: number, dmgType: SkillDmgType = 'phys', bonusTag?: 'exec') {
    const P = this.P;
    if (!P || e.dead) return;
    const isCrit = dmgType !== 'true' && R() * 100 < calcCrit(P);
    const base = flat !== undefined ? flat : calcAtk(P) * mult;
    const lvMult = dmgType === 'true' ? 1 : levelDiffDmgMult(P.lv, e.lv);
    const magCcBonus = dmgType === 'mag' && ((e.slow && e.slow > 0) || (e.root && e.root > 0)) ? 1.12 : 1;
    const d = Math.max(
      1,
      Math.round(
        base *
          lvMult *
          magCcBonus *
          (e.vuln && e.vuln > 0 ? 1.25 : 1) *
          (isCrit ? 1.8 : 1) *
          (dmgType === 'true' ? 1 : 0.9 + R() * 0.2)
      )
    );
    e.hp -= d;
    e.ag = 1;
    e.back = 0;
    e.flash = 0.1;

    if (isCrit && P.cls === 'Inquisidor') {
      e.burn = Math.max(e.burn || 0, 2.5);
      e.bd = Math.max(e.bd || 0, d * 0.14);
    }

    this.foe = {
      e,
      d,
      tot: (this.foe && this.foe.e === e ? this.foe.tot : 0) + d,
      t: Date.now(),
    };
    const vamp = eqStat(P, 'vamp');
    if (vamp > 0) P.hp = Math.min(mhp(P), P.hp + (d * vamp) / 100);
    const subLs = (SUB as Record<string, { ls: number }>)[P.cls]?.ls;
    if (subLs) P.hp = Math.min(mhp(P), P.hp + d * subLs);

    const numCol =
      dmgType === 'true'
        ? '#f8f9fa'
        : isCrit
          ? '#ffd43b'
          : dmgType === 'mag'
            ? '#d0a3ff'
            : '#ffad66';
    const numTxt = dmgType === 'true' ? `✦${d}!` : `${d}${isCrit ? '!' : ''}`;
    this.float(e.x, e.y, numTxt, numCol);
    this.spawnBurst(
      e.x,
      e.y,
      dmgType === 'true' ? '#f8f9fa' : isCrit ? '#ffd43b' : dmgType === 'mag' ? '#c77dff' : getWeaponGlowColor(P.eq.w, P.cls),
      isCrit ? (this.cfg.q ? 8 : 4) : 3
    );
    if (isCrit) {
      sound.sfx('crit');
      this.hitstop = Math.max(this.hitstop, 0.022);
    } else {
      sound.sfx('hit');
    }

    if (e.hp <= 0) {
      if (bonusTag === 'exec') this.float(e.x, e.y, '¡EJECUTADO!', '#ff6b6b');
      this.killMob(e);
    }
  }

  private killMob(e: Mob) {
    const P = this.P;
    if (!P) return;
    sound.sfx('kill');
    this.spawnBurst(e.x, e.y, e.boss ? '#ff922b' : e.elite ? '#ffd43b' : '#e74c3c', e.boss ? (this.cfg.q ? 22 : 10) : this.cfg.q ? 10 : 5);
    if (e.boss || e.elite) {
      this.hitstop = Math.max(this.hitstop, 0.04);
      this.showBanner(`¡${e.name} derrotado!`, '#f2cf78', 2.4);
    }
    e.dead = e.boss ? 90 : 18;
    const elite = e.elite;
    if (elite) {
      e.elite = 0;
      e.max = Math.round(e.max / 2.6);
      e.atk = Math.round(e.atk / 1.32);
      for (let q = 0; q < 2; q++) {
        const it = createItem(P, 'wahbgzencsp'[rnd(11)] as Item['t'], e.lv, 1);
        this.dropLoot(e, RC[it.r], () => this.giveItem(it));
      }
      this.dropLoot(e, '#c77dff', () => {
        const n = R() < 0.3 ? 2 : 1;
        P.stone += n;
        this.float(P.x, P.y, '+' + n + ' piedra', '#c77dff');
        this.bumpRev();
      });
    }
    if (this.target === e) this.target = null;

    const ms = mobStats(e.lv, e.boss ? 1 : 0, e.name);
    const goldBonus = 1 + ((SUB as Record<string, { gold?: number }>)[P.cls]?.gold || 0) + (P.luckBoost && P.luckBoost > 0 ? 0.4 : 0);
    const gold = Math.round(ms.gold * (elite ? 4.5 : 1) * (1 + P.tal[2] * 0.08) * goldBonus);
    this.dropLoot(e, '#fdcb6e', () => {
      P.gold += gold;
      sound.sfx('coin');
      this.float(P.x, P.y, '+' + gold + ' oro', '#fdcb6e');
    });
    const xpGain = Math.round(ms.xp * (elite ? 3.5 : 1) * levelDiffXpMult(P.lv, e.lv));
    this.gainXp(xpGain);

    const luckOn = Boolean(P.luckBoost && P.luckBoost > 0);
    const type = () => 'whabgzencsp'[rnd(11)] as Item['t'];
    if (e.boss) {
      const q = R();
      const it = createItem(P, type(), e.lv, q < (luckOn ? 0.14 : 0.06) ? 4 : q < (luckOn ? 0.45 : 0.3) ? 3 : 2);
      this.dropLoot(e, RC[it.r], () => this.giveItem(it));
      this.dropLoot(e, '#c77dff', () => {
        P.stone += 2;
        this.float(P.x, P.y, '+2 piedras', '#c77dff');
      });
    } else {
      if (R() < (luckOn ? 0.32 : 0.2)) {
        const it = createItem(P, type(), e.lv, R() < (luckOn ? 0.5 : 0.3) ? 1 : 0);
        this.dropLoot(e, RC[it.r], () => this.giveItem(it));
      }
      if (R() < 0.25) {
        const k = rnd(2);
        const n = Math.max(0, PL.filter((l) => l <= e.lv).length - 1);
        this.dropLoot(e, k ? '#3498db' : '#e74c3c', () => {
          P.pot[k][n]++;
          this.float(P.x, P.y, k ? '+1 Poción MP' : '+1 Poción HP', k ? '#74c0fc' : '#ff8787');
        });
      }
    }

    if (MAT[e.name] && R() < 0.6) {
      this.dropLoot(e, '#7bed9f', () => {
        P.mat[e.name] = (P.mat[e.name] || 0) + 1;
        this.float(P.x, P.y, MAT[e.name], '#7bed9f');
        this.bumpRev();
      });
    }

    const qs = getQuests();
    for (const a of P.act) {
      const q = qs[a.id];
      if (q && q.t === 'k' && q.n === e.name) a.v++;
    }
    this.emitHud();
  }

  private hurtPlayer(n: number) {
    const P = this.P;
    if (!P) return;
    if (R() * 100 < calcEvade(P)) {
      this.float(P.x, P.y, 'Esquiva', '#81ecec');
      return;
    }
    let d = Math.max(
      1,
      Math.round(((n * 100) / (100 + calcDef(P) * 0.5)) * (P.guard > 0 ? 0.65 : 1) * (hasRole(P, 1) ? 0.85 : 1))
    );
    if (P.shield > 0) {
      const abs = Math.min(P.shield, d);
      P.shield -= abs;
      d -= abs;
    }
    if (P.thorn > 0) {
      const q = this.alive(P, 2)[0];
      if (q) this.hitMob(q, 0, d * 0.6 + calcAtk(P) * 0.3);
    }
    if (d > 0) {
      P.hp -= d;
      this.float(P.x, P.y, '-' + d, '#ff5252');
    }
    if (P.hp <= 0) {
      P.gold = (P.gold * 0.9) | 0;
      this.loadMap(0);
      const home = pt(432, 285);
      P.x = home.x;
      P.y = home.y;
      P.hp = mhp(P);
      P.mp = mmp(P);
      this.showBanner('Has caído en combate · -10% oro', '#ff6b6b', 3);
      this.emitHud();
    }
  }

  private buffMobs() {
    const groups: Record<string, Mob[]> = {};
    this.mobs.forEach((e) => {
      if (!e.boss) (groups[e.name] = groups[e.name] || []).push(e);
    });
    Object.values(groups).forEach((a) => {
      if (a.some((e) => e.elite && !e.dead)) return;
      const free = a.filter((e) => !e.dead);
      if (!free.length) return;
      const e = free[rnd(free.length)];
      e.elite = 1;
      e.max = Math.round(e.max * 2.6);
      e.hp = e.max;
      e.atk = Math.round(e.atk * 1.32);
      if (this.P) this.float(this.P.x, this.P.y, '★ ' + e.name + ' potenciado', '#ffd43b');
    });
  }

  // ---------- NPC Interaction ----------
  public interactNear() {
    if (this.near) this.useNpc(this.near);
  }

  public useNpc(n: NPC) {
    const P = this.P;
    if (!P) return;
    sound.sfx('ui');
    if (n.k === 'rift') {
      sound.sfx('portal');
      const next = this.map === 1 ? 3 : 1;
      this.loadMap(next);
      Object.assign(P, next === 3 ? { x: 40, y: 73 } : { x: 49, y: 6 });
      this.showBanner(MAP_NAMES[this.map], '#b69cff', 2.4);
      this.emitHud();
      return;
    }
    if (n.k === 'gate') {
      sound.sfx('portal');
      const next = this.map === 1 ? 2 : 1;
      this.loadMap(next);
      Object.assign(P, next === 2 ? p3(672, 655) : { x: 55, y: 93 });
      this.showBanner(MAP_NAMES[this.map], '#ff9a5c', 2.4);
      this.emitHud();
      return;
    }
    if (n.k === 'portal') {
      sound.sfx('portal');
      const next = 1 - this.map;
      this.loadMap(next);
      Object.assign(P, next ? { x: 49, y: 93 } : pt(1040, 570));
      this.showBanner(MAP_NAMES[this.map], '#81ecec', 2.2);
      this.emitHud();
      return;
    }
    if (n.k === 'quest') {
      this.onModalRequest({ type: 'board', npc: 1 });
      return;
    }
    if (n.k === 'quest4') {
      this.onModalRequest({ type: 'board', npc: 3 });
      return;
    }
    if (n.k === 'chest') {
      this.onModalRequest({ type: 'chest' });
      return;
    }
    if (n.k === 'anvil') {
      this.anvilMsg = '';
      this.onModalRequest({ type: 'anvil' });
      return;
    }
    if (n.k === 'mkt') {
      this.onModalRequest({ type: 'market' });
      return;
    }
    if (n.k === 'pot' || n.k === 'wpn' || n.k === 'arm') {
      this.onModalRequest({ type: 'shop', kind: n.k });
    }
  }

  public isNearChest(): boolean {
    if (!this.P || this.map !== 0) return false;
    return dist(this.P, NPCS[0][0]) < 3;
  }

  // ---------- RPG State Mutations (for React Modals) ----------
  private clampVitals() {
    if (!this.P) return;
    this.P.hp = Math.min(this.P.hp, mhp(this.P));
    this.P.mp = Math.min(this.P.mp, mmp(this.P));
  }

  public equipItem(item: Item) {
    const P = this.P;
    if (!P || item.lv > P.lv || !canUseItem(P, item)) return;
    const idx = P.inv.indexOf(item);
    if (idx < 0) return;
    P.inv.splice(idx, 1);
    const cur = P.eq[item.t];
    if (cur) P.inv.push(cur);
    P.eq[item.t] = item;
    sound.sfx('ui');
    this.clampVitals();
    this.bumpRev();
  }

  public sellItem(item: Item) {
    const P = this.P;
    if (!P) return;
    const idx = P.inv.indexOf(item);
    if (idx < 0) return;
    P.inv.splice(idx, 1);
    P.gold += (price(item) / 3) | 0;
    sound.sfx('coin');
    this.bumpRev();
  }

  public dropItem(item: Item) {
    const P = this.P;
    if (!P) return;
    const idx = P.inv.indexOf(item);
    if (idx >= 0) P.inv.splice(idx, 1);
    this.bumpRev();
  }

  public storeInChest(item: Item) {
    const P = this.P;
    if (!P || !this.isNearChest()) return;
    const idx = P.inv.indexOf(item);
    if (idx < 0) return;
    P.inv.splice(idx, 1);
    P.chest.push(item);
    sound.sfx('ui');
    this.bumpRev();
  }

  public withdrawFromChest(index: number) {
    const P = this.P;
    if (!P || P.inv.length >= 40) return;
    const [removed] = P.chest.splice(index, 1);
    if (removed) P.inv.push(removed);
    sound.sfx('ui');
    this.bumpRev();
  }

  public buyPotion(kind: 0 | 1, tierIdx: number) {
    const P = this.P;
    if (!P) return;
    const cost = 15 * (tierIdx + 1) ** 2;
    if (P.gold < cost || P.lv < PL[tierIdx]) return;
    P.gold -= cost;
    P.pot[kind][tierIdx]++;
    sound.sfx('coin');
    this.bumpRev();
  }

  public getShopItem(kind: 'wpn' | 'arm', lv: number, key: string): Item {
    const P = this.P!;
    const cacheKey = `${P.cls}:${key}:${lv}`;
    if (!this.shopStock[cacheKey]) {
      this.shopStock[cacheKey] =
        kind === 'wpn' ? createItem(P, 'w', lv, 0, key) : createItem(P, key as Item['t'], lv, 0);
    }
    return this.shopStock[cacheKey];
  }

  public buyShopItem(it: Item) {
    const P = this.P;
    if (!P) return;
    const cost = price(it);
    if (P.gold < cost || P.inv.length >= 40) return;
    P.gold -= cost;
    P.inv.push(JSON.parse(JSON.stringify(it)));
    sound.sfx('coin');
    this.bumpRev();
  }

  public upgradeItem(item: Item): boolean {
    const P = this.P;
    if (!P || item.up >= 10) return false;
    const u = item.up;
    const cost = Math.round(50 * (u + 1) ** 2 * (1 + item.lv / 20));
    const stones = 1 + ((u / 3) | 0);
    if (P.gold < cost || P.stone < stones) return false;
    P.gold -= cost;
    P.stone -= stones;
    if (R() < ANVIL_RATES[u]) {
      item.up++;
      this.anvilMsg = `¡Éxito! ${item.name} ahora es +${item.up}.`;
      sound.sfx('anvil_ok');
      this.clampVitals();
      this.bumpRev();
      return true;
    } else {
      if (u > 5) {
        item.up--;
        this.anvilMsg = `Falló la mejora. Bajó a +${item.up}.`;
      } else {
        this.anvilMsg = 'Falló la mejora.';
      }
      sound.sfx('anvil_fail');
      this.clampVitals();
      this.bumpRev();
      return false;
    }
  }

  public allocAttr(k: AttrKey) {
    const P = this.P;
    if (!P || P.free <= 0) return;
    P.at[k]++;
    P.free--;
    sound.sfx('ui');
    this.clampVitals();
    this.bumpRev();
  }

  public chooseSpec(choice: ClassName) {
    const P = this.P;
    if (!P || P.lv < 10 || isSpecialized(P)) return;
    const isStay = choice === P.cls;
    P.cls = choice;
    P.specialized = true;
    const w = P.eq.w;
    if (w && !canUseItem(P, w)) {
      P.inv.push(w);
      P.eq.w = createItem(P, 'w', Math.max(1, Math.min(P.lv, w.lv)), 0);
    }
    P.hp = mhp(P);
    P.mp = mmp(P);
    sound.sfx('up');
    this.spawnBurst(P.x, P.y, '#ffd43b', 24);
    this.showBanner(isStay ? `¡${choice} ascendido!` : `¡Ahora eres ${choice}!`, '#f2cf78', 3.0);
    this.clampVitals();
    this.bumpRev();
  }

  public resetBuild() {
    const P = this.P;
    if (!P) return;
    (Object.keys(P.at) as AttrKey[]).forEach((k) => {
      P.free += P.at[k];
      P.at[k] = 0;
    });
    P.sp = Math.max(0, P.lv - 1);
    P.tp = Math.max(0, P.lv - 1);
    P.sk = Array(30).fill(1);
    P.tal = [0, 0, 0];
    sound.sfx('ui');
    this.clampVitals();
    this.bumpRev();
  }

  public buyMarketItem(id: MarketItemDef['id']): { ok: boolean; msg: string } {
    const P = this.P;
    if (!P) return { ok: false, msg: 'Sin personaje.' };
    const def = MARKET_ITEMS.find((m) => m.id === id);
    if (!def) return { ok: false, msg: 'Artículo no disponible.' };
    if (def.reqLv && P.lv < def.reqLv) return { ok: false, msg: `Requiere nivel ${def.reqLv}.` };
    const cost = def.priceFor(P.lv);
    if (P.gold < cost) return { ok: false, msg: 'Oro insuficiente.' };
    if (id === 'mystery' && P.inv.length >= 40) return { ok: false, msg: 'Tu bolsa está llena (40/40).' };
    if (id === 'reset_cls' && !isSpecialized(P)) {
      return { ok: false, msg: 'Aún puedes elegir tu rama en Estado.' };
    }

    P.gold -= cost;
    sound.sfx('coin');
    let msg = '';

    switch (id) {
      case 'stone1':
        P.stone += 1;
        msg = '+1 Piedra de mejora añadida.';
        this.float(P.x, P.y, '+1 piedra', '#c77dff');
        break;
      case 'stone5':
        P.stone += 5;
        msg = '+5 Piedras de mejora añadidas.';
        this.float(P.x, P.y, '+5 piedras', '#da77f2');
        break;
      case 'reset_sk':
        P.sp = Math.max(0, P.lv - 1);
        P.tp = Math.max(0, P.lv - 1);
        P.sk = Array(30).fill(1);
        P.tal = [0, 0, 0];
        msg = 'Habilidades y talentos reiniciados.';
        this.float(P.x, P.y, '¡Habilidades reiniciadas!', '#74c0fc');
        sound.sfx('up');
        break;
      case 'reset_at':
        (Object.keys(P.at) as AttrKey[]).forEach((k) => {
          P.free += P.at[k];
          P.at[k] = 0;
        });
        msg = 'Atributos devueltos a puntos libres.';
        this.float(P.x, P.y, '¡Atributos reiniciados!', '#ffa94d');
        sound.sfx('up');
        break;
      case 'reset_cls': {
        const base = baseOf(P.cls);
        P.cls = base;
        P.specialized = false;
        const w = P.eq.w;
        if (w && !canUseItem(P, w)) {
          P.inv.push(w);
          P.eq.w = createItem(P, 'w', Math.max(1, Math.min(P.lv, w.lv)), 0);
        }
        msg = `Regresaste a ${base}. Ya puedes elegir otra rama en Estado.`;
        this.showBanner('¡Renacimiento listo! Elige tu rama en Estado', '#ffe066', 3.0);
        sound.sfx('up');
        break;
      }
      case 'xp_scroll': {
        const bonusXp = Math.max(25, Math.round(xpNeed(P) * 0.4));
        this.gainXp(bonusXp);
        msg = `+${bonusXp} EXP obtenidos.`;
        this.float(P.x, P.y, `+${bonusXp} EXP`, '#69db7c');
        sound.sfx('up');
        break;
      }
      case 'xp_boost':
        P.xpBoost = (P.xpBoost || 0) + 300;
        msg = '×2 EXP activo durante +5 minutos.';
        this.float(P.x, P.y, '¡×2 EXP (5m)!', '#51cf66');
        sound.sfx('up');
        break;
      case 'luck_boost':
        P.luckBoost = (P.luckBoost || 0) + 300;
        msg = 'Fortuna (+40% oro y botín) activa durante +5 minutos.';
        this.float(P.x, P.y, '¡Fortuna (5m)!', '#ffd43b');
        sound.sfx('up');
        break;
      case 'full_heal':
        P.hp = mhp(P);
        P.mp = mmp(P);
        msg = 'HP y MP restaurados al 100%.';
        this.float(P.x, P.y, '¡HP/MP 100%!', '#ff6b6b');
        sound.sfx('pot');
        break;
      case 'mystery': {
        const q = R();
        const rar = q < 0.1 ? 4 : q < 0.38 ? 3 : 2;
        const slot = 'whabgzencsp'[rnd(11)] as Item['t'];
        const it = createItem(P, slot, P.lv, rar);
        this.giveItem(it);
        msg = `Obtuviste: ${it.name} (${RN[it.r]}).`;
        sound.sfx('up');
        break;
      }
    }

    this.clampVitals();
    this.save();
    this.bumpRev();
    return { ok: true, msg };
  }

  public equipSkillSlot(skillId: number, slotIdx: number) {
    const P = this.P;
    if (!P || slotIdx < 0 || slotIdx > 3) return;
    const existing = P.load.indexOf(skillId);
    if (existing >= 0) P.load[existing] = P.load[slotIdx];
    P.load[slotIdx] = skillId;
    sound.sfx('ui');
    this.bumpRev();
  }

  public upgradeSkill(skillId: number) {
    const P = this.P;
    if (!P || P.sp <= 0 || (P.sk[skillId] || 1) >= 5) return;
    P.sk[skillId] = (P.sk[skillId] || 1) + 1;
    P.sp--;
    sound.sfx('ui');
    this.bumpRev();
  }

  public upgradeTalent(idx: 0 | 1 | 2) {
    const P = this.P;
    if (!P || P.tp <= 0 || P.tal[idx] >= 10) return;
    P.tal[idx]++;
    P.tp--;
    sound.sfx('ui');
    this.clampVitals();
    this.bumpRev();
  }

  public acceptQuest(qid: number) {
    const P = this.P;
    if (!P) return;
    const q = getQuests()[qid];
    if (!q || P.lv < q.lv - 3) return;
    if (P.act.some((a) => a.id === qid)) return;
    P.act.push({ id: qid, v: 0 });
    P.track = qid;
    sound.sfx('ui');
    this.bumpRev();
  }

  public trackQuest(qid: number) {
    const P = this.P;
    if (!P) return;
    P.track = qid;
    this._w = null;
    sound.sfx('ui');
    this.bumpRev();
  }

  public abandonQuest(qid: number) {
    const P = this.P;
    if (!P) return;
    P.act = P.act.filter((a) => a.id !== qid);
    if (P.track === qid) P.track = P.act[0]?.id ?? null;
    sound.sfx('ui');
    this.bumpRev();
  }

  public ensureQuestRewards(a: ActiveQuest): Item[] {
    const P = this.P!;
    if (!a.o) {
      a.o = ['w', 'w', 'w', 'hasp'[rnd(4)], 'bgzenc'[rnd(6)]].map((t) =>
        createItem(P, t as Item['t'], P.lv, 1 + rnd(2))
      );
    }
    return a.o;
  }

  public claimQuest(qid: number, reward: Item) {
    const P = this.P;
    if (!P || P.inv.length >= 40) return;
    const a = P.act.find((x) => x.id === qid);
    const q = getQuests()[qid];
    if (!a || !q) return;
    if (q.t === 'c') P.mat[q.n] = Math.max(0, (P.mat[q.n] || 0) - q.c);
    P.inv.push(reward);
    P.done[q.id] = 1;
    P.act = P.act.filter((x) => x !== a);
    P.track = P.act[0]?.id ?? null;
    P.gold += 50 + q.lv * 20;
    if (q.npc === 3) P.stone += 3;
    sound.sfx('up');
    this.gainXp(q.exp);
    this.showBanner(`¡Misión completada! +${50 + q.lv * 20} oro`, '#69db7c', 2.4);
    this.bumpRev();
  }

  // ---------- Waypoint BFS ----------
  private goal(): { x: number; y: number } | null {
    const P = this.P;
    if (!P || !P.act) return null;
    const a = P.act.find((x) => x.id === P.track);
    if (!a) return null;
    const q = getQuests()[a.id];
    if (!q) return null;
    const ok = questProgress(P, a, q) >= q.c;
    const targetMap = ok ? q.npc : homeOf(q.n);
    const findNpc = (k: NPC['k']) => NPCS[this.map].find((n) => n.k === k) || null;
    if (this.map !== targetMap) {
      if (this.map === 0) return findNpc('portal');
      if (this.map === 2) return findNpc('gate');
      if (this.map === 3) return findNpc('rift');
      return findNpc(targetMap === 0 ? 'portal' : targetMap === 2 ? 'gate' : 'rift');
    }
    if (ok) return findNpc(targetMap === 3 ? 'quest4' : 'quest');
    const live = this.mobs.filter((e) => !e.dead && e.name === q.n).sort((x, y) => dist(P, x) - dist(P, y))[0];
    if (live) return live;
    const sp = this.mobSpawns.filter((s) => s.name === q.n && Date.now() >= (s.respawnAt || 0)).sort((x, y) => dist(P, x) - dist(P, y))[0];
    return sp ? { x: sp.x, y: sp.y } : null;
  }

  private way(to: { x: number; y: number }): { x: number; y: number } {
    const P = this.P!;
    if (this._wMap === this.map && Date.now() - this._wt < 400 && this._w) return this._w;
    this._wt = Date.now();
    this._wMap = this.map;
    const n = this.SZ();
    const id = (o: { x: number; y: number }) => (o.x | 0) * n + (o.y | 0);
    const a = id(P);
    const b = id(to);
    if (a === b) return (this._w = to);
    const par = new Int32Array(n * n).fill(-1);
    const q = [b];
    par[b] = b;
    for (let h = 0; h < q.length && par[a] < 0; h++) {
      const c = q[h];
      for (const k of [1, -1, n, -n]) {
        const v = c + k;
        if (v >= 0 && v < n * n && par[v] < 0 && (v === a || !this.wet((v / n) | 0, v % n))) {
          par[v] = c;
          q.push(v);
        }
      }
    }
    if (par[a] < 0) return (this._w = to);
    let c = a;
    for (let s = 0; s < 5; s++) c = par[c];
    return (this._w = { x: ((c / n) | 0) + 0.5, y: (c % n) + 0.5 });
  }

  // ---------- Main Update ----------
  private getInputVec(): { x: number; y: number } {
    let kx = 0;
    let ky = 0;
    if (this.keys.has('a') || this.keys.has('arrowleft')) kx -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) kx += 1;
    if (this.keys.has('w') || this.keys.has('arrowup')) ky -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) ky += 1;
    if (kx !== 0 || ky !== 0) {
      const l = Math.hypot(kx, ky);
      return { x: kx / l, y: ky / l };
    }
    return this.joy;
  }

  private update(dt: number) {
    const P = this.P;
    if (!P) return;

    if (this.hitstop > 0) {
      this.hitstop -= dt;
      return;
    }

    if (this.map && (this.spawnSyncT -= dt) <= 0) {
      this.spawnSyncT = 0.35;
      this.syncVisibleMobs();
    }

    if (this.map && (this.eliteT -= dt) <= 0) {
      this.eliteT = 45;
      this.buffMobs();
    }

    const inp = this.getInputVec();
    const ascSpd = isAscendedBase(P) && P.cls === 'Pícaro' ? 1.12 : 1;
    const sp = (5 + P.tal[2] * 0.08) * (1 + eqStat(P, 'mov') / 100) * (P.haste > 0 ? 1.3 : 1) * ascSpd * dt;
    const dx = (inp.x + 2 * inp.y) / 2;
    const dy = (2 * inp.y - inp.x) / 2;
    const l = Math.hypot(dx, dy);
    const m = Math.min(1, Math.hypot(inp.x, inp.y));
    if (l > 0.01 && m > 0.05) {
      this.autoEngage = false;
      this.autoHunt = false;
      this.move(P, (dx / l) * sp * m, (dy / l) * sp * m);
      this.hd8 = Math.round(Math.atan2(inp.x, inp.y) / (Math.PI / 4)) & 7;
    } else if (this.autoHunt && this.map > 0) {
      // Auto-Hunt (Pixel Knight: Nations War style): auto-target, chase, attack & cast ready skills
      const live = this.target && !this.target.dead && dist(P, this.target) <= 14 ? this.target : this.findNearestMob(14);
      if (live) {
        this.target = live;
        const spec = getWeaponSpec(P.eq.w?.wt);
        const reach = spec.range + (P.cls === 'Lancero' ? 0.65 : 0);
        const td = dist(P, live);
        const sx = live.x - P.x - (live.y - P.y);
        const sy = (live.x - P.x + (live.y - P.y)) * 0.5;
        if (Math.hypot(sx, sy) > 0.01) {
          this.hd8 = Math.round(Math.atan2(sx, sy) / (Math.PI / 4)) & 7;
        }
        if (td > reach * 0.92 && td > 0.1) {
          this.move(P, ((live.x - P.x) / td) * sp, ((live.y - P.y) / td) * sp);
        } else {
          // Cast first ready offensive skill when MP allows, otherwise basic attack
          const skList = playerSkills(P);
          let casted = false;
          for (let i = 0; i < skList.length; i++) {
            const sk = skList[i];
            if (sk.on && (P.cds[i] || 0) <= 0 && P.mp >= sk.mp && td <= Math.max(reach, sk.ra)) {
              this.cast(i);
              casted = true;
              break;
            }
          }
          if (!casted && P.cd <= 0) this.basic();
        }
      } else {
        // Walk toward nearest streamed spawn blueprint if screen currently has no live mobs
        const now = Date.now();
        const nearestSp = this.mobSpawns
          .filter((s) => now >= (s.respawnAt || 0))
          .sort((a, b) => dist(P, a) - dist(P, b))[0];
        if (nearestSp) {
          const td = dist(P, nearestSp);
          if (td > 0.5) {
            this.move(P, ((nearestSp.x - P.x) / td) * sp, ((nearestSp.y - P.y) / td) * sp);
            const sx = nearestSp.x - P.x - (nearestSp.y - P.y);
            const sy = (nearestSp.x - P.x + (nearestSp.y - P.y)) * 0.5;
            if (Math.hypot(sx, sy) > 0.01) {
              this.hd8 = Math.round(Math.atan2(sx, sy) / (Math.PI / 4)) & 7;
            }
          }
        }
      }
      // Auto drink HP/MP potions in Auto-Hunt
      if (P.hp < mhp(P) * 0.4) this.drink(0);
      if (P.mp < mmp(P) * 0.25) this.drink(1);
    } else if (this.autoEngage) {
      const target = this.target && !this.target.dead && dist(P, this.target) <= 12 ? this.target : this.findNearestMob(12);
      if (target) {
        this.target = target;
        const spec = getWeaponSpec(P.eq.w?.wt);
        const reach = spec.range + (P.cls === 'Lancero' ? 0.65 : 0);
        const td = dist(P, target);
        if (td > reach * 0.92 && td > 0.1) {
          this.move(P, ((target.x - P.x) / td) * sp, ((target.y - P.y) / td) * sp);
          const sx = target.x - P.x - (target.y - P.y);
          const sy = (target.x - P.x + (target.y - P.y)) * 0.5;
          if (Math.hypot(sx, sy) > 0.01) {
            this.hd8 = Math.round(Math.atan2(sx, sy) / (Math.PI / 4)) & 7;
          }
        } else if (P.cd <= 0) {
          this.basic();
        }
      } else {
        this.autoEngage = false;
      }
    }

    P.cd -= dt;
    P.buff -= dt;
    if (P.guard > 0) P.guard -= dt;
    if (P.thorn > 0) P.thorn -= dt;
    if (P.haste > 0) P.haste -= dt;
    if (P.regen > 0) {
      P.regen -= dt;
      P.hp = Math.min(mhp(P), P.hp + mhp(P) * 0.02 * dt);
    }
    if (P.xpBoost && P.xpBoost > 0) P.xpBoost -= dt;
    if (P.luckBoost && P.luckBoost > 0) P.luckBoost -= dt;
    P.cds = P.cds.map((c) => Math.max(0, c - dt));

    if (this.attackBuffered > 0) {
      this.attackBuffered -= dt;
      if (P.cd <= 0) {
        this.attackBuffered = 0;
        this.basic();
      }
    } else if (this.holdingAttack) {
      this.basic();
    }

    P.hp = Math.min(mhp(P), P.hp + (1 + eqStat(P, 'regen') + eqStat(P, 'hpr') + (this.map ? 0 : 20)) * dt);
    P.mp = Math.min(mmp(P), P.mp + (2 + eqStat(P, 'regen') + eqStat(P, 'mpr')) * dt);

    // Advance active ranged projectiles
    if (this.projectiles.length) {
      this.projectiles = this.projectiles.filter((proj) => {
        proj.life -= dt;
        const tgt = proj.target;
        if (!tgt || tgt.dead || proj.life <= 0) {
          if (tgt && !tgt.dead && dist(proj, tgt) <= 1.2) {
            this.hitMob(tgt, proj.dmgMult, undefined, proj.dmgType);
            this.spawnBurst(tgt.x, tgt.y, proj.color, this.cfg.q ? 7 : 3);
          }
          return false;
        }
        const dx = tgt.x - proj.x;
        const dy = tgt.y - proj.y;
        const q = Math.hypot(dx, dy);
        const step = proj.speed * dt;
        if (q <= Math.max(0.65, step)) {
          this.hitMob(tgt, proj.dmgMult, undefined, proj.dmgType);
          this.spawnBurst(tgt.x, tgt.y, proj.color, this.cfg.q ? 7 : 3);
          return false;
        }
        proj.x += (dx / q) * step;
        proj.y += (dy / q) * step;
        return true;
      });
    }

    const curMap = this.map;
    for (const e of this.mobs) {
      if (e.dead) {
        e.dead -= dt;
        if (e.dead <= 0) {
          e.dead = 0;
          e.hp = e.max;
          e.x = e.hx;
          e.y = e.hy;
          e.ag = 0;
        }
        continue;
      }
      if (e.flash && e.flash > 0) e.flash -= dt;
      if (e.burn && e.burn > 0) e.burn -= dt;
      if (e.bleed && e.bleed > 0) e.bleed -= dt;
      if (e.vuln && e.vuln > 0) e.vuln -= dt;
      if (e.weak && e.weak > 0) e.weak -= dt;
      if (e.slow && e.slow > 0) e.slow -= dt;
      if (e.root && e.root > 0) e.root -= dt;
      if (e.silence && e.silence > 0) e.silence -= dt;
      if (e.air && e.air > 0) e.air -= dt;
      if (e.markT && e.markT > 0) {
        e.markT -= dt;
        if (e.markT <= 0) e.marks = 0;
      }

      if ((e.burn && e.burn > 0) || (e.bleed && e.bleed > 0)) {
        e.tick = (e.tick || 0) + dt;
        if (e.tick >= 1) {
          e.tick = 0;
          this.hitMob(
            e,
            0,
            (e.burn && e.burn > 0 ? e.bd || 0 : 0) + (e.bleed && e.bleed > 0 ? Math.min(e.max * 0.02, calcAtk(P) * 2) : 0),
            e.burn && e.burn > 0 ? 'mag' : 'phys'
          );
          if (e.dead) continue;
        }
      }
      if (e.stun && e.stun > 0) {
        e.stun -= dt;
        continue;
      }

      const d = dist(e, P);
      const far = Math.hypot(e.x - e.hx, e.y - e.hy);
      if (far > (e.boss ? 8 : 10)) {
        e.back = 1;
        e.ag = 0;
        e.hp = e.max;
      }
      if (far < 1) e.back = 0;
      if (d < (e.name === 'Lobo' ? 6 : 4.5) && !e.ag && !e.back) {
        e.ag = 1;
        if (e.name === 'Lobo') {
          this.mobs.forEach((o) => {
            if (o.name === 'Lobo') o.ag = 1;
          });
        }
      }
      if (d > 12) {
        e.ag = 0;
        e.hp = e.max;
      }
      const to = e.ag ? P : { x: e.hx, y: e.hy };
      const q = dist(e, to);
      const reach = e.boss ? 1.6 : 1;
      if (q > (e.ag ? reach : 0.2)) {
        const v = e.root && e.root > 0 ? 0 : e.spd * (e.slow && e.slow > 0 ? 0.5 : 1) * dt;
        this.move(e, ((to.x - e.x) / q) * v, ((to.y - e.y) / q) * v);
      }
      e.cd -= dt;
      if (!e.ag) continue;
      if (e.boss && !(e.silence && e.silence > 0) && (e.aoe -= dt) <= 0) {
        e.aoe = 3.6;
        this.zones.push({ x: P.x, y: P.y, r: 2.2, t: 1.25, maxT: 1.25, d: e.atk * 1.85 });
      }
      if (d < reach + 0.2 && e.cd <= 0) {
        e.cd = 1.3;
        this.hurtPlayer(e.atk * (e.weak && e.weak > 0 ? 0.7 : 1) * (e.name === 'Hombre Lobo' && R() < 0.25 ? 2 : 1));
        if (this.map !== curMap) return;
      }
    }

    // Collect drops
    this.drops = this.drops.filter((d) => {
      if ((d.t -= dt) > 0) return true;
      const q = dist(d, P);
      if (q > 0.4) {
        const v = Math.min(q, 14 * dt) / q;
        d.x += (P.x - d.x) * v;
        d.y += (P.y - d.y) * v;
        return true;
      }
      d.f();
      return false;
    });

    // Boss AoE zones
    this.zones = this.zones.filter((z) => {
      z.t -= dt;
      if (z.t > 0) return true;
      this.fx.push({ x: z.x, y: z.y, r: z.r, c: '#ff4d4d', l: 0.32 });
      this.spawnBurst(z.x, z.y, '#ff6b6b', this.cfg.q ? 12 : 5);
      if (dist(P, z) < z.r) this.hurtPlayer(z.d);
      return false;
    });

    // FX & particles
    this.fx = this.fx.filter((f) => (f.l -= dt) > 0);
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z = Math.max(0, p.z + p.vz * dt);
      p.vz -= 120 * dt;
    }
  }

  // ---------- Rendering ----------
  private circ(x: number, y: number, rad: number, c: string | CanvasGradient) {
    this.g.fillStyle = c;
    this.g.beginPath();
    this.g.arc(x, y, rad, 0, 7);
    this.g.fill();
  }

  private shadow(x: number, y: number, w: number) {
    if (this.cfg.shadows === false) return;
    this.g.fillStyle = '#0005';
    this.g.beginPath();
    this.g.ellipse(x, y, w, w / 2.4, 0, 0, 7);
    this.g.fill();
  }

  private ell(x: number, y: number, r: number, c: string, fill?: string) {
    this.g.beginPath();
    this.g.ellipse(x, y, r * 34, r * 17, 0, 0, 7);
    this.g.strokeStyle = c;
    this.g.lineWidth = 2;
    this.g.stroke();
    if (fill) {
      this.g.fillStyle = fill;
      this.g.fill();
    }
  }

  private text(t: string, x: number, y: number, c = '#fff') {
    this.g.fillStyle = '#000c';
    this.g.fillText(t, x + 1, y + 1);
    this.g.fillStyle = c;
    this.g.fillText(t, x, y);
  }

  private ent(img: HTMLCanvasElement, x: number, y: number, s: number) {
    if (img.width > 20) s /= 2;
    this.g.drawImage(img, (x - (img.width * s) / 2) | 0, (y - img.height * s + 4) | 0, img.width * s, img.height * s);
  }

  private drawGate(x: number, y: number) {
    const g = this.g;
    const t = Date.now() / 520;
    const isRift = this.map === 3 || (this.map === 1 && y < 400);
    const colA = isRift ? '#b197fc' : '#3bc9db';
    const colB = isRift ? '#7950f2' : '#1098ad';
    const core = isRift ? '#f3d9fa' : '#e3fafc';

    // Isometric stepped 3D pixel stone plinth
    const voxel = (a: number, b: number, w: number, h: number, top: string, front: string, side: string) => {
      g.fillStyle = '#090b10';
      g.fillRect(x + a - 2, y + b - 2, w + 8, h + 10);
      g.fillStyle = side;
      g.fillRect(x + a + w, y + b - 4, 6, h + 4);
      g.fillStyle = front;
      g.fillRect(x + a, y + b, w, h);
      g.fillStyle = top;
      g.fillRect(x + a, y + b - 5, w + 6, 5);
    };

    // Base shadow & outer steps
    this.shadow(x, y + 14, 72);
    voxel(-68, 4, 130, 10, '#8d8799', '#565261', '#3b3844');
    voxel(-56, -8, 106, 12, '#a39eb0', '#696575', '#474352');

    // Outer recessed 3D portal void
    g.fillStyle = '#151029';
    g.fillRect(x - 36, y - 110, 72, 102);

    // Animated 3D voxel perspective vortex rings spinning inside gate
    for (let ring = 4; ring >= 1; ring--) {
      const rx = ring * 8.5;
      const ry = ring * 12;
      const count = ring === 4 ? 12 : 8;
      const angBase = t * (ring % 2 === 0 ? 1.4 : -1.8) + ring * 0.6;
      for (let i = 0; i < count; i++) {
        const ang = angBase + (i * Math.PI * 2) / count;
        const depth = Math.sin(ang);
        const px = x + Math.cos(ang) * rx;
        const py = y - 58 + depth * ry * 0.85;
        const sz = depth > 0 ? (ring < 2 ? 7 : 6) : 4;
        g.fillStyle = depth > 0.25 ? core : ring % 2 === 0 ? colA : colB;
        g.fillRect(px - sz / 2, py - sz / 2, sz, sz);
      }
    }
    // Glowing diamond pixel core
    const pulse = Math.sin(t * 2.5) * 3;
    g.fillStyle = colA;
    g.fillRect(x - 14 - pulse * 0.5, y - 72 - pulse * 0.5, 28 + pulse, 28 + pulse);
    g.fillStyle = core;
    g.fillRect(x - 8, y - 66, 16, 16);

    // 3D stepped pillars with glowing runes
    for (const a of [-54, 34]) {
      voxel(a, -112, 20, 104, '#9b95a8', '#686375', '#423e4d');
      voxel(a - 4, -20, 28, 12, '#b0aab8', '#787385', '#4c4857');
      for (let b = -96; b < -30; b += 24) {
        g.fillStyle = Math.sin(t * 2 + b * 0.1) > 0 ? '#ffe066' : colA;
        g.fillRect(x + a + 7, y + b, 6, 10);
      }
    }

    // Lintel & floating 3D keystone crystal
    voxel(-64, -132, 122, 20, '#ada8ba', '#746f82', '#4c4857');
    voxel(-30, -148, 54, 16, '#c1bccf', '#898396', '#5a5666');
    const ky = y - 144 + Math.sin(t * 2) * 3;
    g.fillStyle = '#090b10';
    g.fillRect(x - 8, ky - 8, 16, 16);
    g.fillStyle = isRift ? '#da77f2' : '#ff6b6b';
    g.fillRect(x - 6, ky - 6, 12, 12);
    g.fillStyle = '#fff';
    g.fillRect(x - 3, ky - 3, 4, 4);

    // Orbiting 3D rune cubes in front of portal
    if (this.cfg.q) {
      for (let q = 0; q < 4; q++) {
        const ang = t * 1.1 + q * 1.57;
        const depth = Math.sin(ang);
        if (depth <= -0.1) continue;
        const ox = x + Math.cos(ang) * 44;
        const oy = y - 58 + depth * 12 + Math.sin(t * 2 + q) * 8;
        g.fillStyle = '#090b10';
        g.fillRect(ox - 5, oy - 5, 10, 10);
        g.fillStyle = q % 2 ? colA : '#ffe066';
        g.fillRect(ox - 3, oy - 3, 6, 6);
        g.fillStyle = '#fff';
        g.fillRect(ox - 2, oy - 2, 2, 2);
      }
    }
  }

  private drawPortal3D(x: number, y: number, nowMs: number) {
    const g = this.g;
    const t = nowMs / 480;
    const box = (a: number, b: number, w: number, h: number, c: string) => {
      g.fillStyle = c;
      g.fillRect(x + a, y + b, w, h);
    };

    // Isometric 3D pixel stone pedestal
    this.shadow(x, y + 6, 26);
    box(-24, -1, 48, 8, '#090b10');
    box(-22, 0, 44, 5, '#4b485a');
    box(-20, -4, 40, 4, '#7d7894');
    box(-14, -7, 28, 3, '#a29cbe');

    // Back half of rotating 3D voxel rings
    const rings = this.cfg.q ? 3 : 2;
    for (let r = rings; r >= 1; r--) {
      const rx = 8 + r * 6;
      const ry = 14 + r * 8;
      const dots = 8;
      const spin = t * (r % 2 === 0 ? -1.6 : 1.9) + r;
      for (let i = 0; i < dots; i++) {
        const ang = spin + (i * Math.PI * 2) / dots;
        const z = Math.sin(ang);
        if (z > 0) continue;
        const px = x + Math.cos(ang) * rx;
        const py = y - 34 + z * 5 + Math.cos(ang * 0.5) * ry * 0.1 + Math.sin(ang + 1.2) * (ry * 0.65);
        g.fillStyle = r === 1 ? '#7048e8' : '#3b5bdb';
        g.fillRect(px - 3, py - 3, 6, 6);
      }
    }

    // Main 3D pixelated oval swirl body (stepped voxel slices)
    const pulse = Math.sin(t * 2.2) * 2;
    const slices = [
      { dy: -56, w: 14, h: 6, c: '#3bc9db' },
      { dy: -50, w: 22, h: 7, c: '#5c7cfa' },
      { dy: -43, w: 28, h: 8, c: '#7950f2' },
      { dy: -35, w: 30 + pulse, h: 9, c: '#9775fa' },
      { dy: -26, w: 28, h: 8, c: '#7950f2' },
      { dy: -18, w: 22, h: 7, c: '#5c7cfa' },
      { dy: -11, w: 14, h: 6, c: '#3bc9db' },
    ];
    for (const s of slices) {
      const wobble = Math.sin(t * 3 + s.dy * 0.15) * 2;
      box(-s.w / 2 - 2 + wobble, s.dy - 1, s.w + 4, s.h + 2, '#0b0818');
      box(-s.w / 2 + wobble, s.dy, s.w, s.h, s.c);
    }
    // Inner glowing pixel vortex core
    const cw = 12 + pulse * 0.6;
    box(-cw / 2, -45, cw, 22, '#d0bfff');
    box(-4, -40, 8, 12, '#ffffff');

    // Front half of orbiting 3D voxel rune cubes
    for (let i = 0; i < (this.cfg.q ? 6 : 3); i++) {
      const ang = t * 1.45 + (i * Math.PI * 2) / (this.cfg.q ? 6 : 3);
      const depth = Math.sin(ang);
      if (depth < -0.1) continue;
      const ox = x + Math.cos(ang) * 23;
      const oy = y - 33 + Math.sin(t * 2 + i * 1.3) * 14 + depth * 4;
      g.fillStyle = '#0b0818';
      g.fillRect(ox - 4, oy - 4, 8, 8);
      g.fillStyle = i % 2 === 0 ? '#66d9e8' : '#ffe066';
      g.fillRect(ox - 2.5, oy - 2.5, 5, 5);
    }

    // Subtle rising pixel sparks
    for (let q = 0; q < (this.cfg.q ? 4 : 2); q++) {
      const u = (nowMs / 1000 + q * 0.27) % 1;
      g.fillStyle = q % 2 ? '#e5dbff' : '#99e9f2';
      g.fillRect(x + Math.sin(u * 8 + q * 2) * 14, y - 10 - u * 56, 3, 3);
    }
  }

  private drawAnvil(x: number, y: number, nowMs: number) {
    const g = this.g;
    const t = nowMs / 420;
    const box = (a: number, b: number, w: number, h: number, c: string) => {
      g.fillStyle = c;
      g.fillRect(x + a, y + b, w, h);
    };

    // Ground shadow + glowing coal ember dish next to anvil
    this.shadow(x, y + 5, 25);
    box(16, -2, 16, 8, '#090b10');
    box(18, 0, 12, 4, '#4b3b36');
    box(19, -2, 10, 3, Math.sin(t * 3.5) > 0 ? '#ff6b1a' : '#e8590c');
    box(21, -2, 4, 2, '#ffd43b');

    // Heavy wooden oak stump base (isometric front + right shadow face)
    box(-16, -12, 32, 18, '#090b10');
    box(-14, -10, 22, 14, '#7a4b26');
    box(8, -10, 6, 14, '#4f2e15');
    box(-14, -10, 28, 3, '#9e683b');
    // Iron strap around stump
    box(-14, -3, 28, 3, '#3b4048');

    // Unmistakable blacksmith anvil silhouette!
    // Base feet
    box(-14, -17, 28, 8, '#090b10');
    box(-12, -15, 24, 5, '#495057');
    box(6, -15, 6, 5, '#2b3035');
    // Narrow waist
    box(-8, -24, 16, 9, '#090b10');
    box(-6, -22, 12, 6, '#343a40');
    box(2, -22, 4, 6, '#212529');
    // Heavy flat top + heel (right) + pointed horn (left)
    box(-26, -30, 50, 8, '#090b10');
    box(-24, -28, 12, 4, '#868e96'); // tapered horn tip
    box(-28, -27, 6, 2, '#090b10'); // sharp horn outline
    box(-26, -27, 5, 2, '#adb5bd');
    box(-12, -29, 34, 7, '#6c757d'); // main anvil body
    box(14, -29, 8, 7, '#495057'); // heel shadow
    // Bright polished steel striking face
    box(-12, -31, 34, 3, '#dee2e6');
    box(-10, -31, 16, 2, '#ffffff');
    // Hardy hole detail on heel
    box(16, -30, 3, 2, '#1f2328');

    // Animated blacksmith hammer tapping sparks every cycle
    const strike = (nowMs % 1800) / 1800;
    const hitAng = strike < 0.14 ? -0.25 + (strike / 0.14) * 1.15 : strike < 0.35 ? 0.9 - ((strike - 0.14) / 0.21) * 1.15 : -0.25;
    g.save();
    g.translate(x + 12, y - 36);
    g.rotate(hitAng);
    g.fillStyle = '#090b10';
    g.fillRect(-16, -2, 20, 5);
    g.fillStyle = '#a06a3a';
    g.fillRect(-15, -1, 18, 3);
    g.fillStyle = '#090b10';
    g.fillRect(-20, -6, 9, 13);
    g.fillStyle = '#ced4da';
    g.fillRect(-18, -4, 5, 9);
    g.restore();

    // Sparks popping when hammer hits!
    if (strike > 0.12 && strike < 0.32) {
      const p = (strike - 0.12) / 0.2;
      g.fillStyle = '#ffe066';
      g.fillRect(x - 4 - p * 12, y - 32 - Math.sin(p * Math.PI) * 12, 3, 3);
      g.fillRect(x + 2 + p * 10, y - 33 - Math.sin(p * Math.PI) * 16, 3, 3);
      g.fillStyle = '#ff922b';
      g.fillRect(x - 1 - p * 6, y - 34 - p * 10, 2, 2);
    }
  }

  private drawMarketStall(x: number, y: number, nowMs: number) {
    const g = this.g;
    const t = nowMs / 500;
    const sway = Math.sin(t) * 1.5;
    const box = (a: number, b: number, w: number, h: number, c: string) => {
      g.fillStyle = c;
      g.fillRect(x + a, y + b, w, h);
    };

    // Stall footprint behind the vendor NPC
    this.shadow(x, y + 6, 34);
    // Posts
    box(-30, -56, 5, 58, '#090b10');
    box(-29, -55, 3, 56, '#7a4b26');
    box(25, -56, 5, 58, '#090b10');
    box(26, -55, 3, 56, '#7a4b26');

    // Striped canopy awning
    box(-36, -68, 72, 16, '#090b10');
    for (let i = 0; i < 6; i++) {
      box(-34 + i * 11.4, -66, 11.4, 12, i % 2 === 0 ? '#c92a2a' : '#f4efe6');
      box(-34 + i * 11.4, -55, 11.4, 3, i % 2 === 0 ? '#8c1a1a' : '#d8cfc0');
    }
    // Gold trim border
    box(-34, -53, 68, 2, '#d4ab4e');

    // Counter table with glowing scrolls/stones/potions
    box(-28, -14, 56, 18, '#090b10');
    box(-26, -12, 52, 14, '#704422');
    box(-26, -12, 52, 4, '#a66b3a');
    // Wares: upgrade stone, scroll, potion, gold pouch
    box(-20, -18, 6, 6, '#c77dff');
    box(-19, -17, 2, 2, '#fff');
    box(-9, -17, 7, 5, '#ffe066');
    box(2, -18, 5, 6, '#ff6b6b');
    box(11, -17, 8, 5, '#69db7c');
    // Swaying lantern on right post
    box(29 + sway * 0.4, -46, 2, 8, '#333');
    box(26 + sway * 0.6, -39, 8, 10, '#090b10');
    box(27 + sway * 0.6, -38, 6, 8, Math.sin(t * 2.5) > 0 ? '#ffe066' : '#ffa94d');
  }

  private drawAnimatedNpc(o: NPC, x: number, y: number, nowMs: number) {
    const g = this.g;
    const bob = Math.sin(nowMs / 380 + o.x * 1.7) * 2.2;
    const step = Math.abs(Math.sin(nowMs / 650 + o.x)) * 2.2;
    const drawY = y - step;

    this.shadow(x, y + 3, 17);

    // Role backdrop prop (market stall behind Mercado!)
    if (o.k === 'mkt') {
      this.drawMarketStall(x, y - 4, nowMs);
    }

    // Animated 32-bit role-specific NPC sprite with subtle breathing scale
    const breath = 1 + Math.sin(nowMs / 450 + o.x) * 0.03;
    const stepIdx = Math.sin(nowMs / 650 + o.x) > 0.25 ? 1 : 0;
    const img = npcSprite(o.k, o.c || '#f1c40f', stepIdx);
    g.save();
    g.translate(x, drawY);
    g.scale(breath, 2 - breath);
    g.drawImage(img, -23, -55, 46, 58);
    g.restore();

    // Floating animated role emblem above head!
    const iy = y - 50 + bob;
    if (o.k === 'pot') {
      // Bubbling potion vial
      g.fillStyle = '#090b10';
      g.fillRect(x - 6, iy - 6, 12, 12);
      g.fillStyle = '#c77dff';
      g.fillRect(x - 4, iy - 4, 8, 8);
      g.fillStyle = '#fff';
      g.fillRect(x - 2, iy - 9 - ((nowMs / 160) % 5), 3, 3);
    } else if (o.k === 'wpn') {
      // Gleaming crossed sword sign
      g.fillStyle = '#090b10';
      g.fillRect(x - 7, iy - 7, 14, 14);
      g.fillStyle = '#ff922b';
      g.fillRect(x - 2, iy - 6, 4, 12);
      g.fillStyle = '#ffe066';
      g.fillRect(x - 5, iy + 1, 10, 3);
    } else if (o.k === 'arm') {
      // Shield crest
      g.fillStyle = '#090b10';
      g.fillRect(x - 6, iy - 6, 12, 12);
      g.fillStyle = '#a5d8ff';
      g.fillRect(x - 4, iy - 4, 8, 8);
      g.fillStyle = '#fff';
      g.fillRect(x - 1, iy - 3, 2, 6);
    } else if (o.k === 'mkt') {
      // Spinning gold coin sign
      const cw = Math.max(3, Math.abs(Math.cos(nowMs / 350)) * 10);
      g.fillStyle = '#090b10';
      g.fillRect(x - cw / 2 - 2, iy - 7, cw + 4, 14);
      g.fillStyle = '#ffd43b';
      g.fillRect(x - cw / 2, iy - 5, cw, 10);
      g.fillStyle = '#fff6cc';
      g.fillRect(x - Math.max(1, cw * 0.2), iy - 3, Math.max(1, cw * 0.3), 6);
    } else if (o.k === 'quest' || o.k === 'quest4') {
      // Iconic bobbing RPG golden "!" or green "?" quest marker!
      const qs = getQuests();
      const hasReady =
        Boolean(
          this.P?.act.some((a) => {
            const q = qs[a.id];
            return q && q.npc === (o.k === 'quest4' ? 3 : 1) && questProgress(this.P!, a, q) >= q.c;
          })
        );
      g.font = 'bold 18px "Cinzel", serif';
      this.text(hasReady ? '?' : '!', x, iy + 5, hasReady ? '#69db7c' : '#ffe066');
      g.font = 'bold 10px "JetBrains Mono", monospace';
    }
  }

  private drawPlant(x: number, y: number, k: number, o: DecoObj) {
    const g = this.g;
    if (k < 5 || k === 29 || k === 32 || k === 35 || k === 37 || k >= 40 && k <= 42) {
      const tv =
        k === 32 ? 3 : k === 37 ? 4 : k === 35 ? 5 : k === 29 ? 1 : k < 5 ? k % 3 : k - 40;
      this.shadow(x, y + 16, tv === 5 ? 18 : 23);
      g.drawImage(treeImg(tv), x - 32, y - 58);
      return;
    }
    const box = (c: string, a: number, b: number, w: number, h: number) => {
      g.fillStyle = c;
      g.fillRect(x + a, y + b, w, h);
    };
    const nowMs = Date.now();
    // 32-bit Crenellated Stone Fortress Wall block
    if (k === 24) {
      this.shadow(x, y + 12, 18);
      box('#14121a', -14, -30, 28, 44);
      box('#6e6a64', -12, -28, 24, 40);
      box('#9a958c', -12, -28, 12, 38);
      box('#b9b4a8', -12, -28, 24, 6);
      // Mortar brick lines
      box('#484440', -12, -16, 24, 2);
      box('#484440', -12, -4, 24, 2);
      box('#484440', -2, -26, 2, 10);
      box('#484440', 5, -14, 2, 10);
      // Crenellations (battlements)
      box('#14121a', -14, -36, 9, 8);
      box('#b0aa9e', -12, -34, 6, 6);
      box('#14121a', 5, -36, 9, 8);
      box('#9a958c', 7, -34, 6, 6);
      return;
    }
    // Corner Stone Watchtower with blazing animated brazier
    if (k === 53) {
      const f = Math.sin(nowMs / 100 + x) * 2;
      this.shadow(x, y + 14, 24);
      box('#121018', -18, -48, 36, 62);
      box('#5e5a55', -16, -46, 32, 58);
      box('#8c877f', -16, -46, 16, 56);
      box('#b4afa3', -18, -52, 36, 8);
      // Arrow slits & masonry
      box('#201c22', -3, -24, 6, 12);
      box('#46423d', -16, -34, 32, 2);
      box('#46423d', -16, -10, 32, 2);
      // Glowing brazier top
      if (this.cfg.q) {
        const a = g.createRadialGradient(x, y - 58, 2, x, y - 58, 44);
        a.addColorStop(0, '#ff922b88');
        a.addColorStop(1, '#ff922b00');
        this.circ(x, y - 58, 44, a);
      }
      box('#2b211a', -9, -56, 18, 6);
      this.circ(x, y - 61, 9 + f * 0.4, '#e8590c');
      this.circ(x, y - 63 - f, 5, '#ffe066');
      return;
    }
    // Timber Watchtower (Campamento Humano)
    if (k === 36) {
      this.shadow(x, y + 12, 22);
      box('#3b2414', -14, -40, 5, 52);
      box('#3b2414', 9, -40, 5, 52);
      box('#7c4d2b', -12, -20, 24, 5);
      box('#5e381e', -16, -46, 32, 12);
      box('#a06a3c', -16, -46, 32, 4);
      box('#3b2414', -18, -62, 36, 16);
      box('#8c5a32', -14, -66, 28, 8);
      return;
    }
    // Courtyard tiny timber hut
    if (k === 55) {
      this.shadow(x, y + 12, 24);
      box('#18120e', -20, -24, 40, 34);
      box('#9e7a52', -18, -14, 36, 22);
      box('#4a2f1a', -5, -4, 10, 12);
      box('#7d3320', -22, -28, 44, 15);
      box('#b54d2a', -22, -28, 44, 5);
      return;
    }
    // Human Canvas A-frame Tent
    if (k === 25) {
      this.shadow(x, y + 12, 26);
      g.fillStyle = '#d4c39e';
      g.beginPath();
      g.moveTo(x, y - 34);
      g.lineTo(x + 30, y + 12);
      g.lineTo(x - 30, y + 12);
      g.closePath();
      g.fill();
      g.strokeStyle = '#3b2b1d';
      g.lineWidth = 2;
      g.stroke();
      g.fillStyle = '#9e8b66';
      g.beginPath();
      g.moveTo(x, y - 34);
      g.lineTo(x + 30, y + 12);
      g.lineTo(x, y + 12);
      g.closePath();
      g.fill();
      box('#3b2516', -7, -6, 14, 18);
      box('#f2cf78', -2, -36, 4, 4);
      return;
    }
    // Orc Tribal Hide Tent
    if (k === 52) {
      this.shadow(x, y + 12, 26);
      g.fillStyle = '#9e7850';
      g.beginPath();
      g.moveTo(x, y - 36);
      g.lineTo(x + 28, y + 12);
      g.lineTo(x - 28, y + 12);
      g.closePath();
      g.fill();
      g.strokeStyle = '#2b1810';
      g.lineWidth = 2;
      g.stroke();
      box('#c92a2a', -14, -10, 28, 5);
      box('#2b1a10', -7, -6, 14, 18);
      box('#e9ecef', -5, -40, 2, 7);
      box('#e9ecef', 3, -40, 2, 7);
      return;
    }
    // Horned red Orc War Banner
    if (k === 45) {
      const sway = Math.sin(nowMs / 280 + x) * 2;
      box('#3b2214', -2, -40, 4, 52);
      box('#e9ecef', -9, -38, 18, 3);
      box('#c92a2a', -7 + sway * 0.4, -35, 14, 22);
      box('#ffd43b', -2 + sway * 0.4, -29, 4, 10);
      return;
    }
    // Campfire (animated crackling flame + stone ring)
    if (k === 33) {
      const f = Math.sin(nowMs / 95 + x) * 2;
      if (this.cfg.q) {
        const a = g.createRadialGradient(x, y - 8, 2, x, y - 8, 42);
        a.addColorStop(0, '#ff922b77');
        a.addColorStop(1, '#ff922b00');
        this.circ(x, y - 8, 42, a);
      }
      box('#6e6a64', -14, -2, 28, 12);
      box('#3b2414', -10, 0, 20, 6);
      this.circ(x, y - 8, 9 + f * 0.3, '#e8590c');
      this.circ(x, y - 12 - f, 6, '#ffd43b');
      this.circ(x, y - 13 - f, 3, '#fff9db');
      return;
    }
    // Blue Human Camp Portal (k=34) or Green Orc Camp Portal (k=54)
    if (k === 34 || k === 54) {
      const isOrc = k === 54;
      const pA = isOrc ? '#69db7c' : '#4dabf7';
      const pB = isOrc ? '#2b8a3e' : '#1864ab';
      const pulse = Math.sin(nowMs / 220) * 3;
      this.shadow(x, y + 10, 24);
      box('#1c1922', -20, -48, 40, 56);
      box('#8c877f', -17, -45, 34, 50);
      box('#111622', -11, -38, 22, 42);
      this.circ(x, y - 17, 13 + pulse * 0.4, pB);
      this.circ(x, y - 17, 8 + pulse * 0.3, pA);
      this.circ(x, y - 17, 4, '#fff');
      return;
    }
    // Ancient Mossy/Frosted Marble Ruin Column
    if (k === 26) {
      this.shadow(x, y + 10, 14);
      box('#181620', -10, -38, 20, 50);
      box('#aba493', -8, -36, 16, 46);
      box('#d6d0c0', -8, -36, 8, 46);
      box('#c7c2b2', -12, -40, 24, 7);
      box('#5a9440', -8, -32, 6, 4);
      return;
    }
    // Charred Dead Volcanic Tree
    if (k === 27) {
      this.shadow(x, y + 10, 12);
      box('#21191d', -4, -38, 8, 50);
      box('#3a2e33', -3, -38, 3, 48);
      box('#21191d', -16, -28, 13, 4);
      box('#21191d', 4, -36, 13, 4);
      box('#21191d', 4, -18, 10, 4);
      return;
    }
    // Obsidian Magma Spire
    if (k === 28) {
      this.shadow(x, y + 12, 22);
      g.fillStyle = '#261d22';
      g.beginPath();
      g.moveTo(x - 3, y - 46);
      g.lineTo(x + 24, y + 12);
      g.lineTo(x - 24, y + 12);
      g.closePath();
      g.fill();
      g.fillStyle = '#47363e';
      g.beginPath();
      g.moveTo(x - 3, y - 46);
      g.lineTo(x, y + 12);
      g.lineTo(x - 24, y + 12);
      g.closePath();
      g.fill();
      box('#ff6b1a', -3, -24, 4, 24);
      box('#ffe066', -2, -16, 2, 12);
      return;
    }
    // Towering Erupting Volcano Peak (SW landmark!)
    if (k === 38) {
      const f = Math.sin(nowMs / 130) * 3;
      g.fillStyle = '#2b2024';
      g.beginPath();
      g.moveTo(x - 16, y - 82);
      g.lineTo(x + 16, y - 82);
      g.lineTo(x + 76, y + 26);
      g.lineTo(x - 76, y + 26);
      g.closePath();
      g.fill();
      g.fillStyle = '#4a383e';
      g.beginPath();
      g.moveTo(x - 16, y - 82);
      g.lineTo(x - 4, y + 26);
      g.lineTo(x - 76, y + 26);
      g.closePath();
      g.fill();
      // Lava rivers flowing down flanks
      box('#ff6b1a', -8, -80, 16, 12);
      box('#ffe066', -5, -78 + f * 0.2, 10, 6);
      box('#e8590c', -10, -70, 5, 42);
      box('#ff922b', 6, -68, 4, 52);
      box('#ff6b1a', -16, -28, 6, 36);
      // Rising smoke puff
      this.circ(x + Math.sin(nowMs / 400) * 8, y - 96 - ((nowMs / 90) % 18), 14, 'rgba(90,82,88,0.55)');
      return;
    }
    // Jagged Snow-Capped Mountain Peak (NE landmark!)
    if (k === 31) {
      g.fillStyle = '#4d6578';
      g.beginPath();
      g.moveTo(x, y - 74);
      g.lineTo(x + 56, y + 20);
      g.lineTo(x - 56, y + 20);
      g.closePath();
      g.fill();
      g.fillStyle = '#7591a8';
      g.beginPath();
      g.moveTo(x, y - 74);
      g.lineTo(x - 4, y + 20);
      g.lineTo(x - 56, y + 20);
      g.closePath();
      g.fill();
      // Crisp bright snow cap
      g.fillStyle = '#eef8ff';
      g.beginPath();
      g.moveTo(x, y - 74);
      g.lineTo(x + 25, y - 30);
      g.lineTo(x + 6, y - 24);
      g.lineTo(x - 4, y - 34);
      g.lineTo(x - 24, y - 28);
      g.closePath();
      g.fill();
      return;
    }
    // Red-Gold Desert Canyon Mesa (SE landmark!)
    if (k === 39) {
      this.shadow(x, y + 14, 34);
      box('#3a1f10', -36, -28, 72, 42);
      box('#b56c3c', -34, -26, 68, 38);
      box('#d99352', -34, -26, 34, 36);
      box('#f0bc7a', -30, -32, 60, 8);
      box('#8c4923', -34, -8, 68, 5);
      return;
    }
    // Giant Bleached Fossil Ribcage (SE desert landmark!)
    if (k === 50) {
      this.shadow(x, y + 8, 28);
      for (let q = 0; q < 5; q++) {
        box('#b8ad94', -22 + q * 9, -20 + q * 1, 5, 24);
        box('#f5efe0', -21 + q * 9, -22 + q * 1, 4, 16);
      }
      box('#e8dec8', -24, 2, 48, 5);
      return;
    }
    // Desert Saguaro Cactus
    if (k === 51) {
      this.shadow(x, y + 10, 10);
      box('#235c2a', -5, -34, 10, 44);
      box('#4c9e47', -4, -33, 5, 42);
      box('#235c2a', -15, -22, 10, 6);
      box('#4c9e47', -15, -30, 6, 12);
      box('#235c2a', 5, -18, 10, 6);
      box('#4c9e47', 9, -27, 6, 13);
      return;
    }
    if (k === 30) {
      box('#000', -22, -10, 44, 20);
      box('#8a4b32', -20, -8, 40, 14);
      box('#5c3a2a', -10, -20, 22, 12);
      box('#111', -16, 4, 9, 9);
      box('#111', 8, 4, 9, 9);
      return;
    }
    if (k === 22) {
      if (o.dx !== undefined && o.dy !== undefined) {
        g.strokeStyle = '#6b4226';
        g.lineWidth = 4;
        for (const h of [-4, 6]) {
          g.beginPath();
          g.moveTo(x, y + h);
          g.lineTo(x + o.dx, y + o.dy + h);
          g.stroke();
        }
      }
      // Sharpened palisade stake with highlight
      box('#2e1b0f', -5, -16, 10, 30);
      box('#8f5b34', -4, -14, 7, 26);
      box('#c48c58', -3, -18, 4, 6);
      return;
    }
    this.shadow(x, y + 12, k < 5 ? 22 : 11);
    if (k === 20) {
      const f = Math.sin(nowMs / 90 + x) * 2;
      if (this.cfg.q) {
        const a = g.createRadialGradient(x, y - 32, 2, x, y - 32, 42);
        a.addColorStop(0, '#ffb34766');
        a.addColorStop(1, '#ffb34700');
        this.circ(x, y - 32, 42, a);
      }
      box('#3a2a20', -3, -28, 6, 40);
      box('#999', -5, 10, 10, 4);
      this.circ(x, y - 32, 7 + f / 2, '#e8590c');
      this.circ(x, y - 33 - f, 4, '#ffd43b');
      return;
    }
    if (k === 21) {
      box('#77736b', -18, -4, 36, 18);
      box('#b9b4a8', -15, -12, 30, 10);
      box('#d8d3c6', -10, -48, 20, 36);
      box('#a9a498', -16, -44, 6, 24);
      box('#a9a498', 10, -44, 6, 24);
      this.circ(x, y - 60, 13, '#e6e1d4');
      return;
    }
    if (k === 23) {
      // Glowing Cyan Ice Crystal cluster (NE Tundra)
      this.shadow(x, y + 10, 14);
      box('#1c4d73', -12, 2, 24, 10);
      box('#4dabf7', -10, -28, 12, 36);
      box('#e5f8ff', -8, -28, 5, 30);
      box('#74c0fc', 2, -20, 9, 26);
      box('#fff', 3, -20, 3, 20);
      this.circ(x, y - 34 + Math.sin(nowMs / 300) * 2.5, 6, '#a5f3fc');
      return;
    }
    // Ancient Biome-Aware Stone Ruin Archway (moss / frost / sand)
    if (k === 56) {
      const isSnow = o.x < 46 && o.y < 46 && this.map === 2 && (o.x - o.y) * 15 + 672 > 760;
      const isDesert = this.map === 2 && (o.x + o.y + 1 - 100) * 7.5 + 378 > 520;
      const accent = isSnow ? '#e8f6ff' : isDesert ? '#d8b26a' : '#4e913d';
      this.shadow(x, y + 12, 26);
      // Base steps
      box('#23201e', -26, 2, 52, 10);
      box('#7d776d', -24, 4, 48, 6);
      // Twin pillars
      box('#181620', -22, -38, 12, 46);
      box('#9e9788', -20, -36, 8, 42);
      box('#cfc8b8', -20, -36, 4, 42);
      box('#181620', 10, -38, 12, 46);
      box('#8c8577', 12, -36, 8, 42);
      box('#bdb6a6', 12, -36, 4, 42);
      // Broken arch lintel + biome cap
      box('#181620', -24, -46, 48, 10);
      box('#aba493', -22, -44, 44, 7);
      box(accent, -22, -45, 16, 4);
      box(accent, 8, -45, 12, 3);
      return;
    }
    // Camp Timber Gatehouse (passable entrance)
    if (k === 57) {
      const isOrc = this.map === 2 && (o.x - o.y) * 15 + 672 > 672;
      const banner = isOrc ? '#c92a2a' : '#3b82f6';
      this.shadow(x, y + 10, 26);
      box('#2b1a0e', -24, -38, 8, 50);
      box('#7d4f28', -22, -36, 5, 46);
      box('#2b1a0e', 16, -38, 8, 50);
      box('#7d4f28', 18, -36, 5, 46);
      // Crossbeam lintel
      box('#2b1a0e', -28, -42, 56, 9);
      box('#9c6838', -26, -40, 52, 5);
      // Banners flanking entrance
      box(banner, -21, -30, 6, 16);
      box(banner, 15, -30, 6, 16);
      box('#ffd43b', -19, -25, 2, 6);
      box('#ffd43b', 17, -25, 2, 6);
      return;
    }
    // Fortress Cardinal Stone Gate Arch (passable)
    if (k === 58) {
      const f = Math.sin(nowMs / 100 + x) * 1.5;
      this.shadow(x, y + 12, 30);
      box('#141218', -30, -48, 14, 58);
      box('#6e6a64', -28, -46, 10, 54);
      box('#a6a095', -28, -46, 5, 52);
      box('#141218', 16, -48, 14, 58);
      box('#6e6a64', 18, -46, 10, 54);
      box('#9a958c', 18, -46, 5, 52);
      // Upper crenellated bridge lintel
      box('#141218', -32, -56, 64, 14);
      box('#8a857b', -30, -54, 60, 10);
      box('#b9b4a8', -30, -54, 60, 3);
      for (let q = -26; q <= 20; q += 14) {
        box('#141218', q, -62, 10, 8);
        box('#b0aa9e', q + 1, -60, 8, 5);
      }
      // Twin gatehouse torches
      this.circ(x - 23, y - 50, 4 + f * 0.3, '#ff922b');
      this.circ(x + 23, y - 50, 4 - f * 0.3, '#ff922b');
      return;
    }
    // Courtyard Wooden Market / Guard Stall
    if (k === 59) {
      this.shadow(x, y + 12, 24);
      box('#2a1a10', -20, -24, 4, 34);
      box('#2a1a10', 16, -24, 4, 34);
      // Counter & crates
      box('#5e3b1e', -18, -2, 36, 12);
      box('#8c5b32', -18, -4, 36, 4);
      box('#b58148', -13, -10, 9, 6);
      box('#6b4226', 6, -11, 8, 7);
      // Striped canvas awning
      for (let s = 0; s < 4; s++) {
        box(s % 2 === 0 ? '#b53a2a' : '#e6d8bd', -22 + s * 11, -28, 11, 10);
      }
      box('#2a1a10', -22, -29, 44, 2);
      return;
    }
    // Steaming Volcanic Magma Fumarole
    if (k === 60) {
      const f = Math.sin(nowMs / 150 + x) * 1.5;
      box('#1c1518', -16, 2, 32, 10);
      box('#3b2c32', -14, -4, 28, 12);
      box('#261b20', -10, -2, 20, 8);
      this.circ(x, y + 2, 6 + f * 0.4, '#e8590c');
      this.circ(x, y + 1, 3, '#ffe066');
      this.circ(x + Math.sin(nowMs / 360 + x) * 4, y - 14 - ((nowMs / 75 + x) % 16), 5, 'rgba(95,86,92,0.45)');
      return;
    }
    // Desert Bleached Bones & Skull Scatter
    if (k === 61) {
      box('#6e5c42', -10, 6, 20, 4);
      box('#e8dec8', -9, 3, 14, 3);
      box('#f5efe0', -2, -2, 8, 7);
      box('#30251b', 0, 1, 2, 2);
      box('#30251b', 4, 1, 2, 2);
      return;
    }
    // Riverbank Reeds, Cattails & Lily Pad
    if (k === 62) {
      const sway = Math.sin(nowMs / 360 + x) * 1.5;
      box('#2c6b32', -8, -14, 2, 24);
      box('#3c8a40', -2 + sway * 0.5, -18, 2, 28);
      box('#2c6b32', 4, -12, 2, 22);
      box('#6e4020', -3 + sway * 0.5, -16, 4, 7);
      box('#6e4020', 3, -10, 4, 6);
      // Tiny lily pad + pink lotus dot
      this.circ(x + 10, y + 10, 5, '#3b8c47');
      this.circ(x + 11, y + 9, 1.8, '#ff8fab');
      return;
    }
    if (k < 9) {
      this.circ(x - 7, y + 7, 8, '#2f6b39');
      this.circ(x + 7, y + 7, 8, '#2f6b39');
      this.circ(x, y + 2, 10, '#4c8c4a');
    } else {
      this.circ(x, y + 8, 9, '#6d7278');
      this.circ(x - 3, y + 5, 5, '#9aa0a6');
    }
  }

  private drawGround(camPt: { x: number; y: number }, cx: number, cy: number, M: number): DecoObj[] {
    const g = this.g;
    const sz = this.SZ();
    const veg: DecoObj[] =
      this.map === 3
        ? W4.filter((o) => dist(o, camPt) < 26)
        : this.map === 2
          ? W3.filter((o) => dist(o, camPt) < 26)
          : this.map
            ? [...DECO_W]
            : [...DECO];
    const HI = new Path2D();
    const LO = new Path2D();
    const L: Record<string, { pr: number; col: string; p: Path2D }> = {};
    const det: [string, number, number, number, number][] = [];
    const put = (pr: number, col: string, x: number, y: number, rx: number) => {
      const key = pr + col;
      const p = (L[key] || (L[key] = { pr, col, p: new Path2D() })).p;
      p.moveTo(x + rx, y + 12);
      p.ellipse(x, y + 12, rx, rx * 0.56, 0, 0, 7);
    };
    const [refX, refY] = scr(28, 28);
    const pathSet = this.PATH[this.map]!;
    const tileGrid = new Uint8Array(sz * sz);
    const bridgeTiles: { i: number; j: number; x: number; y: number; k: number }[] = [];

    for (let i = 0; i < sz; i++) {
      for (let j = 0; j < sz; j++) {
        const [x, y] = scr(i, j);
        if (Math.abs(x - cx) > this.W / this.Z / 2 + 48 + M || Math.abs(y - cy) > this.H / this.Z / 2 + 40 + M) {
          continue;
        }
        const k = (i * 37 + j * 91 + i * j * 17) % 101;
        const ox = (k % 13) - 6;
        const oy = (k % 7) - 3;
        const ix = x + 576 - refX;
        const iy = y + 12 + 324 - refY;
        const town = this.map === 0 && ix > -150 && ix < 1300 && iy > -120 && iy < 780;

        let t = 0;
        if (this.map === 2) t = T3[i * 100 + j];
        else if (this.map === 3) t = T4[i * 80 + j];
        else if (town ? inside(ix, iy, POND) : PONDS[this.map].some(([a, b, c]) => Math.hypot(i - a, j - b) < c)) t = 2;
        else if (this.map === 1 ? ROAD[i * 98 + j] : town && DIRT.some((p) => inside(ix, iy, p))) t = 1;
        else t = town && !GRASS.some((p) => inside(ix, iy, p)) ? 6 : 0;

        if (pathSet.has(i * sz + j)) {
          if (t === 2 || t === 7 || t === 12) t = 9;
          else if (t !== 6 && t !== 9) t = 1;
        }
        tileGrid[i * sz + j] = t;

        if (t === 2 || t === 7 || t === 10 || t === 11 || (this.map === 3 && t === 12)) this.LQ.push([t, x, y, k]);
        else if ((t === 0 || t === 8) && k % 9 === 0) this.LQ.push([0, x, y, k]);

        if (t !== 2 && t !== 7 && t !== 10 && t !== 11 && k % 2 === 0) {
          const q = k % 4 ? HI : LO;
          const a = x + ox * 3;
          const b = y + 12 + oy * 3;
          q.moveTo(a - 22, b + 4);
          q.lineTo(a + 2, b - 12);
          q.lineTo(a + 20, b + 8);
          q.closePath();
        }

        const base = this.map === 3 ? '#6b6258' : this.map === 1 ? '#4f8f36' : this.map === 2 ? '#4d8736' : '#66ab40';
        put(0, base, x, y, 32);

        if (t === 2) {
          put(3, '#cdb98a', x, y, 37);
          put(4, '#2f7ec0', x, y, 30);
          if (k % 3 === 0) det.push(['#74c0fc88', x + ox, y + 10 + oy, 10, 2]);
        } else if (t === 10) {
          // Frozen icy tundra river
          put(3, '#d7ebf5', x, y, 36);
          put(4, '#8ed4ee', x, y, 30);
          if (k % 2 === 0) det.push(['#ffffffaa', x - 8 + ox, y + 10 + oy, 12, 2], ['#4a90b866', x + ox, y + 14, 8, 2]);
        } else if (t === 11) {
          // Turquoise desert oasis
          put(3, '#e2c588', x, y, 37);
          put(4, '#22a69c', x, y, 30);
          if (k % 2 === 0) det.push(['#96f2d7aa', x - 5 + ox, y + 12, 9, 2]);
        } else if (t === 6) {
          // Cut ashlar fortress arena flagstones + engraved concentric ring & compass cross
          put(2, this.map ? '#9c9485' : '#bdb09b', x, y, 30);
          if (this.map === 2) {
            det.push(['#575148', x - 14, y + 11, 28, 2], ['#575148', x - 1, y + 4, 2, 16], ['#c2bbb0', x - 12, y + 6, 10, 2]);
            const mx = (i - j) * 15 + 672;
            const my = (i + j + 1 - 100) * 7.5 + 378;
            const ringOuter = Math.hypot((mx - 672) / 76, (my - 380) / 68);
            const ringInner = Math.hypot((mx - 672) / 34, (my - 380) / 30);
            if (Math.abs(ringOuter - 1) < 0.08 || Math.abs(ringInner - 1) < 0.12) {
              det.push(['#544c41', x - 11, y + 9, 22, 5]);
              det.push(['#d4c9b2', x - 9, y + 10, 18, 2]);
            }
            if ((Math.abs(mx - 672) < 12 || Math.abs(my - 380) < 10) && ringOuter < 0.96) {
              det.push(['#695f50', x - 6, y + 10, 12, 3]);
            }
          } else {
            det.push(['#0002', x + ox * 2, y + 9 + oy * 2, 9, 2], ['#fff3', x - ox, y + 15 - oy, 6, 2]);
          }
        } else if (t === 12 && this.map === 2) {
          // Inner fortress limestone walkway
          put(2, '#8b867a', x, y, 30);
          det.push(['#4f4c45', x - 10, y + 12, 20, 2], ['#b8b2a6', x + ox, y + 7, 8, 2]);
        } else if (t === 9) {
          // Queue 32-bit isometric bridge to render cleanly ABOVE water/lava
          put(4, this.map === 2 ? '#256091' : '#2b6cb0', x, y, 30);
          bridgeTiles.push({ i, j, x, y, k });
        } else if (t) {
          put(t === 1 ? 2 : 1, this.map === 1 ? '#a98458' : this.map > 1 ? COL[t] : '#94744e', x, y, t === 1 ? 28 : 33);
          // Dense 32-bit pixel surface micro-details per biome
          if (t === 3 && k % 2 === 0) {
            det.push(['#ffffffcc', x + ox * 2, y + 9 + oy, 8, 3], ['#a6c7de88', x - ox, y + 14 + oy, 6, 2]);
          } else if (t === 4) {
            if (k % 3 === 0) det.push(['#2b2223', x + ox, y + 10 + oy, 7, 4]);
            if (k % 11 === 0) det.push(['#ff6b1a', x + ox, y + 11 + oy, 5, 2]);
          } else if (t === 5 && k % 2 === 0) {
            det.push(['#f0d494', x - 8 + ox, y + 9 + oy, 12, 2], ['#b5854088', x - 6 + ox, y + 12 + oy, 10, 2]);
          } else if (t === 7) {
            det.push(['#ff922b', x - 8 + ox, y + 11, 14, 4], ['#ffe066', x - 3 + ox, y + 12, 6, 2]);
          } else if (k < 40) {
            det.push([t === 7 ? '#ffd43b' : '#0003', x + ox * 2, y + 12 + oy * 2, 4, 3]);
          }
        }
        if (Math.sin(i * 0.45 + Math.sin(j * 0.3) * 2) + Math.cos(j * 0.37) > 1.1) {
          put(t === 2 ? 4.5 : 2.5, '#ffffff0d', x, y, 34);
        }
        if (t === 0 || t === 8) {
          if (k % 3 === 0) det.push(['#2f6b3988', x + ox * 2, y + 8 + oy, 2, 6], ['#8ccf6a88', x + ox * 2 + 3, y + 10 + oy, 2, 5]);
        }
        if (this.map !== 2 && t === 0) {
          const n = i * 98 + j;
          if (this.map === 1 && BLOCK[n]) {
            det.push(['#0b2a1266', x - 16, y + 4, 32, 16]);
            if (EDGE[n] || (i + j) % 2 === 0) veg.push({ x: i + 0.5, y: j + 0.5, k: ROCKY[n] ? 32 : 40 + ((i * 3 + j) % 3) });
          } else if (this.map && TALL[n]) {
            for (let q = 0; q < 6; q++) det.push([k % 2 ? '#2f7a35' : '#4f9e3f', x - 14 + q * 5, y + 4 + (q % 3) * 4, 3, 11]);
          } else if (!this.map && !town && k < 12) {
            veg.push({ x: i + 0.5, y: j + 0.5, k });
          } else if (this.map && k === 1) {
            veg.push({ x: i + 0.5, y: j + 0.5, k: 9 });
          } else if (k > 11 && k < 22) {
            det.push([k % 2 ? '#ffe066' : '#ff8fab', x + ox * 2, y + 10 + oy, 4, 4], ['#fff', x - ox, y + 16 + oy, 3, 3]);
          }
        }
      }
    }

    Object.values(L)
      .sort((a, b) => a.pr - b.pr)
      .forEach((l) => {
        g.fillStyle = l.col;
        g.fill(l.p);
      });
    if (this.cfg.q) {
      g.fillStyle = '#fff6b012';
      g.fill(HI);
      g.fillStyle = '#0b2a4012';
      g.fill(LO);
      det.forEach(([c, x, y, w, h]) => {
        g.fillStyle = c;
        g.fillRect(x, y, w, h);
      });
    }

    // ---- 32-bit Isometric Bridges (ALWAYS rendered even on low quality!) ----
    if (bridgeTiles.length) {
      const tileAt = (ii: number, jj: number) =>
        ii >= 0 && jj >= 0 && ii < sz && jj < sz ? tileGrid[ii * sz + jj] || (this.map === 2 ? T3[ii * 100 + jj] : 0) : 0;

      bridgeTiles.forEach(({ i, j, x, y }) => {
        const mx = (i - j) * 15 + 672;
        const my = (i + j + 1 - 100) * 7.5 + 378;
        let style: 'wood' | 'ice' | 'lava' = 'wood';
        if (this.map === 2) {
          if (mx > 730 && my < 360) style = 'ice';
          else if (my > 400 && mx < 560) style = 'lava';
        }
        const nE = tileAt(i + 1, j);
        const nW = tileAt(i - 1, j);
        const nS = tileAt(i, j + 1);
        const nN = tileAt(i, j - 1);
        const alongI = (nE === 9 || nE === 1 ? 1 : 0) + (nW === 9 || nW === 1 ? 1 : 0);
        const alongJ = (nS === 9 || nS === 1 ? 1 : 0) + (nN === 9 || nN === 1 ? 1 : 0);
        const horiz = alongI >= alongJ;

        const pal =
          style === 'ice'
            ? { out: '#1b3142', pier: '#52738a', deck: '#b7cedb', plank: '#8ba8b8', hi: '#eef8ff', rail: '#708fa3', post: '#dfeefa' }
            : style === 'lava'
              ? { out: '#140c0f', pier: '#2b1b1e', deck: '#4f3e42', plank: '#312327', hi: '#8c7270', rail: '#ff6b1a', post: '#614c50' }
              : { out: '#1f130a', pier: '#472c15', deck: '#9c6a38', plank: '#664020', hi: '#d4a36a', rail: '#7d4f28', post: '#c9935b' };

        const cy0 = y + 12;
        // Under-bridge arch shadow & water/magma pier reflection
        g.fillStyle = style === 'lava' ? 'rgba(255,107,26,0.28)' : 'rgba(8,22,38,0.42)';
        g.fillRect(x - 20, cy0 + 8, 40, 6);
        g.fillStyle = pal.pier;
        g.fillRect(x - 16, cy0 + 4, 8, 9);
        g.fillRect(x + 8, cy0 + 4, 8, 9);

        // Main isometric arched bridge deck
        g.fillStyle = pal.out;
        g.beginPath();
        g.moveTo(x, cy0 - 13);
        g.lineTo(x + 27, cy0 + 1);
        g.lineTo(x, cy0 + 15);
        g.lineTo(x - 27, cy0 + 1);
        g.closePath();
        g.fill();

        g.fillStyle = pal.deck;
        g.beginPath();
        g.moveTo(x, cy0 - 10);
        g.lineTo(x + 23, cy0 + 1);
        g.lineTo(x, cy0 + 12);
        g.lineTo(x - 23, cy0 + 1);
        g.closePath();
        g.fill();

        // Individual plank / stone-slab seams
        g.strokeStyle = pal.plank;
        g.lineWidth = 2;
        for (let s = -2; s <= 2; s++) {
          const d = s * 6;
          g.beginPath();
          if (horiz) {
            g.moveTo(x - 12 + d * 0.7, cy0 - 4 + d * 0.35);
            g.lineTo(x + 12 + d * 0.7, cy0 + 8 + d * 0.35);
          } else {
            g.moveTo(x + 12 - d * 0.7, cy0 - 4 + d * 0.35);
            g.lineTo(x - 12 - d * 0.7, cy0 + 8 + d * 0.35);
          }
          g.stroke();
        }
        // Center sunlit highlight
        g.fillStyle = pal.hi;
        g.fillRect(x - 10, cy0 - 2, 20, 2);

        // Raised side parapets / timber railings & corner posts
        g.strokeStyle = pal.out;
        g.lineWidth = 5;
        g.beginPath();
        if (horiz) {
          g.moveTo(x - 22, cy0 - 3);
          g.lineTo(x, cy0 - 14);
          g.moveTo(x, cy0 + 10);
          g.lineTo(x + 22, cy0 - 1);
        } else {
          g.moveTo(x + 22, cy0 - 3);
          g.lineTo(x, cy0 - 14);
          g.moveTo(x, cy0 + 10);
          g.lineTo(x - 22, cy0 - 1);
        }
        g.stroke();

        g.strokeStyle = pal.rail;
        g.lineWidth = 2.6;
        g.stroke();

        // Corner posts & snow/ember caps
        const posts: [number, number][] = horiz
          ? [
              [x - 22, cy0 - 6],
              [x - 1, cy0 - 17],
              [x - 1, cy0 + 6],
              [x + 20, cy0 - 4],
            ]
          : [
              [x + 20, cy0 - 6],
              [x - 1, cy0 - 17],
              [x - 1, cy0 + 6],
              [x - 22, cy0 - 4],
            ];
        posts.forEach(([px, py]) => {
          g.fillStyle = pal.out;
          g.fillRect(px - 2, py - 2, 6, 9);
          g.fillStyle = pal.post;
          g.fillRect(px - 1, py - 1, 4, 6);
          if (style === 'ice') {
            g.fillStyle = '#ffffff';
            g.fillRect(px - 1, py - 2, 4, 2);
          } else if (style === 'lava') {
            g.fillStyle = '#ff922b';
            g.fillRect(px, py - 1, 2, 2);
          }
        });
      });
    }

    // Only draw subtle biome-matched base rings beneath organic trees/palms/cacti (never mud puddles under walls/ruins!)
    const solid = veg.filter((o) => o.k === 20 || o.k === 57 || o.k === 58 || o.k === 61 || o.k === 62 || !pathSet.has((o.x | 0) * sz + (o.y | 0)));
    solid.forEach((o) => {
      const isOrganicTree = o.k < 5 || o.k === 27 || o.k === 29 || o.k === 32 || o.k === 35 || o.k === 37 || (o.k >= 40 && o.k <= 42);
      if (!isOrganicTree) return;
      const [a, b] = scr(o.x, o.y);
      g.beginPath();
      g.ellipse(a, b + 5, 19, 9, 0, 0, 7);
      if (o.k === 37) g.fillStyle = 'rgba(205,230,245,0.45)';
      else if (o.k === 27) g.fillStyle = 'rgba(32,24,28,0.55)';
      else if (o.k === 35) g.fillStyle = 'rgba(196,158,92,0.42)';
      else g.fillStyle = 'rgba(38,68,30,0.45)';
      g.fill();
    });
    return solid;
  }

  private drawHero(P: Player, x: number, y: number) {
    const g = this.g;
    const now = Date.now();
    const inp = this.getInputVec();
    const mv = Math.hypot(inp.x, inp.y) > 0.12 && this.screen === 'playing' && !this.modalPaused;
    const fr = mv ? (now / 130) & 3 : 0;
    const o = getOutfit(P, this.hd8, null, fr);
    const w = o.w;
    const spec = getWeaponSpec(w?.wt);
    const p = Math.min(1, (now - (P.sw || 0)) / 240);
    const swinging = p < 1;
    const top = Math.max(0, ...Object.values(P.eq).map((i) => (i ? i.r : 0)));
    const back = this.hd8 > 2 && this.hd8 < 6;
    const side = this.hd8 > 4 ? -1 : 1;
    const bob = mv ? (fr & 1 ? 3 : 0) : Math.sin(now / 400);
    const dual = w?.wt === 'Espadas Dobles' || w?.wt === 'Katar' || w?.wt === 'Guantes';

    this.shadow(x, y + 3, 17);
    if (top > 2) this.ell(x, y, 0.6 + Math.sin(now / 200) * 0.06, RC[top], RC[top] + '33');
    if (P.shield > 0) this.ell(x, y, 0.72 + Math.sin(now / 180) * 0.05, '#74c0fc', '#74c0fc22');

    const drawMainHand = () => {
      if (!w) return;
      g.save();
      const wt = w.wt || 'Espada';
      let tx = x + side * 18;
      let ty = y - 20 - bob;
      let rot = 0;

      // Subtle weapon-specific idle stance
      if (wt === 'Grimorio' || wt === 'Esfera') {
        tx = x + side * 20;
        ty = y - 25 - bob + Math.sin(now / 280) * 2.5;
      } else if (wt === 'Arco' || wt === 'Ballesta') {
        tx = x + side * 16;
        ty = y - 22 - bob;
      }

      if (swinging) {
        const sSin = Math.sin(p * Math.PI);
        if (wt === 'Mandoble') {
          // Massive overhead-to-ground claymore arc
          rot = -1.45 + p * 3.35;
          tx += side * sSin * 9;
          ty += -12 * Math.cos(p * Math.PI) * sSin + p * 8;
        } else if (wt === 'Hacha') {
          // Heavy chopping cleave
          rot = -1.25 + p * 3.1;
          tx += side * sSin * 7;
          ty += -8 * sSin + p * 10;
        } else if (wt === 'Guadaña') {
          // Wide horizontal reaping sweep
          rot = -1.6 + p * 3.6;
          tx += side * (sSin * 15 - 4);
          ty += -2 * sSin;
        } else if (wt === 'Lanza') {
          // Sharp forward lunge thrust
          tx += side * sSin * 26;
          ty -= sSin * 4;
          rot = 1.65 * sSin;
        } else if (wt === 'Daga') {
          // Snappy quick assassin flick
          tx += side * Math.sin(p * Math.PI * 2) * 10;
          rot = -0.6 + p * 2.8;
        } else if (wt === 'Espadas Dobles' || wt === 'Katar') {
          rot = Math.sin(p * Math.PI * 2) * 2.1;
          tx += side * sSin * 9;
        } else if (wt === 'Maza' || wt === 'Martillo') {
          // Ground-crushing slam
          rot = -1.15 + p * 3.15;
          ty += sSin * -13 + p * 14;
        } else if (wt === 'Guantes') {
          tx += side * Math.sin(p * Math.PI * 2) * 16;
          ty -= sSin * 5;
        } else if (wt === 'Arco') {
          // Bow raise & string release snap
          tx += side * (4 - sSin * 6);
          rot = -0.32 * sSin;
        } else if (wt === 'Ballesta') {
          // Crisp recoil kickback
          tx -= side * sSin * 7;
          ty -= sSin * 2;
          rot = -0.18 * sSin;
        } else if (wt === 'Grimorio' || wt === 'Esfera') {
          // Channel lift with slight pulse
          ty -= sSin * 12;
          tx += side * sSin * 5;
          rot = Math.sin(p * Math.PI * 2) * 0.28;
        } else if (wt === 'Bastón' || wt === 'Vara' || wt === 'Varita') {
          // Arcane cast sweep forward
          ty -= sSin * 10;
          tx += side * sSin * 7;
          rot = 0.65 * sSin;
        } else {
          // Espada knightly slash
          rot = -0.95 + p * 2.75;
          tx += side * sSin * 6;
        }
      }

      g.translate(tx, ty);
      g.scale(side, 1);
      g.rotate(rot);
      drawWeapon(g, w, 0, 0, 1.0, P.cls, now, !this.cfg.q);
      g.restore();
    };

    const drawOffHand = () => {
      if (!w || !dual) return;
      g.save();
      let tx = x - side * 18;
      let ty = y - 19 - bob;
      let rot = 0;
      if (swinging) {
        const sSin = Math.sin(p * Math.PI);
        if (spec.kind === 'fist') {
          tx -= side * Math.sin(p * Math.PI * 2 + Math.PI) * 15;
        } else {
          rot = -Math.sin(p * Math.PI * 2) * 2.0;
          tx -= side * sSin * 7;
        }
      }
      g.translate(tx, ty);
      g.scale(-side, 1);
      g.rotate(rot);
      drawWeapon(g, w, 0, 0, 0.94, P.cls, now, !this.cfg.q);
      g.restore();
    };

    if (back) {
      drawMainHand();
      drawOffHand();
    }
    g.drawImage(o.img, x - 28, y - 64 - bob, 56, 69);
    if (!back) {
      drawOffHand();
      drawMainHand();
    }
    // Rising sparks for mythic gear or +7..+10 upgraded equipment
    let bestUp = 0;
    let bestUpR = 0;
    Object.values(P.eq).forEach((i) => {
      if (i && i.up > bestUp) {
        bestUp = i.up;
        bestUpR = i.r;
      }
    });
    const upGlow = getUpgradeGlowMeta(bestUp, bestUpR);
    if (upGlow.glows) {
      const nSparks = this.cfg.q ? upGlow.sparks + 2 : Math.max(2, upGlow.sparks);
      for (let q = 0; q < nSparks; q++) {
        const t = (now / 850 + q / nSparks) % 1;
        const px = x + Math.sin(now / 360 + q * 2.1) * (16 + t * 8);
        const py = y - 4 - t * 62;
        g.globalAlpha = (1 - t) * (0.55 + upGlow.intensity * 0.45);
        g.fillStyle = q % 2 === 0 ? '#fff' : upGlow.color;
        g.fillRect(px - 1.5, py - 1.5, 3, 3);
      }
      g.globalAlpha = 1;
    } else if (top === 4) {
      for (let q = 0; q < (this.cfg.q ? 6 : 3); q++) {
        const t = (now / 900 + q / 6) % 1;
        g.fillStyle = t < 0.5 ? '#f44336' : '#ffd43b';
        g.fillRect(x + Math.sin(q * 2.6) * 22, y - t * 60, 3, 3);
      }
    }
  }

  private drawMob(o: Mob, x: number, y: number, s: number) {
    const g = this.g;
    const t = Date.now() / 1000 + o.hx;
    const dx = o.x - (o.lx ?? o.x);
    const dy = o.y - (o.ly ?? o.y);
    const mv = Math.hypot(dx, dy) > 0.004;
    if (mv && Math.abs(dx - dy) > 0.002) o.fc = dx > dy ? 1 : -1;
    o.lx = o.x;
    o.ly = o.y;

    const slime = o.art === SLM;
    const hum = o.art === HUM;
    const airHop = o.air && o.air > 0 ? Math.sin((o.air / 0.42) * Math.PI) * 20 : 0;
    const hop = (mv ? Math.abs(Math.sin(t * (slime ? 6 : 11))) * (slime ? 14 : 4) : 0) + airHop;
    const sq = slime ? Math.sin(t * (mv ? 12 : 3)) * 0.14 : Math.sin(t * 3) * 0.03;
    const lunge = o.cd > 1.05 ? (o.cd - 1.05) * 40 : 0;
    const img = mobSprite(o.name, o.art, o.p, (t * (slime ? 4 : 6)) & 1);
    const f = o.fc || 1;
    // Scale high-density 32-bit mob sprites cleanly to their balanced world size
    const mobScale = img.width >= 68 ? s * 0.72 : img.width >= 56 ? s * 0.78 : s * 0.85;

    this.shadow(x, y + 3, 8 * s);
    if (o.root && o.root > 0) this.ell(x, y, 0.72, '#69db7c', '#69db7c22');
    else if (o.slow && o.slow > 0) this.ell(x, y, 0.68, '#74c0fc', '#74c0fc22');

    g.save();
    g.translate(x + f * lunge, y - hop);
    if (mv && !slime) g.rotate(Math.sin(t * 11) * 0.07);
    g.scale(f * (1 + sq), 1 - sq);
    // Avoid expensive canvas g.filter on low-end devices and never reset filter unconditionally
    const flashing = Boolean(o.flash && o.flash > 0);
    if (flashing && this.cfg.q) {
      g.filter = 'brightness(2.2)';
      this.ent(img, 0, 0, mobScale);
      g.filter = 'none';
    } else {
      this.ent(img, 0, 0, mobScale);
      if (flashing) {
        g.globalAlpha = 0.45;
        this.circ(0, -10 * s, 9 * s, '#fff');
        g.globalAlpha = 1;
      }
    }
    g.restore();

    if (o.stun && o.stun > 0) {
      for (let q = 0; q < 3; q++) {
        this.circ(x + Math.cos(t * 6 + q * 2) * 14, y - 18 * s + Math.sin(t * 6 + q * 2) * 4, 3, '#ffe066');
      }
    }
    if (o.silence && o.silence > 0) {
      g.strokeStyle = '#66d9e8';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(x, y - 20 * s, 6, 0, Math.PI * 2);
      g.moveTo(x - 4, y - 20 * s - 4);
      g.lineTo(x + 4, y - 20 * s + 4);
      g.stroke();
    }
    if (o.burn && o.burn > 0) {
      this.circ(x + Math.sin(t * 14) * 8, y - 14 * s - ((t * 25) % 14), 3, '#ff6b1a');
    }
  }

  private drawAnim(f: FxItem, x: number, y: number) {
    const g = this.g;
    const dur = f.dur || 0.3;
    const p = Math.max(0, Math.min(1, 1 - f.l / dur));
    const [ax, ay] = scr(f.a ?? f.x, f.b ?? f.y);
    const P = this.P!;
    const col =
      f.c ||
      ({ Guerrero: '#ff6b6b', Pícaro: '#69db7c', Mago: '#74c0fc', Sacerdote: '#ffe066' } as Record<string, string>)[P.cls] ||
      CLS[P.cls][0];
    const line = (c: string, w: number, pts: [number, number][]) => {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.beginPath();
      pts.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b)));
      g.stroke();
    };
    const arc = (cx: number, cy: number, rad: number, a: number, b: number, c: string, w: number) => {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.beginPath();
      g.arc(cx, cy, rad, a, b);
      g.stroke();
    };

    const wCol = getWeaponGlowColor(P.eq.w, P.cls);
    g.save();
    g.globalAlpha = 1 - p * p;
    const k = f.k;
    if (!this.cfg.q && k && !'pmhx'.includes(k) && !k.startsWith('w_')) {
      this.ell(x, y, 0.5 + p * 2.5, col);
      g.restore();
      return;
    }
    if (k === 'w_mandoble') {
      const ang = Math.atan2(y - ay, x - ax);
      arc(x, y - 18, 38 + p * 12, ang - 1.65 + p * 0.3, ang + 1.65 - p * 0.15, wCol, 9 * (1 - p * 0.35));
      arc(x, y - 18, 33 + p * 10, ang - 1.45 + p * 0.4, ang + 1.45 - p * 0.2, '#fff', 3.5);
    } else if (k === 'w_hacha') {
      const ang = Math.atan2(y - ay, x - ax);
      arc(x, y - 18, 30 + p * 10, ang - 1.45, ang + 1.45, wCol, 10 * (1 - p * 0.4));
      arc(x, y - 18, 22 + p * 6, ang - 1.2, ang + 1.2, '#fff', 3);
    } else if (k === 'w_guadana') {
      const ang = Math.atan2(y - ay, x - ax);
      arc(x, y - 14, 42 + p * 14, ang - 1.85 + p * 0.35, ang + 1.85 - p * 0.2, wCol, 7 * (1 - p * 0.4));
      arc(x, y - 14, 37 + p * 12, ang - 1.6 + p * 0.4, ang + 1.6 - p * 0.25, '#e9ecef', 2.8);
      this.ell(x, y, 0.55 + p * 1.65, wCol);
    } else if (k === 'w_slash') {
      const ang = Math.atan2(y - ay, x - ax);
      arc(x, y - 18, 26 + p * 8, ang - 1.3 + p * 0.4, ang + 1.3 - p * 0.2, wCol, 6 * (1 - p * 0.4));
      arc(x, y - 18, 22 + p * 6, ang - 1.1 + p * 0.5, ang + 1.1 - p * 0.3, '#fff', 2.5);
    } else if (k === 'w_dual') {
      const s1 = 24 * Math.min(1, p * 2.2);
      line(wCol, 4.5, [
        [x - s1, y - 20 - s1 * 0.65],
        [x + s1, y - 20 + s1 * 0.65],
      ]);
      line('#fff', 2.2, [
        [x + s1, y - 20 - s1 * 0.65],
        [x - s1, y - 20 + s1 * 0.65],
      ]);
    } else if (k === 'w_thrust') {
      const ang = Math.atan2(y - ay, x - ax);
      const ex = ax + (x - ax) * Math.min(1, p * 1.45);
      const ey = ay + (y - ay) * Math.min(1, p * 1.45) - 18;
      line(wCol, 6.5 * (1 - p * 0.5), [
        [ax, ay - 18],
        [ex, ey],
      ]);
      line('#fff', 2.8, [
        [ax + Math.cos(ang) * 14, ay - 18 + Math.sin(ang) * 14],
        [ex + Math.cos(ang) * 12, ey + Math.sin(ang) * 12],
      ]);
    } else if (k === 'w_blunt') {
      this.ell(x, y, 0.35 + p * 1.5, wCol);
      this.ell(x, y, 0.18 + p * 1.0, '#fff');
      arc(x, y - 12, 14 + p * 16, Math.PI, Math.PI * 2, wCol, 3 * (1 - p));
    } else if (k === 'w_bow' || k === 'w_bolt') {
      // Crisp muzzle flash near hero (projectile itself travels in this.projectiles)
      const ang = Math.atan2(y - ay, x - ax);
      const mx = ax + Math.cos(ang) * 20;
      const my = ay - 22 + Math.sin(ang) * 10;
      arc(mx, my, 6 + p * 10, ang - 0.9, ang + 0.9, k === 'w_bolt' ? '#ffd43b' : wCol, 2.5 * (1 - p));
    } else if (k === 'w_magic') {
      // Crisp casting sigil burst near hero (projectile travels in this.projectiles)
      this.ell(ax, ay - 18, 0.28 + p * 0.48, wCol);
      arc(ax, ay - 22, 8 + p * 10, 0, Math.PI * 2, '#fff', 2 * (1 - p));
    } else if (k === 'w_fist') {
      this.ell(x, y - 16, 0.35 + p * 0.95, wCol);
      arc(x, y - 18, 12 + p * 14, 0, Math.PI * 2, '#fff', 2.5 * (1 - p));
    } else if (k === 'p') {
      for (let q = 0; q < 4; q++) {
        const u = Math.max(0, p - q * 0.1);
        this.circ(ax + (x - ax) * u, ay + (y - ay) * u - 22, 6 - q, q ? col : '#fff');
      }
    } else if (k === 'm') {
      arc(x, y - 20, 20, -1 + p * 3, 1 + p * 3, '#fff', 4);
    } else if (k === 'h') {
      for (let q = 0; q < 3; q++) arc(x, y - 20, 18 + q * 7, p * 6 + q, p * 6 + q + 2.2, q ? col : '#fff', 5 - q);
    } else if (k === 'x') {
      const n = 38 * Math.min(1, p * 3);
      line('#c92a2a', 9, [
        [x - n, y - 20 - n],
        [x + n, y - 20 + n],
      ]);
      line('#ff8787', 9, [
        [x + n, y - 20 - n],
        [x - n, y - 20 + n],
      ]);
    } else if (k === 't') {
      if (p < 0.5) {
        const u = p * 2;
        const mx = x - 90 * (1 - u);
        const my = y - 200 * (1 - u);
        line(col, 8, [
          [mx - 30, my - 60],
          [mx, my],
        ]);
        this.circ(mx, my, 13, '#fff');
      } else {
        for (let q = 0; q < 12; q++) {
          const n = (p - 0.5) * 2;
          this.circ(
            x + Math.cos(q * 0.52) * n * 70,
            y + Math.sin(q * 0.52) * n * 35 - Math.sin(n * 3) * 20,
            7 * (1 - n) + 2,
            q % 2 ? col : '#fff'
          );
        }
      }
    } else if (k === 'a') {
      for (let q = 0; q < 3; q++) {
        const u = Math.max(0, p - q * 0.15);
        this.ell(x, y, u * 3.2, col);
      }
      for (let q = 0; q < 6; q++) {
        const a = q + p * 9;
        arc(x + Math.cos(a) * p * 90, y + Math.sin(a) * p * 45 - 14, 12, a, a + 2.5, '#fff', 4);
      }
    } else if (k === 's') {
      for (let q = 0; q < 7; q++) {
        const a = q * 0.9;
        const mx = x + Math.cos(a) * 75;
        const my = y + Math.sin(a) * 38;
        line(q % 2 ? '#fff' : '#ffe066', 3, [
          [mx - 8, my - 90],
          [mx + 7, my - 60],
          [mx - 6, my - 35],
          [mx, my],
        ]);
      }
    } else if (k === 'd') {
      for (let q = 0; q < 5; q++) {
        line(col, 10 - q * 2, [
          [ax, ay - 8 - q * 7],
          [x, y - 8 - q * 7],
        ]);
      }
      this.ell(x, y, p * 2, '#fff');
    } else if (k === 'b') {
      g.globalAlpha = (1 - p) * 0.5;
      g.fillStyle = col;
      g.fillRect(x - 20, y - 120 * Math.min(1, p * 2), 40, 120 * Math.min(1, p * 2));
      g.globalAlpha = 1 - p;
      for (let q = 0; q < 3; q++) this.ell(x, y - (((p * 2 + q / 3) % 1) * 70), 0.7, '#fff');
    } else if (k === 'c') {
      for (let q = 0; q < 8; q++) {
        const mx = x + Math.sin(q * 2.4) * 26;
        const my = y - (((p + q / 8) % 1) * 70);
        g.fillStyle = '#69db7c';
        g.fillRect(mx - 2, my - 7, 5, 15);
        g.fillRect(mx - 7, my - 2, 15, 5);
      }
    }
    g.restore();
  }

  private drawAtmos() {
    if (!this.cfg.q) return;
    const g = this.g;
    const w = this.cv.width;
    const h = this.cv.height;
    const key = [w, h, this.map].join();
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (!this.AT || this.AT.key !== key) {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const x = c.getContext('2d')!;
      const sky = ['#ffe9a8', '#d8f3a0', '#ff9a5c', '#b69cff'][this.map];
      let a = x.createLinearGradient(0, 0, 0, h);
      a.addColorStop(0, sky + '66');
      a.addColorStop(0.35, sky + '00');
      x.fillStyle = a;
      x.fillRect(0, 0, w, h);
      a = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.hypot(w, h) / 2);
      a.addColorStop(0, '#0000');
      a.addColorStop(1, '#0b101b99');
      x.fillStyle = a;
      x.fillRect(0, 0, w, h);
      this.AT = { c, key };
    }
    g.drawImage(this.AT.c, 0, 0);
    const t = Date.now() / 4000;
    g.fillStyle = this.map === 2 ? '#ffb347cc' : '#fff7b0cc';
    for (let q = 0; q < 16; q++) {
      const a = (((q * 0.37 + Math.sin(t + q) * 0.05) % 1) + 1) % 1;
      const b = (((q * 0.61 - t * (0.2 + (q % 3) * 0.1)) % 1) + 1) % 1;
      g.fillRect(a * w, b * h, 3, 3);
    }
  }

  private render() {
    const g = (this.g = this.ctx);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#0e131b';
    g.fillRect(0, 0, this.cv.width, this.cv.height);

    const frameNow = Date.now();
    // Camera target: live slow pan over town on lobby, otherwise player (zero screen shake)
    let camPt: { x: number; y: number };
    if (this.screen === 'playing' && this.P) {
      camPt = { x: this.P.x, y: this.P.y };
    } else {
      const t = frameNow / 6000;
      const base = pt(560, 360);
      camPt = { x: base.x + Math.sin(t) * 2.2, y: base.y + Math.cos(t * 0.8) * 1.8 };
    }

    const [cx, cy] = scr(camPt.x, camPt.y);
    const M = this.cfg.q ? 160 : 96;
    const S = this.Z * this.cfg.res;

    if (!this.GC || this.GC.map !== this.map || Math.abs(cx - this.GC.x) > M || Math.abs(cy - this.GC.y) > M) {
      const c = this.GC ? this.GC.c : document.createElement('canvas');
      c.width = ((this.W + 2 * M * this.Z) * this.cfg.res) | 0;
      c.height = ((this.H + 2 * M * this.Z) * this.cfg.res) | 0;
      const gc = c.getContext('2d')!;
      this.g = gc;
      gc.fillStyle = '#0e131b';
      gc.fillRect(0, 0, c.width, c.height);
      gc.setTransform(S, 0, 0, S, c.width / 2 - cx * S, c.height / 2 - cy * S);
      this.LQ = [];
      const veg = this.drawGround(camPt, cx, cy, M);
      this.GC = { c, x: cx, y: cy, map: this.map, veg, lq: this.LQ };
      this.g = this.ctx;
    }

    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(
      this.GC.c,
      ((this.cv.width - this.GC.c.width) / 2 + (this.GC.x - cx) * S) | 0,
      ((this.cv.height - this.GC.c.height) / 2 + (this.GC.y - cy) * S) | 0
    );

    g.setTransform(S, 0, 0, S, (this.cv.width / 2 - cx * S) | 0, (this.cv.height / 2 - cy * S) | 0);
    g.imageSmoothingEnabled = false;

    // Animated water / lava / grass glints
    const now = frameNow / 400;
    this.GC.lq.forEach(([t, x, y, k], n) => {
      if (!this.cfg.q && n % 6) return;
      const w = Math.sin(now + k);
      if (t === 2 || t === 11) {
        g.fillStyle = t === 11 ? '#c3fae8aa' : '#e7f5ff99';
        g.fillRect(x - 9 + w * 6, y + 10 + (k % 5), 12, 2);
      } else if (t === 10) {
        g.fillStyle = '#ffffffcc';
        g.fillRect(x - 6 + w * 3, y + 11 + (k % 4), 8, 2);
      } else if (t === 0) {
        g.fillStyle = '#9ad66f';
        g.fillRect(x + w * 2, y + 6, 2, 6);
        g.fillRect(x + 6 + w * 3, y + 8, 2, 5);
      } else {
        g.fillStyle = t === 7 ? '#ffd43b' : '#d8ff5c';
        const z = 2 + (w + 1) * 2;
        g.fillRect(x - z / 2 + (k % 11) - 5, y + 12 - z / 2 - (w + 1) * 3, z, z);
      }
    });

    const veg = this.GC.veg.filter((o) => {
      const [a, b] = scr(o.x, o.y);
      return Math.abs(a - cx) < this.W / this.Z / 2 + 60 && Math.abs(b - cy) < this.H / this.Z / 2 + 90;
    });

    g.textAlign = 'center';
    g.font = 'bold 10px "JetBrains Mono", monospace';

    // Blizzard/WoW-inspired raid telegraphs: crisp geometric danger rings, high contrast, zero clutter
    this.zones.forEach((z) => {
      const [zx, zy] = scr(z.x, z.y);
      const frac = 1 - Math.max(0, z.t / z.maxT);
      const rimCol = frac > 0.78 ? '#fff3bf' : '#ff4d4d';
      this.ell(zx, zy, z.r, rimCol, `rgba(214,34,34,${0.14 + frac * 0.24})`);
      this.ell(zx, zy, z.r * frac, '#ffd43b');
      // Crisp center warning cross
      g.fillStyle = frac > 0.75 ? '#fff' : '#ff8787';
      g.fillRect(zx - 6, zy - 1, 12, 2);
      g.fillRect(zx - 1, zy - 6, 2, 12);
    });

    if (this.target && !this.target.dead && this.screen === 'playing') {
      const [tx, ty] = scr(this.target.x, this.target.y);
      this.ell(tx, ty, 0.65 + Math.sin(Date.now() / 160) * 0.05, '#ff4d4d', 'rgba(255,60,60,0.12)');
    }

    type DrawEntry = { x: number; y: number; kind: 'deco' | 'npc' | 'mob' | 'hero'; data: unknown };
    const entries: DrawEntry[] = [
      ...veg.map((o) => ({ x: o.x, y: o.y, kind: 'deco' as const, data: o })),
      ...NPCS[this.map].map((o) => ({ x: o.x, y: o.y, kind: 'npc' as const, data: o })),
    ];
    if (this.screen === 'playing' && this.P) {
      const visX = this.W / this.Z / 2 + 80;
      const visY = this.H / this.Z / 2 + 110;
      this.mobs.forEach((e) => {
        if (!e.dead) {
          const [mx, my] = scr(e.x, e.y);
          if (Math.abs(mx - cx) <= visX && Math.abs(my - cy) <= visY) {
            entries.push({ x: e.x, y: e.y, kind: 'mob', data: e });
          }
        }
      });
      entries.push({ x: this.P.x, y: this.P.y, kind: 'hero', data: this.P });
    }
    entries.sort((a, b) => a.x + a.y - (b.x + b.y));

    entries.forEach((entry) => {
      const [x, y] = scr(entry.x, entry.y);
      if (entry.kind === 'deco') {
        const o = entry.data as DecoObj;
        this.drawPlant(x, y - 12, o.k, o);
      } else if (entry.kind === 'hero') {
        const P = entry.data as Player;
        let up = 0;
        let upR = 0;
        Object.values(P.eq).forEach((i) => {
          if (i && i.up > up) {
            up = i.up;
            upR = i.r;
          }
        });
        const ug = getUpgradeGlowMeta(up, upR);
        if (ug.glows) {
          const pulse = Math.sin(Date.now() / 140) * 0.09;
          this.ell(x, y, 0.62 + pulse, ug.color, `${ug.color}${up >= 9 ? '44' : '2c'}`);
          this.ell(x, y, 0.44 - pulse * 0.5, '#fff8');
        } else if (up > 3) {
          this.ell(x, y, 0.5 + Math.sin(Date.now() / 150) * 0.08, '#3bc9db', `rgba(59,201,219,${up / 30})`);
        }
        this.drawHero(P, x, y);
        this.text(P.name, x, y - 62, up >= 9 ? '#fff3bf' : '#ffeaa7');
      } else if (entry.kind === 'mob') {
        const o = entry.data as Mob;
        const big = o.art === DRG;
        const s = big ? 8 : o.boss ? 3.5 : o.elite ? 2.8 : 2;
        if (o.boss) {
          // WoW-style clean grounded boss threat ring (clear silhouette, zero heavy particle blur)
          const warn = o.ag && o.aoe < 1.0 && !(o.silence && o.silence > 0);
          const br = big ? 1.45 : 1.05;
          const bCol = warn ? '#ff4d4d' : '#f2cf78';
          this.ell(x, y, br, bCol, warn ? 'rgba(255,60,60,0.16)' : 'rgba(242,207,120,0.08)');
          g.fillStyle = bCol;
          g.fillRect(x - br * 28, y - 1, 6, 2);
          g.fillRect(x + br * 28 - 6, y - 1, 6, 2);
        } else if (o.elite) {
          this.ell(x, y, 0.8, '#ffd43b', '#ffd43b22');
        }
        this.drawMob(o, x, y, s);
        const w = o.boss ? 60 : 30;
        const h = big ? 104 : o.boss ? 78 : 48;
        g.fillStyle = '#000c';
        g.fillRect(x - w / 2 - 1, y - h - 1, w + 2, 7);
        g.fillStyle = o.boss ? '#f39c12' : o.elite ? '#ffd43b' : '#e74c3c';
        g.fillRect(x - w / 2, y - h, w * Math.max(0, o.hp / o.max), 5);
        // MOBA 3-stack mark pips under mob HP bar
        if (o.marks && o.marks > 0) {
          for (let mk = 0; mk < 3; mk++) {
            const mx = x - 8 + mk * 8;
            const my = y - h + 9;
            g.fillStyle = mk < o.marks ? '#ffe066' : '#000a';
            g.fillRect(mx - 2.5, my - 2.5, 5, 5);
          }
        }
        this.text((o.elite ? '★ ' : '') + o.name + ' ' + o.lv, x, y - h - 4, o.elite ? '#ffd43b' : o.boss ? '#ffbe76' : '#fff');
      } else {
        const o = entry.data as NPC;
        const rect = (c: string, a: number, b: number, w: number, h: number) => {
          g.fillStyle = '#090b10';
          g.fillRect(x + a - 2, y + b - 2, w + 4, h + 4);
          g.fillStyle = c;
          g.fillRect(x + a, y + b, w, h);
        };
        if (o.k === 'chest') {
          this.shadow(x, y + 4, 18);
          rect('#7a4b26', -15, -20, 30, 20);
          rect('#9c6336', -15, -23, 30, 6);
          rect('#d4ab4e', -15, -16, 30, 2);
          rect('#ffd43b', -4, -16, 8, 8);
          if (Math.sin(frameNow / 400) > 0.4) {
            g.fillStyle = '#fff';
            g.fillRect(x - 10, y - 21, 4, 2);
          }
        } else if (o.k === 'anvil') {
          this.drawAnvil(x, y, frameNow);
        } else if (o.k === 'gate' || o.k === 'rift') {
          this.drawGate(x, y);
        } else if (o.k === 'portal') {
          this.drawPortal3D(x, y, frameNow);
        } else {
          this.drawAnimatedNpc(o, x, y, frameNow);
        }
        if (this.screen === 'playing') {
          const ly =
            o.k === 'gate' || o.k === 'rift'
              ? 162
              : o.k === 'mkt'
                ? 82
                : o.k === 'portal'
                  ? 72
                  : o.k === 'anvil'
                    ? 56
                    : o.k === 'chest'
                      ? 34
                      : 74;
          const labelCol =
            o.k === 'mkt'
              ? '#ffe066'
              : o.k === 'anvil'
                ? '#ffc078'
                : o.k === 'portal' || o.k === 'gate' || o.k === 'rift'
                  ? '#99e9f2'
                  : '#81ecec';
          this.text(o.n, x, y - ly, labelCol);
        }
      }
    });

    // Drops
    this.drops.forEach((d) => {
      const [x, y] = scr(d.x, d.y);
      const b = Math.sin(Date.now() / 120 + d.x) * 3;
      this.shadow(x, y + 12, 7);
      this.circ(x, y + 4 + b, 7, '#000');
      this.circ(x, y + 4 + b, 5, d.c);
    });

    // Pooled particles
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      const [px, py] = scr(p.x, p.y);
      g.globalAlpha = Math.max(0, p.life / p.maxLife);
      g.fillStyle = p.color;
      g.fillRect(px - p.size / 2, py - p.z - p.size / 2, p.size, p.size);
    }
    g.globalAlpha = 1;

    // Quest waypoint arrow
    if (this.screen === 'playing' && this.P) {
      const to = this.goal();
      if (to) {
        const via = this.way(to);
        const [ax, ay] = scr(via.x, via.y);
        const [px, py] = scr(this.P.x, this.P.y);
        const an = Math.atan2(ay - py, ax - px);
        const d = dist(this.P, to);
        if (d > 2) {
          g.save();
          g.translate(px + Math.cos(an) * 48, py - 16 + Math.sin(an) * 48);
          g.rotate(an);
          g.fillStyle = '#ffd43b';
          g.strokeStyle = '#000';
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(14, 0);
          g.lineTo(-6, -9);
          g.lineTo(-1, 0);
          g.lineTo(-6, 9);
          g.closePath();
          g.stroke();
          g.fill();
          g.restore();
          this.text(Math.round(d) + ' m', px + Math.cos(an) * 66, py - 16 + Math.sin(an) * 66, '#ffd43b');
        }
      }
    }

    // Active traveling ranged projectiles
    if (this.projectiles.length) {
      this.projectiles.forEach((proj) => {
        const [px, py] = scr(proj.x, proj.y);
        const [tx, ty] = scr(proj.target.x, proj.target.y);
        const ang = Math.atan2(ty - py, tx - px);
        const drawY = py - 22;
        g.save();
        if (proj.kind === 'Arco' || proj.kind === 'Ballesta') {
          const isBolt = proj.kind === 'Ballesta';
          const len = isBolt ? 16 : 22;
          g.translate(px, drawY);
          g.rotate(ang);
          g.strokeStyle = isBolt ? '#d4ab4e' : '#f4efe6';
          g.lineWidth = isBolt ? 3.2 : 2.2;
          g.beginPath();
          g.moveTo(-len, 0);
          g.lineTo(5, 0);
          g.stroke();
          // Fletching
          if (!isBolt) {
            g.strokeStyle = proj.rColor;
            g.lineWidth = 1.6;
            g.beginPath();
            g.moveTo(-len, 0);
            g.lineTo(-len - 4, -3.5);
            g.moveTo(-len, 0);
            g.lineTo(-len - 4, 3.5);
            g.stroke();
          }
          // Glowing arrowhead / steel bolt tip
          g.fillStyle = proj.color;
          g.beginPath();
          g.moveTo(9, 0);
          g.lineTo(2, -3.5);
          g.lineTo(2, 3.5);
          g.closePath();
          g.fill();
        } else if (proj.kind === 'Grimorio') {
          g.translate(px, drawY);
          g.rotate(frameNow / 110);
          g.fillStyle = proj.color + '55';
          g.fillRect(-8, -8, 16, 16);
          g.strokeStyle = '#fff';
          g.lineWidth = 1.8;
          g.strokeRect(-5, -5, 10, 10);
        } else if (proj.kind === 'Esfera' || proj.kind === 'Vara') {
          const halo = proj.kind === 'Vara' ? '#ffe066' : proj.color;
          g.globalAlpha = 0.45;
          this.circ(px, drawY, 9.5, halo);
          g.globalAlpha = 1;
          this.circ(px, drawY, 5, '#fff');
          g.strokeStyle = proj.rColor;
          g.lineWidth = 1.6;
          g.beginPath();
          g.arc(px, drawY, 7.5, frameNow / 120, frameNow / 120 + 4.2);
          g.stroke();
        } else {
          // Bastón & Varita glowing trailing spellbolt
          for (let q = 3; q >= 0; q--) {
            const ox = -Math.cos(ang) * q * 6;
            const oy = -Math.sin(ang) * q * 3;
            g.globalAlpha = 1 - q * 0.22;
            this.circ(px + ox, drawY + oy, proj.kind === 'Varita' ? 5.2 - q * 0.9 : 6.4 - q * 1.1, q ? proj.color : '#fff');
          }
          g.globalAlpha = 1;
        }
        g.restore();
      });
    }

    // Combat FX & floating numbers
    this.fx.forEach((f) => {
      const [x, y] = scr(f.x, f.y);
      if (f.k) this.drawAnim(f, x, y);
      else if (f.r) this.ell(x, y, f.r, f.c || '#f00');
      else if (f.t) {
        g.font = f.t.endsWith('!') ? 'bold 13px "JetBrains Mono", monospace' : 'bold 11px "JetBrains Mono", monospace';
        this.text(f.t, x, y - 50 - (1.2 - f.l) * 26, f.c || '#fff');
      }
    });

    this.drawAtmos();
  }

  private drawMini() {
    if (!this.miniCv || !this.P) return;
    const m = this.miniCv.getContext('2d');
    if (!m) return;
    const n = this.SZ();
    const dot = (o: { x: number; y: number }, c: string, w: number) => {
      m.fillStyle = c;
      m.fillRect(50 + ((o.x - o.y) * 49) / n - w / 2, ((o.x + o.y) * 49) / n - w / 2, w, w);
    };
    m.clearRect(0, 0, 100, 116);
    m.fillStyle = this.map === 3 ? '#524b43' : '#3a6e2d';
    m.beginPath();
    m.moveTo(50, 1);
    m.lineTo(98, 49);
    m.lineTo(50, 97);
    m.lineTo(2, 49);
    m.closePath();
    m.fill();
    m.strokeStyle = 'rgba(212,171,78,0.55)';
    m.lineWidth = 1.5;
    m.stroke();

    if (this.map > 1) {
      const arr = this.map === 2 ? T3 : T4;
      for (let i = 0; i < n; i += 2) {
        for (let j = 0; j < n; j += 2) {
          const tt = arr[i * n + j];
          dot({ x: i, y: j }, COL[tt], 2);
        }
      }
      // Highlight bridges sharply on minimap
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          if (arr[i * n + j] === 9) {
            const mx = (i - j) * 15 + 672;
            const my = (i + j + 1 - 100) * 7.5 + 378;
            const bc = this.map === 2 && mx > 730 && my < 360 ? '#eef8ff' : this.map === 2 && my > 400 && mx < 560 ? '#ff922b' : '#e0b880';
            dot({ x: i, y: j }, bc, 2.5);
          }
        }
      }
    }
    if (this.map === 1) {
      for (let i = 0; i < n; i += 2) {
        for (let j = 0; j < n; j += 2) {
          if (ROAD[i * 98 + j] || BLOCK[i * 98 + j]) {
            dot({ x: i, y: j }, ROAD[i * 98 + j] ? '#c09a63' : '#245c2c', 2);
          }
        }
      }
    }
    // Show faint boss spawn markers from blueprints + only active streamed mobs on minimap
    this.mobSpawns.forEach((sp) => {
      if (sp.boss && !sp.mob) dot(sp, 'rgba(255,146,43,0.45)', 3);
    });
    this.mobs.forEach((e) => {
      if (!e.dead) dot(e, e.boss ? '#ff922b' : e.elite ? '#ffd43b' : '#ff5252', e.boss ? 4 : 2);
    });
    NPCS[this.map].forEach((o) => dot(o, '#74c0fc', 4));
    dot(this.P, '#ffffff', 5);

    m.font = 'bold 9.5px "JetBrains Mono", monospace';
    m.fillStyle = '#f4efe6';
    m.textAlign = 'center';
    m.fillText(MAP_NAMES[this.map], 50, 111);
  }

  private emitHud() {
    const P = this.P;
    if (!P) {
      this.onSnapshot({
        screen: this.screen,
        map: this.map,
        mapName: MAP_NAMES[this.map],
        fps: this.fps,
        muted: sound.isMuted(),
        hp: 0,
        maxHp: 1,
        mp: 0,
        maxMp: 1,
        xp: 0,
        xpNeed: 1,
        gold: 0,
        stone: 0,
        lv: 1,
        gearScore: 0,
        autoSave: this.cfg.autoSave !== false,
        autoHunt: false,
        name: '',
        race: 'Humano',
        cls: 'Guerrero',
        freePoints: 0,
        spPoints: 0,
        tpPoints: 0,
        specReady: false,
        shield: 0,
        buffs: [],
        skills: [],
        hpPots: 0,
        mpPots: 0,
        nearNpc: null,
        foe: null,
        trackedQuest: null,
        readyQuests: 0,
        banner: null,
        rev: this.rev,
      });
      return;
    }

    const qs = getQuests();
    const ga = P.act.find((a) => a.id === P.track);
    const q = ga ? qs[ga.id] : null;
    const readyQuests = P.act.filter((a) => qs[a.id] && questProgress(P, a, qs[a.id]) >= qs[a.id].c).length;

    const buffs: { key: string; label: string; t: number }[] = [];
    if (P.buff > 0) buffs.push({ key: 'fury', label: 'Furia', t: Math.ceil(P.buff) });
    if (P.guard > 0) buffs.push({ key: 'guard', label: 'Hierro', t: Math.ceil(P.guard) });
    if (P.thorn > 0) buffs.push({ key: 'thorn', label: 'Espinas', t: Math.ceil(P.thorn) });
    if (P.haste > 0) buffs.push({ key: 'haste', label: 'Viento', t: Math.ceil(P.haste) });
    if (P.regen > 0) buffs.push({ key: 'regen', label: 'Brote', t: Math.ceil(P.regen) });
    if (P.shield > 0) buffs.push({ key: 'shield', label: `Escudo ${Math.round(P.shield)}`, t: 0 });
    if (P.xpBoost && P.xpBoost > 0) buffs.push({ key: 'xp', label: '×2 EXP', t: Math.ceil(P.xpBoost) });
    if (P.luckBoost && P.luckBoost > 0) buffs.push({ key: 'luck', label: 'Fortuna', t: Math.ceil(P.luckBoost) });

    const foeValid = this.foe && Date.now() - this.foe.t < 4500 && !this.foe.e.dead;
    const foeInfo = foeValid
      ? (() => {
          const e = this.foe!.e;
          const statuses: string[] = [];
          if (e.burn && e.burn > 0) statuses.push('Quemado');
          if (e.bleed && e.bleed > 0) statuses.push('Sangrado');
          if (e.stun && e.stun > 0) statuses.push('Aturdido');
          if (e.silence && e.silence > 0) statuses.push('Silenciado');
          if (e.vuln && e.vuln > 0) statuses.push('Expuesto');
          if (e.weak && e.weak > 0) statuses.push('Debilitado');
          if (e.slow && e.slow > 0) statuses.push('Lento');
          if (e.root && e.root > 0) statuses.push('Inmóvil');
          return {
            name: e.name,
            lv: e.lv,
            hp: Math.max(0, Math.round(e.hp)),
            max: Math.max(1, Math.round(e.max)),
            d: this.foe!.d,
            tot: this.foe!.tot,
            boss: Boolean(e.boss),
            elite: Boolean(e.elite),
            marks: e.marks || 0,
            statuses,
          };
        })()
      : null;

    this.near = NPCS[this.map].find((n) => dist(P, n) < 2.2) || null;
    const activeBanner = this.banner && Date.now() < this.banner.until ? { text: this.banner.text, color: this.banner.color } : null;

    this.onSnapshot({
      screen: this.screen,
      map: this.map,
      mapName: MAP_NAMES[this.map],
      fps: this.fps,
      muted: sound.isMuted(),
      hp: Math.max(0, Math.round(P.hp)),
      maxHp: mhp(P),
      mp: Math.max(0, Math.round(P.mp)),
      maxMp: mmp(P),
      xp: P.xp,
      xpNeed: xpNeed(P),
      gold: P.gold,
      stone: P.stone,
      lv: P.lv,
      name: P.name,
      race: P.race,
      cls: P.cls,
      freePoints: P.free,
      spPoints: P.sp,
      tpPoints: P.tp,
      specReady: P.lv >= 10 && !isSpecialized(P),
      shield: Math.round(P.shield),
      buffs,
      skills: playerSkills(P).map((s, i) => ({
        id: s.id,
        name: s.n,
        mp: s.mp,
        cd: P.cds[i] || 0,
        maxCd: s.cd,
        on: s.on,
        canCast: s.on && (P.cds[i] || 0) <= 0 && P.mp >= s.mp,
        t: s.t,
        icon: s.icon,
        accent: s.accent,
        bg: s.bg,
        dmgType: s.dmgType,
        tag: s.tag,
        shortDesc: s.shortDesc,
        desc: s.desc,
        rank: P.sk[s.id] || 1,
        dmg: sdmg(P, s),
      })),
      hpPots: P.pot[0].reduce((a, b) => a + b, 0),
      mpPots: P.pot[1].reduce((a, b) => a + b, 0),
      nearNpc: this.near,
      foe: foeInfo,
      trackedQuest:
        ga && q
          ? {
              title: q.title,
              prog: questProgress(P, ga, q),
              count: q.c,
              done: questProgress(P, ga, q) >= q.c,
            }
          : null,
      readyQuests,
      gearScore: calcGearScore(P),
      autoSave: this.cfg.autoSave !== false,
      autoHunt: this.autoHunt && this.map > 0,
      banner: activeBanner,
      rev: this.rev,
    });
  }

  private loop = (t: number) => {
    this.rafId = requestAnimationFrame(this.loop);
    if (t - this.lastT < 1000 / this.cfg.fps - 4) return;
    const rawDt = (t - this.lastT) / 1000;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));
    this.lastT = t;

    this.frames++;
    if ((this.fpsT += rawDt) >= 1) {
      this.fps = Math.round(this.frames / this.fpsT);
      this.frames = 0;
      this.fpsT = 0;
    }

    if (this.screen === 'playing' && !this.modalPaused) {
      this.update(dt);
    }
    this.render();

    if (this.screen === 'playing') {
      if ((this.miniT += rawDt) > 0.65) {
        this.miniT = 0;
        this.drawMini();
      }
      if ((this.hudT += rawDt) > 0.14) {
        this.hudT = 0;
        this.emitHud();
      }
      // Real-time periodic auto-save every 4 seconds when enabled
      if (this.cfg.autoSave !== false && (this.autoSaveT += rawDt) > 4) {
        this.autoSaveT = 0;
        this.save();
      }
    }
  };
}
