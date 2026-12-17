import type { Server as HttpServer } from 'node:http';
import { Server as SocketIOServer } from 'socket.io';
import { REALTIME } from '@ft/shared';
import { authenticateSocket, type GameSocketServer } from './auth.ts';
import { createRoomManager, type RoomManager } from './rooms/index.ts';

const MAX_SOCKET_PAYLOAD_BYTES = 16 * 1024;

export interface RealtimeHandle {
  close: () => void;
  disconnectUser: (userId: number) => void;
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

//this registers event handlers for every client that connects to the websocket server
//if the user was disconnected from a room within the grace period, we reattach their new socket to their old room
//for every connected socket (new or reconnected), we listen to room actions, player inputs, and disconnect events
function registerSocketHandlers(socketServer: GameSocketServer, roomManager: RoomManager): void {
  socketServer.on('connection', (clientSocket) => {
    if (roomManager.isPlayerDisconnected(clientSocket.data.userId) === true) {
      roomManager.reconnectPlayer(clientSocket);
    }

    clientSocket.on('room:create', (ack) => {
      try {
        const result = roomManager.createRoom(clientSocket);
        if (typeof ack === 'function') {
          ack(result);
        }
      } catch (err) {
        console.error('room:create error:', err);
        if (typeof ack === 'function') {
          ack({ ok: false, error: 'ROOM_FULL' });
        }
      }
    });

    clientSocket.on('room:join', (code, ack) => {
      const result = roomManager.joinRoom(clientSocket, code);
      if (typeof ack === 'function') {
        ack(result);
      }
    });

    clientSocket.on('room:leave', () => {
      roomManager.leaveRoom(clientSocket);
    });

    clientSocket.on('input', (input) => {
      roomManager.handleInput(clientSocket, input);
    });

    // we just answer immediately
    clientSocket.on('ping', (ack) => {
      if (typeof ack === 'function') {
        ack();
      }
    });

    clientSocket.on('disconnect', () => {
      roomManager.handleDisconnect(clientSocket);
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
  httpServer.on('close', () => {
    roomManager.dispose();
  });

  return {
    close: () => {
      roomManager.dispose();
      socketServer.disconnectSockets(true);
    },
    disconnectUser: (userId) => {
      disconnectUserSockets(socketServer, roomManager, userId);
    },
  };
}
