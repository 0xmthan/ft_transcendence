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

export default function PingBadge({ status, centered = false }: { status: ConnectionStatus; centered?: boolean }) {
  const ping = usePing(status === 'connected');
  const text = status !== 'connected' ? status : ping === null ? '… ms' : `${ping} ms`;

  let positionClass = 'right-4 bottom-4';
  if (centered === true) {
    positionClass = 'bottom-4 left-1/2 -translate-x-1/2';
  }

  return (
    <div className={`pointer-events-none fixed font-sans select-none ${positionClass}`}>
      <Badge tone={tone(status, ping)} dot>
        {text}
      </Badge>
    </div>
  );
}
