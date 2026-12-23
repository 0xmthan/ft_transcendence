import { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import type { DebugWorld } from './debug/DebugWorld.ts';
import { DEBUG_WORLD, MainScene, PLAYING, SELF_ID } from './scenes/MainScene.ts';

interface GameProps {
  playing: boolean;
  selfId: number | null;
  debugWorld: DebugWorld | null;
}

const LOADED_AT = Date.now();

export default function Game(props: GameProps) {
  return <GameCanvas key={LOADED_AT} {...props} />;
}

function GameCanvas({ playing, selfId, debugWorld }: GameProps) {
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
    gameRef.current?.registry.set(PLAYING, playing);
  }, [playing]);

  useEffect(() => {
    gameRef.current?.registry.set(SELF_ID, selfId);
  }, [selfId]);

  useEffect(() => {
    gameRef.current?.registry.set(DEBUG_WORLD, debugWorld);
  }, [debugWorld]);

  return <div ref={containerRef} style={{ position: 'fixed', inset: 0, overflow: 'hidden' }} />;
}
