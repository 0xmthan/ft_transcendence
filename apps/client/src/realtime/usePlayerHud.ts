import { useEffect, useState } from 'react';
import { socket } from './socket.ts';
import type {
  BossProgressState,
  DuelState,
  FireState,
  GameSnapshot,
  HotbarSlot,
  PlayerInteractionState,
  PlayerInventory,
  PlayerState,
  PlayerTorch,
  RoomMode,
  RoundState,
} from '@ft/shared';

export type BossHudState = BossProgressState;

export interface PlayerHudState {
  userId: number;
  mode: RoomMode;
  body_temp: number;
  health: number;
  exhausted: boolean;
  sprinting: boolean;
  sprintRemainingMs: number;
  sprintCooldownMs: number;
  inventory: PlayerInventory;
  torch: PlayerTorch | null;
  lanternOn: boolean;
  selectedSlot: HotbarSlot;
  interactionTarget: PlayerInteractionState | null;
  fire: FireState;
  fireUnderAttack: boolean;
  boss: BossHudState | null;
  // null in a duel
  round: RoundState | null;
  // null in co-op
  duel: DuelState | null;
  pauseRemainingSeconds: number | null;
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
      let pauseRemainingSeconds: number | null = null;
      if (snapshot.duel !== null && snapshot.duel.pausedUntil !== null) {
        pauseRemainingSeconds = Math.max(0, Math.ceil((snapshot.duel.pausedUntil - snapshot.serverTime) / 1000));
      }
      let boss: BossHudState | null = null;
      if (snapshot.bossProgress !== undefined && snapshot.bossProgress !== null) {
        boss = snapshot.bossProgress;
      }
      setHud({
        userId,
        mode: snapshot.mode,
        body_temp: player.body_temp,
        health: player.health,
        exhausted: player.exhausted,
        sprinting: player.sprinting,
        sprintRemainingMs: player.sprintRemainingMs,
        sprintCooldownMs: player.sprintCooldownMs,
        inventory: player.inventory,
        torch: player.torch,
        lanternOn: player.lanternOn,
        selectedSlot: player.selectedSlot,
        interactionTarget: player.interactionTarget,
        fire: snapshot.fire,
        fireUnderAttack: snapshot.enemies.some((enemy) => enemy.attackingFire === true),
        boss,
        round: snapshot.round,
        duel: snapshot.duel,
        pauseRemainingSeconds,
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
