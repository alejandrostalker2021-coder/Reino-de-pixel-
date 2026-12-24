import React, { useMemo, useState } from 'react';
import {
  Check,
  Coins,
  Copy,
  Gem,
  Gift,
  Heart,
  Maximize2,
  RotateCcw,
  ScrollText,
  Shield,
  Sparkles,
  Swords,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { GameEngine } from '../game/engine';
import type {
  AttrKey,
  CatalogItem,
  EquipSlot,
  HudSnapshot,
  Item,
  ModalView,
  Player,
  StatKey,
} from '../game/types';
import {
  ACCESSORY_SLOTS,
  ALL_SLOTS,
  ANVIL_RATES,
  attrTotal,
  baseOf,
  calcAtk,
  calcCrit,
  calcDef,
  calcEvade,
  calcGearScore,
  CAN,
  canUseItem,
  CATS,
  CLASS_META,
  CLASS_ORDER,
  CLS,
  computeSetBonuses,
  DMG_TYPE_META,
  EF,
  eqStat,
  EQUIP_SLOTS,
  gearScoreTier,
  getCatalog,
  getClassBranches,
  getQuests,
  getWeaponSpec,
  hasRole,
  isAscendedBase,
  isSetItemActive,
  isSpecialized,
  itemGearScore,
  MAP_SHORT,
  MARKET_ITEMS,
  mhp,
  mmp,
  PASS,
  PL,
  PN,
  price,
  PV,
  questProgress,
  RC,
  RN,
  ROLE_BONUS_LABELS,
  sdmg,
  SHAPE,
  SHOPLV,
  skillInfo,
  SN,
  st,
  SUB,
  TN,
  TREES,
  weaponClasses,
  xpNeed,
} from '../game/data';
import { HeroPreview } from './HeroPreview';
import { ItemIcon } from './ItemIcon';
import { SkillIcon } from './SkillIcon';

interface GameModalsProps {
  engine: GameEngine;
  snap: HudSnapshot;
  modal: ModalView;
  setModal: (view: ModalView) => void;
}

const ALL_STAT_KEYS: StatKey[] = [
  'atk',
  'matk',
  'def',
  'hp',
  'mp',
  'crit',
  'spd',
  'mov',
  'eva',
  'str',
  'agi',
  'int',
  'hpr',
  'mpr',
  'vamp',
  'pow',
  'cdr',
  'regen',
];

const itemStatsList = (it: Item) =>
  (Object.keys(it.s) as StatKey[]).map((k) => ({
    key: k,
    label: SN[k] || k,
    val: st(it, k),
  }));

const compatClasses = (it: Item) =>
  it.t === 'w' ? weaponClasses(it.wt || '') : null;

export const GameModals: React.FC<GameModalsProps> = ({ engine, snap, modal, setModal }) => {
  const [skillTab, setSkillTab] = useState(0);
  const [shopLv, setShopLv] = useState(() => {
    const lv = engine.P?.lv || 1;
    return SHOPLV.reduce((best, s) => (s <= lv ? s : best), SHOPLV[0]);
  });
  const [catFilter, setCatFilter] = useState(CATS[0]);
  const [rarFilter, setRarFilter] = useState<number>(-1);
  const [resetConfirm, setResetConfirm] = useState(false);
  const [copied, setCopied] = useState(false);
  const [importCode, setImportCode] = useState('');
  const [importErr, setImportErr] = useState('');
  const [fsMsg, setFsMsg] = useState('');
  const [mktCat, setMktCat] = useState<'Todo' | 'Forja' | 'Pergaminos' | 'Buffs' | 'Especial'>('Todo');
  const [mktMsg, setMktMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [setTab, setSetTab] = useState<'bolsa' | 'set' | 'stats'>('bolsa');

  // Re-evaluate catalog only when modal is open & filters change
  const catalogItems = useMemo<CatalogItem[]>(() => {
    if (modal?.type !== 'catalog') return [];
    return getCatalog().filter(
      (x) => x.categoria === catFilter && (rarFilter < 0 || x.rareza === rarFilter)
    );
  }, [modal?.type, catFilter, rarFilter]);

  if (!modal || !engine.P) return null;
  const P: Player = engine.P;
  // Touch snap.rev so React always re-renders after engine mutations
  void snap.rev;

  const close = () => {
    setResetConfirm(false);
    setImportErr('');
    setFsMsg('');
    setModal(null);
  };

  let title = '';
  let maxWidth = 'max-w-2xl';
  let body: React.ReactNode = null;

  const renderSlotRow = (slot: EquipSlot) => {
    const it = P.eq[slot];
    return (
      <button
        key={slot}
        type="button"
        onClick={() => it && setModal({ type: 'detail', item: it, equipped: true, back: modal })}
        disabled={!it}
        className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md border text-left transition-colors ${
          it
            ? 'bg-[#101621]/90 hover:bg-[#1b2434] cursor-pointer'
            : 'border-[#253045] bg-[#0d121b]/60 opacity-60 cursor-default'
        }`}
        style={{ borderColor: it ? RC[it.r] + '99' : undefined }}
      >
        <div className="w-9 h-9 rounded flex items-center justify-center bg-[#090d14] border border-white/10 shrink-0">
          {it ? <ItemIcon item={it} size={30} /> : <span className="text-[10px] text-[#f4efe6]/25">—</span>}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[10px] uppercase tracking-wider text-[#f4efe6]/50">{TN[slot]}</div>
          <div
            className="text-xs font-semibold truncate"
            style={{ color: it ? RC[it.r] : 'rgba(244,239,230,0.35)' }}
          >
            {it ? `${it.name}${it.up ? ` +${it.up}` : ''}` : 'Vacío'}
          </div>
        </div>
      </button>
    );
  };

  const renderCompareTable = (it: Item) => {
    const cur = P.eq[it.t] || null;
    const keys = ALL_STAT_KEYS.filter((k) => st(it, k) || st(cur, k));
    return (
      <div className="rounded-md border border-[#2c384e] bg-[#0e131b] overflow-hidden">
        <div className="grid grid-cols-[1fr_auto_auto_auto] gap-2 px-3 py-1.5 text-[10px] uppercase tracking-wider text-[#d4ab4e] border-b border-[#2c384e] bg-[#141b27]">
          <span>Estadística</span>
          <span className="text-right w-14">Actual</span>
          <span className="text-right w-14">Nuevo</span>
          <span className="text-right w-14">Dif.</span>
        </div>
        <div className="divide-y divide-[#1f293b]">
          {keys.length === 0 ? (
            <div className="px-3 py-2 text-xs text-[#f4efe6]/50">Sin diferencias numéricas</div>
          ) : (
            keys.map((k) => {
              const a = st(cur, k);
              const b = st(it, k);
              const d = b - a;
              return (
                <div
                  key={k}
                  className="grid grid-cols-[1fr_auto_auto_auto] gap-2 px-3 py-1.5 text-xs font-mono-num"
                >
                  <span className="font-sans text-[#f4efe6]/85">{SN[k] || k}</span>
                  <span className="text-right w-14 text-[#f4efe6]/60">{a}</span>
                  <span className="text-right w-14 text-[#f4efe6] font-semibold">{b}</span>
                  <span
                    className={`text-right w-14 font-bold ${
                      d > 0 ? 'text-[#69db7c]' : d < 0 ? 'text-[#ff6b6b]' : 'text-[#f4efe6]/45'
                    }`}
                  >
                    {d > 0 ? `▲+${d}` : d < 0 ? `▼${d}` : '='}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  };

  // ---------- Modal Content Switch ----------
  switch (modal.type) {
    case 'set': {
      title = `Equipo · ${P.name}`;
      maxWidth = 'max-w-4xl';
      const gs = calcGearScore(P);
      const gsTier = gearScoreTier(gs);
      const setInfo = computeSetBonuses(P);
      const isAlliance = P.race === 'Humano' || P.race === 'Elfo';

      const renderPaperSlot = (slot: EquipSlot) => {
        const it = P.eq[slot];
        const isSet = isSetItemActive(it, setInfo);
        const rCol = it ? RC[it.r] || RC[0] : '#3a3022';
        return (
          <button
            key={slot}
            type="button"
            onClick={() => it && setModal({ type: 'detail', item: it, equipped: true, back: modal })}
            disabled={!it}
            title={it ? `${TN[slot]}: ${it.name}${it.up ? ` +${it.up}` : ''} (GS ${itemGearScore(it)})` : `${TN[slot]} (Vacío)`}
            className={`relative w-12 h-12 sm:w-14 sm:h-14 rounded-sm border-2 flex items-center justify-center transition-transform ${
              it ? 'cursor-pointer hover:scale-105 active:scale-95' : 'cursor-default opacity-75'
            }`}
            style={{
              borderColor: it ? (isSet && it.r >= 2 ? '#40c057' : rCol) : '#463826',
              background: it
                ? isSet
                  ? 'linear-gradient(155deg, rgba(22,74,38,0.92) 0%, rgba(10,20,14,0.96) 100%)'
                  : 'linear-gradient(155deg, rgba(32,26,20,0.95) 0%, rgba(12,11,10,0.98) 100%)'
                : 'linear-gradient(180deg, #100e0c 0%, #090807 100%)',
              boxShadow: it
                ? isSet
                  ? 'inset 0 0 10px rgba(81,207,102,0.28), 0 2px 6px rgba(0,0,0,0.65)'
                  : 'inset 0 0 8px rgba(0,0,0,0.7), 0 2px 6px rgba(0,0,0,0.65)'
                : 'inset 0 2px 6px rgba(0,0,0,0.85)',
            }}
          >
            {it ? (
              <>
                <ItemIcon item={it} size={36} />
                {it.up > 0 && (
                  <span className="absolute top-0.5 right-0.5 font-mono-num text-[9px] font-bold px-0.5 rounded-[2px] bg-black/80 text-[#ffe066] leading-none">
                    +{it.up}
                  </span>
                )}
              </>
            ) : (
              <span className="text-[9px] uppercase tracking-tight text-[#8f7958]/70 font-semibold leading-none text-center px-0.5">
                {TN[slot].slice(0, 4)}
              </span>
            )}
          </button>
        );
      };

      body = (
        <div
          className="grid grid-cols-1 lg:grid-cols-[310px_1fr] gap-3 rounded-sm border-2 p-2.5 sm:p-3"
          style={{
            borderColor: '#6d5330',
            background: 'linear-gradient(180deg, #13110e 0%, #0c0b09 100%)',
          }}
        >
          {/* LEFT: AnimA ARPG Symmetric Paperdoll */}
          <div
            className="flex flex-col items-center justify-between rounded-sm border p-3"
            style={{
              borderColor: '#4c3a23',
              background: 'radial-gradient(ellipse at 50% 45%, rgba(84,60,30,0.22) 0%, rgba(10,10,12,0.94) 72%)',
            }}
          >
            <div className="w-full flex items-center justify-between text-[11px] font-mono-num border-b border-[#3a2d1d] pb-1.5 mb-2">
              <span className="font-bold" style={{ color: gsTier.color }}>
                GS {gs} · {gsTier.label}
              </span>
              <span className="text-[#69db7c] font-semibold">
                Set {setInfo.activeCount}/{setInfo.tiers.length}
              </span>
            </div>

            {/* Paperdoll cross grid */}
            <div className="w-full flex flex-col items-center gap-2">
              {/* Top center Helmet */}
              <div className="flex items-center justify-center">{renderPaperSlot('h')}</div>

              {/* Middle: Left flank | Hero Altar | Right flank */}
              <div className="w-full flex items-center justify-center gap-2 sm:gap-3">
                <div className="flex flex-col gap-2">
                  {renderPaperSlot('w')}
                  {renderPaperSlot('g')}
                  {renderPaperSlot('z')}
                </div>

                <div className="relative flex flex-col items-center justify-center w-[124px] h-[168px] rounded-sm border border-[#4a3922]/70 bg-[#07080a]/80 shrink-0">
                  <div
                    className="absolute bottom-3 w-20 h-4 rounded-full pointer-events-none"
                    style={{
                      background:
                        setInfo.activeCount > 0
                          ? 'radial-gradient(ellipse, rgba(64,192,87,0.38) 0%, transparent 72%)'
                          : 'radial-gradient(ellipse, rgba(212,171,78,0.25) 0%, transparent 72%)',
                    }}
                  />
                  <HeroPreview cls={P.cls} race={P.race} eq={P.eq} width={118} height={148} />
                  <div className="text-[10px] font-display font-bold text-[#e6c47c] -mt-2 leading-none">
                    {P.cls}
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  {renderPaperSlot('a')}
                  {renderPaperSlot('p')}
                  {renderPaperSlot('n')}
                </div>
              </div>

              {/* Bottom accessory & armor row */}
              <div className="flex items-center justify-center gap-2">
                {renderPaperSlot('s')}
                {renderPaperSlot('b')}
                {renderPaperSlot('e')}
                {renderPaperSlot('c')}
              </div>
            </div>

            <div className="mt-3 w-full pt-2 border-t border-[#3a2d1d] flex items-center justify-between text-[10.5px] font-mono-num text-[#d8ccb6]">
              <span>
                {P.race} · Nv.{P.lv}
              </span>
              <span style={{ color: isAlliance ? '#74c0fc' : '#ff8787' }}>
                {isAlliance ? 'Alianza' : 'Horda'}
              </span>
            </div>
          </div>

          {/* RIGHT: AnimA ARPG Tabbed Grid (Bolsa / Set / Stats) */}
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-1 border-b border-[#4c3a23] pb-2 mb-2.5">
              {(
                [
                  ['bolsa', `Bolsa (${P.inv.length}/40)`],
                  ['set', `Bonos de Set (${setInfo.activeCount})`],
                  ['stats', 'Atributos'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSetTab(id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-sm border transition-colors cursor-pointer whitespace-nowrap ${
                    setTab === id
                      ? id === 'set'
                        ? 'border-[#51cf66] bg-[#163621] text-[#b2f2bb]'
                        : 'border-[#c9a25e] bg-[#2c2214] text-[#f5deb3]'
                      : 'border-[#3a2e1f] bg-[#110f0c] text-[#a99b84] hover:text-[#e6dcc8]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {setTab === 'bolsa' && (
              <div className="flex-1 flex flex-col gap-2 min-h-0">
                <div className="grid grid-cols-5 sm:grid-cols-6 md:grid-cols-7 gap-1.5 max-h-[268px] overflow-y-auto rpg-scroll pr-1">
                  {Array.from({ length: Math.max(24, Math.ceil((P.inv.length + 1) / 6) * 6) }).map((_, i) => {
                    const it = P.inv[i];
                    if (!it) {
                      return (
                        <div
                          key={`empty-${i}`}
                          className="aspect-square rounded-sm border border-[#2d251b] bg-[#0a0908]"
                        />
                      );
                    }
                    const isGreen = it.r >= 2;
                    return (
                      <button
                        key={`inv-${i}`}
                        type="button"
                        onClick={() => setModal({ type: 'detail', item: it, equipped: false, back: modal })}
                        title={`${it.name}${it.up ? ` +${it.up}` : ''} · GS ${itemGearScore(it)}`}
                        className="relative aspect-square rounded-sm border-2 flex items-center justify-center cursor-pointer hover:scale-105 active:scale-95 transition-transform"
                        style={{
                          borderColor: isGreen ? '#40c057' : RC[it.r] || '#555',
                          background: isGreen
                            ? 'linear-gradient(155deg, rgba(22,74,38,0.88) 0%, rgba(10,18,13,0.96) 100%)'
                            : 'linear-gradient(155deg, rgba(28,24,19,0.94) 0%, rgba(10,9,8,0.98) 100%)',
                        }}
                      >
                        <ItemIcon item={it} size={34} />
                        {it.up > 0 && (
                          <span className="absolute top-0.5 right-0.5 font-mono-num text-[8px] font-bold px-0.5 bg-black/80 text-[#ffe066] rounded-[1px] leading-none">
                            +{it.up}
                          </span>
                        )}
                        <span className="absolute bottom-0.5 left-0.5 font-mono-num text-[7.5px] font-bold text-[#e6dcc8]/75 leading-none">
                          {it.lv}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="mt-auto pt-2 border-t border-[#3a2d1d] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-num">
                  <div className="flex items-center gap-3">
                    <span className="text-[#ffd43b]">Oro: {P.gold}</span>
                    <span className="text-[#c77dff]">Piedras: {P.stone}</span>
                  </div>
                  <span className="text-[#69db7c]">Verde = pieza de Set</span>
                </div>
              </div>
            )}

            {setTab === 'set' && (
              <div className="space-y-2 max-h-[290px] overflow-y-auto rpg-scroll pr-1">
                <p className="text-[11px] text-[#cbbda4]">
                  Equipa piezas combinadas para activar bonos de conjunto al estilo ARPG (destacados en verde).
                </p>
                {setInfo.tiers.map((tier) => (
                  <div
                    key={tier.id}
                    className="flex items-center justify-between gap-3 rounded-sm border px-3 py-2"
                    style={{
                      borderColor: tier.active ? '#40c057' : '#3a2e1f',
                      background: tier.active
                        ? 'linear-gradient(90deg, rgba(22,74,38,0.58) 0%, rgba(12,24,16,0.92) 100%)'
                        : '#100e0c',
                    }}
                  >
                    <div className="min-w-0">
                      <div
                        className="text-xs font-bold flex items-center gap-1.5"
                        style={{ color: tier.active ? '#8ce99a' : '#b7a991' }}
                      >
                        {tier.active && <Check className="w-3.5 h-3.5 shrink-0" />}
                        <span>{tier.name}</span>
                      </div>
                      <div className="text-[11px] font-mono-num mt-0.5 text-[#f0e6d2]/85">
                        {tier.bonusLabel}
                      </div>
                    </div>
                    <div
                      className="font-mono-num text-xs font-bold shrink-0"
                      style={{ color: tier.active ? '#69db7c' : '#8f816b' }}
                    >
                      {Math.min(tier.count, tier.minCount)}/{tier.minCount}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {setTab === 'stats' && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 font-mono-num">
                  {(
                    [
                      ['HP máx.', mhp(P), '#ff8787'],
                      ['MP máx.', mmp(P), '#74c0fc'],
                      ['Ataque', calcAtk(P), '#ffa94d'],
                      ['Defensa', calcDef(P), '#a5d8ff'],
                      ['Crítico', `${calcCrit(P)}%`, '#ffe066'],
                      ['Evasión', `${calcEvade(P)}%`, '#63e6be'],
                    ] as const
                  ).map(([lbl, val, col]) => (
                    <div key={lbl} className="rounded-sm border border-[#3a2e1f] bg-[#100e0c] px-2.5 py-2">
                      <div className="text-[10px] text-[#a99b84] font-sans">{lbl}</div>
                      <div className="text-sm font-bold" style={{ color: col }}>
                        {val}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-4 gap-1.5 font-mono-num text-center">
                  {(
                    [
                      ['FUE', attrTotal(P, 'str')],
                      ['AGI', attrTotal(P, 'agi')],
                      ['INT', attrTotal(P, 'int')],
                      ['VIT', P.at.vit],
                    ] as const
                  ).map(([lbl, val]) => (
                    <div key={lbl} className="rounded-sm border border-[#3a2e1f] bg-[#100e0c] py-1.5">
                      <div className="text-[9.5px] text-[#c9a25e]">{lbl}</div>
                      <div className="text-xs font-bold text-[#f4efe6]">{val}</div>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setModal({ type: 'stats' })}
                  className="w-full py-2 rounded-sm border border-[#c9a25e]/70 bg-[#2b2113] text-xs font-semibold text-[#f5deb3] hover:bg-[#3a2c19] cursor-pointer"
                >
                  Asignar puntos de atributo ({P.free} libres)
                </button>
              </div>
            )}
          </div>
        </div>
      );
      break;
    }

    case 'bag': {
      title = `Bolsa (${P.inv.length}/40)`;
      maxWidth = 'max-w-3xl';
      const mats = Object.entries(P.mat).filter(([, c]) => c > 0);
      body = (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-num border-b border-[#263146] pb-2">
            <div className="flex items-center gap-3">
              <span className="text-[#ffd43b]">Oro: {P.gold}</span>
              <span className="text-[#c77dff]">Piedras: {P.stone}</span>
              {(() => {
                const gs = calcGearScore(P);
                const tier = gearScoreTier(gs);
                return (
                  <span style={{ color: tier.color }} className="font-bold">
                    GS {gs} · {tier.label}
                  </span>
                );
              })()}
            </div>
            <span className="text-[#f4efe6]/65">
              Toca un objeto para ver detalles o equipar
            </span>
          </div>

          {mats.length > 0 && (
            <div className="text-xs text-[#7bed9f]">
              <span className="text-[#f4efe6]/60 mr-1.5">Materiales:</span>
              {mats.map(([n, c], i) => (
                <span key={n}>
                  {i > 0 ? ' · ' : ''}
                  {n} ×{c}
                </span>
              ))}
            </div>
          )}

          <div>
            <div className="text-[11px] uppercase tracking-[0.14em] text-[#d4ab4e] font-semibold mb-2">
              Objetos
            </div>
            <div className="grid grid-cols-5 sm:grid-cols-8 gap-1.5">
              {Array.from({ length: 40 }, (_, i) => {
                const it = P.inv[i];
                if (!it) {
                  return (
                    <div
                      key={i}
                      className="aspect-square rounded-md border border-[#222c3e] bg-[#0c111a]/70"
                    />
                  );
                }
                const usable = it.lv <= P.lv && canUseItem(P, it);
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setModal({ type: 'detail', item: it, equipped: false, back: { type: 'bag' } })}
                    className={`relative aspect-square rounded-md border-2 bg-[#111826] flex items-center justify-center hover:bg-[#1e2940] transition-colors cursor-pointer ${
                      usable ? '' : 'opacity-65'
                    }`}
                    style={{ borderColor: RC[it.r] }}
                    title={`${it.name} (Nv.${it.lv})`}
                  >
                    <ItemIcon item={it} size={34} />
                    {it.up > 0 && (
                      <span className="absolute top-0.5 right-1 font-mono-num text-[9px] font-bold text-[#3bc9db]">
                        +{it.up}
                      </span>
                    )}
                    <span className="absolute bottom-0.5 left-1 font-mono-num text-[8.5px] text-[#f4efe6]/70">
                      {it.lv}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      );
      break;
    }

    case 'detail': {
      const { item: it, equipped, back } = modal;
      const classes = compatClasses(it);
      const canEq = it.lv <= P.lv && canUseItem(P, it);
      const nearChest = engine.isNearChest();
      title = `${it.name}${it.up ? ` +${it.up}` : ''}`;
      maxWidth = 'max-w-2xl';
      body = (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-4 items-center sm:items-start">
            <div className="flex flex-col items-center rounded-md border border-[#d4ab4e]/25 bg-[#0d121b] p-3 shrink-0">
              <HeroPreview cls={P.cls} race={P.race} eq={P.eq} tryItem={equipped ? null : it} width={120} height={150} />
              <div className="mt-2 flex items-center gap-2">
                <ItemIcon item={it} size={36} />
                <div className="text-[11px]">
                  <div className="font-bold" style={{ color: RC[it.r] }}>
                    {RN[it.r]}
                  </div>
                  <div className="text-[#f4efe6]/65 font-mono-num">
                    {TN[it.t]} · Nv.{it.lv}
                  </div>
                  {(() => {
                    const gs = itemGearScore(it);
                    const cur = P.eq?.[it.t];
                    const delta = equipped ? 0 : gs - itemGearScore(cur);
                    return (
                      <div className="font-mono-num text-[10.5px] font-bold flex items-center gap-1.5 mt-0.5">
                        <span className="text-[#9ad1ff]">GS {gs}</span>
                        {!equipped && delta !== 0 && (
                          <span className={delta > 0 ? 'text-[#69db7c]' : 'text-[#ff6b6b]'}>
                            {delta > 0 ? `▲ +${delta}` : `▼ ${delta}`}
                          </span>
                        )}
                      </div>
                    );
                  })()}
                </div>
              </div>
            </div>

            <div className="flex-1 w-full space-y-3">
              {it.wt && (() => {
                const ws = getWeaponSpec(it.wt);
                const spdLabel = ws.cdMult < 0.9 ? 'Rápida' : ws.cdMult > 1.15 ? 'Pesada' : 'Media';
                return (
                  <div className="rounded-md border border-[#d4ab4e]/25 bg-[#0d121b] px-2.5 py-2 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#f2cf78] flex items-center gap-1.5">
                        <span>{it.wt} · {ws.label}</span>
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${
                            ws.isRanged
                              ? 'border-[#74c0fc]/50 bg-[#13263d] text-[#74c0fc]'
                              : 'border-[#ffa94d]/50 bg-[#2d1e12] text-[#ffa94d]'
                          }`}
                        >
                          {ws.isRanged ? 'A distancia' : 'Cuerpo a cuerpo'}
                        </span>
                      </span>
                      <span className="font-mono-num text-[10.5px] text-[#74c0fc]">
                        Alcance {ws.range.toFixed(1)} · Vel. {spdLabel}
                        {ws.dmgMult !== 1 ? ` · Daño ×${ws.dmgMult.toFixed(2)}` : ''}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#f4efe6]/70">{ws.desc}</div>
                  </div>
                );
              })()}
              {it.up >= 7 && (
                <div
                  className="rounded-md border px-2.5 py-1.5 text-[11px] font-semibold flex items-center justify-between"
                  style={{ borderColor: RC[it.r] + '88', backgroundColor: RC[it.r] + '18', color: it.up >= 10 ? '#fff3bf' : RC[it.r] }}
                >
                  <span>Brillo luminoso activo (+{it.up})</span>
                  <span className="font-mono-num text-[10px] opacity-90">{it.up >= 10 ? 'Máximo' : `Nivel +${it.up}`}</span>
                </div>
              )}
              {classes && (
                <div className="text-[11px] text-[#f4efe6]/70">
                  <span className="text-[#d4ab4e]/90 font-semibold">Clases compatibles: </span>
                  {classes.join(', ')}
                </div>
              )}

              <div className="grid grid-cols-2 gap-1.5">
                {itemStatsList(it).map((s) => (
                  <div
                    key={s.key}
                    className="flex justify-between px-2.5 py-1.5 rounded bg-[#0e131b] border border-[#242f42] text-xs font-mono-num"
                  >
                    <span className="font-sans text-[#f4efe6]/75">{s.label}</span>
                    <span className="text-[#f2cf78] font-bold">+{s.val}</span>
                  </div>
                ))}
              </div>

              {!equipped && (
                <div className="space-y-1.5">
                  <div className="text-[10.5px] uppercase tracking-wider text-[#d4ab4e] font-semibold">
                    Comparación con equipado
                  </div>
                  {renderCompareTable(it)}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2 justify-end border-t border-[#263146] pt-3">
            {back && (
              <button
                type="button"
                onClick={() => setModal(back)}
                className="px-3.5 py-2 rounded-md border border-[#2c384e] bg-[#1e2738] text-xs text-[#f4efe6] hover:border-[#d4ab4e]/60 cursor-pointer"
              >
                Volver
              </button>
            )}
            {!equipped && (
              <>
                <button
                  type="button"
                  disabled={!canEq}
                  onClick={() => {
                    engine.equipItem(it);
                    setModal({ type: 'bag' });
                  }}
                  className={`px-4 py-2 rounded-md text-xs font-bold ${
                    canEq
                      ? 'text-[#14110b] cursor-pointer'
                      : 'bg-[#252d3c] text-[#f4efe6]/40 cursor-not-allowed'
                  }`}
                  style={
                    canEq ? { background: 'linear-gradient(180deg, #f2cf78 0%, #c99d3b 100%)' } : undefined
                  }
                >
                  {canEq ? 'Equipar' : it.lv > P.lv ? `Req. Nv.${it.lv}` : 'Clase incompatible'}
                </button>
                {nearChest && (
                  <button
                    type="button"
                    onClick={() => {
                      engine.storeInChest(it);
                      setModal({ type: 'bag' });
                    }}
                    className="px-3.5 py-2 rounded-md border border-[#d4ab4e]/45 bg-[#1b2434] text-xs text-[#f2cf78] hover:bg-[#243046] cursor-pointer"
                  >
                    Guardar en baúl
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    engine.sellItem(it);
                    setModal({ type: 'bag' });
                  }}
                  className="px-3.5 py-2 rounded-md border border-[#ffd43b]/40 bg-[#2a2313] text-xs text-[#ffd43b] hover:bg-[#382e18] cursor-pointer"
                >
                  Vender (+{(price(it) / 3) | 0})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    engine.dropItem(it);
                    setModal({ type: 'bag' });
                  }}
                  className="px-3 py-2 rounded-md border border-[#ff6b6b]/40 bg-[#2b1518] text-xs text-[#ff8787] hover:bg-[#3a1c20] cursor-pointer"
                >
                  Tirar
                </button>
              </>
            )}
          </div>
        </div>
      );
      break;
    }

    case 'compare': {
      const { item: it, back } = modal;
      title = `Comparar · ${it.name}`;
      maxWidth = 'max-w-xl';
      body = (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-4 items-center">
            <div className="rounded-md border border-[#d4ab4e]/25 bg-[#0d121b] p-3 shrink-0">
              <HeroPreview cls={P.cls} race={P.race} eq={P.eq} tryItem={it} width={118} height={146} />
            </div>
            <div className="flex-1 w-full space-y-2">
              <div className="flex items-center gap-2">
                <ItemIcon item={it} size={30} />
                <div>
                  <div className="text-sm font-bold" style={{ color: RC[it.r] }}>
                    {it.name}
                  </div>
                  <div className="text-[11px] text-[#f4efe6]/65 font-mono-num">
                    {TN[it.t]} · Nv.{it.lv} · {RN[it.r]}
                  </div>
                </div>
              </div>
              {renderCompareTable(it)}
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setModal(back)}
              className="px-4 py-2 rounded-md border border-[#d4ab4e]/45 bg-[#1e2738] text-xs font-semibold text-[#f4efe6] hover:border-[#f2cf78] cursor-pointer"
            >
              Volver
            </button>
          </div>
        </div>
      );
      break;
    }

    case 'stats': {
      const baseCls = baseOf(P.cls);
      const branches = getClassBranches(baseCls);
      const specialized = isSpecialized(P);
      const ascended = isAscendedBase(P);
      title = `Estado · ${P.name}`;
      maxWidth = 'max-w-2xl';
      body = (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#263146] pb-2 text-xs">
            <span className="font-display font-bold text-[#f2cf78]">
              {P.race} · {P.cls}
              {ascended ? ' (Ascendido)' : ''} · Nv.{P.lv}
            </span>
            <div className="flex items-center gap-3 font-mono-num">
              {(() => {
                const gs = calcGearScore(P);
                const tier = gearScoreTier(gs);
                return (
                  <span className="font-bold" style={{ color: tier.color }}>
                    GS {gs} ({tier.label})
                  </span>
                );
              })()}
              <span className="text-[#f4efe6]/75">
                EXP {P.xp} / {xpNeed(P)}
              </span>
            </div>
          </div>

          <div className="text-xs text-[#f4efe6]/80 bg-[#0d121b] border border-[#242f42] rounded-md px-3 py-2 space-y-1">
            <div>
              <span className="text-[#d4ab4e] font-semibold mr-1.5">Pasiva:</span>
              {PASS[P.cls][0]}
            </div>
            <div>
              <span className="text-[#d4ab4e] font-semibold mr-1.5">Armas permitidas:</span>
              <span className="text-[#f4efe6]/75">{CAN[P.cls].join(', ')}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono-num text-xs">
            {[
              ['HP máx.', mhp(P), '#ff8787'],
              ['MP máx.', mmp(P), '#74c0fc'],
              ['Ataque', calcAtk(P), '#ff922b'],
              ['Defensa', calcDef(P), '#a5d8ff'],
              ['Crítico', `${calcCrit(P)}%`, '#ffe066'],
              ['Evasión', `${calcEvade(P)}%`, '#69db7c'],
              ['Fuerza', attrTotal(P, 'str'), '#f4efe6'],
              ['Destreza', attrTotal(P, 'agi'), '#f4efe6'],
              ['Inteligencia', attrTotal(P, 'int'), '#f4efe6'],
              ['Regen. HP', 1 + eqStat(P, 'regen') + eqStat(P, 'hpr'), '#69db7c'],
              ['Regen. MP', 2 + eqStat(P, 'regen') + eqStat(P, 'mpr'), '#74c0fc'],
              ['Robo vida', `${eqStat(P, 'vamp')}%`, '#e599f7'],
            ].map(([label, val, col]) => (
              <div
                key={label as string}
                className="flex items-center justify-between px-2.5 py-1.5 rounded bg-[#0e131b] border border-[#222c3e]"
              >
                <span className="font-sans text-[#f4efe6]/65">{label}</span>
                <span className="font-bold" style={{ color: col as string }}>
                  {val}
                </span>
              </div>
            ))}
          </div>

          {/* Attribute Allocation */}
          <div className="rounded-md border border-[#d4ab4e]/35 bg-[#101621] p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] uppercase tracking-[0.14em] text-[#d4ab4e] font-semibold">
                Atributos base
              </span>
              <span className="font-mono-num text-xs font-bold text-[#ffe066]">
                Puntos libres: {P.free}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(
                [
                  ['str', 'Fuerza'],
                  ['agi', 'Destreza'],
                  ['int', 'Inteligencia'],
                  ['vit', 'Vitalidad'],
                ] as [AttrKey, string][]
              ).map(([k, lbl]) => (
                <div
                  key={k}
                  className="flex items-center justify-between gap-2 px-2.5 py-2 rounded bg-[#0b1019] border border-[#263146]"
                >
                  <div>
                    <div className="text-[10px] text-[#f4efe6]/60">{lbl}</div>
                    <div className="font-mono-num text-sm font-bold text-[#f4efe6]">{P.at[k]}</div>
                  </div>
                  <button
                    type="button"
                    disabled={P.free <= 0}
                    onClick={() => engine.allocAttr(k)}
                    className={`w-7 h-7 rounded font-mono-num font-bold text-sm ${
                      P.free > 0
                        ? 'bg-[#d4ab4e] text-[#14110b] hover:bg-[#f2cf78] cursor-pointer'
                        : 'bg-[#1f293b] text-[#f4efe6]/30 cursor-not-allowed'
                    }`}
                  >
                    +
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Specialization / Ascended Branch (Lv 10) */}
          {!specialized && (
            <div className="rounded-md border border-[#d4ab4e]/45 bg-[#101621] p-3 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] uppercase tracking-[0.14em] text-[#d4ab4e] font-semibold">
                  Rama de clase (Nivel 10)
                </span>
                <span className="font-mono-num text-[11px] text-[#f4efe6]/60">
                  {P.lv < 10 ? 'Desbloquea en Nv.10' : 'Elige tu evolución'}
                </span>
              </div>
              <p className="text-[11px] text-[#f4efe6]/65">
                Puedes mantener y ascender tu clase base o elegir una derivada. Todas las ramas incluyen 3 árboles propios de 10 habilidades cada uno.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {branches.map((branch) => {
                  const isBase = branch === baseCls;
                  const meta = CLASS_META[branch];
                  const subDef = SUB[branch as keyof typeof SUB];
                  const bonuses: string[] = [];
                  if (subDef) {
                    bonuses.push(subDef.rg ? 'A distancia' : 'Cuerpo a cuerpo');
                    if (subDef.ls) bonuses.push(`${Math.round(subDef.ls * 100)}% robo`);
                    if (subDef.cdr) bonuses.push(`-${Math.round(subDef.cdr * 100)}% CD`);
                    if (subDef.gold) bonuses.push(`+${Math.round(subDef.gold * 100)}% oro`);
                  } else {
                    bonuses.push('Clase ascendida');
                  }
                  return (
                    <div
                      key={branch}
                      className={`rounded-md border p-3 flex flex-col justify-between gap-2 ${
                        isBase
                          ? 'border-[#d4ab4e]/55 bg-[#16181f]'
                          : 'border-[#2c384e] bg-[#0b1019]'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span
                              className="w-2.5 h-2.5 rounded-sm shrink-0 border border-black/50"
                              style={{ backgroundColor: CLS[branch][0] }}
                            />
                            <span className="font-display text-sm font-bold text-[#f2cf78] truncate">
                              {branch}
                            </span>
                            {isBase && (
                              <span className="text-[9.5px] font-semibold text-[#ffe066] shrink-0">
                                · Ascendida
                              </span>
                            )}
                            {meta.isNew && (
                              <span className="text-[9.5px] font-semibold text-[#69db7c] shrink-0">
                                · Nueva
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] font-mono-num text-[#74c0fc] shrink-0 text-right">
                            {meta.role}
                          </span>
                        </div>
                        <div className="text-[10px] text-[#d4ab4e]/85 mt-1">
                          {bonuses.join(' · ')}
                        </div>
                        <p className="text-[11px] text-[#f4efe6]/75 mt-1">{meta.tag}</p>
                        <p className="text-[10.5px] text-[#f4efe6]/60 mt-1">{PASS[branch][0]}</p>
                        <p className="text-[10px] text-[#f4efe6]/55 mt-1.5">
                          Armas: <span className="text-[#f4efe6]/75">{CAN[branch].join(', ')}</span>
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={P.lv < 10}
                        onClick={() => engine.chooseSpec(branch)}
                        className={`w-full py-1.5 rounded text-xs font-bold ${
                          P.lv >= 10
                            ? 'text-[#14110b] cursor-pointer'
                            : 'bg-[#1f293b] text-[#f4efe6]/35 cursor-not-allowed'
                        }`}
                        style={
                          P.lv >= 10
                            ? { background: 'linear-gradient(180deg, #f2cf78 0%, #c99d3b 100%)' }
                            : undefined
                        }
                      >
                        {isBase ? `Mantener ${branch}` : `Elegir ${branch}`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Reset Build */}
          <div className="flex items-center justify-end gap-2 border-t border-[#263146] pt-3">
            {resetConfirm ? (
              <>
                <span className="text-xs text-[#ff8787] mr-1">¿Reiniciar atributos, habilidades y talentos?</span>
                <button
                  type="button"
                  onClick={() => setResetConfirm(false)}
                  className="px-3 py-1.5 rounded border border-[#2c384e] bg-[#1e2738] text-xs text-[#f4efe6] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    engine.resetBuild();
                    setResetConfirm(false);
                  }}
                  className="px-3 py-1.5 rounded bg-[#c92a2a] text-xs font-bold text-white cursor-pointer"
                >
                  Confirmar
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setResetConfirm(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#2c384e] bg-[#1a2232] text-xs text-[#f4efe6]/80 hover:border-[#ff8787] hover:text-[#ff8787] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reiniciar build
              </button>
            )}
          </div>
        </div>
      );
      break;
    }

    case 'skills': {
      const cIdx = CLASS_ORDER.indexOf(P.cls);
      const treeNames = TREES[cIdx];
      title = `Habilidades y Talentos · ${P.cls}`;
      maxWidth = 'max-w-3xl';
      body = (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-num">
            <span className="text-[#f2cf78]">Puntos de habilidad: {P.sp}</span>
            <span className="text-[#74c0fc]">Puntos de talento: {P.tp}</span>
          </div>

          {/* 3 Tree Tabs */}
          <div className="flex gap-1.5 overflow-x-auto">
            {treeNames.map((name, t) => {
              const active = skillTab === t;
              const synergy = hasRole(P, t);
              return (
                <button
                  key={name}
                  type="button"
                  onClick={() => setSkillTab(t)}
                  className={`flex-1 min-w-[110px] px-3 py-2 rounded-md border text-center transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-[#f2cf78] bg-[#202a3c] text-[#f2cf78]'
                      : 'border-[#2c384e] bg-[#101621] text-[#f4efe6]/75 hover:border-[#d4ab4e]/50'
                  }`}
                >
                  <div className="text-xs font-bold">{name}</div>
                  <div className={`text-[9.5px] ${synergy ? 'text-[#69db7c]' : 'text-[#f4efe6]/45'}`}>
                    {synergy ? 'Sinergia activa' : '3+ del mismo rol'}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="text-[11px] text-[#f4efe6]/75 px-3 py-1.5 rounded bg-[#0d121b] border border-[#242f42] space-y-1">
            <div>
              Bono de rol ({ROLE_BONUS_LABELS[skillTab]}){hasRole(P, skillTab) ? ' · ACTIVO' : ''}
            </div>
            <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[10px]">
              <span className="text-[#ff922b] font-semibold">● Daño Físico</span>
              <span className="text-[#c77dff] font-semibold">● Daño Mágico (+12% a lentos/inmóviles)</span>
              <span className="text-[#f8f9fa] font-semibold">◆ Daño Verdadero (ignora defensa)</span>
              <span className="text-[#ffe066]">3 Marcas = Detonación verdadera</span>
            </div>
          </div>

          {/* 10 Skills in Active Tree */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {Array.from({ length: 10 }, (_, k) => {
              const id = skillTab * 10 + k;
              const s = skillInfo(P, id);
              const rank = P.sk[id] || 1;
              const slotIdx = P.load.indexOf(id);
              const reqLv = 1 + k * 3;
              const dtMeta = DMG_TYPE_META[s.dmgType];
              return (
                <div
                  key={id}
                  className={`rounded-md border p-2.5 flex flex-col justify-between gap-2 ${
                    s.on
                      ? 'border-[#2c384e] bg-[#0e141f]'
                      : 'border-[#1f2636] bg-[#0a0e16]/70 opacity-60'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start gap-2.5">
                      <div className="rounded border border-[#d4ab4e]/45 overflow-hidden shrink-0">
                        <SkillIcon icon={s.icon} accent={s.accent} bg={s.bg} dmgType={s.dmgType} size={42} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-bold text-[#f4efe6] leading-tight">
                            {s.n}
                          </span>
                          <span className="font-mono-num text-[10px] text-[#f2cf78] shrink-0">
                            Nv.{rank}/5
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-mono-num mt-0.5">
                          <span className="font-bold" style={{ color: dtMeta.color }}>
                            {dtMeta.label}
                          </span>
                          <span className="text-[#f4efe6]/55">· {s.tag}</span>
                          <span className="text-[#ffe066]">
                            · {sdmg(P, s)} ({s.ratioPct}%)
                          </span>
                        </div>
                      </div>
                    </div>
                    <p className="text-[10.5px] leading-snug text-[#f4efe6]/78">
                      {s.desc}
                    </p>
                    <div className="text-[10px] font-mono-num text-[#74c0fc]">
                      {SHAPE[s.sh]} · {s.mp} MP · {s.cd}s espera{!s.on ? ` · Req. Nv.${reqLv}` : ''}
                    </div>
                  </div>

                  {s.on && (
                    <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-[#1e2738]">
                      <div className="flex items-center gap-1">
                        <span className="text-[9.5px] text-[#f4efe6]/50 mr-0.5">Barra:</span>
                        {[0, 1, 2, 3].map((sl) => (
                          <button
                            key={sl}
                            type="button"
                            onClick={() => engine.equipSkillSlot(id, sl)}
                            className={`w-6 h-6 rounded font-mono-num text-[10px] font-bold cursor-pointer ${
                              slotIdx === sl
                                ? 'bg-[#f2cf78] text-[#14110b]'
                                : 'bg-[#1a2232] text-[#f4efe6]/75 hover:bg-[#253147]'
                            }`}
                          >
                            {sl + 1}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        disabled={P.sp <= 0 || rank >= 5}
                        onClick={() => engine.upgradeSkill(id)}
                        className={`px-2.5 py-1 rounded text-[10px] font-bold ${
                          P.sp > 0 && rank < 5
                            ? 'bg-[#2a3b57] text-[#f2cf78] hover:bg-[#34496b] cursor-pointer'
                            : 'bg-[#161c28] text-[#f4efe6]/30 cursor-not-allowed'
                        }`}
                      >
                        {rank >= 5 ? 'Máx.' : 'Subir'}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Talents */}
          <div className="rounded-md border border-[#d4ab4e]/30 bg-[#101621] p-3">
            <div className="text-[11px] uppercase tracking-[0.14em] text-[#d4ab4e] font-semibold mb-2">
              Talentos pasivos
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {(
                [
                  [0, 'Ofensiva', '+5% ataque por nivel'],
                  [1, 'Defensiva', '+4% HP y defensa'],
                  [2, 'Utilidad', '+8% oro y velocidad'],
                ] as [0 | 1 | 2, string, string][]
              ).map(([idx, lbl, desc]) => (
                <div
                  key={lbl}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded bg-[#0b1019] border border-[#263146]"
                >
                  <div>
                    <div className="text-xs font-bold text-[#f4efe6]">
                      {lbl} <span className="font-mono-num text-[#74c0fc]">{P.tal[idx]}/10</span>
                    </div>
                    <div className="text-[10px] text-[#f4efe6]/55">{desc}</div>
                  </div>
                  <button
                    type="button"
                    disabled={P.tp <= 0 || P.tal[idx] >= 10}
                    onClick={() => engine.upgradeTalent(idx)}
                    className={`w-7 h-7 rounded font-mono-num font-bold text-sm ${
                      P.tp > 0 && P.tal[idx] < 10
                        ? 'bg-[#3b9eff] text-[#08121e] hover:bg-[#74c0fc] cursor-pointer'
                        : 'bg-[#1a2232] text-[#f4efe6]/30 cursor-not-allowed'
                    }`}
                  >
                    +
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      );
      break;
    }

    case 'quests':
    case 'board': {
      const isBoard = modal.type === 'board';
      const qs = getQuests();
      const boardList = isBoard
        ? qs.filter((q) => q.npc === modal.npc && !P.done[q.id])
        : P.act.map((a) => qs[a.id]).filter(Boolean);
      title = isBoard
        ? `Tablón de misiones · ${MAP_SHORT[modal.npc]}`
        : `Misiones activas (${P.act.length})`;
      maxWidth = 'max-w-2xl';
      body = (
        <div className="space-y-2.5">
          {boardList.length === 0 ? (
            <div className="py-8 text-center text-sm text-[#f4efe6]/55">
              {isBoard
                ? 'No quedan misiones disponibles en este tablón.'
                : 'No tienes misiones activas. Visita el tablón en Pradera o Yermo.'}
            </div>
          ) : (
            boardList.map((q) => {
              const active = P.act.find((a) => a.id === q.id);
              const prog = active ? questProgress(P, active, q) : 0;
              const complete = active && prog >= q.c;
              const tracked = P.track === q.id;
              const canAccept = P.lv >= q.lv - 3;
              const rewards = active && complete ? engine.ensureQuestRewards(active) : null;

              return (
                <div
                  key={q.id}
                  className={`rounded-md border p-3 space-y-2 ${
                    complete
                      ? 'border-[#69db7c]/60 bg-[#122019]'
                      : tracked
                        ? 'border-[#f2cf78]/60 bg-[#181f2c]'
                        : 'border-[#2c384e] bg-[#0e141f]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-[#f4efe6]">
                        {q.title}
                        <span className="ml-2 font-mono-num text-[10.5px] text-[#f2cf78]">
                          Nv.{q.lv}
                        </span>
                      </div>
                      <p className="text-xs text-[#f4efe6]/70 mt-0.5">{q.text}</p>
                      <div className="text-[10.5px] font-mono-num text-[#f4efe6]/55 mt-1">
                        Recompensa: {q.exp} EXP · {50 + q.lv * 20} oro{q.npc === 3 ? ' · 3 piedras' : ''} · 1 equipo
                      </div>
                    </div>
                    {active && (
                      <span
                        className={`font-mono-num text-xs font-bold shrink-0 ${
                          complete ? 'text-[#69db7c]' : 'text-[#f2cf78]'
                        }`}
                      >
                        {prog}/{q.c}
                      </span>
                    )}
                  </div>

                  {!active ? (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        disabled={!canAccept}
                        onClick={() => engine.acceptQuest(q.id)}
                        className={`px-3.5 py-1.5 rounded text-xs font-bold ${
                          canAccept
                            ? 'text-[#14110b] cursor-pointer'
                            : 'bg-[#1e2738] text-[#f4efe6]/35 cursor-not-allowed'
                        }`}
                        style={
                          canAccept
                            ? { background: 'linear-gradient(180deg, #f2cf78 0%, #c99d3b 100%)' }
                            : undefined
                        }
                      >
                        {canAccept ? 'Aceptar misión' : `Req. Nv.${q.lv - 3}`}
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-wrap gap-2 justify-end">
                        <button
                          type="button"
                          onClick={() => engine.trackQuest(q.id)}
                          className={`px-3 py-1 rounded text-[11px] font-semibold border cursor-pointer ${
                            tracked
                              ? 'border-[#f2cf78] bg-[#f2cf78]/15 text-[#f2cf78]'
                              : 'border-[#2c384e] bg-[#1a2232] text-[#f4efe6]/80 hover:border-[#d4ab4e]/60'
                          }`}
                        >
                          {tracked ? 'Guiando' : 'Seguir'}
                        </button>
                        <button
                          type="button"
                          onClick={() => engine.abandonQuest(q.id)}
                          className="px-3 py-1 rounded text-[11px] border border-[#ff6b6b]/35 bg-[#261417] text-[#ff8787] hover:bg-[#331a1f] cursor-pointer"
                        >
                          Abandonar
                        </button>
                      </div>

                      {rewards && (
                        <div className="pt-2 border-t border-[#2d4a3a] space-y-1.5">
                          <div className="text-[11px] font-semibold text-[#69db7c]">
                            Elige tu recompensa:
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                            {rewards.map((rw, idx) => (
                              <div
                                key={idx}
                                className="flex items-center justify-between gap-2 p-2 rounded bg-[#0c121a] border"
                                style={{ borderColor: RC[rw.r] + '88' }}
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <ItemIcon item={rw} size={26} />
                                  <div className="min-w-0">
                                    <div className="text-[11px] font-bold truncate" style={{ color: RC[rw.r] }}>
                                      {rw.name}
                                    </div>
                                    <div className="text-[9.5px] font-mono-num text-[#f4efe6]/60">
                                      {TN[rw.t]} · Nv.{rw.lv}
                                    </div>
                                  </div>
                                </div>
                                <div className="flex flex-col gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => engine.claimQuest(q.id, rw)}
                                    disabled={P.inv.length >= 40}
                                    className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#69db7c] text-[#0c1f12] hover:bg-[#8ce99a] disabled:opacity-40 cursor-pointer"
                                  >
                                    Elegir
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setModal({ type: 'compare', item: rw, back: modal })}
                                    className="px-2 py-0.5 rounded text-[9.5px] border border-[#2c384e] bg-[#1a2232] text-[#f4efe6]/80 hover:border-[#d4ab4e]/60 cursor-pointer"
                                  >
                                    Comparar
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              );
            })
          )}
        </div>
      );
      break;
    }

    case 'shop': {
      const kind = modal.kind;
      title = kind === 'pot' ? 'Tienda de Pociones' : kind === 'wpn' ? 'Armería' : 'Tienda de Armaduras';
      maxWidth = 'max-w-2xl';
      body = (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs font-mono-num border-b border-[#263146] pb-2">
            <span className="text-[#ffd43b]">Tu oro: {P.gold}</span>
            <span className="text-[#f4efe6]/65">Bolsa: {P.inv.length}/40</span>
          </div>

          {kind === 'pot' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {([0, 1] as const).map((k) => (
                <div key={k} className="space-y-1.5">
                  <div
                    className={`text-xs font-bold uppercase tracking-wider mb-1 ${
                      k === 0 ? 'text-[#ff8787]' : 'text-[#74c0fc]'
                    }`}
                  >
                    {k === 0 ? 'Pociones de HP' : 'Pociones de MP'}
                  </div>
                  {PL.map((lv, i) => {
                    const cost = 15 * (i + 1) ** 2;
                    const canBuy = P.gold >= cost && P.lv >= lv;
                    return (
                      <div
                        key={lv}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-md border border-[#2c384e] bg-[#0e141f]"
                      >
                        <div>
                          <div className="text-xs font-semibold text-[#f4efe6]">
                            {PN[i]} (+{PV[i]})
                          </div>
                          <div className="text-[10px] font-mono-num text-[#f4efe6]/55">
                            Req. Nv.{lv} · Tienes: {P.pot[k][i]}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!canBuy}
                          onClick={() => engine.buyPotion(k, i)}
                          className={`px-3 py-1.5 rounded text-xs font-mono-num font-bold ${
                            canBuy
                              ? 'bg-[#d4ab4e] text-[#14110b] hover:bg-[#f2cf78] cursor-pointer'
                              : 'bg-[#1a2232] text-[#f4efe6]/30 cursor-not-allowed'
                          }`}
                        >
                          {cost} oro
                        </button>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {SHOPLV.map((lv) => (
                  <button
                    key={lv}
                    type="button"
                    onClick={() => setShopLv(lv)}
                    className={`px-2.5 py-1 rounded font-mono-num text-[11px] font-semibold border cursor-pointer ${
                      shopLv === lv
                        ? 'border-[#f2cf78] bg-[#2a3346] text-[#f2cf78]'
                        : 'border-[#2c384e] bg-[#101621] text-[#f4efe6]/70 hover:border-[#d4ab4e]/50'
                    }`}
                  >
                    Nv.{lv}
                  </button>
                ))}
              </div>

              <div className="space-y-1.5">
                {(kind === 'wpn' ? CAN[P.cls] : ['h', 'a', 's', 'p', 'b', 'g', 'z', 'e', 'n', 'c']).map(
                  (key) => {
                    const it = engine.getShopItem(kind, shopLv, key);
                    const cost = price(it);
                    const canBuy = P.gold >= cost && P.inv.length < 40;
                    return (
                      <div
                        key={key}
                        className="flex items-center justify-between gap-3 px-3 py-2 rounded-md border border-[#2c384e] bg-[#0e141f]"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-9 h-9 rounded bg-[#080c13] border border-white/10 flex items-center justify-center shrink-0">
                            <ItemIcon item={it} size={28} />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-[#f4efe6] truncate">
                              {it.name}
                              {kind === 'wpn' && (
                                <span className="ml-1.5 font-normal text-[10px] text-[#d4ab4e]/90">
                                  {getWeaponSpec(key).label}
                                </span>
                              )}
                            </div>
                            <div className="text-[10.5px] font-mono-num text-[#f4efe6]/60 truncate">
                              {itemStatsList(it)
                                .map((s) => `${s.label} +${s.val}`)
                                .join(' · ')}
                            </div>
                            {kind === 'wpn' && (
                              <div className="text-[10px] text-[#f4efe6]/45 truncate">
                                {getWeaponSpec(key).desc}
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => setModal({ type: 'compare', item: it, back: modal })}
                            className="px-2.5 py-1.5 rounded border border-[#2c384e] bg-[#1a2232] text-[10.5px] text-[#f4efe6]/85 hover:border-[#d4ab4e]/60 cursor-pointer"
                          >
                            Comparar
                          </button>
                          <button
                            type="button"
                            disabled={!canBuy}
                            onClick={() => engine.buyShopItem(it)}
                            className={`px-3 py-1.5 rounded font-mono-num text-xs font-bold ${
                              canBuy
                                ? 'bg-[#d4ab4e] text-[#14110b] hover:bg-[#f2cf78] cursor-pointer'
                                : 'bg-[#1a2232] text-[#f4efe6]/30 cursor-not-allowed'
                            }`}
                          >
                            {cost}
                          </button>
                        </div>
                      </div>
                    );
                  }
                )}
              </div>
            </div>
          )}
        </div>
      );
      break;
    }

    case 'market': {
      const cats: ('Todo' | 'Forja' | 'Pergaminos' | 'Buffs' | 'Especial')[] = [
        'Todo',
        'Forja',
        'Pergaminos',
        'Buffs',
        'Especial',
      ];
      const list = mktCat === 'Todo' ? MARKET_ITEMS : MARKET_ITEMS.filter((m) => m.category === mktCat);
      const specialized = isSpecialized(P);
      const renderIcon = (id: string, color: string) => {
        const cls = 'w-5 h-5';
        if (id === 'stone1' || id === 'stone5') return <Gem className={cls} style={{ color }} />;
        if (id === 'xp_boost' || id === 'luck_boost') return <Sparkles className={cls} style={{ color }} />;
        if (id === 'full_heal') return <Heart className={cls} style={{ color }} />;
        if (id === 'mystery') return <Gift className={cls} style={{ color }} />;
        return <ScrollText className={cls} style={{ color }} />;
      };
      title = 'Mercado del Proveedor';
      maxWidth = 'max-w-2xl';
      body = (
        <div className="space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-num border-b border-[#263146] pb-2">
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1 text-[#ffd43b]">
                <Coins className="w-3.5 h-3.5" /> {P.gold} oro
              </span>
              <span className="flex items-center gap-1 text-[#c77dff]">
                <Gem className="w-3.5 h-3.5" /> {P.stone} piedras
              </span>
            </div>
            <div className="flex items-center gap-2 text-[10.5px]">
              {Boolean(P.xpBoost && P.xpBoost > 0) && (
                <span className="text-[#51cf66]">×2 EXP {Math.ceil((P.xpBoost || 0) / 60)}m</span>
              )}
              {Boolean(P.luckBoost && P.luckBoost > 0) && (
                <span className="text-[#ffd43b]">Fortuna {Math.ceil((P.luckBoost || 0) / 60)}m</span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {cats.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setMktCat(c)}
                className={`px-2.5 py-1 rounded text-[11px] font-semibold border cursor-pointer ${
                  mktCat === c
                    ? 'border-[#f2cf78] bg-[#2a3346] text-[#f2cf78]'
                    : 'border-[#2c384e] bg-[#101621] text-[#f4efe6]/70 hover:border-[#d4ab4e]/50'
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          {mktMsg && (
            <div
              className={`rounded-md border px-3 py-2 text-xs ${
                mktMsg.ok
                  ? 'border-[#51cf66]/45 bg-[#102418] text-[#8ce99a]'
                  : 'border-[#ff6b6b]/45 bg-[#261417] text-[#ff8787]'
              }`}
            >
              {mktMsg.text}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {list.map((it) => {
              const cost = it.priceFor(P.lv);
              const lockedLv = Boolean(it.reqLv && P.lv < it.reqLv);
              const notSpecYet = it.id === 'reset_cls' && !specialized;
              const bagFull = it.id === 'mystery' && P.inv.length >= 40;
              const disabled = lockedLv || notSpecYet || bagFull || P.gold < cost;
              return (
                <div
                  key={it.id}
                  className="rounded-md border border-[#2c384e] bg-[#0e141f] p-3 flex flex-col justify-between gap-2"
                >
                  <div className="flex items-start gap-2.5">
                    <div
                      className="w-9 h-9 rounded-md border border-white/10 bg-[#080c13] flex items-center justify-center shrink-0"
                    >
                      {renderIcon(it.id, it.color)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-[#f4efe6] leading-tight">
                        {it.name}
                      </div>
                      <div className="text-[10px] text-[#d4ab4e]/85 mt-0.5">{it.category}</div>
                      <p className="text-[10.5px] text-[#f4efe6]/70 leading-snug mt-1">
                        {it.desc}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      const res = engine.buyMarketItem(it.id);
                      setMktMsg({ ok: res.ok, text: res.msg });
                    }}
                    className={`w-full py-1.5 rounded font-mono-num text-xs font-bold ${
                      !disabled
                        ? 'text-[#14110b] cursor-pointer'
                        : 'bg-[#1a2232] text-[#f4efe6]/35 cursor-not-allowed'
                    }`}
                    style={
                      !disabled
                        ? { background: 'linear-gradient(180deg, #f2cf78 0%, #c99d3b 100%)' }
                        : undefined
                    }
                  >
                    {lockedLv
                      ? `Req. Nv.${it.reqLv}`
                      : notSpecYet
                        ? 'Aún sin especializar'
                        : bagFull
                          ? 'Bolsa llena'
                          : `Comprar · ${cost} oro`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      );
      break;
    }

    case 'chest': {
      title = `Baúl e Inventario`;
      maxWidth = 'max-w-4xl';
      body = (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Left: Chest Storage */}
          <div className="space-y-2 min-w-0">
            <div className="flex items-center justify-between border-b border-[#263146] pb-1.5">
              <span className="text-xs font-display font-bold text-[#f2cf78]">
                Baúl ({P.chest.length})
              </span>
              <span className="text-[10.5px] text-[#f4efe6]/60">
                Pulsa para retirar a tu bolsa
              </span>
            </div>
            {P.chest.length === 0 ? (
              <div className="py-8 rounded-md border border-dashed border-[#2c384e] text-center text-xs text-[#f4efe6]/45">
                El baúl está vacío.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-1.5 max-h-[46vh] overflow-y-auto rpg-scroll pr-1">
                {P.chest.map((it, idx) => (
                  <button
                    key={idx}
                    type="button"
                    disabled={P.inv.length >= 40}
                    onClick={() => engine.withdrawFromChest(idx)}
                    className="flex items-center gap-2.5 p-2 rounded-md border bg-[#0e141f] hover:bg-[#1a2335] text-left cursor-pointer disabled:opacity-45"
                    style={{ borderColor: RC[it.r] + '88' }}
                  >
                    <ItemIcon item={it} size={32} />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold truncate" style={{ color: RC[it.r] }}>
                        {it.name}
                        {it.up ? ` +${it.up}` : ''}
                      </div>
                      <div className="text-[10px] font-mono-num text-[#f4efe6]/60 flex items-center justify-between gap-2">
                        <span>{TN[it.t]} · Nv.{it.lv}</span>
                        <span className="text-[#9ad1ff]">GS {itemGearScore(it)}</span>
                      </div>
                    </div>
                    <span className="text-[10px] font-semibold text-[#69db7c] shrink-0">← Retirar</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Player Inventory inside Chest Modal */}
          <div className="space-y-2 min-w-0">
            <div className="flex items-center justify-between border-b border-[#263146] pb-1.5">
              <span className="text-xs font-display font-bold text-[#74c0fc]">
                Tu bolsa ({P.inv.length}/40)
              </span>
              <span className="text-[10.5px] text-[#f4efe6]/60">
                Pulsa para guardar en el baúl
              </span>
            </div>
            {P.inv.length === 0 ? (
              <div className="py-8 rounded-md border border-dashed border-[#2c384e] text-center text-xs text-[#f4efe6]/45">
                Tu bolsa está vacía.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-1.5 max-h-[46vh] overflow-y-auto rpg-scroll pr-1">
                {P.inv.map((it, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => engine.storeInChest(it)}
                    className="flex items-center gap-2.5 p-2 rounded-md border bg-[#0e141f] hover:bg-[#1a2335] text-left cursor-pointer"
                    style={{ borderColor: RC[it.r] + '88' }}
                  >
                    <ItemIcon item={it} size={32} />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold truncate" style={{ color: RC[it.r] }}>
                        {it.name}
                        {it.up ? ` +${it.up}` : ''}
                      </div>
                      <div className="text-[10px] font-mono-num text-[#f4efe6]/60 flex items-center justify-between gap-2">
                        <span>{TN[it.t]} · Nv.{it.lv}</span>
                        <span className="text-[#9ad1ff]">GS {itemGearScore(it)}</span>
                      </div>
                    </div>
                    <span className="text-[10px] font-semibold text-[#f2cf78] shrink-0">Guardar →</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      );
      break;
    }

    case 'anvil': {
      const list: { item: Item; eq: boolean }[] = [
        ...Object.values(P.eq)
          .filter((x): x is Item => Boolean(x))
          .map((item) => ({ item, eq: true })),
        ...P.inv.map((item) => ({ item, eq: false })),
      ];
      title = 'Yunque de Forja';
      maxWidth = 'max-w-2xl';
      body = (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-num border-b border-[#263146] pb-2">
            <span className="text-[#ffd43b]">Oro: {P.gold}</span>
            <span className="text-[#c77dff]">Piedras: {P.stone}</span>
            <span className="text-[#f4efe6]/60">A partir de +6 puede bajar un nivel al fallar</span>
          </div>
          {engine.anvilMsg && (
            <div
              className={`px-3 py-2 rounded-md text-xs font-semibold border ${
                engine.anvilMsg.startsWith('¡Éxito')
                  ? 'border-[#69db7c]/50 bg-[#12261b] text-[#69db7c]'
                  : 'border-[#ff6b6b]/50 bg-[#2a1518] text-[#ff8787]'
              }`}
            >
              {engine.anvilMsg}
            </div>
          )}
          <div className="space-y-1.5">
            {list.map(({ item: it, eq }, idx) => {
              const u = it.up;
              const maxed = u >= 10;
              const cost = Math.round(50 * (u + 1) ** 2 * (1 + it.lv / 20));
              const stones = 1 + ((u / 3) | 0);
              const rate = maxed ? 0 : Math.round(ANVIL_RATES[u] * 100);
              const canUp = !maxed && P.gold >= cost && P.stone >= stones;
              const mainKey: StatKey = it.t === 'w' ? (it.s.matk ? 'matk' : 'atk') : 'def';
              const curVal = st(it, mainKey);
              const nextVal = maxed ? curVal : st({ ...it, up: u + 1 }, mainKey);

              return (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-3 px-3 py-2 rounded-md border bg-[#0e141f]"
                  style={{ borderColor: RC[it.r] + '66' }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ItemIcon item={it} size={30} />
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate" style={{ color: RC[it.r] }}>
                        {it.name} {u > 0 ? `+${u}` : ''}
                        {eq ? <span className="ml-1.5 text-[9.5px] text-[#74c0fc]">(Equipado)</span> : null}
                      </div>
                      <div className="text-[10.5px] font-mono-num text-[#f4efe6]/65">
                        {SN[mainKey]}: {curVal}
                        {!maxed ? ` → ${nextVal} · Éxito ${rate}% · ${cost} oro · ${stones} piedra(s)` : ' · Nivel máximo'}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!canUp}
                    onClick={() => engine.upgradeItem(it)}
                    className={`px-3 py-1.5 rounded text-xs font-bold shrink-0 ${
                      maxed
                        ? 'bg-[#1a2232] text-[#f2cf78]/60 cursor-default'
                        : canUp
                          ? 'text-[#14110b] cursor-pointer'
                          : 'bg-[#1a2232] text-[#f4efe6]/30 cursor-not-allowed'
                    }`}
                    style={
                      !maxed && canUp
                        ? { background: 'linear-gradient(180deg, #f2cf78 0%, #c99d3b 100%)' }
                        : undefined
                    }
                  >
                    {maxed ? '+10' : 'Mejorar'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      );
      break;
    }

    case 'catalog': {
      title = 'Catálogo de Equipo (1.000 objetos)';
      maxWidth = 'max-w-3xl';
      body = (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {CATS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCatFilter(c)}
                className={`px-2.5 py-1 rounded text-[11px] border cursor-pointer whitespace-nowrap ${
                  catFilter === c
                    ? 'border-[#f2cf78] bg-[#2a3346] text-[#f2cf78]'
                    : 'border-[#2c384e] bg-[#101621] text-[#f4efe6]/70'
                }`}
              >
                {TN[c] || c}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setRarFilter(-1)}
              className={`px-2.5 py-1 rounded text-[11px] border cursor-pointer ${
                rarFilter === -1 ? 'border-[#f2cf78] bg-[#2a3346] text-[#f2cf78]' : 'border-[#2c384e] text-[#f4efe6]/70'
              }`}
            >
              Todas
            </button>
            {RN.map((r, i) => (
              <button
                key={r}
                type="button"
                onClick={() => setRarFilter(i)}
                className="px-2.5 py-1 rounded text-[11px] border cursor-pointer"
                style={{
                  borderColor: rarFilter === i ? RC[i] : '#2c384e',
                  color: RC[i],
                  backgroundColor: rarFilter === i ? RC[i] + '18' : '#101621',
                }}
              >
                {r}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-[52vh] overflow-y-auto rpg-scroll pr-1">
            {catalogItems.map((c) => (
              <div
                key={c.id}
                className="flex items-center gap-2.5 p-2 rounded border bg-[#0e141f]"
                style={{ borderColor: c.colorBorde + '66' }}
              >
                <ItemIcon
                  item={{
                    t: (CATS.slice(0, 5).includes(c.categoria) ? 'w' : c.categoria) as EquipSlot,
                    wt: CATS.slice(0, 5).includes(c.categoria) ? c.categoria : undefined,
                    lv: c.nivelRequerido,
                    r: c.rareza,
                    name: c.nombre,
                  }}
                  size={30}
                />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold truncate" style={{ color: c.colorBorde }}>
                    #{c.id} {c.nombre}
                  </div>
                  <div className="text-[10px] font-mono-num text-[#f4efe6]/60 truncate">
                    Nv.{c.nivelRequerido} ·{' '}
                    {Object.entries(c.stats)
                      .map(([k, v]) => `${k} +${v}`)
                      .join(' · ')}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      );
      break;
    }

    case 'save': {
      const code = engine.exportCode();
      title = 'Guardar partida';
      maxWidth = 'max-w-lg';
      const lastSaveLabel = engine.lastSavedAt
        ? new Date(engine.lastSavedAt).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
        : '—';
      body = (
        <div className="space-y-4">
          <div className="rounded-md border border-[#2c384e] bg-[#0e141f] p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div>
              <div className={snap.autoSave ? 'text-[#69db7c] font-semibold' : 'text-[#ffd43b] font-semibold'}>
                Guardado automático en tiempo real: {snap.autoSave ? 'Activo' : 'Manual'}
              </div>
              <div className="text-[10.5px] text-[#f4efe6]/60 font-mono-num mt-0.5">
                Último guardado: {lastSaveLabel}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => engine.setConfig({ autoSave: !snap.autoSave })}
                className={`px-2.5 py-1.5 rounded border text-xs font-semibold cursor-pointer ${
                  snap.autoSave
                    ? 'border-[#69db7c]/60 bg-[#12261b] text-[#69db7c]'
                    : 'border-[#2c384e] bg-[#1a2232] text-[#f4efe6]/80'
                }`}
              >
                {snap.autoSave ? 'Auto: ON' : 'Auto: OFF'}
              </button>
              <button
                type="button"
                onClick={() => engine.saveNow()}
                className="px-3 py-1.5 rounded font-semibold text-xs text-[#14110b] cursor-pointer"
                style={{ background: 'linear-gradient(180deg, #f2cf78 0%, #c99d3b 100%)' }}
              >
                Guardar ahora
              </button>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] uppercase tracking-wider text-[#d4ab4e] font-semibold">
                Código de respaldo
              </span>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(code);
                    setCopied(true);
                    window.setTimeout(() => setCopied(false), 1800);
                  } catch {
                    // fallback select
                  }
                }}
                className="flex items-center gap-1 text-xs text-[#f2cf78] hover:underline cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copiado' : 'Copiar'}
              </button>
            </div>
            <textarea
              readOnly
              rows={3}
              value={code}
              onClick={(e) => e.currentTarget.select()}
              className="w-full rounded-md border border-[#2c384e] bg-[#0a0f17] p-2 text-[11px] font-mono text-[#f4efe6]/85"
            />
          </div>

          <div className="border-t border-[#263146] pt-3 space-y-2">
            <div className="text-[11px] uppercase tracking-wider text-[#d4ab4e] font-semibold">
              Cargar desde código
            </div>
            <textarea
              rows={2}
              value={importCode}
              onChange={(e) => setImportCode(e.target.value)}
              placeholder="Pega aquí un código exportado..."
              className="w-full rounded-md border border-[#2c384e] bg-[#0a0f17] p-2 text-[11px] font-mono text-[#f4efe6]"
            />
            {importErr && <div className="text-xs text-[#ff6b6b]">{importErr}</div>}
            <button
              type="button"
              onClick={() => {
                setImportErr('');
                const res = engine.importCode(importCode);
                if (!res.ok) setImportErr(res.error || 'Código inválido.');
                else {
                  setImportCode('');
                  close();
                }
              }}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded border border-[#d4ab4e]/45 bg-[#1b2434] text-xs font-semibold text-[#f2cf78] hover:bg-[#243046] cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" /> Restaurar código
            </button>
          </div>
        </div>
      );
      break;
    }

    case 'settings': {
      const cfg = engine.cfg;
      title = 'Ajustes';
      maxWidth = 'max-w-lg';
      body = (
        <div className="space-y-4 text-xs">
          <SettingRow label="Límite de FPS">
            {[30, 45, 60].map((v) => (
              <OptBtn key={v} active={cfg.fps === v} onClick={() => engine.setConfig({ fps: v })}>
                {v}
              </OptBtn>
            ))}
          </SettingRow>

          <SettingRow label="Resolución interna">
            {[0.5, 0.65, 0.75, 1].map((v) => (
              <OptBtn key={v} active={cfg.res === v} onClick={() => engine.setConfig({ res: v })}>
                {Math.round(v * 100)}%
              </OptBtn>
            ))}
          </SettingRow>

          <SettingRow label="Calidad visual">
            <OptBtn active={cfg.q === 0} onClick={() => engine.setConfig({ q: 0 })}>
              Baja
            </OptBtn>
            <OptBtn active={cfg.q === 1} onClick={() => engine.setConfig({ q: 1 })}>
              Alta
            </OptBtn>
          </SettingRow>

          <SettingRow label="Sombras">
            <OptBtn active={cfg.shadows !== false} onClick={() => engine.setConfig({ shadows: true })}>
              Activadas
            </OptBtn>
            <OptBtn active={cfg.shadows === false} onClick={() => engine.setConfig({ shadows: false })}>
              Desactivadas
            </OptBtn>
          </SettingRow>

          <SettingRow label="Controles en pantalla">
            <OptBtn active={cfg.touch === 'auto'} onClick={() => engine.setConfig({ touch: 'auto' })}>
              Auto
            </OptBtn>
            <OptBtn active={cfg.touch === 'on'} onClick={() => engine.setConfig({ touch: 'on' })}>
              Táctil
            </OptBtn>
            <OptBtn active={cfg.touch === 'off'} onClick={() => engine.setConfig({ touch: 'off' })}>
              Teclado
            </OptBtn>
          </SettingRow>

          <SettingRow label="Posición joystick">
            <OptBtn active={cfg.handed === 'left'} onClick={() => engine.setConfig({ handed: 'left' })}>
              Izquierda
            </OptBtn>
            <OptBtn active={cfg.handed === 'right'} onClick={() => engine.setConfig({ handed: 'right' })}>
              Derecha
            </OptBtn>
          </SettingRow>

          <SettingRow label="Guardado automático">
            <OptBtn active={cfg.autoSave !== false} onClick={() => engine.setConfig({ autoSave: true })}>
              Tiempo real
            </OptBtn>
            <OptBtn active={cfg.autoSave === false} onClick={() => engine.setConfig({ autoSave: false })}>
              Manual
            </OptBtn>
          </SettingRow>

          <div className="pt-2 border-t border-[#263146] space-y-3">
            <div className="text-[11px] uppercase tracking-[0.14em] text-[#d4ab4e] font-semibold">
              Interfaz (HUD)
            </div>

            <SettingRow label="Estilo de interfaz">
              <OptBtn active={(cfg.hudStyle || 'nations') === 'nations'} onClick={() => engine.setConfig({ hudStyle: 'nations' })}>
                Nations War
              </OptBtn>
              <OptBtn active={cfg.hudStyle === 'compact'} onClick={() => engine.setConfig({ hudStyle: 'compact' })}>
                Compacto
              </OptBtn>
            </SettingRow>

            <SettingRow label="Escala del HUD">
              {[0.85, 1, 1.15].map((v) => (
                <OptBtn key={v} active={(cfg.hudScale || 1) === v} onClick={() => engine.setConfig({ hudScale: v })}>
                  {Math.round(v * 100)}%
                </OptBtn>
              ))}
            </SettingRow>

            <SettingRow label="Opacidad de paneles">
              {[0.75, 0.9, 1].map((v) => (
                <OptBtn key={v} active={(cfg.hudOpacity ?? 0.9) === v} onClick={() => engine.setConfig({ hudOpacity: v })}>
                  {Math.round(v * 100)}%
                </OptBtn>
              ))}
            </SettingRow>

            <SettingRow label="Minimapa">
              <OptBtn active={cfg.showMini !== false} onClick={() => engine.setConfig({ showMini: true })}>
                Mostrar
              </OptBtn>
              <OptBtn active={cfg.showMini === false} onClick={() => engine.setConfig({ showMini: false })}>
                Ocultar
              </OptBtn>
            </SettingRow>

            <SettingRow label="Misión en pantalla">
              <OptBtn active={cfg.showQuestHud !== false} onClick={() => engine.setConfig({ showQuestHud: true })}>
                Mostrar
              </OptBtn>
              <OptBtn active={cfg.showQuestHud === false} onClick={() => engine.setConfig({ showQuestHud: false })}>
                Ocultar
              </OptBtn>
            </SettingRow>

            <SettingRow label="Botón Auto-Caza">
              <OptBtn active={cfg.showAutoBtn !== false} onClick={() => engine.setConfig({ showAutoBtn: true })}>
                Mostrar
              </OptBtn>
              <OptBtn active={cfg.showAutoBtn === false} onClick={() => engine.setConfig({ showAutoBtn: false })}>
                Ocultar
              </OptBtn>
            </SettingRow>

            <SettingRow label="Etiquetas del menú">
              <OptBtn active={cfg.hudShowLabels !== false} onClick={() => engine.setConfig({ hudShowLabels: true })}>
                Mostrar
              </OptBtn>
              <OptBtn active={cfg.hudShowLabels === false} onClick={() => engine.setConfig({ hudShowLabels: false })}>
                Solo iconos
              </OptBtn>
            </SettingRow>
          </div>

          <div className="flex flex-wrap gap-2 pt-2 border-t border-[#263146]">
            <button
              type="button"
              onClick={() => engine.toggleMute()}
              className="flex items-center gap-1.5 px-3 py-2 rounded border border-[#2c384e] bg-[#1a2232] text-[#f4efe6] hover:border-[#d4ab4e]/60 cursor-pointer"
            >
              {snap.muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              {snap.muted ? 'Activar sonido' : 'Silenciar'}
            </button>
            <button
              type="button"
              onClick={() => {
                try {
                  if (document.fullscreenElement) {
                    document.exitFullscreen().catch(() => setFsMsg('No disponible en esta ventana.'));
                  } else {
                    document.documentElement.requestFullscreen().catch(() => setFsMsg('Pantalla completa no disponible en esta ventana.'));
                  }
                } catch {
                  setFsMsg('Pantalla completa no disponible.');
                }
              }}
              className="flex items-center gap-1.5 px-3 py-2 rounded border border-[#2c384e] bg-[#1a2232] text-[#f4efe6] hover:border-[#d4ab4e]/60 cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" /> Pantalla completa
            </button>
            <button
              type="button"
              onClick={() => setModal({ type: 'catalog' })}
              className="flex items-center gap-1.5 px-3 py-2 rounded border border-[#d4ab4e]/45 bg-[#1b2434] text-[#f2cf78] hover:bg-[#243046] cursor-pointer"
            >
              <Shield className="w-3.5 h-3.5" /> Catálogo de equipo
            </button>
            <button
              type="button"
              onClick={() => {
                close();
                engine.returnToLobby();
              }}
              className="flex items-center gap-1.5 px-3 py-2 rounded border border-[#ff6b6b]/40 bg-[#261417] text-[#ff8787] hover:bg-[#331a1f] cursor-pointer"
            >
              Ir al lobby
            </button>
          </div>
          {fsMsg && <div className="text-[11px] text-[#f2cf78]">{fsMsg}</div>}
        </div>
      );
      break;
    }

    case 'pause': {
      title = 'Pausa';
      maxWidth = 'max-w-xs';
      body = (
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={close}
            className="w-full py-2.5 rounded-md font-display font-bold text-sm text-[#14110b] cursor-pointer"
            style={{ background: 'linear-gradient(180deg, #f2cf78 0%, #c99d3b 100%)' }}
          >
            Continuar
          </button>
          <button
            type="button"
            onClick={() => setModal({ type: 'save' })}
            className="w-full py-2 rounded-md border border-[#2c384e] bg-[#1a2232] text-xs font-semibold text-[#f4efe6] hover:border-[#d4ab4e]/60 cursor-pointer"
          >
            Guardar partida
          </button>
          <button
            type="button"
            onClick={() => setModal({ type: 'settings' })}
            className="w-full py-2 rounded-md border border-[#2c384e] bg-[#1a2232] text-xs font-semibold text-[#f4efe6] hover:border-[#d4ab4e]/60 cursor-pointer"
          >
            Ajustes
          </button>
          <button
            type="button"
            onClick={() => {
              close();
              engine.returnToLobby();
            }}
            className="w-full py-2 rounded-md border border-[#ff6b6b]/40 bg-[#261417] text-xs font-semibold text-[#ff8787] hover:bg-[#331a1f] cursor-pointer"
          >
            Ir al lobby
          </button>
        </div>
      );
      break;
    }
  }

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/68 animate-fade-in"
      style={{
        paddingTop: 'max(0.75rem, env(safe-area-inset-top))',
        paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
        paddingLeft: 'max(0.75rem, env(safe-area-inset-left))',
        paddingRight: 'max(0.75rem, env(safe-area-inset-right))',
      }}
      onClick={close}
    >
      <div
        className={`w-full ${maxWidth} max-h-[90dvh] flex flex-col rounded-lg border border-[#d4ab4e]/55 bg-[#151c29] shadow-[0_24px_70px_rgba(0,0,0,0.75)] animate-panel-in overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[#d4ab4e]/25 bg-[#101621]">
          <h2 className="font-display text-sm sm:text-base font-bold tracking-[0.06em] text-[#f2cf78] truncate flex items-center gap-2">
            {modal.type === 'anvil' && <Swords className="w-4 h-4 shrink-0" />}
            <span>{title}</span>
          </h2>
          <button
            type="button"
            onClick={close}
            className="p-1.5 rounded text-[#f4efe6]/65 hover:text-[#f2cf78] hover:bg-[#202a3c] transition-colors cursor-pointer shrink-0"
            aria-label="Cerrar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto rpg-scroll p-4">{body}</div>
      </div>
    </div>
  );
};

const SettingRow: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className="flex flex-wrap items-center justify-between gap-2">
    <span className="text-[#f4efe6]/85 font-medium">{label}</span>
    <div className="flex items-center gap-1.5">{children}</div>
  </div>
);

const OptBtn: React.FC<{ active: boolean; onClick: () => void; children: React.ReactNode }> = ({
  active,
  onClick,
  children,
}) => (
  <button
    type="button"
    onClick={onClick}
    className={`px-3 py-1.5 rounded border font-mono-num text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
      active
        ? 'border-[#f2cf78] bg-[#2a3346] text-[#f2cf78]'
        : 'border-[#2c384e] bg-[#101621] text-[#f4efe6]/70 hover:border-[#d4ab4e]/50'
    }`}
  >
    {children}
  </button>
);
