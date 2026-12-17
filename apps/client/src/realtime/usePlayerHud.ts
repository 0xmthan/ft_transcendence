import { useEffect, useState } from 'react';
import { socket } from './socket.ts';
import type { GameSnapshot } from '@ft/shared';

export interface PlayerHudState {
  body_temp: number;
  exhausted: boolean;
}

export function usePlayerHud(userId: number | null): PlayerHudState | null {
  const [hud, setHud] = useState<PlayerHudState | null>(null);

  useEffect(() => {
    if (userId === null) return;

    const function_pull_player_state = (snapshot: GameSnapshot) => {
      const player = snapshot.players.find((p) => p.userId === userId);
      setHud(player ? { body_temp: player.body_temp, exhausted: player.exhausted } : null);
    };

    socket.on('state', function_pull_player_state);
    return () => {
      socket.off('state', function_pull_player_state);
    };
  }, [userId]);

  return userId === null ? null : hud;
}
