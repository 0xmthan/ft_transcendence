import type { ConnectionStatus } from '../realtime/useConnection.ts';
import { usePing } from '../realtime/usePing.ts';

function dotColor(status: ConnectionStatus, ping: number | null) {
  if (status === 'offline') return 'bg-ember-400';
  if (status !== 'connected') return 'bg-fire-400';
  if (ping === null) return 'bg-snow/60';
  if (ping < 80) return 'bg-moss-400';
  if (ping < 160) return 'bg-fire-400';
  return 'bg-ember-400';
}

export default function PingBadge({ status }: { status: ConnectionStatus }) {
  const ping = usePing(status === 'connected');
  const text = status !== 'connected' ? status : ping === null ? '… ms' : `${ping} ms`;

  return (
    <div className="pointer-events-none fixed right-4 bottom-4 flex items-center gap-2 font-sans text-caption text-snow/60 tabular-nums select-none">
      <span className={`size-1.5 rounded-full ${dotColor(status, ping)}`} aria-hidden />
      {text}
    </div>
  );
}
