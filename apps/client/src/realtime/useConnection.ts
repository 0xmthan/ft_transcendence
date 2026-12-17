import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ME } from '../auth/useAuth.ts';
import { socket } from './socket.ts';

export type ConnectionStatus = 'offline' | 'connecting' | 'connected' | 'reconnecting';

// on logout the server closes the sockets just before the cookie is cleared.. wait so we don't reconnect with the old one
const SERVER_CLOSE_RETRY_MS = 1000;

// keeps the socket open while a user is logged in
export function useConnection(userId: number | null): ConnectionStatus {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<ConnectionStatus>('connecting');

  useEffect(() => {
    if (userId === null) return;
    let retryTimer: number | undefined;

    const onConnect = () => setStatus('connected');

    const onDisconnect = () => {
      setStatus('reconnecting');
      // socket.io retries lost connections itself, but not ones the server closed (restart, logout in another tab)
      if (!socket.active) {
        retryTimer = window.setTimeout(() => socket.connect(), SERVER_CLOSE_RETRY_MS);
      }
    };

    const onConnectError = () => {
      if (socket.active) return; // server unreachable, socket.io keeps retrying
      // the server refused the session.. ask again who is logged in
      setStatus('offline');
      void queryClient.invalidateQueries({ queryKey: ME });
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onConnectError);
    socket.connect();

    return () => {
      window.clearTimeout(retryTimer);
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', onConnectError);
      socket.disconnect();
      setStatus('connecting');
    };
  }, [userId, queryClient]);

  return userId === null ? 'offline' : status;
}
