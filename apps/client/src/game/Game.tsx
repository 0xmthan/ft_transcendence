import { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import { MainScene, PLAYING, USERNAME } from './scenes/MainScene.ts';

export default function Game({ playing, username }: { playing: boolean; username: string | null }) {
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
    gameRef.current?.registry.set(USERNAME, username);
  }, [username]);

  return <div ref={containerRef} style={{ position: 'fixed', inset: 0, overflow: 'hidden' }} />;
}
