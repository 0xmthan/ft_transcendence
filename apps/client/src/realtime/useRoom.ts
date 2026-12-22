import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameSnapshot, PlayerState, RoomCloseReason, RoomErrorCode, RoomResult, RoomState } from '@ft/shared';
import { roomNotices, type RoomNotice } from './roomNotices.ts';
import { socket } from './socket.ts';

export interface Room {
  code: string;
  players: PlayerState[]; // who is in the room.. x and y here are not kept up to date
}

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

function samePlayers(a: PlayerState[], b: PlayerState[]) {
  return a.length === b.length && a.every((p, i) => p.userId === b[i].userId && p.connected === b[i].connected);
}

// null when the server doesn't answer
async function request(send: () => Promise<RoomResult>): Promise<RoomResult | null> {
  try {
    return await send();
  } catch {
    return null;
  }
}

const requestCreate = () => request(() => socket.timeout(ACK_TIMEOUT_MS).emitWithAck('room:create', 'coop'));
const requestJoin = (code: string) => request(() => socket.timeout(ACK_TIMEOUT_MS).emitWithAck('room:join', code));

export function useRoom(userId: number | null) {
  const [room, setRoom] = useState<Room | null>(null);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [notices, setNotices] = useState<RoomNotice[]>([]);
  const inRoom = useRef(false);
  // players in the last server update, to notice what changed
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
        setRoom({ code: result.code, players: result.players });
      } else if (result.error !== 'ALREADY_IN_ROOM') {
        exit(inRoom.current ? 'This game has ended' : null);
      } else if (inRoom.current) {
        // the server hasn't noticed yet that our old connection is gone
        retryTimer = window.setTimeout(() => void rejoin(), REJOIN_RETRY_MS);
      }
    };

    const onConnect = () => void rejoin();

    const syncPlayers = (players: PlayerState[]) => {
      if (!inRoom.current) return;
      const before = lastPlayers.current;
      lastPlayers.current = players;
      if (before !== null && samePlayers(before, players)) return;

      setRoom((current) => current && { ...current, players });
      const news = before === null ? [] : roomNotices(before, players, userId);
      if (news.length === 0) return;
      // only the latest news about each player
      setNotices((current) => [...current.filter((n) => !news.some((m) => m.userId === n.userId)), ...news]);
    };

    // arrives 30 times a second.. only re-render when someone joins, leaves or drops
    const onState = ({ players }: GameSnapshot) => syncPlayers(players);
    const onRoomUpdated = ({ players }: RoomState) => syncPlayers(players);

    const onClosed = ({ reason }: { reason: RoomCloseReason }) =>
      exit(reason === 'host_left' ? 'The host left the game' : 'This game has ended');

    socket.on('connect', onConnect);
    socket.on('state', onState);
    socket.on('room:updated', onRoomUpdated);
    socket.on('room:closed', onClosed);
    if (socket.connected) onConnect();

    return () => {
      stopped = true;
      window.clearTimeout(retryTimer);
      socket.off('connect', onConnect);
      socket.off('state', onState);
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

  // true when we got into the room
  const enter = async (send: () => Promise<RoomResult | null>): Promise<boolean> => {
    if (userId === null || pending) return false;
    setPending(true);
    setMessage(null);
    const result = await send();
    setPending(false);

    if (result === null) {
      setMessage(NO_ANSWER);
    } else if (!result.ok) {
      setMessage(ERRORS[result.error]);
    } else {
      inRoom.current = true;
      lastPlayers.current = result.players;
      saveCode(userId, result.code);
      setRoom({ code: result.code, players: result.players });
      return true;
    }
    return false;
  };

  return {
    room,
    pending,
    message,
    clearMessage,
    notices,
    dismissNotice,
    create: () => enter(requestCreate),
    join: (code: string) => enter(() => requestJoin(code)),
    leave: () => {
      socket.emit('room:leave');
      exit(null);
    },
  };
}
