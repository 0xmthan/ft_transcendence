import { REALTIME, type PlayerState } from '@ft/shared';

const SHOW_MS = 4000;
const COUNTDOWN_SECONDS = REALTIME.reconnectGraceMs / 1000;

export interface RoomNotice {
  id: number;
  userId: number;
  text: string;
  countdown?: number; // seconds left to come back
  showMs: number;
}

let nextId = 0;

function notice(player: PlayerState, text: string): RoomNotice {
  return { id: nextId++, userId: player.userId, text: `${player.username} ${text}`, showMs: SHOW_MS };
}

// what happened to the other players between two server updates
export function roomNotices(before: PlayerState[], after: PlayerState[], selfId: number): RoomNotice[] {
  const notices: RoomNotice[] = [];

  for (const player of after) {
    if (player.userId === selfId) continue;
    const old = before.find((p) => p.userId === player.userId);
    if (old === undefined) {
      notices.push(notice(player, 'joined'));
    } else if (old.connected && !player.connected) {
      notices.push({
        ...notice(player, 'lost connection'),
        countdown: COUNTDOWN_SECONDS,
        showMs: REALTIME.reconnectGraceMs + SHOW_MS, // normally replaced earlier by what happens next
      });
    } else if (!old.connected && player.connected) {
      notices.push(notice(player, 'is back'));
    }
  }

  for (const old of before) {
    if (old.userId === selfId || after.some((p) => p.userId === old.userId)) continue;
    notices.push(notice(old, old.connected ? 'left' : 'did not come back'));
  }

  return notices;
}
