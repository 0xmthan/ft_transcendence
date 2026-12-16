import { useEffect, useState } from 'react';
import { forgetPings, recordPing } from './latency.ts';
import { socket } from './socket.ts';

const PING_INTERVAL_MS = 2000;
const PING_TIMEOUT_MS = 5000;

// round trip time to the game server in ms; null until it is measured or when the server doesn't answer
export function usePing(connected: boolean): number | null {
  const [ping, setPing] = useState<number | null>(null);

  useEffect(() => {
    if (!connected) return;
    let stopped = false;

    const measure = () => {
      const sentAt = performance.now();
      socket.timeout(PING_TIMEOUT_MS).emit('ping', (error) => {
        if (stopped) return;
        if (error) return setPing(null);
        const ms = performance.now() - sentAt;
        recordPing(ms);
        setPing(Math.round(ms));
      });
    };

    measure();
    const timer = window.setInterval(measure, PING_INTERVAL_MS);

    return () => {
      stopped = true;
      window.clearInterval(timer);
      forgetPings();
      setPing(null);
    };
  }, [connected]);

  return ping;
}
