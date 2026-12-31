import type { Server as HttpServer } from 'node:http';
import { Server as SocketIOServer } from 'socket.io';
import { REALTIME, type RoomResult } from '@ft/shared';
import { authenticateSocket, type GameSocketServer, type UserChanges } from './auth.ts';
import { createPresence, userChannel, type PresenceTracker } from './presence.ts';
import { createRoomManager, type RoomManager } from './rooms/index.ts';

const MAX_SOCKET_PAYLOAD_BYTES = 16 * 1024;

export interface RealtimeHandle {
  close: () => void;
  disconnectUser: (userId: number) => void;
  updateUser: (userId: number, changes: UserChanges) => void;
  presence: PresenceTracker;
  //code of the lobby this user is in, or null when nobody can join it
  getJoinCode: (userId: number) => string | null;
  endMatch: (roomCode: string) => boolean;
}

//invokes a socket.io ack callback only when the client provided a function
function sendRoomAck(ack: unknown, result: RoomResult): void {
  if (typeof ack === 'function') {
    (ack as (value: RoomResult) => void)(result);
  }
}

//removes a user from any room and forcibly closes all of their open sockets (used on HTTP logout)
function disconnectUserSockets(socketServer: GameSocketServer, roomManager: RoomManager, userId: number): void {
  const sockets = Array.from(socketServer.sockets.sockets.values());
  let index = 0;
  while (index < sockets.length) {
    const clientSocket = sockets[index];
    index = index + 1;
    if (clientSocket.data.userId !== userId) {
      continue;
    }
    roomManager.leaveRoom(clientSocket);
    clientSocket.disconnect(true);
  }

  roomManager.removeUserFromRoom(userId);
}

//updates the username, avatar or characterHash on all connected sockets for this user and in their active room if they are in one
function updateUserSockets(
  socketServer: GameSocketServer,
  roomManager: RoomManager,
  userId: number,
  changes: UserChanges,
): void {
  const sockets = Array.from(socketServer.sockets.sockets.values());
  let index = 0;
  while (index < sockets.length) {
    const clientSocket = sockets[index];
    index++;
    if (clientSocket.data.userId === userId) {
      Object.assign(clientSocket.data, changes);
    }
  }

  roomManager.updatePlayer(userId, changes);
}

//this registers event handlers for every client that connects to the websocket server
//if the user was disconnected from a room within the grace period, we reattach their new socket to their old room
//for every connected socket (new or reconnected), we listen to room actions, player inputs, and disconnect events
function registerSocketHandlers(socketServer: GameSocketServer, roomManager: RoomManager): void {
  socketServer.on('connection', (clientSocket) => {
    void clientSocket.join(userChannel(clientSocket.data.userId));
    try {
      if (roomManager.isPlayerDisconnected(clientSocket.data.userId) === true) {
        roomManager.reconnectPlayer(clientSocket);
      }
    } catch (err) {
      console.error('socket reconnect error:', err);
    }

    clientSocket.on('room:create', (rawModeOrAck: unknown, maybeAck?: unknown) => {
      let rawMode: unknown = rawModeOrAck;
      let ack: unknown = maybeAck;

      if (typeof rawModeOrAck === 'function' && maybeAck === undefined) {
        rawMode = undefined;
        ack = rawModeOrAck;
      }

      try {
        const result = roomManager.createRoom(clientSocket, rawMode);
        sendRoomAck(ack, result);
      } catch (err) {
        console.error('room:create error:', err);
        sendRoomAck(ack, { ok: false, error: 'ROOM_FULL' });
      }
    });

    clientSocket.on('room:join', (code, ack) => {
      try {
        const result = roomManager.joinRoom(clientSocket, code);
        sendRoomAck(ack, result);
      } catch (err) {
        console.error('room:join error:', err);
        sendRoomAck(ack, { ok: false, error: 'ROOM_NOT_FOUND' });
      }
    });

    clientSocket.on('room:start', (ack) => {
      try {
        const result = roomManager.startMatch(clientSocket);
        sendRoomAck(ack, result);
      } catch (err) {
        console.error('room:start error:', err);
        sendRoomAck(ack, { ok: false, error: 'INVALID_ROOM_PHASE' });
      }
    });

    clientSocket.on('room:play_again', (ack) => {
      try {
        const result = roomManager.playAgain(clientSocket);
        sendRoomAck(ack, result);
      } catch (err) {
        console.error('room:play_again error:', err);
        sendRoomAck(ack, { ok: false, error: 'INVALID_ROOM_PHASE' });
      }
    });

    clientSocket.on('room:leave', () => {
      try {
        roomManager.leaveRoom(clientSocket);
      } catch (err) {
        console.error('room:leave error:', err);
      }
    });

    clientSocket.on('input', (input) => {
      try {
        roomManager.handleInput(clientSocket, input);
      } catch (err) {
        console.error('input error:', err);
      }
    });

    clientSocket.on('signal', (signal) => {
      try {
        roomManager.handleSignal(clientSocket, signal);
      } catch (err) {
        console.error('signal error:', err);
      }
    });

    clientSocket.on('slot:select', (slot) => {
      try {
        roomManager.handleSelectSlot(clientSocket, slot);
      } catch (err) {
        console.error('slot:select error:', err);
      }
    });

    clientSocket.on('lantern:set', (on) => {
      try {
        roomManager.handleSetLantern(clientSocket, on);
      } catch (err) {
        console.error('lantern:set error:', err);
      }
    });

    clientSocket.on('lantern:refuel', () => {
      try {
        roomManager.handleRefuelLantern(clientSocket);
      } catch (err) {
        console.error('lantern:refuel error:', err);
      }
    });

    clientSocket.on('snowball:throw', (payload) => {
      try {
        roomManager.handleSnowballThrow(clientSocket, payload);
      } catch (err) {
        console.error('snowball:throw error:', err);
      }
    });

    // we just answer immediately
    clientSocket.on('ping', (ack) => {
      if (typeof ack === 'function') {
        ack();
      }
    });

    clientSocket.on('disconnect', () => {
      try {
        roomManager.handleDisconnect(clientSocket);
      } catch (err) {
        console.error('disconnect error:', err);
      }
    });
  });
}

//we are creating a new websocket server and attaching it to the http server, and defining our custom websocket path
//each new connection will be authenticated using the authenticateSocket middleware
//after that we are controlling rooms via our roomManager, where each room has its own game loop, and we broadcast game states to all players in that room
//we also keep track of userId to know which user is in which room
//registerSocketHandlers is like sigaction in C, where we define a callback for each signal
//createRoomManager runs once on startup (single roomManager for the whole server lifetime)
//authenticateSocket is passed without () as a function reference, so socketServer calls it for every incoming client
export function attachRealtime(httpServer: HttpServer): RealtimeHandle {
  const socketServer: GameSocketServer = new SocketIOServer(httpServer, {
    path: REALTIME.path,
    maxHttpBufferSize: MAX_SOCKET_PAYLOAD_BYTES,
  });

  socketServer.use(authenticateSocket);

  const roomManager = createRoomManager(socketServer);
  registerSocketHandlers(socketServer, roomManager);
  const presence = createPresence(socketServer, roomManager);
  httpServer.on('close', () => {
    presence.dispose();
    roomManager.dispose();
  });

  return {
    close: () => {
      presence.dispose();
      roomManager.dispose();
      socketServer.disconnectSockets(true);
    },
    disconnectUser: (userId) => {
      disconnectUserSockets(socketServer, roomManager, userId);
    },
    updateUser: (userId, changes) => {
      updateUserSockets(socketServer, roomManager, userId, changes);
      void presence.tellFriendsOf([userId]);
    },
    presence,
    getJoinCode: (userId) => (presence.get(userId).canJoin ? (roomManager.getUserRoom(userId)?.code ?? null) : null),
    endMatch: (roomCode) => roomManager.endMatch(roomCode),
  };
}
