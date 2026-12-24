import React from 'react';
import type { Item } from '../game/types';
import { look4, RC } from '../game/data';
import { getUpgradeGlowMeta, getWeaponArtDef, resolveWeaponRoleColor } from '../game/weaponArt';

interface ItemIconProps {
  item: Pick<Item, 't' | 'wt' | 'lv' | 'r' | 'name'> & { up?: number };
  size?: number;
  className?: string;
}

const RARITY_BG: [string, string][] = [
  ['#2b313d', '#141820'], // Común (Gris)
  ['#1d3d66', '#0d1b2e'], // Mágico (Azul)
  ['#594414', '#241b08'], // Raro (Oro)
  ['#613112', '#261206'], // Legendario (Naranja)
  ['#5e161c', '#24080b'], // Mítico (Carmesí)
];

export const ItemIcon: React.FC<ItemIconProps> = ({ item, size = 36, className = '' }) => {
  const rarity = Math.max(0, Math.min(4, item.r || 0));
  const up = item.up || 0;
  const rarityColor = RC[rarity] || RC[0];
  const [bgTop, bgBot] = RARITY_BG[rarity];
  const glow = getUpgradeGlowMeta(up, rarity);

  const renderInner = () => {
    // Render ALL 18 weapons using the shared AnimA ARPG vector layer art tinted by rarity
    if (item.t === 'w') {
      const def = getWeaponArtDef(item.wt || 'Espada');
      const [gx, gy] = def.glowPos;
      return (
        <svg width="90%" height="90%" viewBox="0 0 24 24" aria-hidden="true" className="relative z-10">
          {glow.glows && (
            <circle
              cx={gx}
              cy={gy}
              r={up >= 9 ? 7.2 : 5.8}
              fill={glow.color}
              opacity={up >= 9 ? 0.36 : 0.24}
            />
          )}
          {/* Crisp offset shadow silhouette for instant ARPG contrast */}
          <g transform="translate(0.6 0.8)" opacity="0.45">
            {def.layers.map((lyr, i) =>
              lyr.strokeOnly ? (
                <path
                  key={`sh-${i}`}
                  d={lyr.d}
                  fill="none"
                  stroke="#000"
                  strokeWidth={(lyr.strokeWidth || 1.2) + 1.1}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ) : (
                <path key={`sh-${i}`} d={lyr.d} fill="#000" />
              )
            )}
          </g>
          {/* Main weapon layers colored by rarity */}
          {def.layers.map((lyr, i) => {
            const col = resolveWeaponRoleColor(lyr.role, rarity);
            if (lyr.strokeOnly) {
              return (
                <g key={i} opacity={lyr.opacity ?? 1}>
                  <path
                    d={lyr.d}
                    fill="none"
                    stroke="#090b10"
                    strokeWidth={(lyr.strokeWidth || 1.2) + 1.2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d={lyr.d}
                    fill="none"
                    stroke={col}
                    strokeWidth={lyr.strokeWidth || 1.2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </g>
              );
            }
            return (
              <path
                key={i}
                d={lyr.d}
                fill={col}
                stroke="#090b10"
                strokeWidth={1.35}
                strokeLinejoin="round"
                opacity={lyr.opacity ?? 1}
              />
            );
          })}
          {/* Radiant +7..+10 core star glint */}
          {glow.glows && (
            <path
              d={`M${gx} ${gy - 2.6} L${gx + 0.8} ${gy - 0.8} L${gx + 2.6} ${gy} L${gx + 0.8} ${gy + 0.8} L${gx} ${gy + 2.6} L${gx - 0.8} ${gy + 0.8} L${gx - 2.6} ${gy} L${gx - 0.8} ${gy - 0.8} Z`}
              fill="#fff"
              opacity={0.9}
            />
          )}
        </svg>
      );
    }

    // Armor & Accessories: crisp beveled rarity-tinted silhouette
    const v = look4(item);
    return (
      <svg width="86%" height="86%" viewBox="0 0 24 24" aria-hidden="true" className="relative z-10">
        {glow.glows && (
          <circle cx="12" cy="12" r={up >= 9 ? 9.5 : 8} fill={glow.color} opacity={0.28} />
        )}
        <g transform={`translate(12 12) scale(${v.sx} ${v.sy}) translate(-12 -12)`}>
          <path d={v.base} fill="rgba(0,0,0,0.5)" transform="translate(0.6 0.9)" />
          <path
            d={v.base}
            fill={rarityColor}
            fillRule="evenodd"
            stroke="#0a0d12"
            strokeWidth={1.8}
            strokeLinejoin="round"
          />
          <path d={v.o} fill={v.col} opacity={0.94} />
          <path d={v.o2} fill="#fff" opacity={glow.glows ? 0.82 : rarity >= 2 ? 0.55 : 0.25} />
        </g>
      </svg>
    );
  };

  return (
    <span
      className={`relative inline-flex items-center justify-center shrink-0 rounded-[5px] overflow-hidden ${
        glow.glows ? 'border-2' : 'border'
      } ${className}`}
      style={{
        width: size,
        height: size,
        background: glow.glows
          ? `radial-gradient(circle at 50% 45%, ${glow.color}42 0%, ${bgTop} 52%, ${bgBot} 100%)`
          : `linear-gradient(155deg, ${bgTop} 0%, ${bgBot} 100%)`,
        borderColor: glow.glows ? glow.color : `${rarityColor}${rarity >= 2 ? 'dd' : '88'}`,
        boxShadow: glow.glows
          ? `0 0 ${up >= 9 ? 12 : 8}px ${glow.color}99, inset 0 0 8px ${glow.color}55`
          : rarity >= 3
            ? `inset 0 1px 0 rgba(255,255,255,0.28), inset 0 0 8px ${rarityColor}44`
            : 'inset 0 1px 0 rgba(255,255,255,0.18)',
      }}
    >
      {/* Diagonal glass sheen */}
      <span
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(135deg, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0) 42%)',
        }}
      />
      {/* Corner rarity diamond */}
      {rarity >= 2 && (
        <span
          className="pointer-events-none absolute top-[2px] left-[2px] w-[4px] h-[4px] rotate-45"
          style={{ backgroundColor: glow.glows || rarity === 4 ? '#fff3bf' : rarityColor }}
        />
      )}
      {renderInner()}
    </span>
  );
};
