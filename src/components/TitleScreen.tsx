import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  Coins,
  Flame,
  Gem,
  Plus,
  RotateCcw,
  Settings,
  Shield,
  Sparkles,
  Swords,
  Trash2,
  Upload,
  User,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { GameEngine } from '../game/engine';
import type { BaseClassName, Item, Player, RaceName } from '../game/types';
import {
  ALL_SLOTS,
  BASE_CLASSES,
  CAN,
  CLASS_META,
  CLS,
  createItem,
  DMG_TYPE_META,
  isAscendedBase,
  isSpecialized,
  PASS,
  playerSkills,
  RACES,
  RC,
  RN,
  TN,
  calcAtk,
  calcCrit,
  calcDef,
  calcEvade,
  calcGearScore,
  gearScoreTier,
  itemGearScore,
  mhp,
  mmp,
  xpNeed,
} from '../game/data';
import { HeroPreview } from './HeroPreview';
import { ItemIcon } from './ItemIcon';
import { SkillIcon } from './SkillIcon';

interface TitleScreenProps {
  engine: GameEngine;
  muted: boolean;
}

type LobbyTab = 'perfil' | 'heroes' | 'equipo' | 'habilidades' | 'ajustes';

type CrestVariant = 'rank' | 'power' | 'collection' | 'quests' | 'forge' | 'mastery';

const RACE_NAMES = Object.keys(RACES) as RaceName[];

const NAV_TABS: { id: LobbyTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'perfil', label: 'Perfil', icon: User },
  { id: 'heroes', label: 'Héroes', icon: Users },
  { id: 'equipo', label: 'Equipo', icon: Shield },
  { id: 'habilidades', label: 'Habilidades', icon: Sparkles },
  { id: 'ajustes', label: 'Ajustes', icon: Settings },
];

function getRankTitle(lv: number): { label: string; color: string } {
  if (lv >= 55) return { label: 'Mítico', color: '#ff6b6b' };
  if (lv >= 45) return { label: 'Leyenda', color: '#ff922b' };
  if (lv >= 35) return { label: 'Campeón', color: '#ffd43b' };
  if (lv >= 25) return { label: 'Caballero', color: '#74c0fc' };
  if (lv >= 15) return { label: 'Guerrero', color: '#63e6be' };
  if (lv >= 8) return { label: 'Escudero', color: '#a9e34b' };
  return { label: 'Novato', color: '#ced4da' };
}

function getHeroPower(p: Player): number {
  return Math.round(calcAtk(p) * 3.2 + calcDef(p) * 2.5 + mhp(p) * 0.28 + p.lv * 18);
}

function getTopRarity(p: Player): number {
  const vals = Object.values(p.eq || {}).map((it) => (it ? it.r : 0));
  return vals.length ? Math.max(0, ...vals) : 0;
}

function getMaxUpgrade(p: Player): number {
  const vals = [
    ...Object.values(p.eq || {}),
    ...(p.inv || []),
  ].map((it) => (it && typeof it.up === 'number' ? it.up : 0));
  return vals.length ? Math.max(0, ...vals) : 0;
}

function getCollectorTier(eqCount: number, invCount: number): string {
  const score = eqCount * 3 + invCount;
  if (score >= 48) return 'Coleccionista Maestro';
  if (score >= 34) return 'Coleccionista Experto';
  if (score >= 22) return 'Coleccionista Veterano';
  if (score >= 12) return 'Coleccionista Aprendiz';
  return 'Aventurero Inicial';
}

interface CrestBadgeProps {
  variant: CrestVariant;
  title: string;
  value: string;
  accent?: string;
}

const CrestBadge: React.FC<CrestBadgeProps> = ({ variant, title, value, accent }) => {
  const renderSvg = () => {
    switch (variant) {
      case 'rank':
        return (
          <svg width="56" height="58" viewBox="0 0 64 66" aria-hidden="true" className="drop-shadow-[0_6px_12px_rgba(0,0,0,0.65)]">
            <defs>
              <linearGradient id="cr-rank" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#63e6be" />
                <stop offset="55%" stopColor="#1c7ed6" />
                <stop offset="100%" stopColor="#0b2545" />
              </linearGradient>
              <linearGradient id="cr-gold-r" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#fff3bf" />
                <stop offset="100%" stopColor="#c99732" />
              </linearGradient>
            </defs>
            <path d="M10 18 L24 10 L32 4 L40 10 L54 18 L50 42 L32 60 L14 42 Z" fill="url(#cr-rank)" stroke="url(#cr-gold-r)" strokeWidth="2.5" strokeLinejoin="round" />
            <path d="M6 22 L17 16 L19 36 L11 38 Z" fill="#1864ab" stroke="#96f2d7" strokeWidth="1.2" opacity="0.9" />
            <path d="M58 22 L47 16 L45 36 L53 38 Z" fill="#1864ab" stroke="#96f2d7" strokeWidth="1.2" opacity="0.9" />
            <path d="M32 14 L44 21 L41 38 L32 48 L23 38 L20 21 Z" fill="#0d2a3d" stroke={accent || '#96f2d7'} strokeWidth="1.8" />
            <polygon points="32,19 38,28 32,41 26,28" fill={accent || '#63e6be'} />
            <polygon points="32,22 35,28 32,34 29,28" fill="#e6fcf5" />
          </svg>
        );
      case 'power':
        return (
          <svg width="56" height="58" viewBox="0 0 64 66" aria-hidden="true" className="drop-shadow-[0_6px_12px_rgba(0,0,0,0.65)]">
            <defs>
              <linearGradient id="cr-pow" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fff3bf" />
                <stop offset="48%" stopColor="#f59f00" />
                <stop offset="100%" stopColor="#8a4b08" />
              </linearGradient>
            </defs>
            <path d="M6 16 L18 22 L24 10 L32 20 L40 10 L46 22 L58 16 L52 44 L32 60 L12 44 Z" fill="url(#cr-pow)" stroke="#fff3bf" strokeWidth="2" strokeLinejoin="round" />
            <path d="M32 16 L46 26 L42 44 L32 52 L22 44 L18 26 Z" fill="#4f2d07" stroke="#ffd43b" strokeWidth="1.8" />
            <polygon points="32,21 35,29 43,29 37,34 39,42 32,37 25,42 27,34 21,29 29,29" fill="#ffe066" />
          </svg>
        );
      case 'collection':
        return (
          <svg width="56" height="58" viewBox="0 0 64 66" aria-hidden="true" className="drop-shadow-[0_6px_12px_rgba(0,0,0,0.65)]">
            <defs>
              <linearGradient id="cr-col" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#ffc9c9" />
                <stop offset="45%" stopColor="#d9480f" />
                <stop offset="100%" stopColor="#5f1136" />
              </linearGradient>
            </defs>
            <polygon points="32,5 54,22 48,48 32,61 16,48 10,22" fill="#3a2335" stroke="#f2cf78" strokeWidth="2.5" strokeLinejoin="round" />
            <path d="M12 24 L4 18 L10 38 Z" fill="#d4ab4e" />
            <path d="M52 24 L60 18 L54 38 Z" fill="#d4ab4e" />
            <polygon points="32,14 45,30 32,50 19,30" fill="url(#cr-col)" stroke="#ffe8a3" strokeWidth="1.6" />
            <polygon points="32,20 39,30 32,42 25,30" fill="#fff0f6" opacity="0.88" />
          </svg>
        );
      case 'quests':
        return (
          <svg width="56" height="58" viewBox="0 0 64 66" aria-hidden="true" className="drop-shadow-[0_6px_12px_rgba(0,0,0,0.65)]">
            <defs>
              <linearGradient id="cr-q" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ffe8a3" />
                <stop offset="55%" stopColor="#c99732" />
                <stop offset="100%" stopColor="#5c3d0c" />
              </linearGradient>
            </defs>
            <path d="M13 13 L32 6 L51 13 L50 38 L32 58 L14 38 Z" fill="url(#cr-q)" stroke="#fff3bf" strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M19 19 L32 14 L45 19 L44 36 L32 49 L20 36 Z" fill="#182235" stroke="#f2cf78" strokeWidth="1.5" />
            <path d="M32 20 L38 30 L32 42 L26 30 Z" fill="#74c0fc" />
            <circle cx="32" cy="30" r="3.4" fill="#fff" />
          </svg>
        );
      case 'forge':
        return (
          <svg width="56" height="58" viewBox="0 0 64 66" aria-hidden="true" className="drop-shadow-[0_6px_12px_rgba(0,0,0,0.65)]">
            <defs>
              <linearGradient id="cr-f" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#e599f7" />
                <stop offset="50%" stopColor="#9c36b5" />
                <stop offset="100%" stopColor="#3b124d" />
              </linearGradient>
            </defs>
            <path d="M10 18 Q32 4 54 18 L50 44 L32 59 L14 44 Z" fill="url(#cr-f)" stroke="#f8d4ff" strokeWidth="2" strokeLinejoin="round" />
            <path d="M18 22 L46 22 L41 42 L32 50 L23 42 Z" fill="#21102d" stroke="#f2cf78" strokeWidth="1.5" />
            <path d="M22 31 H42 L39 36 H25 Z" fill="#ced4da" stroke="#fff" strokeWidth="0.9" />
            <rect x="28" y="36" width="8" height="5" fill="#868e96" />
            <path d="M30 22 L34 29 L29 29 Z" fill="#ffe066" />
          </svg>
        );
      case 'mastery':
        return (
          <svg width="56" height="58" viewBox="0 0 64 66" aria-hidden="true" className="drop-shadow-[0_6px_12px_rgba(0,0,0,0.65)]">
            <defs>
              <linearGradient id="cr-m" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#ffec99" />
                <stop offset="50%" stopColor="#e8590c" />
                <stop offset="100%" stopColor="#6b1d0c" />
              </linearGradient>
            </defs>
            <path d="M12 16 L32 6 L52 16 L54 38 L32 59 L10 38 Z" fill="url(#cr-m)" stroke="#ffe8a3" strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M20 44 L41 19 L45 23 L24 48 Z" fill="#fff5f5" stroke="#4f170a" strokeWidth="1.2" />
            <path d="M19 37 L28 46" stroke="#f2cf78" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="43" cy="21" r="3" fill="#ffe066" />
          </svg>
        );
    }
  };

  return (
    <div className="flex flex-col items-center text-center px-1.5 py-2 rounded-md transition-colors hover:bg-white/5">
      <div className="relative flex items-center justify-center">
        {renderSvg()}
        <span
          className="absolute -bottom-1.5 px-1.5 py-0.5 rounded text-[10px] font-bold font-mono-num leading-none border border-[#f2cf78]/50 bg-[#0b1629]/95 text-[#fff3bf] whitespace-nowrap"
          style={accent ? { borderColor: `${accent}88` } : undefined}
        >
          {value}
        </span>
      </div>
      <div className="mt-2.5 text-[11px] sm:text-xs font-medium text-[#e7f0ff]/90 leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
        {title}
      </div>
    </div>
  );
};

export const TitleScreen: React.FC<TitleScreenProps> = ({ engine, muted }) => {
  const [saves, setSaves] = useState<Player[]>(() => engine.listCharacters());
  const [selectedId, setSelectedId] = useState<number | null>(() => {
    const list = engine.listCharacters();
    return list.length > 0 ? list[0].id : null;
  });
  const [creating, setCreating] = useState<boolean>(() => engine.listCharacters().length === 0);
  const [tab, setTab] = useState<LobbyTab>('perfil');

  // Character creation state
  const [name, setName] = useState('');
  const [race, setRace] = useState<RaceName>('Humano');
  const [cls, setCls] = useState<BaseClassName>('Guerrero');

  // In-app dialogs (never window.confirm / window.prompt / window.alert)
  const [deleteTarget, setDeleteTarget] = useState<Player | null>(null);
  const [restoreOpen, setRestoreOpen] = useState(false);
  const [restoreText, setRestoreText] = useState('');
  const [restoreError, setRestoreError] = useState('');
  const [autoSaveOn, setAutoSaveOn] = useState<boolean>(() => engine.cfg.autoSave !== false);
  const [shadowsOn, setShadowsOn] = useState<boolean>(() => engine.cfg.shadows !== false);

  const selectedPlayer = useMemo(
    () => saves.find((s) => s.id === selectedId) || saves[0] || null,
    [saves, selectedId]
  );

  const previewEq = useMemo(() => {
    const temp = {
      cls,
      race,
      lv: 1,
      lrw: 0,
      eq: {},
    } as unknown as Player;
    const starterWeapon = createItem(temp, 'w', 1, 0);
    return { w: starterWeapon };
  }, [cls, race]);

  const heroMetrics = useMemo(() => {
    if (!selectedPlayer) return null;
    const p = selectedPlayer;
    const eqCount = ALL_SLOTS.filter((k) => Boolean(p.eq?.[k])).length;
    const invCount = p.inv?.length || 0;
    const doneCount = Object.keys(p.done || {}).length;
    const maxUp = getMaxUpgrade(p);
    const rank = getRankTitle(p.lv);
    const power = getHeroPower(p);
    const gearScore = calcGearScore(p);
    const gsTier = gearScoreTier(gearScore);
    const topRarity = getTopRarity(p);
    const need = Math.max(1, xpNeed(p));
    const xpPct = Math.min(100, Math.round((p.xp / need) * 100));
    const ascended = isAscendedBase(p);
    const specialized = isSpecialized(p);
    const masteryLabel = ascended ? 'Ascendida' : specialized ? 'Derivada' : p.lv >= 10 ? '¡Lista!' : `Nv.${p.lv}/10`;
    const clsMeta = CLASS_META[p.cls];
    const collectorTier = getCollectorTier(eqCount, invCount);
    const activeSkills = playerSkills(p);
    return {
      eqCount,
      invCount,
      doneCount,
      maxUp,
      rank,
      power,
      gearScore,
      gsTier,
      topRarity,
      xpPct,
      need,
      ascended,
      specialized,
      masteryLabel,
      clsMeta,
      collectorTier,
      activeSkills,
      hp: mhp(p),
      mp: mmp(p),
      atk: calcAtk(p),
      def: calcDef(p),
      crit: calcCrit(p),
      eva: calcEvade(p),
    };
  }, [selectedPlayer]);

  const handleEnter = () => {
    if (deleteTarget || restoreOpen) return;
    if (!creating && selectedPlayer) {
      engine.enterWorld(selectedPlayer);
    } else {
      engine.createAndEnter(name, race, cls);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (deleteTarget || restoreOpen) {
        if (e.key === 'Escape') {
          setDeleteTarget(null);
          setRestoreOpen(false);
        }
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') {
        if (e.key === 'Enter' && creating) {
          e.preventDefault();
          engine.createAndEnter(name, race, cls);
        }
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (!creating && selectedPlayer) {
          engine.enterWorld(selectedPlayer);
        } else {
          engine.createAndEnter(name, race, cls);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [creating, selectedPlayer, name, race, cls, deleteTarget, restoreOpen, engine]);

  const confirmDelete = () => {
    if (!deleteTarget) return;
    const next = engine.deleteCharacter(deleteTarget.id);
    setSaves(next);
    setSelectedId(next[0]?.id ?? null);
    if (next.length === 0) setCreating(true);
    setDeleteTarget(null);
  };

  const handleRestore = () => {
    setRestoreError('');
    const res = engine.importCode(restoreText);
    if (!res.ok) {
      setRestoreError(res.error || 'Código inválido.');
      return;
    }
    setRestoreOpen(false);
    setRestoreText('');
  };

  const isTouchDevice =
    typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;

  const showProfile = !creating && selectedPlayer && heroMetrics;
  const frameColor = heroMetrics ? RC[heroMetrics.topRarity] || CLS[selectedPlayer!.cls]?.[0] || '#d4ab4e' : '#f2cf78';

  return (
    <div className="fixed inset-0 z-20 select-none text-[#f1f5fb]">
      {/* Atmospheric deep navy-indigo profile backdrop blending over live town */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(108deg, rgba(9,18,34,0.88) 0%, rgba(16,33,60,0.78) 46%, rgba(28,58,98,0.58) 74%, rgba(8,15,28,0.92) 100%)',
        }}
      />
      {/* Luminous steel-blue spotlight behind the hero showcase */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 46% 62% at 76% 48%, rgba(78,161,232,0.28) 0%, rgba(28,68,118,0.12) 48%, rgba(0,0,0,0) 76%)',
        }}
      />
      {/* Subtle antique gold corner glow */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 35% 32% at 24% 8%, rgba(242,207,120,0.12) 0%, rgba(0,0,0,0) 70%)',
        }}
      />

      {/* Full-viewport scrollable overlay for Android portrait/landscape & soft keyboard safety */}
      <div
        className="relative z-10 h-full w-full lobby-scroll pointer-events-auto"
        style={{
          paddingTop: 'max(0.5rem, env(safe-area-inset-top))',
          paddingBottom: 'max(0.85rem, env(safe-area-inset-bottom))',
          paddingLeft: 'max(0.65rem, env(safe-area-inset-left))',
          paddingRight: 'max(0.65rem, env(safe-area-inset-right))',
        }}
      >
        <div className="min-h-full w-full max-w-[1220px] mx-auto flex flex-col">
          {/* TOP HEADER BAR */}
          <header className="flex items-center justify-between gap-2 pb-2.5 sm:pb-3 border-b border-[#74c0fc]/20 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => {
                  if (creating && saves.length > 0) setCreating(false);
                  else if (tab !== 'perfil') setTab('perfil');
                }}
                className={`flex items-center justify-center w-9 h-9 rounded-md border border-[#74c0fc]/35 bg-[#122645]/80 text-[#cfe5ff] hover:border-[#f2cf78] hover:text-[#f2cf78] transition-colors shrink-0 ${
                  (creating && saves.length > 0) || tab !== 'perfil' ? 'cursor-pointer' : 'opacity-65'
                }`}
                aria-label="Volver"
                title="Volver"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <div className="text-[10px] uppercase tracking-[0.22em] text-[#74c0fc]/90 font-semibold leading-none">
                  Reinos de Píxel
                </div>
                <h1
                  className="font-display text-base sm:text-xl md:text-2xl font-bold tracking-[0.04em] truncate leading-tight mt-0.5"
                  style={{
                    color: '#e8eef8',
                    textShadow: '0 2px 10px rgba(0,0,0,0.75)',
                  }}
                >
                  {showProfile ? (
                    <>
                      Zona del Héroe{' '}
                      <span className="text-[#f2cf78]">{selectedPlayer!.name}</span>
                    </>
                  ) : (
                    <>
                      Forja de <span className="text-[#f2cf78]">Nuevo Héroe</span>
                    </>
                  )}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {showProfile && (
                <button
                  type="button"
                  onClick={() => setCreating(true)}
                  className="hidden sm:flex items-center gap-1.5 h-9 px-3 rounded-md border border-[#f2cf78]/50 bg-[#1a3357]/85 text-xs font-semibold text-[#f2cf78] hover:border-[#ffe066] hover:bg-[#234370] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" /> Nuevo personaje
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (showProfile) setTab('ajustes');
                  else {
                    setRestoreError('');
                    setRestoreOpen(true);
                  }
                }}
                className="flex items-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-md border border-[#74c0fc]/35 bg-[#1b3559]/75 text-xs font-medium text-[#d9e8ff] hover:border-[#f2cf78] hover:text-[#f2cf78] transition-colors cursor-pointer whitespace-nowrap"
                title={showProfile ? 'Ajustes' : 'Restaurar'}
              >
                {showProfile ? <Settings className="w-4 h-4" /> : <Upload className="w-4 h-4" />}
                <span className="hidden md:inline">{showProfile ? 'Ajustes' : 'Restaurar'}</span>
              </button>
              <button
                type="button"
                onClick={() => engine.toggleMute()}
                className="flex items-center justify-center w-9 h-9 rounded-md border border-[#74c0fc]/35 bg-[#122645]/80 text-[#e8eef8] hover:border-[#f2cf78] hover:text-[#f2cf78] transition-colors cursor-pointer"
                aria-label={muted ? 'Activar sonido' : 'Silenciar'}
                title={muted ? 'Activar sonido' : 'Silenciar'}
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>
          </header>

          {/* MAIN CONTENT AREA */}
          {showProfile ? (
            <div className="flex-1 flex flex-col md:flex-row gap-3 md:gap-4 pt-3 min-h-0">
              {/* LEFT NAVIGATION RAIL (vertical on desktop, horizontal scrollable bar on mobile) */}
              <nav
                aria-label="Secciones del perfil"
                className="flex md:flex-col gap-1 overflow-x-auto md:overflow-visible pb-1 md:pb-0 md:w-36 lg:w-40 shrink-0 no-scrollbar"
              >
                {NAV_TABS.map((item) => {
                  const Icon = item.icon;
                  const active = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setTab(item.id)}
                      className={`relative flex items-center gap-2 px-3 py-2 md:py-2.5 text-xs sm:text-[13px] font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 md:w-full text-left ${
                        active
                          ? 'text-[#0a1628]'
                          : 'text-[#c9dcf7]/85 hover:text-white bg-[#10213d]/45 md:bg-transparent rounded-md md:rounded-none md:border-b md:border-[#74c0fc]/15'
                      }`}
                      style={
                        active
                          ? {
                              background:
                                'linear-gradient(90deg, rgba(64,132,204,0.88) 0%, rgba(124,198,255,0.96) 82%, rgba(206,238,255,0.98) 100%)',
                              boxShadow: '0 0 18px rgba(116,192,252,0.45)',
                              clipPath: 'polygon(0 0, 91% 0, 100% 50%, 91% 100%, 0 100%)',
                            }
                          : undefined
                      }
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
                {/* Extra visual spacer info on desktop */}
                <div className="hidden md:flex flex-col mt-auto pt-3 border-t border-[#74c0fc]/15 px-2 text-[11px] text-[#9eb9de]/80 gap-1">
                  <div className="flex items-center justify-between">
                    <span>Héroes</span>
                    <span className="font-mono-num text-[#f2cf78]">{saves.length}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Nivel máx.</span>
                    <span className="font-mono-num text-[#e7f0ff]">60</span>
                  </div>
                </div>
              </nav>

              {/* CENTER PROFILE / TAB PANEL */}
              <main className="flex-1 min-w-0 flex flex-col gap-3 animate-fade-in">
                {/* Mobile-only compact hero showcase strip right on top of Perfil */}
                {tab === 'perfil' && (
                  <div className="md:hidden flex items-center gap-3 rounded-lg border border-[#74c0fc]/30 bg-[#0d1c34]/75 px-3 py-2">
                    <div className="relative shrink-0">
                      <div
                        className="absolute inset-0 rounded-full pointer-events-none"
                        style={{
                          background: 'radial-gradient(circle, rgba(116,192,252,0.3) 0%, rgba(0,0,0,0) 70%)',
                        }}
                      />
                      <HeroPreview
                        cls={selectedPlayer!.cls}
                        race={selectedPlayer!.race}
                        eq={selectedPlayer!.eq || {}}
                        width={92}
                        height={114}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-display text-base font-bold text-[#f7ecc9] truncate">
                        {selectedPlayer!.name}
                      </div>
                      <div className="text-[11px] text-[#74c0fc] font-semibold truncate">
                        Nv.{selectedPlayer!.lv} · {selectedPlayer!.race} · {selectedPlayer!.cls}
                        {heroMetrics.ascended ? ' (Asc.)' : ''}
                      </div>
                      <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-[#e7f0ff]/85 font-mono-num">
                        <span
                          className="inline-flex items-center gap-1 font-bold"
                          style={{ color: heroMetrics.gsTier.color }}
                        >
                          <Shield className="w-3 h-3" /> GS {heroMetrics.gearScore}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Flame className="w-3 h-3 text-[#ff922b]" /> {heroMetrics.power}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Coins className="w-3 h-3 text-[#ffd43b]" /> {selectedPlayer!.gold}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Gem className="w-3 h-3 text-[#74c0fc]" /> {selectedPlayer!.stone || 0}
                        </span>
                      </div>
                      <div className="mt-1 text-[10px] text-[#c9dcf7]/60">
                        Desliza al héroe para girar
                      </div>
                    </div>
                  </div>
                )}

                {tab === 'perfil' && (
                  <div className="flex flex-col gap-3">
                    {/* HERO IDENTITY PLAQUE */}
                    <div className="rounded-lg border border-[#74c0fc]/25 bg-[#0c1a30]/70 px-3.5 py-3 shadow-[0_12px_32px_rgba(0,0,0,0.4)]">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          {/* Ornate framed class emblem */}
                          <div
                            className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-lg flex items-center justify-center shrink-0 border-2 bg-[#091426]"
                            style={{
                              borderColor: frameColor,
                              boxShadow: `0 0 14px ${frameColor}55, inset 0 0 10px ${CLS[selectedPlayer!.cls]?.[0] || '#d4ab4e'}44`,
                            }}
                          >
                            <div
                              className="w-10 h-10 sm:w-11 sm:h-11 rounded-md flex items-center justify-center font-display text-lg font-bold text-[#fff8e1] border border-white/25"
                              style={{
                                background: `linear-gradient(135deg, ${CLS[selectedPlayer!.cls]?.[0] || '#d4ab4e'} 0%, #10203a 100%)`,
                              }}
                            >
                              {selectedPlayer!.name.slice(0, 1).toUpperCase()}
                            </div>
                            <span
                              className="absolute -bottom-1.5 px-1.5 py-0.5 rounded text-[9px] font-bold font-mono-num bg-[#0b1629] border leading-none"
                              style={{ borderColor: heroMetrics.rank.color, color: heroMetrics.rank.color }}
                            >
                              {heroMetrics.rank.label}
                            </span>
                          </div>

                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-display text-lg sm:text-xl font-bold text-white truncate tracking-wide">
                                {selectedPlayer!.name}
                              </span>
                              <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded bg-[#183153] border border-[#74c0fc]/35 text-[#9ad1ff]">
                                {heroMetrics.clsMeta.role}
                              </span>
                            </div>
                            <div className="text-xs text-[#c9dcf7]/90 font-mono-num mt-0.5">
                              Nv.{selectedPlayer!.lv} · {selectedPlayer!.race} · {selectedPlayer!.cls}
                              {heroMetrics.ascended ? ' · Ascendido' : ''}
                            </div>
                            <div className="text-[11px] text-[#f2cf78]/90 mt-0.5 truncate">
                              {heroMetrics.clsMeta.tag}
                            </div>
                          </div>
                        </div>

                        {/* Top-right real resource counters */}
                        <div className="hidden sm:flex items-center gap-3 shrink-0 pt-0.5">
                          <div className="flex flex-col items-center">
                            <span
                              className="flex items-center gap-1 text-sm font-bold font-mono-num"
                              style={{ color: heroMetrics.gsTier.color }}
                            >
                              <Shield className="w-4 h-4" />
                              {heroMetrics.gearScore}
                            </span>
                            <span className="text-[10px] text-[#9eb9de]">GS</span>
                          </div>
                          <div className="flex flex-col items-center">
                            <span className="flex items-center gap-1 text-sm font-bold font-mono-num text-[#ffd8a8]">
                              <Flame className="w-4 h-4 text-[#ff922b]" />
                              {heroMetrics.power}
                            </span>
                            <span className="text-[10px] text-[#9eb9de]">Poder</span>
                          </div>
                          <div className="flex flex-col items-center">
                            <span className="flex items-center gap-1 text-sm font-bold font-mono-num text-[#ffe066]">
                              <Coins className="w-4 h-4 text-[#ffd43b]" />
                              {selectedPlayer!.gold}
                            </span>
                            <span className="text-[10px] text-[#9eb9de]">Oro</span>
                          </div>
                          <div className="flex flex-col items-center">
                            <span className="flex items-center gap-1 text-sm font-bold font-mono-num text-[#a5d8ff]">
                              <Gem className="w-4 h-4 text-[#74c0fc]" />
                              {selectedPlayer!.stone || 0}
                            </span>
                            <span className="text-[10px] text-[#9eb9de]">Piedras</span>
                          </div>
                        </div>
                      </div>

                      {/* Subtle XP & passive bar */}
                      <div className="mt-3 pt-2.5 border-t border-[#74c0fc]/15 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between text-[10.5px] text-[#c9dcf7]/85 font-mono-num mb-1">
                            <span>Experiencia</span>
                            <span>
                              {selectedPlayer!.xp} / {heroMetrics.need} ({heroMetrics.xpPct}%)
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-[#091324] overflow-hidden border border-[#74c0fc]/20">
                            <div
                              className="h-full rounded-full transition-all"
                              style={{
                                width: `${heroMetrics.xpPct}%`,
                                background: 'linear-gradient(90deg, #339af0 0%, #f2cf78 100%)',
                              }}
                            />
                          </div>
                        </div>
                        <div className="text-[11px] text-[#f2cf78]/90 sm:text-right shrink-0">
                          {PASS[selectedPlayer!.cls][0]}
                        </div>
                      </div>
                    </div>

                    {/* 6 SCULPTED CREST BADGES (3x2 grid from real player stats) */}
                    <div className="rounded-lg border border-[#74c0fc]/20 bg-[#0b182e]/62 px-2.5 py-3 shadow-[0_10px_28px_rgba(0,0,0,0.35)]">
                      <div className="grid grid-cols-3 gap-x-2 gap-y-2.5 sm:gap-x-4 sm:gap-y-3">
                        <CrestBadge
                          variant="rank"
                          title="Rango actual"
                          value={heroMetrics.rank.label}
                          accent={heroMetrics.rank.color}
                        />
                        <CrestBadge
                          variant="power"
                          title="Nivel del héroe"
                          value={`Nv.${selectedPlayer!.lv}`}
                          accent="#ffd43b"
                        />
                        <CrestBadge
                          variant="collection"
                          title="Equipo"
                          value={`${heroMetrics.eqCount}/11`}
                          accent="#ff8787"
                        />
                        <CrestBadge
                          variant="quests"
                          title="Misiones"
                          value={`${heroMetrics.doneCount}`}
                          accent="#74c0fc"
                        />
                        <CrestBadge
                          variant="forge"
                          title="Forja máx."
                          value={`+${heroMetrics.maxUp}`}
                          accent="#e599f7"
                        />
                        <CrestBadge
                          variant="mastery"
                          title="Clase"
                          value={heroMetrics.masteryLabel}
                          accent="#ff922b"
                        />
                      </div>

                      {/* Quick hero switcher row + collector ribbon */}
                      <div className="mt-3 pt-2.5 border-t border-[#74c0fc]/15 flex flex-wrap items-center justify-between gap-2 px-1">
                        <div className="flex items-center gap-1.5 min-w-0 overflow-x-auto no-scrollbar">
                          {saves.slice(0, 5).map((s) => {
                            const active = s.id === selectedPlayer!.id;
                            return (
                              <button
                                key={s.id}
                                type="button"
                                onClick={() => setSelectedId(s.id)}
                                className={`flex items-center gap-1.5 px-2 py-1 rounded-md border text-[11px] font-medium transition-colors cursor-pointer shrink-0 ${
                                  active
                                    ? 'border-[#f2cf78] bg-[#1e3a60] text-[#fff3bf]'
                                    : 'border-[#74c0fc]/25 bg-[#0e1f38]/80 text-[#c9dcf7]/80 hover:border-[#74c0fc]/65'
                                }`}
                                title={`${s.name} · Nv.${s.lv} ${s.cls}`}
                              >
                                <span
                                  className="w-2.5 h-2.5 rounded-full border border-white/40 shrink-0"
                                  style={{ backgroundColor: CLS[s.cls]?.[0] || '#d4ab4e' }}
                                />
                                <span className="max-w-[72px] truncate">{s.name}</span>
                              </button>
                            );
                          })}
                          {saves.length > 5 && (
                            <button
                              type="button"
                              onClick={() => setTab('heroes')}
                              className="px-2 py-1 rounded-md border border-[#74c0fc]/25 text-[11px] text-[#74c0fc] hover:text-white cursor-pointer shrink-0"
                            >
                              +{saves.length - 5}
                            </button>
                          )}
                        </div>
                        <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded border border-[#74c0fc]/30 bg-[#102442]/80 text-[10.5px] font-semibold text-[#9ad1ff]">
                          <Shield className="w-3 h-3 text-[#74c0fc]" />
                          {heroMetrics.collectorTier}
                        </div>
                      </div>
                    </div>

                    {/* PRIMARY ACTION BAR */}
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={handleEnter}
                        className="rpg-btn flex-1 min-w-[165px] py-3 px-5 rounded-md font-display font-bold tracking-[0.08em] text-sm uppercase text-[#14110b] cursor-pointer whitespace-nowrap"
                        style={{
                          background: 'linear-gradient(180deg, #f5d882 0%, #c99632 100%)',
                          boxShadow: '0 6px 20px rgba(212,171,78,0.34), inset 0 1px 0 rgba(255,255,255,0.55)',
                        }}
                      >
                        Entrar al mundo
                      </button>
                      <button
                        type="button"
                        onClick={() => setCreating(true)}
                        className="rpg-btn flex items-center justify-center gap-1.5 py-3 px-4 rounded-md border border-[#74c0fc]/45 bg-[#152d50]/90 text-xs font-semibold text-[#d9ecff] hover:border-[#f2cf78] hover:text-[#f2cf78] cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Plus className="w-4 h-4" /> Nuevo personaje
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRestoreError('');
                          setRestoreOpen(true);
                        }}
                        className="rpg-btn flex items-center justify-center gap-1.5 py-3 px-3.5 rounded-md border border-[#74c0fc]/30 bg-[#10213d]/85 text-xs font-medium text-[#c9dcf7] hover:border-[#f2cf78] hover:text-[#f2cf78] cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Upload className="w-3.5 h-3.5" /> Restaurar
                      </button>
                    </div>

                    {/* Compact bottom stats line matching screenshot footer feel */}
                    <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-[#c9dcf7]/80 font-mono-num">
                      <div className="flex items-center gap-3">
                        <span>HP <strong className="text-white">{heroMetrics.hp}</strong></span>
                        <span>ATQ <strong className="text-[#ffd8a8]">{heroMetrics.atk}</strong></span>
                        <span>DEF <strong className="text-[#a5d8ff]">{heroMetrics.def}</strong></span>
                      </div>
                      <div>
                        Mochila: <strong className="text-[#f2cf78]">{heroMetrics.invCount}</strong> objetos ·
                        Armas: <span className="text-[#e7f0ff]">{CAN[selectedPlayer!.cls].slice(0, 3).join(', ')}</span>
                      </div>
                    </div>
                  </div>
                )}

                {tab === 'heroes' && (
                  <div className="rounded-lg border border-[#74c0fc]/25 bg-[#0b182e]/78 p-3.5 flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-display text-base font-bold text-[#f2cf78]">
                        Tus héroes guardados ({saves.length})
                      </h2>
                      <button
                        type="button"
                        onClick={() => setCreating(true)}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#f2cf78]/50 bg-[#1a3357] text-xs font-semibold text-[#f2cf78] hover:bg-[#234370] cursor-pointer whitespace-nowrap"
                      >
                        <Plus className="w-3.5 h-3.5" /> Nuevo
                      </button>
                    </div>

                    <div className="space-y-2 max-h-[300px] overflow-y-auto rpg-scroll pr-1">
                      {saves.map((s) => {
                        const active = s.id === selectedPlayer!.id;
                        const rank = getRankTitle(s.lv);
                        return (
                          <div
                            key={s.id}
                            onClick={() => setSelectedId(s.id)}
                            className={`flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-md border transition-colors cursor-pointer ${
                              active
                                ? 'border-[#f2cf78] bg-[#1a3357]/95 text-white'
                                : 'border-[#74c0fc]/20 bg-[#0e1f38]/80 text-[#c9dcf7] hover:border-[#74c0fc]/55'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div
                                className="w-9 h-9 rounded-md flex items-center justify-center font-display font-bold text-sm text-white border border-white/25 shrink-0"
                                style={{ backgroundColor: CLS[s.cls]?.[0] || '#d4ab4e' }}
                              >
                                {s.name.slice(0, 1).toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="text-sm font-bold truncate">{s.name}</span>
                                  <span
                                    className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#091426] border"
                                    style={{ borderColor: `${rank.color}77`, color: rank.color }}
                                  >
                                    {rank.label}
                                  </span>
                                </div>
                                <div className="text-[11px] text-[#9eb9de] font-mono-num truncate">
                                  Nv.{s.lv} · {s.race} · {s.cls} · {s.gold} oro
                                </div>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeleteTarget(s);
                              }}
                              className="p-2 rounded text-[#c9dcf7]/50 hover:text-[#ff6b6b] hover:bg-[#ff6b6b]/10 transition-colors cursor-pointer shrink-0"
                              title="Eliminar personaje"
                              aria-label={`Eliminar ${s.name}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={handleEnter}
                        className="rpg-btn flex-1 min-w-[160px] py-2.5 px-4 rounded-md font-display font-bold text-sm uppercase tracking-[0.07em] text-[#14110b] cursor-pointer"
                        style={{ background: 'linear-gradient(180deg, #f5d882 0%, #c99632 100%)' }}
                      >
                        Entrar con {selectedPlayer!.name}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRestoreError('');
                          setRestoreOpen(true);
                        }}
                        className="rpg-btn flex items-center gap-1.5 py-2.5 px-3.5 rounded-md border border-[#74c0fc]/35 bg-[#122645] text-xs text-[#d9e8ff] hover:border-[#f2cf78] cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" /> Restaurar
                      </button>
                    </div>
                  </div>
                )}

                {tab === 'equipo' && (
                  <div className="rounded-lg border border-[#74c0fc]/25 bg-[#0b182e]/78 p-3.5 flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <h2 className="font-display text-base font-bold text-[#f2cf78]">
                        Equipo y estadísticas
                      </h2>
                      <span className="text-[11px] font-mono-num font-bold" style={{ color: heroMetrics.gsTier.color }}>
                        GS {heroMetrics.gearScore} ({heroMetrics.gsTier.label}) · {heroMetrics.eqCount}/11 ranuras
                      </span>
                    </div>

                    {/* Derived stat strip */}
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                      {[
                        ['HP', heroMetrics.hp, '#ff8787'],
                        ['MP', heroMetrics.mp, '#74c0fc'],
                        ['ATQ', heroMetrics.atk, '#ffc078'],
                        ['DEF', heroMetrics.def, '#a5d8ff'],
                        ['CRIT', `${heroMetrics.crit}%`, '#ffe066'],
                        ['EVA', `${heroMetrics.eva}%`, '#63e6be'],
                      ].map(([label, val, col]) => (
                        <div
                          key={label as string}
                          className="rounded-md border border-[#74c0fc]/20 bg-[#0d1c34]/90 px-2 py-1.5 text-center"
                        >
                          <div className="text-[10px] text-[#9eb9de]">{label}</div>
                          <div className="text-sm font-bold font-mono-num" style={{ color: col as string }}>
                            {val}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* 11-slot gear grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                      {ALL_SLOTS.map((slot) => {
                        const it: Item | null | undefined = selectedPlayer!.eq?.[slot];
                        const rCol = it ? RC[it.r] || RC[0] : '#2c4263';
                        return (
                          <div
                            key={slot}
                            className="flex items-center gap-2 rounded-md border bg-[#0d1c34]/85 p-2 min-w-0"
                            style={{ borderColor: it ? `${rCol}88` : 'rgba(116,192,252,0.18)' }}
                          >
                            <div
                              className="w-9 h-9 rounded flex items-center justify-center shrink-0 border bg-[#081222]"
                              style={{ borderColor: it ? rCol : 'rgba(116,192,252,0.15)' }}
                            >
                              {it ? (
                                <ItemIcon item={it} size={28} />
                              ) : (
                                <span className="text-[9px] text-[#6d87ad] uppercase">{slot}</span>
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="text-[10px] text-[#9eb9de] leading-none">{TN[slot]}</div>
                              {it ? (
                                <>
                                  <div
                                    className="text-[11px] font-semibold truncate mt-0.5"
                                    style={{ color: rCol }}
                                  >
                                    {it.name}{it.up ? ` +${it.up}` : ''}
                                  </div>
                                  <div className="text-[9.5px] text-[#c9dcf7]/65 font-mono-num">
                                    Nv.{it.lv} · {RN[it.r]} · GS {itemGearScore(it)}
                                  </div>
                                </>
                              ) : (
                                <div className="text-[11px] text-[#6d87ad] mt-0.5">Vacío</div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="text-[11px] text-[#f2cf78]/90 pt-1 border-t border-[#74c0fc]/15">
                      Armas permitidas ({selectedPlayer!.cls}):{' '}
                      <span className="text-[#e7f0ff]/90">{CAN[selectedPlayer!.cls].join(', ')}</span>
                    </div>
                  </div>
                )}

                {tab === 'habilidades' && (
                  <div className="rounded-lg border border-[#74c0fc]/25 bg-[#0b182e]/78 p-3.5 flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <h2 className="font-display text-base font-bold text-[#f2cf78]">
                        Habilidades equipadas
                      </h2>
                      <span className="text-[11px] text-[#9ad1ff]">
                        {selectedPlayer!.cls} · {heroMetrics.clsMeta.role}
                      </span>
                    </div>

                    <div className="rounded-md border border-[#f2cf78]/30 bg-[#142642]/80 px-3 py-2 text-xs text-[#ffe8a3]">
                      <span className="font-semibold text-[#f2cf78]">Pasiva de clase: </span>
                      {PASS[selectedPlayer!.cls][0]}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {heroMetrics.activeSkills.map((s, idx) => {
                        const meta = DMG_TYPE_META[s.dmgType];
                        return (
                          <div
                            key={`${s.id}-${idx}`}
                            className="flex items-start gap-2.5 rounded-md border border-[#74c0fc]/25 bg-[#0d1c34]/90 p-2.5"
                          >
                            <SkillIcon
                              icon={s.icon}
                              accent={s.accent}
                              bg={s.bg}
                              dmgType={s.dmgType}
                              size={46}
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-1.5">
                                <span className="text-xs font-bold text-white truncate">
                                  {idx + 1}. {s.n}
                                </span>
                                <span
                                  className="text-[9.5px] font-semibold px-1.5 py-0.5 rounded shrink-0 border"
                                  style={{
                                    color: meta.color,
                                    borderColor: `${meta.color}55`,
                                    backgroundColor: `${meta.color}18`,
                                  }}
                                >
                                  {meta.short}
                                </span>
                              </div>
                              <div className="mt-0.5 flex items-center gap-2 text-[10.5px] font-mono-num text-[#9eb9de]">
                                <span>{s.ratioPct}%</span>
                                <span>MP {s.mp}</span>
                                <span>CD {s.cd}s</span>
                                <span className="text-[#74c0fc]">{s.tag}</span>
                              </div>
                              <p className="mt-1 text-[11px] text-[#d5e3f7]/85 leading-snug">
                                {s.shortDesc}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {tab === 'ajustes' && (
                  <div className="rounded-lg border border-[#74c0fc]/25 bg-[#0b182e]/78 p-4 flex flex-col gap-3">
                    <h2 className="font-display text-base font-bold text-[#f2cf78]">
                      Ajustes y respaldo
                    </h2>
                    <div className="flex items-center justify-between gap-3 rounded-md border border-[#74c0fc]/20 bg-[#0d1c34]/90 p-3">
                      <div>
                        <div className="text-sm font-semibold text-white">Guardado automático en tiempo real</div>
                        <div className="text-xs text-[#9eb9de]">
                          Guarda automáticamente tu progreso, posición e inventario mientras juegas.
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const next = !autoSaveOn;
                          setAutoSaveOn(next);
                          engine.setConfig({ autoSave: next });
                        }}
                        className={`px-3 py-2 rounded-md border text-xs font-semibold cursor-pointer whitespace-nowrap ${
                          autoSaveOn
                            ? 'border-[#63e6be]/60 bg-[#122b26] text-[#63e6be]'
                            : 'border-[#74c0fc]/35 bg-[#152d50] text-[#c9dcf7]'
                        }`}
                      >
                        {autoSaveOn ? 'Activo' : 'Manual'}
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-3 rounded-md border border-[#74c0fc]/20 bg-[#0d1c34]/90 p-3">
                      <div>
                        <div className="text-sm font-semibold text-white">Sombras en el mapa</div>
                        <div className="text-xs text-[#9eb9de]">
                          Desactiva las sombras para mejorar el rendimiento en dispositivos gama baja.
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const next = !shadowsOn;
                          setShadowsOn(next);
                          engine.setConfig({ shadows: next });
                        }}
                        className={`px-3 py-2 rounded-md border text-xs font-semibold cursor-pointer whitespace-nowrap ${
                          shadowsOn
                            ? 'border-[#63e6be]/60 bg-[#122b26] text-[#63e6be]'
                            : 'border-[#74c0fc]/35 bg-[#152d50] text-[#c9dcf7]'
                        }`}
                      >
                        {shadowsOn ? 'Activadas' : 'Desactivadas'}
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-3 rounded-md border border-[#74c0fc]/20 bg-[#0d1c34]/90 p-3">
                      <div>
                        <div className="text-sm font-semibold text-white">Audio del juego</div>
                        <div className="text-xs text-[#9eb9de]">
                          Efectos de combate, habilidades y sonido del entorno.
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => engine.toggleMute()}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#74c0fc]/40 bg-[#152d50] text-xs font-semibold text-white hover:border-[#f2cf78] cursor-pointer whitespace-nowrap"
                      >
                        {muted ? <VolumeX className="w-4 h-4 text-[#ff8787]" /> : <Volume2 className="w-4 h-4 text-[#63e6be]" />}
                        {muted ? 'Silenciado' : 'Activo'}
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-3 rounded-md border border-[#74c0fc]/20 bg-[#0d1c34]/90 p-3">
                      <div>
                        <div className="text-sm font-semibold text-white">Restaurar partida</div>
                        <div className="text-xs text-[#9eb9de]">
                          Carga un héroe usando tu código de respaldo exportado.
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setRestoreError('');
                          setRestoreOpen(true);
                        }}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#f2cf78]/50 bg-[#1a3357] text-xs font-semibold text-[#f2cf78] hover:bg-[#234370] cursor-pointer whitespace-nowrap"
                      >
                        <Upload className="w-4 h-4" /> Importar
                      </button>
                    </div>

                    <div className="rounded-md border border-[#74c0fc]/20 bg-[#0d1c34]/90 p-3">
                      <div className="text-sm font-semibold text-white mb-1">Controles</div>
                      <p className="text-xs text-[#c9dcf7]/85 leading-relaxed">
                        {isTouchDevice
                          ? 'Usa el joystick izquierdo para moverte, los botones derechos para atacar y lanzar habilidades (mantén pulsada una habilidad para leer su descripción), y toca NPCs, portales o el yunque para interactuar.'
                          : 'WASD o Flechas para moverte · Espacio o clic para atacar · Teclas 1–4 para habilidades · F para interactuar con NPCs, portales y el yunque · Esc para pausar.'}
                      </p>
                    </div>
                  </div>
                )}
              </main>

              {/* RIGHT HERO SHOWCASE (desktop/landscape tall centerpiece matching screenshot) */}
              <aside className="hidden md:flex flex-col items-center justify-center relative md:w-[235px] lg:w-[285px] xl:w-[320px] shrink-0">
                <div className="relative flex flex-col items-center justify-center py-4 w-full">
                  {/* Soft vertical glow arch behind the character */}
                  <div
                    className="absolute w-56 h-72 rounded-full pointer-events-none"
                    style={{
                      background:
                        'radial-gradient(ellipse at center, rgba(116,192,252,0.28) 0%, rgba(242,207,120,0.08) 48%, rgba(0,0,0,0) 74%)',
                    }}
                  />
                  <HeroPreview
                    cls={selectedPlayer!.cls}
                    race={selectedPlayer!.race}
                    eq={selectedPlayer!.eq || {}}
                    width={216}
                    height={270}
                    className="lg:w-[244px]! lg:h-[305px]! relative z-10"
                  />
                  {/* Decorative base line & drag hint */}
                  <div className="w-40 h-px mt-1 bg-gradient-to-r from-transparent via-[#f2cf78]/65 to-transparent" />
                  <div className="mt-1.5 text-[11px] font-display tracking-[0.14em] uppercase text-[#f2cf78]/90">
                    {selectedPlayer!.cls}
                  </div>
                  <div className="text-[10.5px] text-[#c9dcf7]/65 mt-0.5">
                    Arrastra al héroe para girar
                  </div>
                </div>
              </aside>

              {/* FAR-RIGHT SLIM SHORTCUT RAIL on extra wide screens (echoing reference right rail) */}
              <aside className="hidden xl:flex flex-col items-center justify-center gap-5 w-14 shrink-0 border-l border-[#74c0fc]/15 pl-2 text-[#cfe5ff]/85">
                <button
                  type="button"
                  onClick={() => setTab('heroes')}
                  className={`flex flex-col items-center gap-1 cursor-pointer transition-colors ${tab === 'heroes' ? 'text-[#f2cf78]' : 'hover:text-white'}`}
                  title="Héroes"
                >
                  <Users className="w-5 h-5" />
                  <span className="text-[10px]">Héroes</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('equipo')}
                  className={`flex flex-col items-center gap-1 cursor-pointer transition-colors ${tab === 'equipo' ? 'text-[#f2cf78]' : 'hover:text-white'}`}
                  title="Equipo"
                >
                  <Shield className="w-5 h-5" />
                  <span className="text-[10px]">Equipo</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('habilidades')}
                  className={`flex flex-col items-center gap-1 cursor-pointer transition-colors ${tab === 'habilidades' ? 'text-[#f2cf78]' : 'hover:text-white'}`}
                  title="Habilidades"
                >
                  <Swords className="w-5 h-5" />
                  <span className="text-[10px]">Skills</span>
                </button>
              </aside>
            </div>
          ) : (
            /* CHARACTER CREATION VIEW (matching deep navy-indigo + gold showcase look) */
            <div className="flex-1 flex flex-col md:flex-row items-stretch md:items-center gap-4 pt-3 pb-2 max-w-5xl w-full mx-auto animate-panel-in">
              {/* Left Creation Form */}
              <div className="flex-1 min-w-0 rounded-lg border border-[#74c0fc]/30 bg-[#0b182e]/82 shadow-[0_20px_50px_rgba(0,0,0,0.55)] p-4 sm:p-5 flex flex-col gap-3.5">
                {/* Mobile compact preview */}
                <div className="flex md:hidden items-center gap-3 rounded-md border border-[#74c0fc]/25 bg-[#091426]/80 px-3 py-2">
                  <HeroPreview
                    cls={cls}
                    race={race}
                    eq={previewEq}
                    width={84}
                    height={104}
                  />
                  <div className="min-w-0">
                    <div className="font-display text-base font-bold text-[#f2cf78] truncate">
                      {name.trim() || 'Héroe'}
                    </div>
                    <div className="text-xs text-[#e7f0ff]/85">
                      {race} · {cls}
                    </div>
                    <div className="text-[10px] text-[#9eb9de] mt-0.5">
                      Desliza hacia los lados para girar
                    </div>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="hero-name"
                    className="block text-[11px] uppercase tracking-[0.16em] text-[#74c0fc] font-semibold mb-1"
                  >
                    Nombre del héroe
                  </label>
                  <input
                    id="hero-name"
                    type="text"
                    maxLength={12}
                    autoComplete="off"
                    enterKeyHint="done"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    onFocus={(e) => {
                      const el = e.currentTarget;
                      window.setTimeout(() => el.scrollIntoView({ block: 'center', behavior: 'smooth' }), 220);
                    }}
                    placeholder="Ej. Aldric"
                    className="w-full px-3 py-2.5 rounded-md border border-[#74c0fc]/30 bg-[#081222] text-base sm:text-sm text-white placeholder-[#9eb9de]/45 focus:outline-none focus:border-[#f2cf78] select-text"
                  />
                </div>

                <div>
                  <div className="text-[11px] uppercase tracking-[0.16em] text-[#74c0fc] font-semibold mb-1.5">
                    Raza
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {RACE_NAMES.map((r) => {
                      const active = race === r;
                      return (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setRace(r)}
                          className={`px-2 py-2 sm:py-1.5 rounded-md border text-center transition-colors cursor-pointer ${
                            active
                              ? 'border-[#f2cf78] bg-[#1e3a60] text-white'
                              : 'border-[#74c0fc]/20 bg-[#10213d]/80 text-[#c9dcf7]/85 hover:border-[#74c0fc]/55'
                          }`}
                        >
                          <div className="text-xs font-semibold flex items-center justify-center gap-1">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: RACES[r][0] }}
                            />
                            <span className="truncate">{r}</span>
                          </div>
                          <div className="text-[10px] text-[#f2cf78]/90 mt-0.5 truncate">
                            {RACES[r][1]}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] uppercase tracking-[0.16em] text-[#74c0fc] font-semibold mb-1.5">
                    Clase inicial
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {BASE_CLASSES.map((c) => {
                      const active = cls === c;
                      return (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setCls(c)}
                          className={`px-2 py-2 sm:py-1.5 rounded-md border text-center transition-colors cursor-pointer ${
                            active
                              ? 'border-[#f2cf78] bg-[#1e3a60] text-white'
                              : 'border-[#74c0fc]/20 bg-[#10213d]/80 text-[#c9dcf7]/85 hover:border-[#74c0fc]/55'
                          }`}
                        >
                          <div className="text-xs font-semibold flex items-center justify-center gap-1">
                            <span
                              className="w-2 h-2 rounded-sm shrink-0"
                              style={{ backgroundColor: CLS[c][0] }}
                            />
                            <span>{c}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-2 rounded-md border border-[#74c0fc]/20 bg-[#0d1c34]/85 px-3 py-2 space-y-1">
                    <div className="text-xs text-[#e7f0ff]/90">{PASS[cls][0]}</div>
                    <div className="text-[11px] text-[#f2cf78]">
                      Armas: <span className="text-[#c9dcf7]">{CAN[cls].join(', ')}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleEnter}
                    className="rpg-btn flex-1 min-w-[160px] py-3 px-5 rounded-md font-display font-bold tracking-[0.08em] text-sm uppercase text-[#14110b] cursor-pointer whitespace-nowrap"
                    style={{
                      background: 'linear-gradient(180deg, #f5d882 0%, #c99632 100%)',
                      boxShadow: '0 6px 20px rgba(212,171,78,0.34), inset 0 1px 0 rgba(255,255,255,0.55)',
                    }}
                  >
                    Entrar al mundo
                  </button>
                  {saves.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setCreating(false)}
                      className="rpg-btn flex items-center justify-center gap-1.5 py-3 px-3.5 rounded-md border border-[#74c0fc]/35 bg-[#122645] text-xs font-medium text-[#d9e8ff] hover:border-[#f2cf78] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Volver
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setRestoreError('');
                      setRestoreOpen(true);
                    }}
                    className="rpg-btn flex items-center justify-center gap-1.5 py-3 px-3.5 rounded-md border border-[#74c0fc]/30 bg-[#10213d] text-xs text-[#c9dcf7] hover:border-[#f2cf78] hover:text-[#f2cf78] cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Upload className="w-3.5 h-3.5" /> Restaurar
                  </button>
                </div>
              </div>

              {/* Desktop Hero Showcase */}
              <div className="hidden md:flex flex-col items-center justify-center relative w-[280px] lg:w-[320px] shrink-0">
                <div
                  className="absolute w-60 h-72 rounded-full pointer-events-none"
                  style={{
                    background:
                      'radial-gradient(ellipse at center, rgba(116,192,252,0.3) 0%, rgba(242,207,120,0.08) 50%, rgba(0,0,0,0) 74%)',
                  }}
                />
                <HeroPreview
                  cls={cls}
                  race={race}
                  eq={previewEq}
                  width={220}
                  height={275}
                  className="relative z-10"
                />
                <div className="w-40 h-px mt-1 bg-gradient-to-r from-transparent via-[#f2cf78]/65 to-transparent" />
                <div className="mt-1.5 font-display text-lg font-bold text-[#f2cf78]">
                  {name.trim() || 'Héroe'}
                </div>
                <div className="text-xs text-[#cfe5ff]/90">
                  {race} · {cls}
                </div>
                <div className="text-[10.5px] text-[#9eb9de] mt-0.5">
                  Arrastra para girar
                </div>
              </div>
            </div>
          )}

          {/* Bottom single-line control hint */}
          <footer className="shrink-0 pt-2.5 mt-auto text-center text-[11px] sm:text-xs tracking-wide text-[#cfe5ff]/65">
            {isTouchDevice
              ? 'Joystick para mover · Botones para atacar y habilidades · Toca para interactuar'
              : 'WASD Mover · Espacio Atacar · 1–4 Habilidades · F Interactuar · Esc Pausa'}
          </footer>
        </div>
      </div>

      {/* In-app Delete Confirm Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/70 p-4 pointer-events-auto">
          <div className="w-full max-w-sm max-h-[90dvh] lobby-scroll rounded-lg border border-[#f2cf78]/50 bg-[#10213d] p-5 shadow-2xl animate-panel-in">
            <h2 className="font-display text-lg font-bold text-white">Eliminar personaje</h2>
            <p className="mt-2 text-sm text-[#d5e3f7]/85">
              ¿Seguro que deseas borrar a{' '}
              <span className="text-[#f2cf78] font-semibold">{deleteTarget.name}</span> (Nv.{deleteTarget.lv})? Esta acción no se puede deshacer.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-md border border-[#74c0fc]/35 bg-[#162d52] text-xs font-medium text-white hover:border-[#f2cf78]/60 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="px-4 py-2 rounded-md bg-[#c92a2a] text-xs font-semibold text-white hover:bg-[#e03131] cursor-pointer"
              >
                Eliminar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* In-app Restore Backup Code Modal */}
      {restoreOpen && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/70 p-4 pointer-events-auto">
          <div className="w-full max-w-md max-h-[90dvh] lobby-scroll rounded-lg border border-[#f2cf78]/50 bg-[#10213d] p-5 shadow-2xl animate-panel-in">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-lg font-bold text-[#f2cf78]">Restaurar partida</h2>
              <button
                type="button"
                onClick={() => setRestoreOpen(false)}
                className="p-1 rounded text-[#cfe5ff]/60 hover:text-white cursor-pointer"
                aria-label="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#d5e3f7]/80 mb-2">
              Pega el código de respaldo exportado desde el menú Guardar.
            </p>
            <textarea
              rows={4}
              value={restoreText}
              onChange={(e) => setRestoreText(e.target.value)}
              placeholder="Pega tu código aquí..."
              className="w-full rounded-md border border-[#74c0fc]/30 bg-[#081222] p-2.5 text-xs font-mono text-white focus:outline-none focus:border-[#f2cf78]"
            />
            {restoreError && <div className="mt-2 text-xs text-[#ff6b6b]">{restoreError}</div>}
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRestoreOpen(false)}
                className="px-4 py-2 rounded-md border border-[#74c0fc]/35 bg-[#162d52] text-xs text-white hover:border-[#f2cf78]/60 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleRestore}
                className="px-4 py-2 rounded-md font-semibold text-xs text-[#14110b] cursor-pointer"
                style={{ background: 'linear-gradient(180deg, #f5d882 0%, #c99632 100%)' }}
              >
                Cargar héroe
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
