import { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import { MainScene } from './scenes/MainScene.ts';

export default function Game() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: containerRef.current!,
      backgroundColor: '#0d1117',
      scale: { mode: Phaser.Scale.RESIZE },
      scene: [MainScene],
    });

    return () => game.destroy(true);
  }, []);

  return <div ref={containerRef} style={{ position: 'fixed', inset: 0, overflow: 'hidden' }} />;
}
