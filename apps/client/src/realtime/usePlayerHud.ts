import { useEffect, useState } from 'react';
import { socket } from './socket.ts';
import type { GameSnapshot } from '@ft/shared';

export function usePlayerHud(userId: number | null): number | null {
  const [body_temp, setBodyTemp] = useState<number | null>(null);

  useEffect(() => {
    if (userId === null) return;

    const function_pull_player_state = (pp_station: GameSnapshot) => {
      //playstation ;P
      const player = pp_station.players.find((p) => p.userId === userId);
      setBodyTemp(player ? (player?.body_temp ?? null) : null);
    };

    socket.on('state', function_pull_player_state);
    return () => {
      socket.off('state', function_pull_player_state);
    };
  }, [userId]);

  return userId === null ? null : body_temp;
}
