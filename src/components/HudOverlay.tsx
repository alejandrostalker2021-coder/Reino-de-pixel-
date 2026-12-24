import React, { useEffect, useRef, useState } from 'react';
import {
  Backpack,
  BookOpen,
  Coins,
  Compass,
  Gem,
  Home,
  Pause,
  Play,
  Save,
  ScrollText,
  Settings,
  Shield,
  Sparkles,
  Swords,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { GameEngine } from '../game/engine';
import type { HudSnapshot, ModalView } from '../game/types';
import { CLS, DMG_TYPE_META } from '../game/data';
import { SkillIcon } from './SkillIcon';

interface HudOverlayProps {
  engine: GameEngine;
  snap: HudSnapshot;
  openModal: (view: ModalView) => void;
}

const formatCd = (cd: number): string => (cd < 3 ? cd.toFixed(1) : String(Math.ceil(cd)));

function useShowTouch(setting: 'auto' | 'on' | 'off'): boolean {
  const [autoTouch, setAutoTouch] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 820;
  });

  useEffect(() => {
    const mq = window.matchMedia('(pointer: coarse)');
    const update = () => setAutoTouch(mq.matches || window.innerWidth < 820);
    window.addEventListener('resize', update);
    mq.addEventListener?.('change', update);
    return () => {
      window.removeEventListener('resize', update);
      mq.removeEventListener?.('change', update);
    };
  }, []);

  if (setting === 'on') return true;
  if (setting === 'off') return false;
  return autoTouch;
}

export const HudOverlay: React.FC<HudOverlayProps> = ({ engine, snap, openModal }) => {
  const miniRef = useRef<HTMLCanvasElement | null>(null);
  const stickRef = useRef<HTMLDivElement | null>(null);
  const knobRef = useRef<HTMLDivElement | null>(null);
  const stickPtrRef = useRef<number | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const [inspectIdx, setInspectIdx] = useState<number | null>(null);

  const cfg = engine.cfg;
  const hudStyle = cfg.hudStyle || 'nations';
  const isNations = hudStyle === 'nations';
  const hudScale = cfg.hudScale || 1;
  const hudOpacity = cfg.hudOpacity ?? 0.9;
  const showMini = cfg.showMini !== false;
  const showQuestHud = cfg.showQuestHud !== false;
  const showAutoBtn = cfg.showAutoBtn !== false;
  const showLabels = cfg.hudShowLabels !== false;
  const showTouch = useShowTouch(cfg.touch);
  const leftHanded = cfg.handed === 'left';

  const clearHoldTimer = () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  useEffect(() => () => clearHoldTimer(), []);

  useEffect(() => {
    engine.setMiniCanvas(showMini ? miniRef.current : null);
    return () => engine.setMiniCanvas(null);
  }, [engine, showMini]);

  const hpPct = Math.max(0, Math.min(100, (snap.hp / Math.max(1, snap.maxHp)) * 100));
  const shieldPct = Math.max(0, Math.min(100, (snap.shield / Math.max(1, snap.maxHp)) * 100));
  const mpPct = Math.max(0, Math.min(100, (snap.mp / Math.max(1, snap.maxMp)) * 100));
  const xpPct = Math.max(0, Math.min(100, (snap.xp / Math.max(1, snap.xpNeed)) * 100));

  // Faction styling inspired by Pixel Knight: Nations War (Humano/Elfo = Alianza Azul, Orco/No-Muerto = Horda Carmesí)
  const isAlliance = snap.race === 'Humano' || snap.race === 'Elfo';
  const factionColor = isAlliance ? '#3b82f6' : '#e03131';
  const factionBorder = isAlliance ? '#74c0fc' : '#ff8787';
  const factionName = isAlliance ? 'Alianza' : 'Horda';
  const classColor = CLS[snap.cls]?.[0] || '#d4ab4e';

  const panelBg = isNations
    ? `rgba(11, 18, 30, ${hudOpacity})`
    : `rgba(15, 20, 29, ${Math.max(0.65, hudOpacity - 0.08)})`;
  const frameBorder = isNations ? 'rgba(209, 174, 96, 0.72)' : 'rgba(212, 171, 78, 0.35)';

  const updateStick = (clientX: number, clientY: number) => {
    const base = stickRef.current;
    const knob = knobRef.current;
    if (!base || !knob) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const len = Math.hypot(dx, dy);
    if (len > maxR) {
      dx = (dx / len) * maxR;
      dy = (dy / len) * maxR;
    }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    engine.setJoystick(dx / maxR, dy / maxR);
  };

  const resetStick = () => {
    stickPtrRef.current = null;
    if (knobRef.current) knobRef.current.style.transform = 'translate(0px, 0px)';
    engine.setJoystick(0, 0);
  };

  const skillPtsTotal = snap.spPoints + snap.tpPoints;

  const scaleTransform = (origin: string): React.CSSProperties =>
    hudScale === 1 ? {} : { transform: `scale(${hudScale})`, transformOrigin: origin };

  return (
    <div className="fixed inset-0 z-10 pointer-events-none select-none overflow-hidden">
      {/* TOP-LEFT: Pixel Knight: Nations War Hero Frame */}
      <div
        className="absolute flex flex-col gap-1.5 max-w-[calc(100vw-134px)] sm:max-w-[292px]"
        style={{
          top: 'max(0.5rem, env(safe-area-inset-top))',
          left: 'max(0.5rem, env(safe-area-inset-left))',
          ...scaleTransform('top left'),
        }}
      >
        <div
          className={`flex items-stretch gap-2 ${
            isNations
              ? 'border-2 rounded-sm px-2 py-1.5 shadow-[0_6px_0_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.14)]'
              : 'border rounded-md px-2.5 py-1.5 shadow-[0_6px_16px_rgba(0,0,0,0.4)]'
          }`}
          style={{
            backgroundColor: panelBg,
            borderColor: frameBorder,
          }}
        >
          {/* Faction & Class Portrait Emblem (Nations War style) */}
          {isNations && (
            <button
              type="button"
              onClick={() => openModal({ type: 'set' })}
              className="pointer-events-auto relative w-12 h-12 sm:w-14 sm:h-14 shrink-0 border-2 rounded-sm flex flex-col items-center justify-center cursor-pointer overflow-hidden active:scale-95 transition-transform"
              style={{
                borderColor: factionBorder,
                background: `linear-gradient(155deg, ${classColor} 0%, #0d1524 80%)`,
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.28)',
              }}
              title={`${snap.cls} · ${factionName} (Abrir Set)`}
            >
              {/* Crisp pixel crown/shield icon */}
              <svg width="26" height="26" viewBox="0 0 16 16" aria-hidden="true" className="drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                {isAlliance ? (
                  <>
                    <path d="M8 1 L13 3 V8 C13 11.5 10.6 13.8 8 15 C5.4 13.8 3 11.5 3 8 V3 Z" fill="#1d4ed8" stroke="#dbeafe" strokeWidth="1" />
                    <path d="M8 4 L9.5 7 L12 7.5 L9.5 9.5 L8 12.5 L6.5 9.5 L4 7.5 L6.5 7 Z" fill="#ffd43b" />
                  </>
                ) : (
                  <>
                    <path d="M8 1 L13 3 V8 C13 11.5 10.6 13.8 8 15 C5.4 13.8 3 11.5 3 8 V3 Z" fill="#991b1b" stroke="#fecaca" strokeWidth="1" />
                    <path d="M5 5 L8 8 L11 5 L10 11 L8 12.5 L6 11 Z" fill="#ffa94d" />
                  </>
                )}
              </svg>
              <span
                className="w-full text-center font-mono-num text-[9px] font-bold leading-none py-0.5 text-white"
                style={{ backgroundColor: `${factionColor}cc` }}
              >
                Nv.{snap.lv}
              </span>
            </button>
          )}

          {/* Bars & Name Column */}
          <div className="min-w-0 flex-1 flex flex-col justify-between gap-1">
            <div className="flex items-baseline justify-between gap-2">
              <div className="min-w-0 flex items-baseline gap-1.5">
                <span className="font-display text-xs sm:text-[13px] font-bold text-[#f8f3e6] truncate">
                  {snap.name}
                </span>
                {!isNations && (
                  <span className="font-mono-num text-[10.5px] font-semibold text-[#f2cf78] shrink-0">
                    Nv.{snap.lv}
                  </span>
                )}
                <span className="font-mono-num text-[10px] font-semibold text-[#9ad1ff] shrink-0">
                  GS {snap.gearScore}
                </span>
              </div>
              <div className="hidden sm:flex items-center gap-1.5 font-mono-num text-[10px] text-[#f4efe6]/75 shrink-0">
                <span style={{ color: factionBorder }}>{factionName}</span>
              </div>
            </div>

            {/* HP Bar (beveled retro Nations War segments) */}
            <div className="relative h-3.5 rounded-[2px] bg-[#06090f] border border-black overflow-hidden">
              <div
                className="h-full transition-[width] duration-150"
                style={{
                  width: `${hpPct}%`,
                  background: isNations
                    ? 'linear-gradient(180deg, #ff5c5c 0%, #c92a2a 55%, #7f1515 100%)'
                    : 'linear-gradient(180deg, #e04f4f 0%, #9f1e1e 100%)',
                }}
              />
              {isNations && (
                <div
                  className="absolute inset-0 pointer-events-none opacity-25"
                  style={{
                    backgroundImage: 'repeating-linear-gradient(90deg, transparent, transparent 15px, #000 15px, #000 16px)',
                  }}
                />
              )}
              {shieldPct > 0 && (
                <div
                  className="absolute inset-y-0 left-0 border-r border-[#a5d8ff]"
                  style={{
                    width: `${shieldPct}%`,
                    background: 'rgba(116,192,252,0.42)',
                  }}
                />
              )}
              <div className="absolute inset-0 flex items-center justify-between px-1.5 font-mono-num text-[9px] font-bold text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.95)]">
                <span>HP</span>
                <span>
                  {snap.hp}/{snap.maxHp}
                  {snap.shield > 0 ? ` +${snap.shield}` : ''}
                </span>
              </div>
            </div>

            {/* MP Bar */}
            <div className="relative h-3 rounded-[2px] bg-[#06090f] border border-black overflow-hidden">
              <div
                className="h-full transition-[width] duration-150"
                style={{
                  width: `${mpPct}%`,
                  background: 'linear-gradient(180deg, #5ca4ff 0%, #1c65c9 60%, #103b7a 100%)',
                }}
              />
              <div className="absolute inset-0 flex items-center justify-between px-1.5 font-mono-num text-[8.5px] font-bold text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.95)]">
                <span>MP</span>
                <span>
                  {snap.mp}/{snap.maxMp}
                </span>
              </div>
            </div>

            {/* XP + Currency line */}
            <div className="flex items-center justify-between gap-2">
              <div className="relative flex-1 h-1.5 rounded-[1px] bg-[#06090f] border border-black/80 overflow-hidden">
                <div
                  className="h-full transition-[width] duration-200"
                  style={{
                    width: `${xpPct}%`,
                    background: 'linear-gradient(90deg, #b88a28 0%, #ffe066 100%)',
                  }}
                />
              </div>
              <div className="flex items-center gap-2 font-mono-num text-[10px] shrink-0">
                <span className="flex items-center gap-0.5 text-[#ffd43b]" title="Oro">
                  <Coins className="w-2.5 h-2.5" />
                  {snap.gold}
                </span>
                <span className="flex items-center gap-0.5 text-[#c77dff]" title="Piedras">
                  <Gem className="w-2.5 h-2.5" />
                  {snap.stone}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Unboxed active buff strip */}
        {snap.buffs.length > 0 && (
          <div className="flex flex-wrap gap-x-2 gap-y-0.5 px-1 text-[10px] font-mono-num font-semibold drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
            {snap.buffs.map((b) => (
              <span
                key={b.key}
                className={
                  b.key === 'fury'
                    ? 'text-[#ff922b]'
                    : b.key === 'guard'
                      ? 'text-[#a5d8ff]'
                      : b.key === 'regen'
                        ? 'text-[#69db7c]'
                        : b.key === 'haste'
                          ? 'text-[#ffe066]'
                          : b.key === 'shield'
                            ? 'text-[#74c0fc]'
                            : b.key === 'xp'
                              ? 'text-[#51cf66]'
                              : b.key === 'luck'
                                ? 'text-[#ffd43b]'
                                : 'text-[#da77f2]'
                }
              >
                {b.label}
                {b.t > 0 ? ` ${b.t >= 60 ? `${Math.floor(b.t / 60)}m${b.t % 60 > 0 ? `${b.t % 60}s` : ''}` : `${b.t}s`}` : ''}
              </span>
            ))}
          </div>
        )}

        {/* Tracked Quest Plaque (configurable via showQuestHud) */}
        {showQuestHud && snap.trackedQuest && (
          <button
            type="button"
            onClick={() => openModal({ type: 'quests' })}
            className="pointer-events-auto text-left border rounded-sm px-2.5 py-1.5 hover:border-[#f2cf78]/85 transition-colors cursor-pointer"
            style={{
              backgroundColor: panelBg,
              borderColor: snap.trackedQuest.done ? 'rgba(105,219,124,0.7)' : 'rgba(212,171,78,0.38)',
            }}
          >
            <div className="flex items-center justify-between gap-2 text-[10px]">
              <span className="flex items-center gap-1 text-[#f2cf78] font-semibold truncate">
                <Compass className="w-3 h-3 shrink-0" />
                <span className="truncate">{snap.trackedQuest.title}</span>
              </span>
              <span
                className={`font-mono-num font-bold shrink-0 ${
                  snap.trackedQuest.done ? 'text-[#69db7c]' : 'text-[#f4efe6]/90'
                }`}
              >
                {snap.trackedQuest.prog}/{snap.trackedQuest.count}
              </span>
            </div>
            {snap.trackedQuest.done && (
              <div className="text-[9.5px] text-[#69db7c] mt-0.5">Lista para entregar</div>
            )}
          </button>
        )}

        {/* Lv 10 Class Branch Prompt */}
        {snap.specReady && (
          <button
            type="button"
            onClick={() => openModal({ type: 'stats' })}
            className="pointer-events-auto text-left rounded-sm border border-[#f2cf78]/80 bg-[#241d0f]/92 px-2.5 py-1.5 hover:border-[#ffe066] transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-1.5 text-[10.5px] font-semibold text-[#ffe066]">
              <Sparkles className="w-3 h-3 shrink-0" />
              <span className="truncate">Rama Nv.10 disponible</span>
            </div>
            <div className="text-[9.5px] text-[#f4efe6]/75 mt-0.5">
              Elegir clase derivada o ascender
            </div>
          </button>
        )}
      </div>

      {/* TOP-CENTER: Target Enemy Plaque */}
      {snap.foe && (
        <div
          className="absolute left-1/2 -translate-x-1/2 w-[min(264px,calc(100vw-24px))] sm:w-[272px] top-[122px] sm:top-2.5 border-2 rounded-sm px-3 py-1.5 shadow-[0_6px_18px_rgba(0,0,0,0.55)] animate-fade-in"
          style={{
            backgroundColor: panelBg,
            borderColor: snap.foe.boss ? 'rgba(255,146,43,0.85)' : snap.foe.elite ? 'rgba(255,212,59,0.85)' : 'rgba(209,174,96,0.5)',
          }}
        >
          <div className="flex items-baseline justify-between gap-2 mb-1">
            <span
              className="text-xs font-bold truncate"
              style={{ color: snap.foe.boss ? '#ffbe76' : snap.foe.elite ? '#ffd43b' : '#f4efe6' }}
            >
              {snap.foe.elite ? '★ ' : ''}
              {snap.foe.name}
            </span>
            <span className="font-mono-num text-[10px] text-[#f4efe6]/75 shrink-0">
              Nv.{snap.foe.lv}
            </span>
          </div>
          <div className="relative h-3 rounded-[2px] bg-[#06090f] border border-black overflow-hidden">
            <div
              className="h-full transition-[width] duration-100"
              style={{
                width: `${Math.max(0, Math.min(100, (snap.foe.hp / snap.foe.max) * 100))}%`,
                background: snap.foe.boss
                  ? 'linear-gradient(180deg, #ffa94d 0%, #c95f08 100%)'
                  : snap.foe.elite
                    ? 'linear-gradient(180deg, #ffe066 0%, #b38600 100%)'
                    : 'linear-gradient(180deg, #e74c3c 0%, #8f1d14 100%)',
              }}
            />
            <div className="absolute inset-0 flex items-center justify-center font-mono-num text-[9.5px] font-bold text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.95)]">
              {snap.foe.hp}/{snap.foe.max}
            </div>
          </div>
          <div className="mt-1 flex items-center justify-between gap-2 text-[9.5px] font-mono-num text-[#f4efe6]/75">
            <span>
              Golpe <strong className="text-[#ffe066]">{snap.foe.d}</strong> · Total {snap.foe.tot}
            </span>
            <div className="flex items-center gap-1.5 min-w-0">
              {Boolean(snap.foe.marks && snap.foe.marks > 0) && (
                <span className="flex items-center gap-0.5 shrink-0" title="Marcas de combate">
                  {[0, 1, 2].map((mk) => (
                    <span
                      key={mk}
                      className={`inline-block w-2 h-2 rotate-45 border border-black/70 ${
                        mk < (snap.foe?.marks || 0) ? 'bg-[#ffe066]' : 'bg-[#252f42]'
                      }`}
                    />
                  ))}
                </span>
              )}
              {snap.foe.statuses.length > 0 && (
                <span className="text-[#ff922b] truncate">{snap.foe.statuses.join(' · ')}</span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TOP-RIGHT: Nations War Minimap + Quick System Icons */}
      <div
        className="absolute flex flex-col items-end gap-1.5"
        style={{
          top: 'max(0.5rem, env(safe-area-inset-top))',
          right: 'max(0.5rem, env(safe-area-inset-right))',
          ...scaleTransform('top right'),
        }}
      >
        <div className="flex items-start gap-1.5">
          {/* Quick vertical/compact utility cluster */}
          <div className="flex flex-col gap-1 pointer-events-auto">
            <button
              type="button"
              onClick={() => openModal({ type: 'settings' })}
              className="flex items-center justify-center w-8 h-8 border rounded-sm text-[#f4efe6] hover:border-[#f2cf78] hover:text-[#f2cf78] transition-colors cursor-pointer"
              style={{ backgroundColor: panelBg, borderColor: frameBorder }}
              title="Configurar HUD y ajustes"
              aria-label="Ajustes"
            >
              <Settings className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => engine.toggleMute()}
              className="flex items-center justify-center w-8 h-8 border rounded-sm text-[#f4efe6] hover:border-[#f2cf78] hover:text-[#f2cf78] transition-colors cursor-pointer"
              style={{ backgroundColor: panelBg, borderColor: frameBorder }}
              title={snap.muted ? 'Activar sonido' : 'Silenciar'}
              aria-label={snap.muted ? 'Activar sonido' : 'Silenciar'}
            >
              {snap.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => openModal({ type: 'pause' })}
              className="flex items-center justify-center w-8 h-8 border rounded-sm text-[#f4efe6] hover:border-[#f2cf78] hover:text-[#f2cf78] transition-colors cursor-pointer"
              style={{ backgroundColor: panelBg, borderColor: frameBorder }}
              title="Pausa (Esc)"
              aria-label="Pausa"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>

          {/* Framed Minimap (toggleable in Settings) */}
          {showMini && (
            <div
              className={
                isNations
                  ? 'border-2 rounded-sm p-0.5 shadow-[0_6px_14px_rgba(0,0,0,0.55)]'
                  : ''
              }
              style={isNations ? { backgroundColor: panelBg, borderColor: frameBorder } : undefined}
            >
              <canvas
                ref={miniRef}
                width={100}
                height={116}
                className="w-[82px] h-[96px] sm:w-[98px] sm:h-[114px] block"
              />
            </div>
          )}
        </div>
      </div>

      {/* Transient Event / Zone Banner */}
      {snap.banner && (
        <div
          key={snap.banner.text}
          className="absolute top-20 sm:top-24 left-1/2 -translate-x-1/2 px-5 py-1.5 text-center animate-fade-in"
          style={{
            background: 'linear-gradient(90deg, transparent 0%, rgba(11,18,30,0.94) 22%, rgba(11,18,30,0.94) 78%, transparent 100%)',
          }}
        >
          <span
            className="font-display text-sm sm:text-base font-bold tracking-[0.12em] uppercase drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]"
            style={{ color: snap.banner.color }}
          >
            {snap.banner.text}
          </span>
        </div>
      )}

      {/* Context Interact Prompt */}
      {snap.nearNpc && (
        <button
          type="button"
          onClick={() => engine.interactNear()}
          className={`pointer-events-auto absolute left-1/2 -translate-x-1/2 ${
            showTouch ? 'bottom-40' : 'bottom-28'
          } flex items-center gap-2 px-4 py-2 rounded-sm border-2 border-[#f2cf78]/85 bg-[#121c2c]/95 text-[#f4efe6] shadow-[0_8px_22px_rgba(0,0,0,0.55)] hover:bg-[#1d2b44] transition-colors cursor-pointer whitespace-nowrap`}
        >
          <span className="font-mono-num text-[10px] font-bold px-1.5 py-0.5 rounded-[2px] bg-[#f2cf78] text-[#14110b]">
            F
          </span>
          <span className="text-xs font-semibold">
            {snap.nearNpc.k === 'portal' || snap.nearNpc.k === 'gate' || snap.nearNpc.k === 'rift'
              ? `Viajar: ${snap.nearNpc.n}`
              : `Interactuar: ${snap.nearNpc.n}`}
          </span>
        </button>
      )}

      {/* DESKTOP BOTTOM DOCK */}
      {!showTouch && (
        <div
          className="absolute bottom-3 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 pointer-events-auto"
          style={scaleTransform('bottom center')}
        >
          {/* Compact Nations War Menu Strip */}
          <div
            className="flex items-center gap-0.5 rounded-sm border px-1.5 py-1"
            style={{ backgroundColor: panelBg, borderColor: frameBorder }}
          >
            <MenuBtn icon={<Shield className="w-3.5 h-3.5" />} label="Set" showLabel={showLabels} onClick={() => openModal({ type: 'set' })} />
            <MenuBtn icon={<Backpack className="w-3.5 h-3.5" />} label="Bolsa" hint="I" showLabel={showLabels} onClick={() => openModal({ type: 'bag' })} />
            <MenuBtn
              icon={<User className="w-3.5 h-3.5" />}
              label="Estado"
              hint="C"
              showLabel={showLabels}
              badge={(snap.freePoints || 0) + (snap.specReady ? 1 : 0)}
              badgeColor={snap.specReady ? '#ffe066' : '#f2cf78'}
              highlight={snap.specReady}
              onClick={() => openModal({ type: 'stats' })}
            />
            <MenuBtn
              icon={<BookOpen className="w-3.5 h-3.5" />}
              label="Habil."
              hint="K"
              showLabel={showLabels}
              badge={skillPtsTotal}
              onClick={() => openModal({ type: 'skills' })}
            />
            <MenuBtn
              icon={<ScrollText className="w-3.5 h-3.5" />}
              label="Misión"
              hint="L"
              showLabel={showLabels}
              badge={snap.readyQuests}
              badgeColor="#69db7c"
              onClick={() => openModal({ type: 'quests' })}
            />
            {snap.map !== 0 && (
              <MenuBtn icon={<Home className="w-3.5 h-3.5" />} label="Ciudad" showLabel={showLabels} onClick={() => engine.goTown()} />
            )}
            <MenuBtn icon={<Save className="w-3.5 h-3.5" />} label="Guardar" showLabel={showLabels} onClick={() => openModal({ type: 'save' })} />
            <MenuBtn icon={<Settings className="w-3.5 h-3.5" />} label="HUD" showLabel={showLabels} onClick={() => openModal({ type: 'settings' })} />
          </div>

          {/* Combat Action Bar */}
          <div
            className={`flex items-center gap-1.5 rounded-sm p-1.5 shadow-[0_10px_28px_rgba(0,0,0,0.6)] ${
              isNations ? 'border-2' : 'border'
            }`}
            style={{ backgroundColor: panelBg, borderColor: frameBorder }}
          >
            {/* Basic Attack */}
            <button
              type="button"
              onPointerDown={() => engine.setHoldingAttack(true)}
              onPointerUp={() => engine.setHoldingAttack(false)}
              onPointerLeave={() => engine.setHoldingAttack(false)}
              className="relative flex flex-col items-center justify-center w-12 h-12 rounded-sm border-2 border-[#f2cf78]/80 bg-[#251f18] text-[#f2cf78] hover:bg-[#33291e] active:scale-95 transition-transform cursor-pointer"
              title="Atacar objetivo más cercano (Espacio)"
            >
              <Swords className="w-5 h-5" />
              <span className="font-mono-num text-[8px] text-[#f4efe6]/80 mt-0.5">ESP</span>
            </button>

            {/* Nations War Auto-Hunt Toggle */}
            {showAutoBtn && (
              <button
                type="button"
                onClick={() => engine.toggleAutoHunt()}
                className={`relative flex flex-col items-center justify-center w-11 h-12 rounded-sm border-2 active:scale-95 transition-transform cursor-pointer ${
                  snap.autoHunt
                    ? 'border-[#69db7c] bg-[#11301e] text-[#69db7c]'
                    : 'border-[#4b5c78] bg-[#141c2c] text-[#ced8e8] hover:border-[#f2cf78]'
                }`}
                title="Auto-Caza (busca enemigos, ataca y usa habilidades)"
              >
                {snap.autoHunt ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span className="font-mono-num text-[8px] font-bold mt-0.5">AUTO</span>
              </button>
            )}

            <div className="w-px h-9 bg-[#d4ab4e]/25 mx-0.5" />

            {/* 4 Active Skills */}
            {snap.skills.map((s, idx) => {
              const onCd = s.cd > 0.05;
              const cdPct = onCd ? Math.min(100, (s.cd / Math.max(0.1, s.maxCd)) * 100) : 0;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => engine.cast(idx)}
                  onMouseEnter={() => setInspectIdx(idx)}
                  onMouseLeave={() => setInspectIdx((cur) => (cur === idx ? null : cur))}
                  disabled={!s.on}
                  aria-label={`${s.name} · ${s.shortDesc}`}
                  className={`relative flex items-center justify-center w-12 h-12 rounded-sm border-2 overflow-hidden transition-transform active:scale-95 ${
                    !s.on
                      ? 'border-[#2c384e] bg-[#0e131b]/70 opacity-45 cursor-not-allowed'
                      : s.canCast
                        ? 'border-[#d4ab4e]/85 hover:border-[#ffe066] cursor-pointer'
                        : 'border-[#3a4558] opacity-75 cursor-pointer'
                  }`}
                >
                  <SkillIcon icon={s.icon} accent={s.accent} bg={s.bg} dmgType={s.dmgType} size={48} />
                  <span className="absolute top-0.5 left-1 font-mono-num text-[9px] font-bold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                    {idx + 1}
                  </span>
                  <span className="absolute bottom-0 inset-x-0 bg-black/72 text-center font-mono-num text-[8px] font-bold text-[#74c0fc] leading-tight py-[1px]">
                    {s.mp}
                  </span>
                  {onCd && (
                    <div
                      className="absolute inset-0 bg-black/72"
                      style={{ clipPath: `inset(${100 - cdPct}% 0 0 0)` }}
                    />
                  )}
                  {onCd && (
                    <span className="absolute inset-0 flex items-center justify-center font-mono-num text-xs font-bold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                      {formatCd(s.cd)}
                    </span>
                  )}
                </button>
              );
            })}

            <div className="w-px h-9 bg-[#d4ab4e]/25 mx-0.5" />

            {/* Potions */}
            <button
              type="button"
              onClick={() => engine.drink(0)}
              className="relative flex flex-col items-center justify-center w-11 h-12 rounded-sm border border-[#e74c3c]/65 bg-[#2a1518] text-[#ff8787] hover:border-[#ff8787] active:scale-95 transition-transform cursor-pointer"
              title="Poción HP (Q)"
            >
              <span className="absolute top-0.5 left-1 font-mono-num text-[8px] font-bold text-[#f4efe6]/60">Q</span>
              <span className="text-[10px] font-bold">HP</span>
              <span className="font-mono-num text-[10px] font-bold text-white">{snap.hpPots}</span>
            </button>
            <button
              type="button"
              onClick={() => engine.drink(1)}
              className="relative flex flex-col items-center justify-center w-11 h-12 rounded-sm border border-[#3b9eff]/65 bg-[#122036] text-[#74c0fc] hover:border-[#74c0fc] active:scale-95 transition-transform cursor-pointer"
              title="Poción MP (E)"
            >
              <span className="absolute top-0.5 left-1 font-mono-num text-[8px] font-bold text-[#f4efe6]/60">E</span>
              <span className="text-[10px] font-bold">MP</span>
              <span className="font-mono-num text-[10px] font-bold text-white">{snap.mpPots}</span>
            </button>
          </div>
        </div>
      )}

      {/* MOBILE / TOUCH CONTROLS */}
      {showTouch && (
        <>
          {/* Bottom Menu Strip */}
          <div
            className="absolute left-1/2 -translate-x-1/2 flex items-center gap-0.5 pointer-events-auto rounded-sm border px-1 py-1 max-w-[96vw] overflow-x-auto"
            style={{
              bottom: 'max(0.45rem, env(safe-area-inset-bottom))',
              backgroundColor: panelBg,
              borderColor: frameBorder,
            }}
          >
            <MenuBtn icon={<Shield className="w-3.5 h-3.5" />} label="Set" showLabel={showLabels} onClick={() => openModal({ type: 'set' })} compact />
            <MenuBtn icon={<Backpack className="w-3.5 h-3.5" />} label="Bolsa" showLabel={showLabels} onClick={() => openModal({ type: 'bag' })} compact />
            <MenuBtn
              icon={<User className="w-3.5 h-3.5" />}
              label="Stat"
              showLabel={showLabels}
              badge={(snap.freePoints || 0) + (snap.specReady ? 1 : 0)}
              badgeColor={snap.specReady ? '#ffe066' : '#f2cf78'}
              highlight={snap.specReady}
              onClick={() => openModal({ type: 'stats' })}
              compact
            />
            <MenuBtn icon={<BookOpen className="w-3.5 h-3.5" />} label="Hab" showLabel={showLabels} badge={skillPtsTotal} onClick={() => openModal({ type: 'skills' })} compact />
            <MenuBtn
              icon={<ScrollText className="w-3.5 h-3.5" />}
              label="Mis"
              showLabel={showLabels}
              badge={snap.readyQuests}
              badgeColor="#69db7c"
              onClick={() => openModal({ type: 'quests' })}
              compact
            />
            {snap.map !== 0 && (
              <MenuBtn icon={<Home className="w-3.5 h-3.5" />} label="Cdad" showLabel={showLabels} onClick={() => engine.goTown()} compact />
            )}
            <MenuBtn icon={<Save className="w-3.5 h-3.5" />} label="Gua" showLabel={showLabels} onClick={() => openModal({ type: 'save' })} compact />
            <MenuBtn icon={<Settings className="w-3.5 h-3.5" />} label="HUD" showLabel={showLabels} onClick={() => openModal({ type: 'settings' })} compact />
          </div>

          {/* Virtual Thumbstick */}
          <div
            ref={stickRef}
            onPointerDown={(e) => {
              e.preventDefault();
              stickPtrRef.current = e.pointerId;
              e.currentTarget.setPointerCapture(e.pointerId);
              updateStick(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (stickPtrRef.current !== e.pointerId) return;
              e.preventDefault();
              updateStick(e.clientX, e.clientY);
            }}
            onPointerUp={(e) => {
              if (stickPtrRef.current === e.pointerId) resetStick();
            }}
            onPointerCancel={resetStick}
            style={{
              bottom: 'calc(3.25rem + env(safe-area-inset-bottom))',
              ...(leftHanded
                ? { left: 'max(0.85rem, env(safe-area-inset-left))' }
                : { right: 'max(0.85rem, env(safe-area-inset-right))' }),
              borderColor: frameBorder,
              backgroundColor: panelBg,
              ...scaleTransform(leftHanded ? 'bottom left' : 'bottom right'),
            }}
            className={`pointer-events-auto absolute w-28 h-28 rounded-full border-2 touch-none flex items-center justify-center [@media(max-height:440px)]:scale-90`}
          >
            <div
              ref={knobRef}
              className="w-11 h-11 rounded-full border-2 border-[#f2cf78]/85 bg-[#1b273b]/95 pointer-events-none shadow-lg"
            />
          </div>

          {/* Combat Action Cluster */}
          <div
            style={{
              bottom: 'calc(3.25rem + env(safe-area-inset-bottom))',
              ...(leftHanded
                ? { right: 'max(0.85rem, env(safe-area-inset-right))' }
                : { left: 'max(0.85rem, env(safe-area-inset-left))' }),
              ...scaleTransform(leftHanded ? 'bottom right' : 'bottom left'),
            }}
            className="pointer-events-auto absolute w-44 h-40 touch-none [@media(max-height:440px)]:scale-90"
          >
            {/* Big Attack Button */}
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                engine.setHoldingAttack(true);
              }}
              onPointerUp={() => engine.setHoldingAttack(false)}
              onPointerLeave={() => engine.setHoldingAttack(false)}
              onPointerCancel={() => engine.setHoldingAttack(false)}
              className={`absolute bottom-0 ${
                leftHanded ? 'right-0' : 'left-0'
              } w-16 h-16 rounded-full border-2 border-[#f2cf78] bg-[#2a2117]/95 text-[#f2cf78] flex items-center justify-center active:scale-95 shadow-lg touch-none`}
              aria-label="Atacar"
            >
              <Swords className="w-7 h-7" />
            </button>

            {/* AUTO button (Pixel Knight: Nations War Auto-Hunt) */}
            {showAutoBtn && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  engine.toggleAutoHunt();
                }}
                style={{ bottom: 116, [leftHanded ? 'right' : 'left']: 96 }}
                className={`absolute px-2.5 h-9 rounded-sm border-2 font-mono-num text-[10px] font-bold flex items-center gap-1 touch-none active:scale-95 ${
                  snap.autoHunt
                    ? 'border-[#69db7c] bg-[#102e1d]/95 text-[#69db7c]'
                    : 'border-[#74c0fc]/55 bg-[#0f1827]/92 text-[#d9e8ff]'
                }`}
                aria-label="Auto-Caza"
              >
                {snap.autoHunt ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                AUTO
              </button>
            )}

            {/* Skill Arc */}
            {snap.skills.map((s, idx) => {
              const positions = [
                { bottom: 72, side: 4 },
                { bottom: 64, side: 58 },
                { bottom: 32, side: 98 },
                { bottom: 0, side: 118 },
              ];
              const p = positions[idx];
              const onCd = s.cd > 0.05;
              const cdPct = onCd ? Math.min(100, (s.cd / Math.max(0.1, s.maxCd)) * 100) : 0;
              return (
                <button
                  key={s.id}
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    clearHoldTimer();
                    holdTimerRef.current = window.setTimeout(() => setInspectIdx(idx), 300);
                    if (s.on) engine.cast(idx);
                  }}
                  onPointerUp={() => {
                    clearHoldTimer();
                    setInspectIdx((cur) => (cur === idx ? null : cur));
                  }}
                  onPointerCancel={() => {
                    clearHoldTimer();
                    setInspectIdx((cur) => (cur === idx ? null : cur));
                  }}
                  onPointerLeave={() => {
                    clearHoldTimer();
                    setInspectIdx((cur) => (cur === idx ? null : cur));
                  }}
                  disabled={!s.on}
                  style={{
                    bottom: p.bottom,
                    [leftHanded ? 'right' : 'left']: p.side,
                  }}
                  aria-label={s.name}
                  className={`absolute w-12 h-12 rounded-full border-2 overflow-hidden flex items-center justify-center shadow-md touch-none active:scale-95 ${
                    !s.on
                      ? 'border-[#2c384e] bg-[#0e131b]/75 opacity-45'
                      : s.canCast
                        ? 'border-[#f2cf78]/90'
                        : 'border-[#3a4558] opacity-75'
                  }`}
                >
                  <SkillIcon icon={s.icon} accent={s.accent} bg={s.bg} dmgType={s.dmgType} size={48} className="rounded-full" />
                  {onCd && (
                    <div
                      className="absolute inset-0 bg-black/72"
                      style={{ clipPath: `inset(${100 - cdPct}% 0 0 0)` }}
                    />
                  )}
                  {onCd && (
                    <span className="absolute inset-0 flex items-center justify-center font-mono-num text-[11px] font-bold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                      {formatCd(s.cd)}
                    </span>
                  )}
                </button>
              );
            })}

            {/* Potions */}
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                engine.drink(0);
              }}
              style={{ bottom: 116, [leftHanded ? 'right' : 'left']: 4 }}
              className="absolute w-10 h-10 rounded-full border-2 border-[#e74c3c]/80 bg-[#2a1518]/92 text-[#ff8787] font-mono-num text-[10px] font-bold flex items-center justify-center touch-none active:scale-95"
              aria-label="Poción HP"
            >
              {snap.hpPots}
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                engine.drink(1);
              }}
              style={{ bottom: 116, [leftHanded ? 'right' : 'left']: 50 }}
              className="absolute w-10 h-10 rounded-full border-2 border-[#3b9eff]/80 bg-[#122036]/92 text-[#74c0fc] font-mono-num text-[10px] font-bold flex items-center justify-center touch-none active:scale-95"
              aria-label="Poción MP"
            >
              {snap.mpPots}
            </button>
          </div>
        </>
      )}

      {/* Skill Description Card (hover / long-press) */}
      {inspectIdx !== null && snap.skills[inspectIdx] && (() => {
        const sk = snap.skills[inspectIdx];
        const dtMeta = DMG_TYPE_META[sk.dmgType];
        return (
          <div
            className={`absolute left-1/2 -translate-x-1/2 w-[min(320px,calc(100vw-24px))] rounded-sm border-2 border-[#d4ab4e]/75 bg-[#0c1320]/96 p-3 shadow-[0_12px_32px_rgba(0,0,0,0.75)] animate-fade-in ${
              showTouch ? 'bottom-48' : 'bottom-32'
            }`}
          >
            <div className="flex items-start gap-2.5">
              <div className="rounded-sm border border-[#d4ab4e]/55 overflow-hidden shrink-0">
                <SkillIcon icon={sk.icon} accent={sk.accent} bg={sk.bg} dmgType={sk.dmgType} size={42} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-display text-xs font-bold text-[#f2cf78] leading-tight truncate">
                    {sk.name}
                  </span>
                  <span className="font-mono-num text-[10px] text-[#f4efe6]/70 shrink-0">
                    Nv.{sk.rank}
                  </span>
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-mono-num">
                  <span className="font-bold" style={{ color: dtMeta.color }}>
                    {dtMeta.label}
                  </span>
                  <span className="text-[#f4efe6]/55">· {sk.tag}</span>
                  <span className="text-[#ffe066]">· {sk.dmg}</span>
                </div>
              </div>
            </div>
            <p className="mt-2 text-[11px] leading-snug text-[#f4efe6]/85">
              {sk.desc}
            </p>
            <div className="mt-1.5 flex items-center justify-between text-[10px] font-mono-num text-[#74c0fc]">
              <span>Costo: {sk.mp} MP</span>
              <span>Espera: {sk.maxCd}s</span>
            </div>
          </div>
        );
      })()}
    </div>
  );
};

interface MenuBtnProps {
  icon: React.ReactNode;
  label: string;
  hint?: string;
  badge?: number;
  badgeColor?: string;
  highlight?: boolean;
  compact?: boolean;
  showLabel?: boolean;
  onClick: () => void;
}

const MenuBtn: React.FC<MenuBtnProps> = ({
  icon,
  label,
  hint,
  badge = 0,
  badgeColor = '#f2cf78',
  highlight = false,
  compact = false,
  showLabel = true,
  onClick,
}) => (
  <button
    type="button"
    onClick={onClick}
    title={label}
    className={`relative flex items-center gap-1 rounded-[2px] border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
      highlight
        ? 'border-[#f2cf78]/85 bg-[#2a2110]/90 text-[#ffe066] hover:border-[#ffe066]'
        : 'border-transparent hover:border-[#d4ab4e]/55 hover:bg-[#1a2538] text-[#f4efe6]/90 hover:text-[#f2cf78]'
    } ${compact ? 'px-2 py-1.5 text-[10px]' : 'px-2.5 py-1.5 text-[11px]'}`}
  >
    {icon}
    {showLabel && <span className="font-medium">{label}</span>}
    {showLabel && hint && !compact && (
      <span className="text-[9px] font-mono-num text-[#f4efe6]/45 ml-0.5">{hint}</span>
    )}
    {badge > 0 && (
      <span
        className="ml-0.5 font-mono-num text-[9.5px] font-bold"
        style={{ color: badgeColor }}
      >
        +{badge}
      </span>
    )}
  </button>
);
