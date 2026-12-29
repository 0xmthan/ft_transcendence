import { useEffect, useState } from 'react';
import { socket } from './socket.ts';
import type {
  FireState,
  GameSnapshot,
  HotbarSlot,
  PlayerInteractionState,
  PlayerInventory,
  PlayerState,
  PlayerTorch,
  RoundState,
} from '@ft/shared';

export interface PlayerHudState {
  userId: number;
  body_temp: number;
  health: number;
  exhausted: boolean;
  inventory: PlayerInventory;
  torch: PlayerTorch | null;
  lanternOn: boolean;
  selectedSlot: HotbarSlot;
  interactionTarget: PlayerInteractionState | null;
  fire: FireState;
  // null in a duel
  round: RoundState | null;
  // everyone in the room, us included
  players: PlayerState[];
}

// React hook that subscribes to the shared socket's 30Hz 'state' snapshots and returns only the local player's
// HUD data plus room fire, round and player states and interaction target/progress. Components use it for read-only UI; input is sent
// through the game/input path, never here.
// Returns null when userId is null or the player is missing from the latest snapshot (e.g. before first state arrives).
// Re-subscribes when userId changes and removes the socket listener on unmount to avoid stale updates.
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
        userId,
        body_temp: player.body_temp,
        health: player.health,
        exhausted: player.exhausted,
        inventory: player.inventory,
        torch: player.torch,
        lanternOn: player.lanternOn,
        selectedSlot: player.selectedSlot,
        interactionTarget: player.interactionTarget,
        fire: snapshot.fire,
        round: snapshot.round,
        players: snapshot.players,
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
