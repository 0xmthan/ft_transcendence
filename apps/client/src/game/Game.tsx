import { useEffect, useRef } from 'react';
import type { PlayerState } from '@ft/shared';
import Phaser from 'phaser';
import type { DebugWorld } from './debug/DebugWorld.ts';
import type { CharacterConfig } from '../character/config.ts';
import {
  CAMPERS,
  CHARACTER,
  CUSTOMISING,
  DEBUG_WORLD,
  MainScene,
  MUTED,
  PLAYING,
  SELF_ID,
  type Customising,
} from './scenes/MainScene.ts';

interface GameProps {
  playing: boolean;
  selfId: number | null;
  // the other players while we are in the lobby
  campers: PlayerState[] | null;
  debugWorld: DebugWorld | null;
  character: CharacterConfig;
  customising: Customising | null;
  muted: boolean;
}

const LOADED_AT = Date.now();

export default function Game(props: GameProps) {
  return <GameCanvas key={LOADED_AT} {...props} />;
}

function GameCanvas({ playing, selfId, campers, debugWorld, character, customising, muted }: GameProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);

  useEffect(() => {
    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: containerRef.current!,
      backgroundColor: '#0d1117',
      scale: { mode: Phaser.Scale.RESIZE },
      scene: [MainScene],
    });
    gameRef.current = game;

    return () => {
      game.destroy(true);
      gameRef.current = null;
    };
  }, []);

  useEffect(() => {
    gameRef.current?.registry.set(CHARACTER, character);
  }, [character]);

  useEffect(() => {
    gameRef.current?.registry.set(CUSTOMISING, customising);
  }, [customising]);

  useEffect(() => {
    gameRef.current?.registry.set(PLAYING, playing);
  }, [playing]);

  useEffect(() => {
    gameRef.current?.registry.set(SELF_ID, selfId);
  }, [selfId]);

  useEffect(() => {
    gameRef.current?.registry.set(CAMPERS, campers);
  }, [campers]);

  useEffect(() => {
    gameRef.current?.registry.set(DEBUG_WORLD, debugWorld);
  }, [debugWorld]);

  useEffect(() => {
    gameRef.current?.registry.set(MUTED, muted);
  }, [muted]);

  return <div ref={containerRef} style={{ position: 'fixed', inset: 0, overflow: 'hidden' }} />;
}
