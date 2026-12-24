export type RaceName = 'Humano' | 'Elfo' | 'Orco' | 'No-Muerto';

export type BaseClassName = 'Guerrero' | 'Pícaro' | 'Mago' | 'Sacerdote';

export type SubClassName =
  | 'Paladín'
  | 'Berserker'
  | 'Lancero'
  | 'Asesino'
  | 'Arquero'
  | 'Corsario'
  | 'Nigromante'
  | 'Elementalista'
  | 'Cronomante'
  | 'Monje'
  | 'Druida'
  | 'Inquisidor';

export type ClassName = BaseClassName | SubClassName;

export type WeaponAnimKind = 'slash' | 'dual' | 'thrust' | 'blunt' | 'bow' | 'bolt' | 'magic' | 'fist';

export interface WeaponSpec {
  kind: WeaponAnimKind;
  isRanged: boolean;
  range: number;
  cdMult: number;
  dmgMult: number;
  label: string;
  desc: string;
  projSpeed?: number; // tiles per second for ranged weapons
  projColor?: string;
}

export type EquipSlot = 'w' | 'h' | 'a' | 's' | 'p' | 'b' | 'g' | 'z' | 'e' | 'n' | 'c';

export type StatKey =
  | 'atk'
  | 'def'
  | 'hp'
  | 'mp'
  | 'crit'
  | 'spd'
  | 'mov'
  | 'eva'
  | 'matk'
  | 'str'
  | 'agi'
  | 'int'
  | 'hpr'
  | 'mpr'
  | 'vamp'
  | 'pow'
  | 'cdr'
  | 'regen';

export type AttrKey = 'str' | 'agi' | 'int' | 'vit';

export interface Item {
  t: EquipSlot;
  wt?: string;
  lv: number;
  r: number; // 0..4 rarity
  up: number; // 0..10 upgrade level
  s: Partial<Record<StatKey, number>>;
  cls?: ClassName;
  name: string;
}

export interface QuestDef {
  id: number;
  t: 'k' | 'c'; // kill | collect
  n: string;
  c: number;
  lv: number;
  npc: number; // 1 = Pradera, 3 = Yermo
  title: string;
  text: string;
  exp: number;
}

export interface ActiveQuest {
  id: number;
  v: number;
  o?: Item[]; // reward item options once complete
}

export interface PlayerPos {
  m: number;
  x: number;
  y: number;
}

export interface Player {
  id: number;
  name: string;
  race: RaceName;
  cls: ClassName;
  specialized?: boolean;
  lv: number;
  xp: number;
  gold: number;
  free: number;
  sp: number;
  tp: number;
  at: Record<AttrKey, number>;
  sk: number[];
  skv?: number;
  load: number[];
  tal: [number, number, number];
  eq: Partial<Record<EquipSlot, Item | null>>;
  inv: Item[];
  chest: Item[];
  mat: Record<string, number>;
  stone: number;
  scroll?: number;
  pot: [number[], number[]]; // [hpPots[5], mpPots[5]]
  q: number;
  qn: number;
  q4?: number;
  n4?: number;
  qv?: number;
  done: Record<number, number>;
  act: ActiveQuest[];
  track: number | null;
  pos?: PlayerPos;
  lrw?: number;

  // Runtime state
  x: number;
  y: number;
  hp: number;
  mp: number;
  cd: number;
  cds: number[];
  buff: number;
  guard: number;
  thorn: number;
  haste: number;
  regen: number;
  shield: number;
  xpBoost?: number;
  luckBoost?: number;
  sw?: number;
}

export type SkillDmgType = 'phys' | 'mag' | 'true';

export type SkillRoleTag =
  | 'Ráfaga'
  | 'Control'
  | 'Movilidad'
  | 'Área'
  | 'Ejecución'
  | 'Soporte'
  | 'Aura';

export type SkillIconKey =
  | 'slash'
  | 'whirl'
  | 'meteor'
  | 'dash'
  | 'chain'
  | 'banner'
  | 'dagger'
  | 'fan'
  | 'trap'
  | 'shadow'
  | 'ricochet'
  | 'veil'
  | 'orb'
  | 'nova'
  | 'blink'
  | 'bolt'
  | 'rune'
  | 'judgment'
  | 'halo'
  | 'pillar'
  | 'wings'
  | 'link'
  | 'prayer'
  | 'hammer'
  | 'spear'
  | 'arrow'
  | 'volley'
  | 'anchor'
  | 'skull'
  | 'flame'
  | 'frost'
  | 'chrono'
  | 'fist'
  | 'claw'
  | 'vine'
  | 'shield'
  | 'execute'
  | 'heal';

export interface SkillInfo {
  id: number;
  t: number; // tree 0..2
  e: [string, string]; // two effect keys
  sh: number; // shape 0..5
  n: string;
  k: string; // anim key
  mp: number;
  cd: number;
  ra: number;
  ratioPct: number;
  dmgType: SkillDmgType;
  tag: SkillRoleTag;
  desc: string;
  shortDesc: string;
  icon: SkillIconKey;
  accent: string;
  bg: [string, string];
  on: boolean;
}

export interface Mob {
  name: string;
  art: string[];
  p: Record<string, string>;
  lv: number;
  spd: number;
  x: number;
  y: number;
  hx: number;
  hy: number;
  boss?: number;
  elite?: number;
  hp: number;
  max: number;
  atk: number;
  cd: number;
  aoe: number;
  dead: number;
  ag: number;
  back?: number;
  fc?: number;
  lx?: number;
  ly?: number;
  flash?: number;
  burn?: number;
  bd?: number;
  bleed?: number;
  vuln?: number;
  weak?: number;
  slow?: number;
  root?: number;
  stun?: number;
  silence?: number;
  air?: number;
  marks?: number;
  markT?: number;
  tick?: number;
}

export interface NPC {
  n: string;
  k: 'chest' | 'pot' | 'wpn' | 'arm' | 'anvil' | 'portal' | 'quest' | 'gate' | 'rift' | 'quest4' | 'mkt';
  x: number;
  y: number;
  c?: string;
}

export interface MarketItemDef {
  id:
    | 'stone1'
    | 'stone5'
    | 'reset_sk'
    | 'reset_at'
    | 'reset_cls'
    | 'xp_scroll'
    | 'xp_boost'
    | 'luck_boost'
    | 'full_heal'
    | 'mystery';
  name: string;
  category: 'Forja' | 'Pergaminos' | 'Buffs' | 'Especial';
  desc: string;
  color: string;
  priceFor: (lv: number) => number;
  reqLv?: number;
}

export interface FoeInfo {
  name: string;
  lv: number;
  hp: number;
  max: number;
  d: number;
  tot: number;
  boss?: boolean;
  elite?: boolean;
  marks?: number;
  statuses: string[];
}

export type HudStyle = 'nations' | 'compact';

export interface SetBonusTier {
  id: string;
  name: string;
  minCount: number;
  count: number;
  active: boolean;
  bonusLabel: string;
  accent: string;
}

export interface SetBonusSummary {
  tiers: SetBonusTier[];
  activeCount: number;
  atkMult: number;
  defMult: number;
  hpMult: number;
  critAdd: number;
  evaAdd: number;
  hasStarterSet: boolean;
  minRareActive: number; // -1 none, 2 raro+, 3 legendario+, 4 mítico
}

export interface GameConfig {
  fps: number;
  res: number;
  q: number; // 0 = low, 1 = high
  touch: 'auto' | 'on' | 'off';
  handed: 'left' | 'right';
  autoSave?: boolean;
  hudStyle?: HudStyle;
  hudScale?: number; // 0.85 | 1 | 1.15
  hudOpacity?: number; // 0.75 | 0.9 | 1
  showMini?: boolean;
  showQuestHud?: boolean;
  showAutoBtn?: boolean;
  hudShowLabels?: boolean;
  shadows?: boolean;
}

export interface CatalogItem {
  id: number;
  nombre: string;
  categoria: string;
  nivelRequerido: number;
  rareza: number;
  stats: Record<string, number>;
  spriteMatrix: string[][];
  colorBase: string;
  colorBorde: string;
}

export type ModalView =
  | null
  | { type: 'set' }
  | { type: 'bag' }
  | { type: 'detail'; item: Item; equipped: boolean; back?: ModalView }
  | { type: 'compare'; item: Item; back: ModalView }
  | { type: 'stats' }
  | { type: 'skills' }
  | { type: 'quests' }
  | { type: 'board'; npc: 1 | 3 }
  | { type: 'shop'; kind: 'pot' | 'wpn' | 'arm' }
  | { type: 'market' }
  | { type: 'chest' }
  | { type: 'anvil' }
  | { type: 'catalog' }
  | { type: 'save' }
  | { type: 'settings' }
  | { type: 'pause' };

export type AppScreen = 'lobby' | 'playing';

export interface HudSnapshot {
  screen: AppScreen;
  map: number;
  mapName: string;
  fps: number;
  muted: boolean;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  xp: number;
  xpNeed: number;
  gold: number;
  stone: number;
  lv: number;
  name: string;
  race: RaceName;
  cls: ClassName;
  freePoints: number;
  spPoints: number;
  tpPoints: number;
  specReady: boolean;
  shield: number;
  buffs: { key: string; label: string; t: number }[];
  skills: {
    id: number;
    name: string;
    mp: number;
    cd: number;
    maxCd: number;
    on: boolean;
    canCast: boolean;
    t: number;
    icon: SkillIconKey;
    accent: string;
    bg: [string, string];
    dmgType: SkillDmgType;
    tag: SkillRoleTag;
    shortDesc: string;
    desc: string;
    rank: number;
    dmg: number;
  }[];
  hpPots: number;
  mpPots: number;
  nearNpc: NPC | null;
  foe: FoeInfo | null;
  trackedQuest: {
    title: string;
    prog: number;
    count: number;
    done: boolean;
  } | null;
  readyQuests: number;
  gearScore: number;
  autoSave: boolean;
  autoHunt: boolean;
  banner: { text: string; color: string } | null;
  rev: number; // bumped on inventory/stat mutations
}
