/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { GameEngine } from './game/engine';
import type { HudSnapshot, ModalView } from './game/types';
import { TitleScreen } from './components/TitleScreen';
import { HudOverlay } from './components/HudOverlay';
import { GameModals } from './components/GameModals';

const INITIAL_SNAP: HudSnapshot = {
  screen: 'lobby',
  map: 0,
  mapName: 'Ciudad',
  fps: 60,
  muted: false,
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
  autoSave: true,
  autoHunt: false,
  name: '',
  race: 'Humano',
  cls: 'Guerrero',
  specReady: false,
  freePoints: 0,
  spPoints: 0,
  tpPoints: 0,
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
  rev: 0,
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [engine, setEngine] = useState<GameEngine | null>(null);
  const [snap, setSnap] = useState<HudSnapshot>(INITIAL_SNAP);
  const [modal, setModal] = useState<ModalView>(null);

  const handleModal = useCallback((view: ModalView) => {
    setModal(view);
  }, []);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const instance = new GameEngine(cv, setSnap, handleModal);
    setEngine(instance);
    return () => {
      instance.dispose();
      setEngine(null);
    };
  }, [handleModal]);

  useEffect(() => {
    engine?.setModalPaused(modal !== null);
  }, [engine, modal]);

  useEffect(() => {
    if (snap.screen === 'lobby' && modal !== null) {
      setModal(null);
    }
  }, [snap.screen, modal]);

  return (
    <div className="fixed inset-0 overflow-hidden bg-[#0e131b] text-[#f4efe6]">
      <canvas ref={canvasRef} className="block w-full h-full pixelated" />

      {engine && snap.screen === 'lobby' && (
        <TitleScreen engine={engine} muted={snap.muted} />
      )}

      {engine && snap.screen === 'playing' && (
        <>
          <HudOverlay engine={engine} snap={snap} openModal={setModal} />
          <GameModals engine={engine} snap={snap} modal={modal} setModal={setModal} />
        </>
      )}
    </div>
  );
}
