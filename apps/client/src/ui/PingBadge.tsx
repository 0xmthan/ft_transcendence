import type { ConnectionStatus } from '../realtime/useConnection.ts';
import { usePing } from '../realtime/usePing.ts';
import Badge, { type BadgeTone } from './Badge.tsx';

function tone(status: ConnectionStatus, ping: number | null): BadgeTone {
  if (status === 'offline') return 'danger';
  if (status !== 'connected') return 'warning';
  if (ping === null) return 'neutral';
  if (ping < 80) return 'success';
  if (ping < 160) return 'warning';
  return 'danger';
}

export default function PingBadge({ status }: { status: ConnectionStatus }) {
  const ping = usePing(status === 'connected');
  const text = status !== 'connected' ? status : ping === null ? '… ms' : `${ping} ms`;

  return (
    <div className="pointer-events-none fixed right-4 bottom-4 font-sans select-none">
      <Badge tone={tone(status, ping)} dot>
        {text}
      </Badge>
    </div>
  );
}
