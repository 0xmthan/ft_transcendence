import { t } from '../i18n/index.ts';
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

export default function PingBadge({
  status,
  position = 'bottom-right',
}: {
  status: ConnectionStatus;
  position?: 'bottom-right' | 'top-left';
}) {
  const ping = usePing(status === 'connected');
  const text = status !== 'connected' ? t(`connection.${status}`) : ping === null ? '… ms' : `${ping} ms`;

  let positionClass = 'right-4 bottom-4';
  if (position === 'top-left') {
    positionClass = 'top-4 left-4 rounded-full border border-snow/10 bg-night-950/75 px-2.5 py-0.5 backdrop-blur-sm';
  }

  return (
    <div className={`pointer-events-none fixed font-sans select-none ${positionClass}`}>
      <Badge tone={tone(status, ping)} dot>
        {text}
      </Badge>
    </div>
  );
}
