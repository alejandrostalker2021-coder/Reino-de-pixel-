import React, { useEffect, useRef } from 'react';
import type { ClassName, Item, Player, RaceName } from '../game/types';
import { RC } from '../game/data';
import { drawWeapon, getOutfit } from '../game/sprites';

interface HeroPreviewProps {
  cls: ClassName;
  race: RaceName;
  eq: Player['eq'];
  tryItem?: Item | null;
  width?: number;
  height?: number;
  className?: string;
  autoRotate?: boolean;
  interactive?: boolean;
}

export const HeroPreview: React.FC<HeroPreviewProps> = ({
  cls,
  race,
  eq,
  tryItem = null,
  width = 148,
  height = 184,
  className = '',
  autoRotate = true,
  interactive = true,
}) => {
  const cvRef = useRef<HTMLCanvasElement | null>(null);
  const angleRef = useRef<number>(0);
  const dragRef = useRef<{ active: boolean; lastX: number }>({ active: false, lastX: 0 });
  const lastAutoRef = useRef<number>(0);

  useEffect(() => {
    const cv = cvRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const draw = (t: number) => {
      raf = requestAnimationFrame(draw);
      if (autoRotate && !dragRef.current.active && t - lastAutoRef.current > 520) {
        angleRef.current = (angleRef.current + 1) % 8;
        lastAutoRef.current = t;
      }
      const dir = ((Math.round(angleRef.current) % 8) + 8) % 8;
      const outfit = getOutfit({ cls, race, eq }, dir, tryItem, 0);
      const topRarity = Math.max(
        0,
        ...Object.values(tryItem ? { ...eq, [tryItem.t]: tryItem } : eq).map((it) => (it ? it.r : 0))
      );

      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.imageSmoothingEnabled = false;

      // Pedestal shadow & subtle rarity ring
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(128, 274, 68, 20, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.44)';
      ctx.fill();
      if (topRarity > 1) {
        ctx.strokeStyle = RC[topRarity] + '99';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      ctx.restore();

      const bob = Math.sin(t / 420) * 4;
      const back = dir > 2 && dir < 6;
      const side = dir > 4 ? -1 : 1;

      const drawHeldWeapon = () => {
        if (!outfit.w) return;
        const dual =
          outfit.w.wt === 'Espadas Dobles' || outfit.w.wt === 'Katar' || outfit.w.wt === 'Guantes';
        ctx.save();
        ctx.translate(128 + side * 56, 182 - bob);
        ctx.scale(side, 1);
        drawWeapon(ctx, outfit.w, 0, 0, 3.6, cls, t);
        ctx.restore();
        if (dual) {
          ctx.save();
          ctx.translate(128 - side * 56, 186 - bob);
          ctx.scale(-side, 1);
          drawWeapon(ctx, outfit.w, 0, 0, 3.45, cls, t);
          ctx.restore();
        }
      };

      if (back) drawHeldWeapon();
      ctx.drawImage(outfit.img, 18, 26 - bob, 220, 272);
      if (!back) drawHeldWeapon();
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [cls, race, eq, tryItem, autoRotate]);

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!interactive) return;
    dragRef.current = { active: true, lastX: e.clientX };
    if (e.pointerType === 'mouse') {
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!interactive || !dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.lastX;
    if (Math.abs(dx) >= 14) {
      angleRef.current -= Math.sign(dx);
      dragRef.current.lastX = e.clientX;
    }
  };

  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!interactive) return;
    dragRef.current.active = false;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }
  };

  return (
    <canvas
      ref={cvRef}
      width={256}
      height={320}
      style={{ width, height }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      className={`pixelated select-none touch-pan-y ${interactive ? 'cursor-grab active:cursor-grabbing' : ''} ${className}`}
      title={interactive ? 'Arrastra para girar' : undefined}
    />
  );
};
