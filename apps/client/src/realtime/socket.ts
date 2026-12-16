import { io, type Socket } from 'socket.io-client';
import { REALTIME, type ClientToServerEvents, type ServerToClientEvents } from '@ft/shared';

export type GameSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

// one socket for the whole app.. useConnection decides when it is open
export const socket: GameSocket = io({ path: REALTIME.path, autoConnect: false });
