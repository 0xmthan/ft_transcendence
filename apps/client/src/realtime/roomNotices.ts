import { REALTIME, type PlayerState } from '@ft/shared';
import type { MessageKey } from '../i18n/index.ts';

const SHOW_MS = 4000;
const COUNTDOWN_SECONDS = REALTIME.reconnectGraceMs / 1000;

export interface RoomNotice {
  id: number;
  userId: number;
  text: MessageKey;
  name: string;
  countdown?: number; // seconds left to come back
  showMs: number;
}

let nextId = 0;

function notice(player: PlayerState, text: MessageKey): RoomNotice {
  return { id: nextId++, userId: player.userId, text, name: player.username, showMs: SHOW_MS };
}

// what happened to the other players between two server updates
export function roomNotices(before: PlayerState[], after: PlayerState[], selfId: number): RoomNotice[] {
  const notices: RoomNotice[] = [];

  for (const player of after) {
    if (player.userId === selfId) continue;
    const old = before.find((p) => p.userId === player.userId);
    if (old === undefined) {
      notices.push(notice(player, 'notice.joined'));
    } else if (old.connected && !player.connected) {
      notices.push({
        ...notice(player, 'notice.lostConnection'),
        countdown: COUNTDOWN_SECONDS,
        showMs: REALTIME.reconnectGraceMs + SHOW_MS, // normally replaced earlier by what happens next
      });
    } else if (!old.connected && player.connected) {
      notices.push(notice(player, 'notice.back'));
    }
  }

  for (const old of before) {
    if (old.userId === selfId || after.some((p) => p.userId === old.userId)) continue;
    notices.push(notice(old, old.connected ? 'notice.left' : 'notice.gone'));
  }

  return notices;
}
