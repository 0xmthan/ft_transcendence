import type { RoomMode, RoomState } from '@ft/shared';

export const MODE_LABELS: Record<RoomMode, string> = { coop: 'Co-op', duel: '1v1' };

// null when the player can start.. the server checks the same rules
export function startProblem(room: RoomState, userId: number | null): string | null {
  if (room.hostUserId !== userId) {
    const host = room.players.find((player) => player.userId === room.hostUserId);
    if (host === undefined) return 'Waiting for the host…';
    return host.connected ? `Waiting for ${host.username} to start…` : `Waiting for ${host.username} to come back…`;
  }
  const connected = room.players.filter((player) => player.connected).length;
  if (connected < room.minPlayers) return `At least ${room.minPlayers} players are needed to start`;
  return null;
}
