import { useCallback, useEffect, useRef, useState } from 'react';
import type { PlayerState, RoomCloseReason, RoomErrorCode, RoomMode, RoomResult, RoomState } from '@ft/shared';
import { roomNotices, type RoomNotice } from './roomNotices.ts';
import { socket } from './socket.ts';

const ACK_TIMEOUT_MS = 5000;
const REJOIN_RETRY_MS = 2000;
const STORAGE_KEY = 'room';

const ERRORS: Record<RoomErrorCode, string> = {
  UNAUTHORIZED: 'Please log in again',
  ROOM_NOT_FOUND: 'No game found with this code',
  ROOM_FULL: 'This game is full',
  INVALID_CODE: 'This code is not valid',
  INVALID_MODE: 'This game mode is not valid',
  ALREADY_IN_ROOM: 'You are already in a game, maybe in another tab',
  NOT_IN_ROOM: 'You are not in a game room',
  NOT_HOST: 'Only the host can do this',
  NOT_ENOUGH_PLAYERS: 'Not enough players to start the game',
  MATCH_ALREADY_STARTED: 'This game has already started',
  INVALID_ROOM_PHASE: 'This action is not allowed right now',
};
const REJOIN_ERRORS: Partial<Record<RoomErrorCode, string>> = {
  ROOM_NOT_FOUND: 'This game has ended',
  MATCH_ALREADY_STARTED: 'You were away too long, the game continues without you',
};
const NO_ANSWER = 'The server did not answer, try again';

// the code is remembered so refreshing the page can return to the room
function saveCode(userId: number, code: string) {
  localStorage.setItem(STORAGE_KEY, `${userId}:${code}`);
}

function loadCode(userId: number): string | null {
  const [savedUserId, code] = (localStorage.getItem(STORAGE_KEY) ?? '').split(':');
  return savedUserId === String(userId) && code ? code : null;
}

export function forgetRoom() {
  localStorage.removeItem(STORAGE_KEY);
}

async function request(send: () => Promise<RoomResult>): Promise<RoomResult | null> {
  try {
    return await send();
  } catch {
    return null;
  }
}

const requestCreate = (mode: RoomMode) =>
  request(() => socket.timeout(ACK_TIMEOUT_MS).emitWithAck('room:create', mode));
const requestJoin = (code: string) => request(() => socket.timeout(ACK_TIMEOUT_MS).emitWithAck('room:join', code));
const requestStart = () => request(() => socket.timeout(ACK_TIMEOUT_MS).emitWithAck('room:start'));

const requestPlayAgain = () => request(() => socket.timeout(ACK_TIMEOUT_MS).emitWithAck('room:play_again'));

export function useRoom(userId: number | null) {
  // x and y of the players are not kept up to date
  const [room, setRoom] = useState<RoomState | null>(null);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [notices, setNotices] = useState<RoomNotice[]>([]);
  const inRoom = useRef(false);
  const lastPlayers = useRef<PlayerState[] | null>(null);

  const exit = useCallback((reason: string | null) => {
    inRoom.current = false;
    lastPlayers.current = null;
    forgetRoom();
    setRoom(null);
    setNotices([]);
    setMessage(reason);
  }, []);

  useEffect(() => {
    if (userId === null) return;
    let stopped = false;
    let retryTimer: number | undefined;

    // runs on every connect: page refresh, lost connection, server restart
    const rejoin = async () => {
      window.clearTimeout(retryTimer);
      const code = loadCode(userId);
      if (code === null) return;

      const result = await requestJoin(code);
      if (stopped || result === null || loadCode(userId) !== code) return;

      if (result.ok) {
        inRoom.current = true;
        lastPlayers.current = result.players;
        setRoom(result);
      } else if (result.error !== 'ALREADY_IN_ROOM') {
        exit(inRoom.current ? (REJOIN_ERRORS[result.error] ?? ERRORS[result.error]) : null);
      } else if (inRoom.current) {
        // the server hasn't noticed yet that our old connection is gone
        retryTimer = window.setTimeout(() => void rejoin(), REJOIN_RETRY_MS);
      }
    };

    const onConnect = () => void rejoin();

    const onRoomUpdated = (updated: RoomState) => {
      if (!inRoom.current) return;
      const before = lastPlayers.current;
      lastPlayers.current = updated.players;
      setRoom(updated);
      const news = before === null ? [] : roomNotices(before, updated.players, userId);
      if (news.length === 0) return;
      setNotices((current) => [...current.filter((n) => !news.some((m) => m.userId === n.userId)), ...news]);
    };

    const onClosed = ({ reason }: { reason: RoomCloseReason }) => {
      if (reason === 'won') {
        exit(null);
        return;
      }
      exit(reason === 'host_left' ? 'The host left the game' : 'This game has ended');
    };

    socket.on('connect', onConnect);
    socket.on('room:updated', onRoomUpdated);
    socket.on('room:closed', onClosed);
    if (socket.connected) onConnect();

    return () => {
      stopped = true;
      window.clearTimeout(retryTimer);
      socket.off('connect', onConnect);
      socket.off('room:updated', onRoomUpdated);
      socket.off('room:closed', onClosed);
      inRoom.current = false;
      lastPlayers.current = null;
      setRoom(null);
      setNotices([]);
      setMessage(null);
    };
  }, [userId, exit]);

  const clearMessage = useCallback(() => setMessage(null), []);
  const dismissNotice = useCallback((id: number) => setNotices((current) => current.filter((n) => n.id !== id)), []);

  const ask = async (send: () => Promise<RoomResult | null>): Promise<RoomState | null> => {
    if (userId === null || pending) return null;
    setPending(true);
    setMessage(null);
    const result = await send();
    setPending(false);

    if (result === null) {
      setMessage(NO_ANSWER);
    } else if (!result.ok) {
      setMessage(ERRORS[result.error]);
    } else {
      return result;
    }
    return null;
  };

  const enter = async (send: () => Promise<RoomResult | null>): Promise<boolean> => {
    const entered = await ask(send);
    if (entered === null || userId === null) return false;
    inRoom.current = true;
    lastPlayers.current = entered.players;
    saveCode(userId, entered.code);
    setRoom(entered);
    return true;
  };

  return {
    room,
    pending,
    message,
    clearMessage,
    notices,
    dismissNotice,
    create: (mode: RoomMode) => enter(() => requestCreate(mode)),
    join: (code: string) => enter(() => requestJoin(code)),
    // the new phase reaches everyone, us too, with room:updated
    start: async () => {
      await ask(requestStart);
    },
    // back to the lobby, for everyone
    playAgain: async () => {
      await ask(requestPlayAgain);
    },
    leave: () => {
      socket.emit('room:leave');
      exit(null);
    },
  };
}
