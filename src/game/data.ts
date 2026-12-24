import type {
  ActiveQuest,
  BaseClassName,
  CatalogItem,
  ClassName,
  EquipSlot,
  Item,
  MarketItemDef,
  NPC,
  Player,
  QuestDef,
  RaceName,
  SetBonusSummary,
  SetBonusTier,
  SkillDmgType,
  SkillIconKey,
  SkillInfo,
  SkillRoleTag,
  StatKey,
  SubClassName,
  WeaponSpec,
} from './types';

export const R = () => Math.random();
export const rnd = (n: number) => (Math.random() * n) | 0;
export const dist = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y);

export const RACES: Record<RaceName, [string, string]> = {
  Humano: ['#f1c27d', '+10% EXP'],
  Elfo: ['#ffe0bd', '+5% crítico'],
  Orco: ['#7fa650', '+8% daño'],
  'No-Muerto': ['#a9b7b0', '+10% HP'],
};

export const BASE_CLASSES: BaseClassName[] = ['Guerrero', 'Pícaro', 'Mago', 'Sacerdote'];

export const CLS: Record<ClassName, [string, string, 'str' | 'agi' | 'int']> = {
  Guerrero: ['#c0392b', '#7b241c', 'str'],
  Pícaro: ['#2d6a4f', '#1b4332', 'agi'],
  Mago: ['#3a56d4', '#22337f', 'int'],
  Sacerdote: ['#e8e4d0', '#b59f3b', 'int'],
  Paladín: ['#f1c40f', '#a67c00', 'str'],
  Berserker: ['#922b21', '#1c1c1c', 'str'],
  Lancero: ['#3c78d8', '#1c3d7a', 'str'],
  Asesino: ['#4a235a', '#17202a', 'agi'],
  Arquero: ['#52be80', '#7d5a2b', 'agi'],
  Corsario: ['#b86b27', '#2f2424', 'agi'],
  Nigromante: ['#1e8449', '#0b0b0b', 'int'],
  Elementalista: ['#e67e22', '#1f618d', 'int'],
  Cronomante: ['#2ec4b6', '#3c2e7c', 'int'],
  Monje: ['#d35400', '#f5cba7', 'agi'],
  Druida: ['#7d6608', '#196f3d', 'int'],
  Inquisidor: ['#e0a42b', '#4d1b1b', 'int'],
};

export const CLASS_ORDER: ClassName[] = Object.keys(CLS) as ClassName[];

export const SUB: Record<SubClassName, { base: BaseClassName; rg: number; ls: number; cdr?: number; gold?: number }> = {
  Paladín: { base: 'Guerrero', rg: 0, ls: 0 },
  Berserker: { base: 'Guerrero', rg: 0, ls: 0.08 },
  Lancero: { base: 'Guerrero', rg: 0, ls: 0 },
  Asesino: { base: 'Pícaro', rg: 0, ls: 0 },
  Arquero: { base: 'Pícaro', rg: 1, ls: 0 },
  Corsario: { base: 'Pícaro', rg: 0, ls: 0.05, gold: 0.2 },
  Nigromante: { base: 'Mago', rg: 1, ls: 0.06 },
  Elementalista: { base: 'Mago', rg: 1, ls: 0 },
  Cronomante: { base: 'Mago', rg: 1, ls: 0, cdr: 0.2 },
  Monje: { base: 'Sacerdote', rg: 0, ls: 0 },
  Druida: { base: 'Sacerdote', rg: 1, ls: 0 },
  Inquisidor: { base: 'Sacerdote', rg: 0, ls: 0.04 },
};

export const CLASS_META: Record<ClassName, { role: string; tag: string; isNew?: boolean }> = {
  Guerrero: { role: 'Versátil', tag: 'Maestría de Vanguardia (+12% ATQ, DEF y HP al ascender)' },
  Pícaro: { role: 'Versátil', tag: 'Sombra Maestra (+12% vel., evasión y daño a heridos al ascender)' },
  Mago: { role: 'Versátil', tag: 'Archimago (+15% poder mágico y +20% MP máx. al ascender)' },
  Sacerdote: { role: 'Versátil', tag: 'Sumo Sacerdote (+25% curación y fervor sagrado al ascender)' },
  Paladín: { role: 'Tanque', tag: 'Defensor de luz con escudo firme y daño sagrado' },
  Berserker: { role: 'Daño', tag: 'Furia salvaje que roba vida y crece al estar herido' },
  Lancero: { role: 'Alcance', tag: 'Estocadas de largo alcance y perforación contra élites/jefes', isNew: true },
  Asesino: { role: 'Daño', tag: 'Golpes críticos devastadores para abrir el combate' },
  Arquero: { role: 'A distancia', tag: 'Precisión letal desde lejos con arco y ballesta' },
  Corsario: { role: 'Ágil', tag: 'Combate rápido con robo de vida y +20% oro obtenido', isNew: true },
  Nigromante: { role: 'Oscuro', tag: 'Magia de almas y robo de vida con guadaña o grimorio' },
  Elementalista: { role: 'A distancia', tag: 'Poder elemental escalado con tu maná actual' },
  Cronomante: { role: 'Control', tag: 'Manipula el tiempo (-20% enfriamiento en habilidades)', isNew: true },
  Monje: { role: 'Cuerpo a cuerpo', tag: 'Ráfagas marciales veloces con guantes y vara' },
  Druida: { role: 'Apoyo', tag: 'Equilibrio natural entre vida y maná a distancia' },
  Inquisidor: { role: 'Híbrido', tag: 'Juicio ardiente cuerpo a cuerpo con quema y robo de vida', isNew: true },
};

export const baseOf = (c: ClassName): BaseClassName =>
  (SUB as Record<string, { base: BaseClassName }>)[c]?.base ?? (c as BaseClassName);

export const isAscendedBase = (p: Pick<Player, 'cls' | 'specialized'>): boolean =>
  Boolean(p.specialized && baseOf(p.cls) === p.cls);

export const isSpecialized = (p: Pick<Player, 'cls' | 'specialized'>): boolean =>
  Boolean(p.specialized || (SUB as Record<string, unknown>)[p.cls]);

export const getClassBranches = (base: BaseClassName): ClassName[] => [
  base,
  ...(Object.keys(SUB) as SubClassName[]).filter((s) => SUB[s].base === base),
];

export const RC = ['#9e9e9e', '#3b9eff', '#ffd43b', '#ff922b', '#ff4d4d'];
export const RN = ['Común', 'Mágico', 'Raro', 'Legendario', 'Mítico'];
export const MU = [1, 1.25, 1.5, 1.85, 2.3];
export const BON = [0, 0.05, 0.1, 0.16, 0.23, 0.31, 0.4, 0.52, 0.66, 0.82, 1];
export const ANVIL_RATES = [1, 1, 1, 0.8, 0.65, 0.55, 0.45, 0.35, 0.25, 0.18];

export const EQUIP_SLOTS: EquipSlot[] = ['w', 'h', 'a', 's', 'p', 'b', 'g'];
export const ACCESSORY_SLOTS: EquipSlot[] = ['z', 'e', 'n', 'c'];
export const ALL_SLOTS: EquipSlot[] = [...EQUIP_SLOTS, ...ACCESSORY_SLOTS];

export const TN: Record<string, string> = {
  w: 'Arma',
  h: 'Casco',
  a: 'Coraza',
  b: 'Botas',
  g: 'Guantes',
  z: 'Brazales',
  e: 'Aretes',
  n: 'Collar',
  c: 'Cinturón',
  s: 'Hombreras',
  p: 'Grebas',
};

export const SN: Record<StatKey, string> = {
  atk: 'Daño físico',
  def: 'Defensa',
  hp: 'HP',
  mp: 'MP',
  crit: 'Crítico%',
  spd: 'Vel. ataque%',
  mov: 'Velocidad%',
  eva: 'Evasión%',
  matk: 'Daño mágico',
  str: 'Fuerza',
  agi: 'Destreza',
  int: 'Inteligencia',
  hpr: 'Regen. HP',
  mpr: 'Regen. MP',
  vamp: 'Robo de vida%',
  pow: 'Poder hab.',
  cdr: 'Enfriamiento%',
  regen: 'Regen',
};

export const SHOPLV = [5, 10, 15, 20, 30, 40, 50, 60];
export const PL = [1, 10, 20, 40, 60];
export const PV = [60, 180, 400, 900, 1800];
export const PN = ['Pequeña', 'Mediana', 'Grande', 'Súper', 'Suprema'];

export const LV = [1, 3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36, 39, 42, 45, 48, 51, 54, 60];
export const MATS =
  'Madera,Bronce,Cobre,Hierro Oxidado,Hierro Forjado,Acero,Acero Templado,Plata,Oro,Platino,Mithril,Adamantita,Obsidiana,Cristal,Rubí,Esmeralda,Zafiro,Dragonita,Abisal,Celestial'.split(
    ','
  );
export const TC =
  '#8d6e4a,#cd7f32,#b87333,#8a5a44,#7b8089,#a9b4c2,#6c8aa6,#dfe6ee,#f4c430,#e5e4e2,#8fe3ff,#b0305c,#3b2f4f,#bff6ff,#e0115f,#2ecc71,#2457d6,#ff6b2b,#5b1a8e,#fff6b0'.split(
    ','
  );

export function tierOf(lv: number): number {
  let t = 0;
  while (t < 19 && LV[t + 1] <= lv) t++;
  return t;
}

const GEN: Record<string, string> = {
  Espada: 'a',
  Maza: 'a',
  Martillo: 'a',
  Arco: 'o',
  Ballesta: 'a',
  Bastón: 'o',
  'Espadas Dobles': 'as',
  h: 'o',
  a: 'a',
  s: 'as',
  p: 'as',
  b: 'as',
  Daga: 'a',
  Katar: 'o',
  Hacha: 'a',
  Lanza: 'a',
  Mandoble: 'o',
  Varita: 'a',
  Grimorio: 'o',
  Esfera: 'a',
  Vara: 'a',
  Guadaña: 'a',
  Guantes: 'os',
};

export function nameOf(key: string, r: number, t: number): string {
  const g = GEN[key] || 'o';
  const adj = r ? ['', 'Mágic', 'Rar', 'Legendari', 'Mític'][r] + g : g.length > 1 ? 'Comunes' : 'Común';
  const base =
    key === 'Bastón'
      ? 'Báculo'
      : key === 'Maza'
        ? 'Maza'
        : key === 'h'
          ? 'Yelmo'
          : key === 'a'
            ? 'Coraza'
            : TN[key] || key;
  return `${base} de ${MATS[t]} ${adj}`;
}

export const AFF: Record<string, StatKey[]> = {
  h: ['mp', 'crit'],
  a: ['hp', 'def'],
  s: ['atk', 'def'],
  p: ['def', 'mov'],
  b: ['mov', 'eva'],
};

export const CAN: Record<ClassName, string[]> = {
  Guerrero: ['Espada', 'Mandoble', 'Hacha', 'Lanza', 'Espadas Dobles'],
  Paladín: ['Espada', 'Maza', 'Martillo'],
  Berserker: ['Hacha', 'Mandoble', 'Martillo', 'Espadas Dobles'],
  Lancero: ['Lanza', 'Mandoble', 'Espada'],
  Pícaro: ['Daga', 'Katar', 'Espada', 'Espadas Dobles'],
  Asesino: ['Daga', 'Katar', 'Espadas Dobles'],
  Arquero: ['Arco', 'Ballesta'],
  Corsario: ['Espada', 'Daga', 'Espadas Dobles', 'Ballesta'],
  Mago: ['Bastón', 'Varita', 'Grimorio', 'Esfera'],
  Nigromante: ['Guadaña', 'Grimorio', 'Bastón'],
  Elementalista: ['Varita', 'Esfera', 'Vara'],
  Cronomante: ['Bastón', 'Esfera', 'Varita', 'Grimorio'],
  Sacerdote: ['Maza', 'Vara', 'Grimorio', 'Bastón'],
  Monje: ['Guantes', 'Vara'],
  Druida: ['Bastón', 'Vara', 'Maza'],
  Inquisidor: ['Maza', 'Martillo', 'Grimorio', 'Vara'],
};

export const WEAPON_SPECS: Record<string, WeaponSpec> = {
  // Cuerpo a cuerpo (Melee)
  Espada: { kind: 'slash', isRanged: false, range: 2.05, cdMult: 1.0, dmgMult: 1.0, label: 'Corte', desc: 'Tajo equilibrado de corto alcance' },
  'Espadas Dobles': { kind: 'dual', isRanged: false, range: 1.9, cdMult: 0.62, dmgMult: 0.72, label: 'Doble corte', desc: 'Dos tajos cruzados muy veloces' },
  Mandoble: { kind: 'slash', isRanged: false, range: 2.45, cdMult: 1.28, dmgMult: 1.4, label: 'Tajo pesado', desc: 'Amplio barrido frontal con empuje' },
  Hacha: { kind: 'slash', isRanged: false, range: 2.1, cdMult: 1.12, dmgMult: 1.2, label: 'Hachazo', desc: 'Corte brutal con gran impacto' },
  Lanza: { kind: 'thrust', isRanged: false, range: 2.9, cdMult: 0.96, dmgMult: 1.06, label: 'Estocada', desc: 'Estocada perforante de largo alcance' },
  Maza: { kind: 'blunt', isRanged: false, range: 1.95, cdMult: 1.08, dmgMult: 1.08, label: 'Impacto', desc: 'Golpe contundente · 15% aturde' },
  Martillo: { kind: 'blunt', isRanged: false, range: 2.15, cdMult: 1.3, dmgMult: 1.36, label: 'Martillazo', desc: 'Onda de choque · 22% aturde' },
  Daga: { kind: 'dual', isRanged: false, range: 1.75, cdMult: 0.68, dmgMult: 0.78, label: 'Puñalada', desc: 'Rápida y letal con +crítico' },
  Katar: { kind: 'dual', isRanged: false, range: 1.85, cdMult: 0.66, dmgMult: 0.8, label: 'Garra doble', desc: 'Ráfaga perforante de puño' },
  Guadaña: { kind: 'slash', isRanged: false, range: 2.6, cdMult: 1.18, dmgMult: 1.28, label: 'Segadora', desc: 'Corte espectral que barre hasta 3 enemigos' },
  Guantes: { kind: 'fist', isRanged: false, range: 1.8, cdMult: 0.64, dmgMult: 0.78, label: 'Combo chi', desc: 'Golpes marciales con onda interior' },

  // A distancia (Ranged — proyectiles físicos y mágicos reales)
  Arco: { kind: 'bow', isRanged: true, range: 6.9, cdMult: 0.94, dmgMult: 1.0, label: 'Flecha', desc: 'Disparo rápido de flecha con estela', projSpeed: 16, projColor: '#f4efe6' },
  Ballesta: { kind: 'bolt', isRanged: true, range: 6.5, cdMult: 1.26, dmgMult: 1.38, label: 'Virote', desc: 'Proyectil de acero de gran penetración', projSpeed: 20, projColor: '#ffe066' },
  Bastón: { kind: 'magic', isRanged: true, range: 6.5, cdMult: 1.04, dmgMult: 1.12, label: 'Orbe arcano', desc: 'Esfera mágica que viaja al objetivo', projSpeed: 12.5, projColor: '#74c0fc' },
  Varita: { kind: 'magic', isRanged: true, range: 6.2, cdMult: 0.8, dmgMult: 0.88, label: 'Descarga', desc: 'Ráfaga mágica ligera y muy veloz', projSpeed: 15, projColor: '#a5d8ff' },
  Grimorio: { kind: 'magic', isRanged: true, range: 6.0, cdMult: 0.98, dmgMult: 1.08, label: 'Conjuro', desc: 'Runa arcana lanzada a distancia', projSpeed: 11.5, projColor: '#c77dff' },
  Esfera: { kind: 'magic', isRanged: true, range: 6.3, cdMult: 0.94, dmgMult: 1.05, label: 'Pulso', desc: 'Pulso elemental guiado', projSpeed: 13.5, projColor: '#63e6be' },
  Vara: { kind: 'magic', isRanged: true, range: 5.9, cdMult: 0.96, dmgMult: 1.04, label: 'Haz', desc: 'Proyectil sagrado/elemental equilibrado', projSpeed: 14, projColor: '#ffe066' },
};

export const getWeaponSpec = (wt?: string): WeaponSpec =>
  (wt && WEAPON_SPECS[wt]) || WEAPON_SPECS.Espada;

export const weaponClasses = (wt: string): ClassName[] =>
  CLASS_ORDER.filter((c) => CAN[c].includes(wt));

export const ICO: Record<string, string> = {
  Guerrero: 'M11 2h2l1 13h3v2h-4v5h-2v-5H7v-2h3z',
  Pícaro: 'M12 3l3 11h2v2h-3v5h-4v-5H7v-2h2z',
  Mago: 'M11 9h2v14h-2zM12 1l4 4-4 4-4-4z',
  Sacerdote: 'M11 10h2v13h-2zM6 3h12v7H6z',
  Lancero: 'M12 1l4 7h-3v15h-2V8H8z',
  Corsario: 'M11 2h2l1 13h3v2h-4v5h-2v-5H7v-2h3z',
  Cronomante: 'M12 2a9 9 0 110 18 9 9 0 010-18zm-1 4h2v6l4 2-1 2-5-3z',
  Inquisidor: 'M11 10h2v13h-2zM6 3h12v7H6z',
  Arquero: 'M6 2q14 10 0 20l2-2q9-8 0-16zM2 11h18v2H2zM18 8l5 4-5 4z',
  Nigromante: 'M5 22l9-18h2L7 22zM3 8q8-9 19-3L20 9q-8-4-17-1z',
  Monje: 'M5 8h3V5h3v3h1V4h3v4h1V6h3v12l-3 4H8l-3-5z',
  h: 'M4 19v-8a8 8 0 0116 0v8h-5v-6H9v6z',
  a: 'M3 5l6-2 3 3 3-3 6 2-2 6-2-1v11H7V10l-2 1z',
  b: 'M6 3h6v11l8 4v3H6z',
  g: 'M7 21v-7l-3-5 2-1 2 3V3h3v7h1V2h3v8h1V4h3v12l-2 5z',
  z: 'M6 4h12l-2 16H8zM9 8v8h6V8z',
  e: 'M12 2a4 4 0 110 8 4 4 0 010-8zM12 12l5 6-5 4-5-4z',
  n: 'M3 2h3q0 11 6 11t6-11h3q0 12-7 14l3 3-4 4-4-4 3-3Q3 14 3 2z',
  c: 'M1 9h22v6H1zM8 7h8v10H8z',
  s: 'M2 14q1-9 9-8v8zM22 14q-1-9-9-8v8z',
  p: 'M5 3h14l1 19h-6l-2-12-2 12H4z',
};

export const WI: Record<string, string> = {
  Espada: ICO.Guerrero,
  'Espadas Dobles': ICO.Guerrero,
  Mandoble: 'M10 1h4l1 14h5v3h-6v5h-4v-5H4v-3h5z',
  Hacha: 'M11 2h2v21h-2zM13 3q10 2 8 11l-8-3zM11 3Q4 4 4 12l7-2z',
  Lanza: 'M12 1l4 7h-3v15h-2V8H8z',
  Maza: ICO.Sacerdote,
  Martillo: 'M3 2h18v9h-7v12h-4V11H3z',
  Daga: ICO.Pícaro,
  Katar: 'M12 1l4 14H8zM6 15h12v3H6zM6 18h3v5H6zM15 18h3v5h-3z',
  Arco: ICO.Arquero,
  Ballesta: 'M3 7q9-8 18 0l-2 2q-7-5-14 0zM10 4h4v19h-4z',
  Bastón: ICO.Mago,
  Varita: 'M14 3l7 0-1 7-3-3L6 22l-3-3L15 7z',
  Grimorio: 'M4 2h14l2 2v18H6l-2-2zM9 6v8h7V6z',
  Esfera: 'M12 2a8 8 0 110 16 8 8 0 010-16zM6 20h12v3H6z',
  Vara: 'M11 6h2v17h-2zM12 1l3 3-3 3-3-3z',
  Guadaña: ICO.Nigromante,
  Guantes: ICO.Monje,
};

export const ORN = [
  'M12 1l2 5-2 3-2-3z',
  'M5 9l7 3 7-3-3 6H8z',
  'M12 8l4 4-4 4-4-4z',
  'M4 4l6 6-6-1zM20 4l-6 6 6-1z',
  'M8 18h8l-4 5z',
  'M12 5a3 3 0 110 6 3 3 0 010-6z',
  'M3 14l6-2v3zM21 14l-6-2v3z',
  'M9 2l3 4 3-4v7H9z',
];

export const look4 = (i: Pick<Item, 'name' | 't' | 'lv' | 'wt'>) => {
  let h = 7;
  const str = i.name || i.t + i.lv;
  for (let idx = 0; idx < str.length; idx++) h = (h * 31 + str.charCodeAt(idx)) >>> 0;
  return {
    sx: 0.75 + (h % 6) / 12,
    sy: 0.85 + ((h >> 4) % 4) / 12,
    o: ORN[(h >> 8) % 8],
    o2: ORN[(h >> 12) % 8],
    col: `hsl(${h % 360},85%,60%)`,
    base: i.t === 'w' ? WI[i.wt || ''] || ICO.Guerrero : ICO[i.t] || ICO.a,
  };
};

// 8x8 pixel matrices -> expanded to outlined 16x16
const MX_RAW: Record<string, string> = {
  Espada: '......11,.....111,....111.,2..111..,.2111...,..21....,.2.22...,2.......',
  'Espadas Dobles': '1......1,11....11,.11..11.,..1111..,...11...,.221122.,..2..2..,.2....2.',
  Maza: '...1111.,..111111,..111111,...2111.,..22.1..,.22.....,22......,2.......',
  Arco: '..11....,.2..1...,.2...1..,.2....1.,.2....1.,.2...1..,.2..1...,..11....',
  Ballesta: '11....11,.111111.,...22...,2222222.,...22...,...22...,..2222..,...22...',
  Bastón: '.....11.,....1111,....1111,....211.,...2....,..2.....,.2......,2.......',
  h: '..1111..,.111111.,11222211,11.22.11,11....11,11....11,........,........',
  a: '11....11,11122111,11111111,.112211.,.111111.,.112211.,.111111.,.22..22.',
  s: '........,.11..11.,11111111,1221.221,111..111,11....11,........,........',
  p: '.222222.,.111111.,.11..11.,.11..11.,.11..11.,.11..11.,.11..11.,.22..22.',
  b: '........,.11..11.,.11..11.,.11..11.,.22..22.,.111.111,1111.111,........',
};

export const MX: Record<string, string[]> = {};
for (const k in MX_RAW) MX[k] = MX_RAW[k].split(',');

const M16_CACHE: Record<string, string[][]> = {};

export const pixColor = (k: string, t: number) => (k === '0' ? '#000' : k === '1' ? TC[t] || '#ccc' : '#6b4a35');

export function mx16(key: string): string[][] {
  if (M16_CACHE[key]) return M16_CACHE[key];
  const src = MX[key];
  const grid = Array.from({ length: 16 }, (_, y) =>
    Array.from({ length: 16 }, (_, x) => {
      const c = (a: number, b: number) => {
        const v = (src[b >> 1] || '')[a >> 1];
        return v && v !== '.' ? v : '';
      };
      return c(x, y) || (c(x - 1, y) || c(x + 1, y) || c(x, y - 1) || c(x, y + 1) ? '0' : '.');
    })
  );
  return (M16_CACHE[key] = grid);
}

export const CATS = ['Espada', 'Espadas Dobles', 'Maza', 'Arco', 'Ballesta', 'h', 'a', 's', 'p', 'b'];

let _catalog: CatalogItem[] | null = null;
export function getCatalog(): CatalogItem[] {
  if (_catalog) return _catalog;
  const out: CatalogItem[] = [];
  CATS.forEach((c, ci) =>
    LV.forEach((lv, t) =>
      MU.forEach((m, r) => {
        const stats: Record<string, number> =
          ci < 5
            ? { ataque: Math.floor((lv * 4 + 5) * m) }
            : { defensa: Math.floor((lv * 3 + 4) * m), vida: Math.floor(lv * 15 * m) };
        const extra = [...(AFF[c] || ['crit', 'spd']), 'str', 'agi', 'mpr'].slice(0, r);
        extra.forEach((k) => {
          stats[k] = Math.round((2 + lv * 0.4) * m);
        });
        out.push({
          id: out.length + 1,
          nombre: nameOf(c, r, t),
          categoria: c,
          nivelRequerido: lv,
          rareza: r,
          stats,
          spriteMatrix: mx16(c),
          colorBase: TC[t],
          colorBorde: RC[r],
        });
      })
    )
  );
  return (_catalog = out);
}

// Skill system
export const NOUN =
  'Tajo,Torbellino,Grieta,Carga,Cadena,Estandarte|Puñalada,Abanico,Trampa,Sombra,Rebote,Velo|Orbe,Nova,Meteoro,Parpadeo,Arco,Runa|Juicio,Halo,Columna,Ascenso,Vínculo,Plegaria|Martillo,Consagración,Sol,Cruzada,Sello,Aura|Hachazo,Remolino,Cráter,Embate,Carnicería,Rugido|Estocada,Barrido,Perforación,Acometida,Lanzas,Falange|Corte,Danza,Emboscada,Paso,Hilo,Manto|Flecha,Andanada,Lluvia,Pirueta,Rebote certero,Vigía|Sable,Banda,Cañonazo,Abordaje,Metralla,Bandera|Toque,Plaga,Osario,Travesía,Cosecha,Pacto|Chispa,Anillo,Cataclismo,Ráfaga,Conducto,Prisma|Péndulo,Paradoja,Colapso,Salto temporal,Eco,Reloj|Puño,Patada,Onda,Zancada,Combo,Mantra|Zarpa,Enjambre,Brote,Embestida,Liana,Tótem|Sentencia,Pira,Veredicto,Purga,Grillete,Letanía'
    .split('|')
    .map((a) => a.split(','));

export const TREES =
  'Armas,Baluarte,Mando|Filo,Evasiva,Tretas|Destrucción,Guarda,Arcano|Castigo,Égida,Luz|Cruzado,Protector,Devoción|Carnicero,Titán,Caudillo|Pica,Escudo largo,Táctica|Verdugo,Espectro,Intriga|Puntería,Trampero,Explorador|Marea,Hueso de hierro,Motín|Muerte,Huesos,Almas|Elementos,Piedra,Flujo|Entropía,Estasis,Aceleración|Tigre,Montaña,Grulla|Fiera,Oso,Bosque|Hoguera,Censor,Exorcismo'
    .split('|')
    .map((a) => a.split(','));

export const EF: Record<string, [string, string]> = {
  burn: ['Brasas', 'quema 4 s'],
  exec: ['Verdugo', 'más daño a heridos'],
  crit: ['Precisión', 'daño x1,4'],
  leech: ['Sangre', 'roba vida'],
  fury: ['Furia', '+35% daño 5 s'],
  vuln: ['Ruina', 'el enemigo recibe +25%'],
  bleed: ['Desgarro', 'sangrado según su vida'],
  stun: ['Trueno', 'aturde'],
  knock: ['Impacto', 'empuja'],
  guard: ['Hierro', '-35% daño recibido 6 s'],
  shield: ['Égida', 'crea un escudo'],
  weak: ['Óxido', 'el enemigo pega -30%'],
  pull: ['Gravedad', 'atrae'],
  thorn: ['Espinas', 'devuelve daño 6 s'],
  heal: ['Vida', 'te cura'],
  mana: ['Maná', 'recupera MP'],
  slow: ['Escarcha', 'ralentiza'],
  haste: ['Viento', '+30% velocidad'],
  regen: ['Brote', 'regenera 8 s'],
  reset: ['Tiempo', 'reduce otras esperas'],
  root: ['Raíces', 'inmoviliza'],
};

const ROLE = [
  ['burn', 'exec', 'crit', 'leech', 'fury', 'vuln', 'bleed'],
  ['stun', 'knock', 'guard', 'shield', 'weak', 'pull', 'thorn'],
  ['heal', 'mana', 'slow', 'haste', 'regen', 'reset', 'root'],
];

const PAIRS: [string, string][][] = ROLE.map((a) =>
  a.flatMap((x, i) => a.slice(i + 1).map((y) => [x, y] as [string, string]))
);

export const DMG_TYPE_META: Record<SkillDmgType, { label: string; short: string; color: string }> = {
  phys: { label: 'Daño Físico', short: 'Físico', color: '#ff922b' },
  mag: { label: 'Daño Mágico', short: 'Mágico', color: '#c77dff' },
  true: { label: 'Daño Verdadero', short: 'Verdadero', color: '#f8f9fa' },
};

export const SHAPE = [
  'Objetivo único',
  'Área circular',
  'Impacto explosivo',
  'Emboscada / Desplazamiento',
  'Rebote en cadena (4 objetivos)',
  'Aura táctica',
];

const SHAPE_DESC = [
  'impacta con precisión a un enemigo cercano',
  'desata un barrido circular que alcanza a todos los enemigos a tu alrededor',
  'invoca un estallido devastador sobre el objetivo y su entorno',
  'te impulsa velozmente hacia el enemigo y golpea al aterrizar',
  'rebota hasta entre 4 enemigos cercanos infligiendo daño sucesivo',
  'irradia un aura amplia que castiga a los enemigos en el perímetro',
];

const RA = [2.4, 1.45, 1.75, 1.65, 1.35, 0.95];

export const ROLE_BONUS_LABELS = [
  'Daño: +15% daño de habilidad',
  'Tanque: -15% daño recibido',
  'Apoyo: +25% curas y escudos, -10% enfriamiento',
];

const EF_FLAVOR: Record<string, string> = {
  burn: 'prende al objetivo con quemaduras durante 4 s (15% del golpe/s)',
  exec: 'inflige daño extra letal según la vida faltante del enemigo (hasta ×2)',
  crit: 'potencia el impacto con un multiplicador crítico garantizado de ×1.4',
  leech: 'absorbe un 12% del daño infligido para restaurar tu vida',
  fury: 'despierta Furia (+35% de ataque durante 5 s)',
  vuln: 'fractura su defensa y lo deja Expuesto (+25% daño recibido por 6 s)',
  bleed: 'abre un sangrado profundo durante 5 s basado en su vida máxima',
  stun: 'lo aturde durante 1.5 s y silencia habilidades de jefe',
  knock: 'lo lanza por los aires y lo empuja hacia atrás con fuerza',
  guard: 'refuerza tu postura (-35% daño recibido durante 6 s)',
  shield: 'genera un escudo protector equivalente al 20% de tu HP máx.',
  weak: 'reduce el ataque del enemigo en un 30% durante 6 s',
  pull: 'atrae a los enemigos golpeados hacia ti como un vórtice',
  thorn: 'activa Espinas que reflejan daño al atacante durante 6 s',
  heal: 'restaura un 18% de tu HP máximo al instante',
  mana: 'canaliza energía para recuperar un 12% de tu MP máximo',
  slow: 'ralentiza su movimiento en un 50% durante 4 s',
  haste: 'otorga Celeridad (+30% velocidad de movimiento durante 5 s)',
  regen: 'activa Regeneración continua (2% HP/s durante 8 s)',
  reset: 'reduce en 3 s la espera de tus demás habilidades y silencia jefes',
  root: 'inmoviliza al objetivo con raíces arcanas durante 2.5 s',
};

const EF_SHORT: Record<string, string> = {
  burn: 'Quema 4s',
  exec: 'Ejecución',
  crit: '×1.4 Crítico',
  leech: 'Robo 12%',
  fury: 'Furia +35%',
  vuln: 'Expuesto +25%',
  bleed: 'Sangrado 5s',
  stun: 'Aturde 1.5s',
  knock: 'Empuje aéreo',
  guard: 'Guardia -35%',
  shield: 'Escudo 20%',
  weak: 'Debilita -30%',
  pull: 'Atrae',
  thorn: 'Espinas 6s',
  heal: 'Cura 18% HP',
  mana: 'Recupera MP',
  slow: 'Lento 50%',
  haste: 'Vel. +30%',
  regen: 'Regen 8s',
  reset: '-3s CD / Silencio',
  root: 'Inmoviliza 2.5s',
};

const CLASS_PALETTE: Record<ClassName, { accent: string; bg: [string, string] }> = {
  Guerrero: { accent: '#ff8a65', bg: ['#1b1111', '#4a211d'] },
  Pícaro: { accent: '#69db7c', bg: ['#0e1a14', '#1d4030'] },
  Mago: { accent: '#74c0fc', bg: ['#0f1628', '#223866'] },
  Sacerdote: { accent: '#ffe066', bg: ['#1f1a0d', '#4a3d19'] },
  Paladín: { accent: '#ffd43b', bg: ['#1c180e', '#4d3f18'] },
  Berserker: { accent: '#ff6b6b', bg: ['#220c0e', '#591b22'] },
  Lancero: { accent: '#a9e34b', bg: ['#121d11', '#2c4723'] },
  Asesino: { accent: '#da77f2', bg: ['#1b0e24', '#422059'] },
  Arquero: { accent: '#8ce99a', bg: ['#0d1c15', '#1f4531'] },
  Corsario: { accent: '#4dabf7', bg: ['#0c1724', '#1a3a5c'] },
  Nigromante: { accent: '#b197fc', bg: ['#140d21', '#31204f'] },
  Elementalista: { accent: '#ffa94d', bg: ['#21130b', '#522914'] },
  Cronomante: { accent: '#66d9e8', bg: ['#0b1c24', '#184457'] },
  Monje: { accent: '#ffc078', bg: ['#21160c', '#4d3118'] },
  Druida: { accent: '#51cf66', bg: ['#0c1c12', '#1d4528'] },
  Inquisidor: { accent: '#f783ac', bg: ['#210f17', '#541e35'] },
};

function pickSkillIcon(cls: ClassName, sh: number, e: [string, string]): SkillIconKey {
  if (e.includes('heal') || e.includes('regen')) return sh === 5 ? 'halo' : 'heal';
  if (e.includes('shield') || e.includes('guard')) return sh === 1 ? 'halo' : 'shield';
  if (e.includes('exec')) return 'execute';
  if (e.includes('root')) return 'vine';
  if (e.includes('burn')) return sh === 2 ? 'meteor' : 'flame';
  if (e.includes('slow')) return 'frost';
  if (e.includes('stun') && sh === 4) return 'bolt';
  if (cls === 'Cronomante') return 'chrono';
  if (cls === 'Lancero') return sh === 3 ? 'dash' : 'spear';
  if (cls === 'Arquero') return sh === 2 || sh === 1 ? 'volley' : sh === 4 ? 'ricochet' : 'arrow';
  if (cls === 'Corsario') return sh === 2 || sh === 5 ? 'anchor' : sh === 3 ? 'dash' : 'slash';
  if (cls === 'Nigromante') return sh === 5 ? 'rune' : 'skull';
  if (cls === 'Monje') return sh === 1 ? 'whirl' : 'fist';
  if (cls === 'Druida') return sh === 0 ? 'claw' : 'vine';
  if (cls === 'Inquisidor') return sh === 2 ? 'pillar' : 'judgment';
  if (cls === 'Paladín') return sh === 0 ? 'hammer' : sh === 5 ? 'wings' : 'shield';
  if (cls === 'Elementalista') return sh === 2 ? 'meteor' : sh === 1 ? 'nova' : 'bolt';
  if (cls === 'Pícaro' || cls === 'Asesino') {
    return (['dagger', 'fan', 'trap', 'shadow', 'ricochet', 'veil'] as SkillIconKey[])[sh];
  }
  if (cls === 'Mago') {
    return (['orb', 'nova', 'meteor', 'blink', 'bolt', 'rune'] as SkillIconKey[])[sh];
  }
  if (cls === 'Sacerdote') {
    return (['judgment', 'halo', 'pillar', 'wings', 'link', 'prayer'] as SkillIconKey[])[sh];
  }
  return (['slash', 'whirl', 'meteor', 'dash', 'chain', 'banner'] as SkillIconKey[])[sh];
}

function pickSkillDmgType(cls: ClassName, e: [string, string], sh: number): SkillDmgType {
  if ((e.includes('exec') && e.includes('crit')) || (cls === 'Inquisidor' && sh === 2) || (cls === 'Cronomante' && sh === 2)) {
    return 'true';
  }
  if (
    cls === 'Mago' ||
    cls === 'Sacerdote' ||
    cls === 'Nigromante' ||
    cls === 'Elementalista' ||
    cls === 'Cronomante' ||
    cls === 'Druida' ||
    cls === 'Inquisidor' ||
    cls === 'Paladín'
  ) {
    return 'mag';
  }
  return 'phys';
}

function pickSkillTag(sh: number, e: [string, string], t: number): SkillRoleTag {
  if (e.includes('exec')) return 'Ejecución';
  if (sh === 3) return 'Movilidad';
  if (e.includes('stun') || e.includes('root') || e.includes('pull') || e.includes('knock')) return 'Control';
  if (e.includes('heal') || e.includes('shield') || e.includes('mana') || e.includes('regen') || t === 2) return 'Soporte';
  if (sh === 5) return 'Aura';
  if (sh === 1 || sh === 2 || sh === 4) return 'Área';
  return 'Ráfaga';
}

export const isMag = (p: Player) => CLS[p.cls][2] === 'int';
export const isRanged = (p: Player) => {
  const wt = p.eq.w?.wt;
  if (wt) return getWeaponSpec(wt).isRanged;
  return Boolean((SUB as Record<string, { rg: number }>)[p.cls]?.rg ?? (p.cls === 'Mago' || p.cls === 'Sacerdote'));
};

export const st = (i: Item | null | undefined, k: StatKey): number =>
  i ? Math.round((i.s[k] || 0) * (1 + BON[i.up] * (k === 'atk' || k === 'matk' || k === 'def' ? 1 : 0.4))) : 0;

export const price = (i: Item): number => Math.round((20 + i.lv * 12) * MU[i.r] * (i.t === 'a' || i.t === 'w' ? 1 : 0.6));

export const eqStat = (p: Player, k: StatKey): number =>
  Object.values(p.eq).reduce((n, it) => n + st(it, k), 0);

export const attrTotal = (p: Player, k: 'str' | 'agi' | 'int'): number => p.at[k] + eqStat(p, k);

export const wscale = (p: Player): number => {
  const w = p.eq.w?.wt;
  const S = attrTotal(p, 'str');
  const A = attrTotal(p, 'agi');
  return w === 'Espadas Dobles' || w === 'Arco' || w === 'Daga' || w === 'Katar'
    ? A * 2.5 + S * 0.5
    : w === 'Ballesta'
      ? (S + A) * 1.5
      : S * 2 + (CLS[p.cls][2] === 'agi' ? A * 1.5 : 0);
};

export const mhp = (p: Player): number =>
  Math.round(
    (100 + p.lv * 18 + p.at.vit * 12 + attrTotal(p, 'str') * 8 + eqStat(p, 'hp')) *
      (1 + p.tal[1] * 0.04) *
      (p.race === 'No-Muerto' ? 1.1 : 1) *
      (isAscendedBase(p) && p.cls === 'Guerrero' ? 1.12 : 1) *
      computeSetBonuses(p).hpMult
  );

export const mmp = (p: Player): number =>
  Math.round(
    (50 + p.lv * 5 + attrTotal(p, 'int') * 8 + eqStat(p, 'mp')) *
      (isAscendedBase(p) && p.cls === 'Mago' ? 1.2 : 1)
  );

export const calcAtk = (p: Player): number =>
  Math.round(
    (8 + p.lv * 2 + (isMag(p) ? attrTotal(p, 'int') * 2 + eqStat(p, 'matk') + eqStat(p, 'pow') : wscale(p) + eqStat(p, 'atk'))) *
      (1 + p.tal[0] * 0.05) *
      (p.race === 'Orco' ? 1.08 : 1) *
      (p.buff > 0 ? 1.35 : 1) *
      (isAscendedBase(p) && (p.cls === 'Guerrero' || p.cls === 'Mago') ? 1.12 : 1) *
      computeSetBonuses(p).atkMult
  );

export const calcDef = (p: Player): number =>
  Math.round(
    (2 + p.lv + p.at.vit * 0.5 + attrTotal(p, 'agi') * 0.2 + eqStat(p, 'def')) *
      (1 + p.tal[1] * 0.04) *
      (isAscendedBase(p) && p.cls === 'Guerrero' ? 1.12 : 1) *
      computeSetBonuses(p).defMult
  );

export const calcCrit = (p: Player): number =>
  Math.min(
    75,
    Math.round(
      5 +
        attrTotal(p, 'agi') * 0.3 +
        eqStat(p, 'crit') +
        (p.race === 'Elfo' ? 5 : 0) +
        (p.eq.w?.wt === 'Daga' || p.eq.w?.wt === 'Katar' ? 6 : 0) +
        (p.cls === 'Inquisidor' ? 8 : 0) +
        computeSetBonuses(p).critAdd
    )
  );

export const calcEvade = (p: Player): number =>
  Math.min(
    45,
    Math.round(
      attrTotal(p, 'agi') * 0.4 +
        eqStat(p, 'eva') +
        (isAscendedBase(p) && p.cls === 'Pícaro' ? 10 : 0) +
        computeSetBonuses(p).evaAdd
    )
  );

export const xpNeed = (p: Player): number => Math.round(45 * p.lv ** 1.56);

export function itemGearScore(it: Item | null | undefined): number {
  if (!it) return 0;
  const statSum = Object.entries(it.s || {}).reduce((acc, [k, v]) => {
    const num = Number(v) || 0;
    if (k === 'hp' || k === 'mp') return acc + num * 0.16;
    if (k === 'crit' || k === 'evade' || k === 'spd' || k === 'vamp') return acc + num * 2.2;
    return acc + num * 1.4;
  }, 0);
  const upMult = 1 + (it.up || 0) * 0.1;
  return Math.max(1, Math.round((it.lv * 10 + statSum * 1.5) * (MU[it.r] || 1) * upMult));
}

export function calcGearScore(p: Pick<Player, 'eq'>): number {
  return ALL_SLOTS.reduce((sum, slot) => sum + itemGearScore(p.eq?.[slot]), 0);
}

export function gearScoreTier(gs: number): { label: string; color: string } {
  if (gs >= 3200) return { label: 'Mítico', color: '#ff4d4d' };
  if (gs >= 2200) return { label: 'Legendario', color: '#ff922b' };
  if (gs >= 1400) return { label: 'Épico', color: '#c77dff' };
  if (gs >= 800) return { label: 'Veterano', color: '#ffd43b' };
  if (gs >= 400) return { label: 'Competente', color: '#3b9eff' };
  if (gs >= 150) return { label: 'Básico', color: '#69db7c' };
  return { label: 'Inicial', color: '#ced4da' };
}

export function computeSetBonuses(p: Pick<Player, 'eq'>): SetBonusSummary {
  const equipped = ALL_SLOTS.map((s) => p.eq?.[s]).filter((x): x is Item => Boolean(x));
  const totalCount = equipped.length;
  const rarePlus = equipped.filter((it) => it.r >= 2).length;
  const legPlus = equipped.filter((it) => it.r >= 3).length;
  const mythCount = equipped.filter((it) => it.r >= 4).length;

  const starterOn = totalCount >= 3;
  const r2On = rarePlus >= 2;
  const r4On = rarePlus >= 4;
  const l4On = legPlus >= 4;
  const m3On = mythCount >= 3;

  const tiers: SetBonusTier[] = [
    {
      id: 'dawn',
      name: 'Conjunto del Alba',
      minCount: 3,
      count: totalCount,
      active: starterOn,
      bonusLabel: '+8% DEF · +6% HP máx.',
      accent: '#51cf66',
    },
    {
      id: 'rare2',
      name: 'Armonía del Guardián',
      minCount: 2,
      count: rarePlus,
      active: r2On,
      bonusLabel: '+8% ATQ · +6% DEF (Raro+)',
      accent: '#69db7c',
    },
    {
      id: 'rare4',
      name: 'Pacto de los Reinos',
      minCount: 4,
      count: rarePlus,
      active: r4On,
      bonusLabel: '+12% HP máx. · +5% CRÍT (Raro+)',
      accent: '#40c057',
    },
    {
      id: 'leg4',
      name: 'Legado Legendario',
      minCount: 4,
      count: legPlus,
      active: l4On,
      bonusLabel: '+16% ATQ · +10% DEF (Legendario+)',
      accent: '#37b24d',
    },
    {
      id: 'myth3',
      name: 'Ascensión Astral',
      minCount: 3,
      count: mythCount,
      active: m3On,
      bonusLabel: '+20% ATQ · +10% EVA (Mítico)',
      accent: '#8ce99a',
    },
  ];

  return {
    tiers,
    activeCount: tiers.filter((t) => t.active).length,
    atkMult: 1 + (r2On ? 0.08 : 0) + (l4On ? 0.16 : 0) + (m3On ? 0.2 : 0),
    defMult: 1 + (starterOn ? 0.08 : 0) + (r2On ? 0.06 : 0) + (l4On ? 0.1 : 0),
    hpMult: 1 + (starterOn ? 0.06 : 0) + (r4On ? 0.12 : 0),
    critAdd: r4On ? 5 : 0,
    evaAdd: m3On ? 10 : 0,
    hasStarterSet: starterOn,
    minRareActive: m3On ? 4 : l4On ? 3 : r4On || r2On ? 2 : -1,
  };
}

export function isSetItemActive(it: Item | null | undefined, summary?: SetBonusSummary): boolean {
  if (!it) return false;
  if (it.r >= 2) return true; // AnimA ARPG style green highlight for set/rare+ pieces
  if (summary?.hasStarterSet && it.r >= 0) return true;
  return false;
}

export const PASS: Record<
  ClassName,
  [string, (p: Player, e?: { hp: number; max: number; x: number; y: number; boss?: number; elite?: number } | null) => number]
> = {
  Guerrero: ['Coraje: +30% daño bajo 35% HP (Ascendido: +12% ATQ, DEF y HP)', (p) => (p.hp < mhp(p) * 0.35 ? 1.3 : 1)],
  Pícaro: ['Depredador: +35% a heridos (<40% HP) (Ascendido: +10% evasión y +12% vel.)', (_, e) => (e && e.hp < e.max * 0.4 ? 1.35 : 1)],
  Mago: ['Desborde: +25% con >60% MP (Ascendido: +12% poder y +20% MP máx.)', (p) => (p.mp > mmp(p) * 0.6 ? 1.25 : 1)],
  Sacerdote: ['Fervor: +20% con >70% HP (Ascendido: +25% curación y +25% fervor)', (p) => (p.hp > mhp(p) * (isAscendedBase(p) ? 0.6 : 0.7) ? (isAscendedBase(p) ? 1.25 : 1.2) : 1)],
  Paladín: ['+25% de daño con más de 60% HP', (p) => (p.hp > mhp(p) * 0.6 ? 1.25 : 1)],
  Berserker: ['Roba vida (8%) y hace hasta +60% de daño cuanta menos HP tiene', (p) => 1 + 0.6 * (1 - p.hp / Math.max(1, mhp(p)))],
  Lancero: ['Perforación: +30% de daño contra élites y jefes, +15% a distancia media', (p, e) => (e ? (e.boss || e.elite ? 1.3 : dist(p, e) >= 1.6 ? 1.15 : 1) : 1)],
  Asesino: ['+40% contra objetivos con más de 80% HP', (_, e) => (e && e.hp > e.max * 0.8 ? 1.4 : 1)],
  Arquero: ['+30% contra objetivos lejanos (>3.5 m)', (p, e) => (e && dist(p, e) > 3.5 ? 1.3 : 1)],
  Corsario: ['Botín: +20% oro, 5% robo de vida y +20% de daño al estar sobre 50% HP', (p) => (p.hp > mhp(p) * 0.5 ? 1.2 : 1)],
  Nigromante: ['Roba vida (6%) y hace +25% con menos de 50% HP', (p) => (p.hp < mhp(p) * 0.5 ? 1.25 : 1)],
  Elementalista: ['Daño de +0 a +30% según el maná que te queda', (p) => 1 + 0.3 * (p.mp / Math.max(1, mmp(p)))],
  Cronomante: ['Flujo temporal: -20% enfriamiento de habilidades y +20% daño al inicio del combate', (_, e) => (e && e.hp > e.max * 0.7 ? 1.2 : 1)],
  Monje: ['+30% con más de 50% MP', (p) => (p.mp > mmp(p) * 0.5 ? 1.3 : 1)],
  Druida: ['+20% con HP y MP sobre la mitad', (p) => (p.hp > mhp(p) * 0.5 && p.mp > mmp(p) * 0.5 ? 1.2 : 1)],
  Inquisidor: ['Purga: +8% crítico, 4% robo de vida y +25% contra enemigos heridos (<50% HP)', (_, e) => (e && e.hp < e.max * 0.5 ? 1.25 : 1)],
};

// Balanced mob stat formula targeting 3-6 basic hits on normal mobs and fair boss duels across Lv 1-60
export const MOB_ARCHETYPE: Record<string, { hp: number; atk: number }> = {
  Slime: { hp: 0.85, atk: 0.85 },
  Zombie: { hp: 1.05, atk: 0.95 },
  Ghoul: { hp: 0.98, atk: 1.05 },
  Lobo: { hp: 0.88, atk: 1.08 },
  'Hombre Lobo': { hp: 1.08, atk: 1.12 },
  Bandido: { hp: 0.96, atk: 1.02 },
  Goblin: { hp: 0.86, atk: 1.06 },
  Espectro: { hp: 0.9, atk: 1.12 },
  Demonio: { hp: 1.08, atk: 1.14 },
  'Guardián Dracónico': { hp: 1.18, atk: 1.08 },
  Chatarrero: { hp: 0.95, atk: 1.02 },
  Mutante: { hp: 1.12, atk: 1.06 },
  'Necrófago radiactivo': { hp: 1.0, atk: 1.12 },
  'Centinela oxidado': { hp: 1.18, atk: 1.08 },
  Esbirro: { hp: 0.72, atk: 0.82 },
};

export function mobStats(lv: number, boss = 0, name = ''): { hp: number; atk: number; xp: number; gold: number } {
  const arch = MOB_ARCHETYPE[name] || { hp: 1, atk: 1 };
  const baseHp = 45 + lv * 34 + lv * lv * 1.15;
  const baseAtk = 6 + lv * 2.9 + lv * lv * 0.03;
  const hp = Math.round(baseHp * arch.hp * (boss ? 6.2 : 1));
  const atk = Math.round(baseAtk * arch.atk * (boss ? 1.45 : 1));
  const xp = Math.round((14 + lv * 11 + lv * lv * 0.25) * (boss ? 7 : 1));
  const gold = Math.round((5 + lv * 3.8 + lv * lv * 0.04) * (boss ? 12 : 1));
  return { hp, atk, xp, gold };
}

export function levelDiffDmgMult(playerLv: number, mobLv: number): number {
  const diff = playerLv - mobLv;
  if (diff >= 0) return Math.min(1.25, 1 + diff * 0.025);
  return Math.max(0.55, 1 + diff * 0.038);
}

export function levelDiffXpMult(playerLv: number, mobLv: number): number {
  const diff = mobLv - playerLv;
  if (diff >= 0) return Math.min(1.35, 1 + diff * 0.06);
  return Math.max(0.35, 1 + diff * 0.07);
}

export function skillInfo(p: Player, id: number): SkillInfo {
  const c = CLASS_ORDER.indexOf(p.cls);
  const t = (id / 10) | 0;
  const k = id % 10;
  const x = ((c * 10 + k) * 11 + t * 5) % 126;
  const sh = x % 6;
  const e = PAIRS[t][(x / 6) | 0];
  const ra = RA[sh] * (1 + k * 0.09);
  const rank = p.sk[id] || 1;
  const ratioPct = Math.round(ra * (1 + (rank - 1) * 0.15) * 100);
  const dmgType = pickSkillDmgType(p.cls, e, sh);
  const tag = pickSkillTag(sh, e, t);
  const pal = CLASS_PALETTE[p.cls];
  const icon = pickSkillIcon(p.cls, sh, e);
  const dmgLabel = DMG_TYPE_META[dmgType].label.toLowerCase();
  const verb =
    sh === 0
      ? 'Ejecuta un ataque decisivo que'
      : sh === 1
        ? 'Libera energía en torno a ti:'
        : sh === 2
          ? 'Concentra poder en la zona del objetivo:'
          : sh === 3
            ? 'Avanza con ímpetu de combate:'
            : sh === 4
              ? 'Proyecta una cadena imparable que'
              : 'Despliega un campo táctico que';
  const desc = `${verb} ${SHAPE_DESC[sh]} por ${ratioPct}% de ATQ como ${dmgLabel}. Además, ${EF_FLAVOR[e[0]]} y ${EF_FLAVOR[e[1]]}. Aplica 1 Marca (al acumular 3, detona daño verdadero).`;
  const shortDesc = `${ratioPct}% ATQ (${DMG_TYPE_META[dmgType].short}) · ${EF_SHORT[e[0]]} · ${EF_SHORT[e[1]]}`;

  return {
    id,
    t,
    e,
    sh,
    n: `${NOUN[c][sh]} de ${EF[e[0]][0]} y ${EF[e[1]][0]}`,
    k: 'hatdsb'[sh],
    mp: 8 + k * 4,
    cd: Math.round([4, 7, 8, 9, 10, 14][sh] + k * 0.8),
    ra,
    ratioPct,
    dmgType,
    tag,
    desc,
    shortDesc,
    icon,
    accent: pal.accent,
    bg: pal.bg,
    on: p.lv >= 1 + k * 3,
  };
}

export const playerSkills = (p: Player): SkillInfo[] => p.load.map((id) => skillInfo(p, id));

export const hasRole = (p: Player, t: number): boolean =>
  Boolean(p.load && p.load.filter((id) => ((id / 10) | 0) === t && skillInfo(p, id).on).length >= 3);

export const sdmg = (p: Player, s: SkillInfo, e?: { hp: number; max: number; x: number; y: number } | null): number =>
  Math.round(
    s.ra *
      (calcAtk(p) + p.lv * 3) *
      (1 + ((p.sk[s.id] || 1) - 1) * 0.15) *
      PASS[p.cls][1](p, e) *
      (hasRole(p, 0) ? 1.15 : 1)
  );

export const canUseItem = (p: Player, i: Item): boolean =>
  i.t === 'w'
    ? CAN[p.cls].includes(i.wt || '') && Boolean(i.s.matk) === isMag(p)
    : !i.cls || baseOf(i.cls) === baseOf(p.cls);

export function createItem(p: Player, t: EquipSlot, lv: number, r: number, wt?: string): Item {
  const m = MU[r];
  const s: Partial<Record<StatKey, number>> = {};
  const mg = isMag(p);
  if (r) lv = LV[tierOf(lv)];
  let weaponType = wt;
  if (t === 'w') {
    weaponType = weaponType || CAN[p.cls][rnd(CAN[p.cls].length)];
    s[mg ? 'matk' : 'atk'] = lv * 4 + 5;
  } else if ('ahspb'.includes(t)) {
    s.def = lv * 3 + 4;
    s.hp = lv * 15;
  } else {
    s.def = 1 + lv * 0.25;
  }
  const pool: StatKey[] =
    t === 'w'
      ? ['spd', 'crit', mg ? 'int' : 'str', mg ? 'mpr' : 'agi', mg ? 'pow' : 'hpr', 'cdr']
      : 'habgsp'.includes(t)
        ? ['def', 'hp', 'mp', 'hpr', 'mpr', 'str', 'agi', 'int']
        : ['hp', 'mp', 'hpr', 'mpr', 'str', 'agi', 'int', 'crit'];
  if (mg && t !== 'w') pool.push('pow');
  const val: Record<StatKey, number> = {
    def: 2 + lv * 0.4,
    hp: 15 + lv * 5,
    mp: 10 + lv * 3,
    hpr: 1 + lv * 0.08,
    mpr: 1 + lv * 0.08,
    str: 2 + lv * 0.25,
    agi: 2 + lv * 0.25,
    int: 2 + lv * 0.25,
    crit: 3,
    spd: 6,
    pow: 4 + lv,
    cdr: 3,
    atk: 3 + lv * 0.6,
    mov: 5,
    eva: 3,
    matk: 3 + lv * 0.6,
    vamp: 2,
    regen: 1,
  };
  pool.sort(() => R() - 0.5);
  const af = AFF[t];
  if (af && r) pool.unshift(af[rnd(af.length)]);
  [...new Set(pool)].slice(0, r).forEach((k) => {
    s[k] = (s[k] || 0) + val[k];
  });
  (Object.keys(s) as StatKey[]).forEach((k) => {
    s[k] = Math.round((s[k] || 0) * m);
  });
  if (t === 'w' && r > 2) {
    p.lrw = (p.lrw || 0) + 1;
    if (p.lrw % 5 === 0) s.vamp = 2 + r;
  }
  return {
    t,
    wt: weaponType,
    lv,
    r,
    up: 0,
    s,
    cls: p.cls,
    name: nameOf(weaponType || t, r, tierOf(lv)),
  };
}

// Maps & World Helpers
export const MAP_SIZES = [56, 98, 100, 80];
export const MAP_NAMES = ['Ciudad', 'Pradera Nv 1-20', 'Dragón Nv 20-40', 'Yermo Nv 40-55'];
export const MAP_SHORT = ['Ciudad', 'Pradera', 'Arena del Dragón', 'Yermo'];

export const pt = (px: number, py: number) => {
  const a = (px - 576) / 24;
  const b = (py - 324) / 12;
  return { x: 28 + (a + b) / 2, y: 28 + (b - a) / 2 };
};

export const p3 = (px: number, py: number) => {
  const a = ((px - 672) * 1.6) / 24;
  const b = ((py - 378) * 1.6) / 12;
  return { x: 50 + (a + b) / 2, y: 50 + (b - a) / 2 };
};

export const NPCS: NPC[][] = [
  [
    { n: 'Baúl', k: 'chest', ...pt(610, 480) },
    { n: 'Pociones', k: 'pot', ...pt(215, 180), c: '#8e44ad' },
    { n: 'Armas', k: 'wpn', ...pt(1042, 345), c: '#d35400' },
    { n: 'Armaduras', k: 'arm', ...pt(1113, 520), c: '#7f8c8d' },
    { n: 'Yunque', k: 'anvil', ...pt(720, 365) },
    { n: 'Mercado', k: 'mkt', ...pt(520, 385), c: '#d4ab4e' },
    { n: 'Portal', k: 'portal', ...pt(1090, 630) },
  ],
  [
    { n: 'Portal', k: 'portal', x: 49, y: 96 },
    { n: 'Misiones', k: 'quest', x: 45, y: 92, c: '#f1c40f' },
    { n: 'Gran Portal', k: 'gate', x: 55, y: 91 },
    { n: 'Grieta del Yermo', k: 'rift', x: 49, y: 4 },
  ],
  [{ n: 'Gran Portal', k: 'gate', ...p3(672, 710) }],
  [
    { n: 'Regreso', k: 'rift', x: 40, y: 76 },
    { n: 'Sobreviviente', k: 'quest4', x: 37, y: 72, c: '#c9a227' },
  ],
];

export const MARKET_ITEMS: MarketItemDef[] = [
  {
    id: 'stone1',
    name: 'Piedra de Mejora',
    category: 'Forja',
    desc: 'Material esencial para mejorar armas y armaduras en el yunque (+1 piedra).',
    color: '#c77dff',
    priceFor: () => 120,
  },
  {
    id: 'stone5',
    name: 'Saco de Piedras (×5)',
    category: 'Forja',
    desc: 'Paquete con descuento del gremio de herreros (+5 piedras de mejora).',
    color: '#da77f2',
    priceFor: () => 520,
  },
  {
    id: 'reset_sk',
    name: 'Pergamino de Habilidades',
    category: 'Pergaminos',
    desc: 'Reembolsa todos tus puntos de habilidad y talento sin tocar tus atributos.',
    color: '#74c0fc',
    priceFor: () => 220,
  },
  {
    id: 'reset_at',
    name: 'Pergamino de Atributos',
    category: 'Pergaminos',
    desc: 'Devuelve todos tus puntos de Fuerza, Destreza, Inteligencia y Vitalidad.',
    color: '#ffa94d',
    priceFor: () => 220,
  },
  {
    id: 'reset_cls',
    name: 'Pergamino de Renacimiento',
    category: 'Pergaminos',
    desc: 'Te permite volver a elegir tu rama derivada o ascensión de nivel 10 en Estado.',
    color: '#ffe066',
    priceFor: () => 480,
    reqLv: 10,
  },
  {
    id: 'xp_scroll',
    name: 'Pergamino de Experiencia',
    category: 'Pergaminos',
    desc: 'Otorga al instante +40% de la EXP necesaria para tu nivel actual.',
    color: '#69db7c',
    priceFor: (lv) => 160 + lv * 22,
  },
  {
    id: 'xp_boost',
    name: 'Elixir de Sabiduría (×2 EXP)',
    category: 'Buffs',
    desc: 'Duplica toda la experiencia obtenida en combate durante 5 minutos.',
    color: '#51cf66',
    priceFor: () => 260,
  },
  {
    id: 'luck_boost',
    name: 'Amuleto de Fortuna',
    category: 'Buffs',
    desc: '+40% de oro y mayor probabilidad de botín raro durante 5 minutos.',
    color: '#ffd43b',
    priceFor: () => 240,
  },
  {
    id: 'full_heal',
    name: 'Elixir Supremo',
    category: 'Especial',
    desc: 'Restaura inmediatamente el 100% de tu HP y MP.',
    color: '#ff6b6b',
    priceFor: () => 110,
  },
  {
    id: 'mystery',
    name: 'Cofre Misterioso',
    category: 'Especial',
    desc: 'Contiene una pieza aleatoria Rara, Épica (28%) o Legendaria (10%) acorde a tu nivel.',
    color: '#f783ac',
    priceFor: (lv) => 320 + lv * 18,
  },
];

// Quests & Materials
export const MAT: Record<string, string> = {
  Slime: 'Gelatina viva',
  Zombie: 'Venda podrida',
  Ghoul: 'Colmillo de ghoul',
  Lobo: 'Piel de lobo',
  'Hombre Lobo': 'Garra lunar',
  Bandido: 'Insignia robada',
  Goblin: 'Oreja de goblin',
  Espectro: 'Esencia espectral',
  Demonio: 'Cuerno ígneo',
  'Guardián Dracónico': 'Escama ancestral',
};

const BO: Record<string, string> = {
  Ghoul: 'Ignis',
  Lobo: 'Glacies',
  'Hombre Lobo': 'Umbra',
};

export const QS: [string, string, number][] = [];
for (const n in MAT) {
  QS.push(['k', n, 6], ['c', n, 5]);
  if (BO[n]) QS.push(['k', 'Estílis ' + BO[n], 1]);
}
QS.push(['k', 'Estílis Rex', 1], ['k', 'Dragón Ígneo', 1]);

export const YERMO = ['Chatarrero', 'Mutante', 'Necrófago radiactivo', 'Centinela oxidado', 'Coloso Atómico'];
export const homeOf = (n: string): number =>
  YERMO.includes(n)
    ? 3
    : ['Bandido', 'Goblin', 'Espectro', 'Demonio', 'Guardián Dracónico', 'Dragón Ígneo'].includes(n)
      ? 2
      : 1;

export const LVL: Record<string, number> = {
  Slime: 1,
  Zombie: 4,
  Ghoul: 8,
  'Estílis Ignis': 8,
  Lobo: 12,
  'Estílis Glacies': 12,
  'Hombre Lobo': 16,
  'Estílis Umbra': 16,
  'Estílis Rex': 20,
  Bandido: 20,
  Goblin: 24,
  Espectro: 28,
  Demonio: 33,
  'Guardián Dracónico': 37,
  'Dragón Ígneo': 40,
  Chatarrero: 40,
  Mutante: 43,
  'Necrófago radiactivo': 46,
  'Centinela oxidado': 49,
  'Coloso Atómico': 55,
};

let _mis: QuestDef[] | null = null;
export function getQuests(): QuestDef[] {
  if (_mis) return _mis;
  _mis = [
    ...QS,
    ['k', 'Chatarrero', 8] as [string, string, number],
    ['k', 'Mutante', 8] as [string, string, number],
    ['k', 'Necrófago radiactivo', 10] as [string, string, number],
    ['k', 'Centinela oxidado', 10] as [string, string, number],
    ['k', 'Coloso Atómico', 1] as [string, string, number],
  ].map(([t, n, c], id) => ({
    id,
    t: t as 'k' | 'c',
    n,
    c,
    lv: LVL[n] || 1,
    npc: homeOf(n) === 3 ? 3 : 1,
    title: t === 'c' ? 'Recolectar ' + MAT[n] : 'Cazar ' + n,
    text:
      (t === 'c' ? `Necesitamos ${c} × ${MAT[n]}. Los sueltan los ${n}.` : `${n} amenaza la zona. Derrota ${c}.`) +
      ` Zona: ${['', 'Pradera', 'Arena del Dragón', 'Yermo'][homeOf(n)]}, nivel ${LVL[n] || 1}.`,
    exp: Math.round(120 * (LVL[n] || 1) ** 1.5),
  }));
  return _mis;
}

export const questProgress = (p: Player, a: ActiveQuest, q: QuestDef): number =>
  Math.min(q.c, q.t === 'c' ? p.mat[q.n] || 0 : a.v);

export function createNewPlayer(name: string, race: RaceName, cls: BaseClassName): Player {
  const cleanName = name.replace(/[<>&]/g, '').trim() || 'Héroe';
  const startPos = pt(432, 285);
  const p: Player = {
    id: Date.now(),
    name: cleanName,
    race,
    cls,
    specialized: false,
    lv: 1,
    xp: 0,
    gold: 150,
    free: 4,
    sp: 0,
    tp: 0,
    at: { str: 0, agi: 0, int: 0, vit: 0 },
    sk: Array(30).fill(1),
    skv: 3,
    load: [0, 1, 10, 20],
    tal: [0, 0, 0],
    eq: { w: null, h: null, a: null, b: null, g: null },
    inv: [],
    chest: [],
    mat: {},
    stone: 3,
    pot: [
      [6, 0, 0, 0, 0],
      [6, 0, 0, 0, 0],
    ],
    q: 0,
    qn: 0,
    qv: 2,
    done: {},
    act: [],
    track: null,
    pos: { m: 0, x: startPos.x, y: startPos.y },
    x: startPos.x,
    y: startPos.y,
    hp: 100,
    mp: 50,
    cd: 0,
    cds: [0, 0, 0, 0],
    buff: 0,
    guard: 0,
    thorn: 0,
    haste: 0,
    regen: 0,
    shield: 0,
  };
  // Complete starter basic build so new heroes feel ready for combat from second 1
  p.eq.w = createItem(p, 'w', 1, 0);
  p.eq.h = createItem(p, 'h', 1, 0);
  p.eq.a = createItem(p, 'a', 1, 0);
  p.eq.b = createItem(p, 'b', 1, 0);
  p.eq.g = createItem(p, 'g', 1, 0);
  p.hp = mhp(p);
  p.mp = mmp(p);
  return p;
}

export function migratePlayer(raw: Player): Player {
  const p = { ...raw };
  if (!p.done) {
    p.done = {};
    for (let i = 0; i < (p.q || 0); i++) p.done[i] = 1;
    for (let i = 0; i < (p.q4 || 0); i++) p.done[QS.length + i] = 1;
  }
  p.act = p.act || [];
  p.stone = p.stone ?? p.scroll ?? 0;
  p.eq = p.eq || {};
  p.inv = p.inv || [];
  p.chest = p.chest || [];
  p.mat = p.mat || {};
  p.pot = p.pot || [
    [5, 0, 0, 0, 0],
    [5, 0, 0, 0, 0],
  ];
  p.at = p.at || { str: 0, agi: 0, int: 0, vit: 0 };
  p.tal = p.tal || [0, 0, 0];
  p.track = p.track ?? null;
  if (p.specialized === undefined && (SUB as Record<string, unknown>)[p.cls]) {
    p.specialized = true;
  }

  [...Object.values(p.eq), ...p.inv, ...p.chest].forEach((i) => {
    if (!i || i.t !== 'w' || i.wt) return;
    const c = CLS[i.cls as ClassName] ? (i.cls as ClassName) : p.cls;
    const w = (i.name || '').split(' ')[0];
    i.wt = CAN[c].includes(w) ? w : CAN[c][0];
    if (CLS[c][2] === 'int' && i.s.atk) {
      i.s.matk = i.s.atk;
      delete i.s.atk;
    }
  });

  if (p.skv !== 3) {
    p.skv = 3;
    p.load = [0, 1, 10, 20];
    p.sk = Array(30).fill(1);
    p.sp = Math.max(0, p.lv - 1);
  }
  p.load = p.load || [0, 1, 10, 20];
  p.sk = p.sk || Array(30).fill(1);

  if (p.qv !== 2) {
    const old = [
      'Slime',
      'Zombie',
      'Ghoul',
      'Estílis Ignis',
      'Lobo',
      'Estílis Glacies',
      'Hombre Lobo',
      'Estílis Umbra',
      'Estílis Rex',
      'Bandido',
      'Goblin',
      'Espectro',
      'Demonio',
      'Dragón Ígneo',
    ][p.q];
    p.q = old ? QS.findIndex((q) => q[1] === old) : p.q ? QS.length : 0;
    p.qn = 0;
    p.qv = 2;
  }

  p.guard = 0;
  p.thorn = 0;
  p.haste = 0;
  p.regen = 0;
  p.shield = 0;
  p.xpBoost = p.xpBoost || 0;
  p.luckBoost = p.luckBoost || 0;
  p.cds = [0, 0, 0, 0];
  p.cd = 0;
  p.buff = 0;
  return p;
}
