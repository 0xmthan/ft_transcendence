import { useEffect, useState } from 'react';
import type { GameSnapshot, PlayerInventory, PlayerTorch } from '@ft/shared';
import { socket } from './socket.ts';

export interface PlayerHudState {
  body_temp: number;
  exhausted: boolean;
  inventory: PlayerInventory;
  torch: PlayerTorch;
  outsideFire: boolean;
}

//subscribes to the 30hz state event and pulls only our own player's HUD fields (temperature and inventory)
//keeps React state isolated to the local user so the HUD updates live when server updates temp or picks up a piece
//cleans up the socket listener on unmount or userId change so no stale callbacks leak
export function usePlayerHud(userId: number | null): PlayerHudState | null {
  const [hud, setHud] = useState<PlayerHudState | null>(null);

  useEffect(() => {
    if (userId === null) {
      return;
    }

    const pullPlayerState = (snapshot: GameSnapshot) => {
      const player = snapshot.players.find((entry) => entry.userId === userId);
      if (player === undefined) {
        setHud(null);
        return;
      }
      setHud({
        body_temp: player.body_temp,
        exhausted: player.exhausted,
        inventory: player.inventory,
        torch: player.torch,
        outsideFire: player.outside_fire,
      });
    };

    socket.on('state', pullPlayerState);
    return () => {
      socket.off('state', pullPlayerState);
    };
  }, [userId]);

  if (userId === null) {
    return null;
  }
  return hud;
}
