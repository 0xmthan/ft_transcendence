import type { ConnectionStatus } from '../realtime/useConnection.ts';
import { usePing } from '../realtime/usePing.ts';

function dotColor(status: ConnectionStatus, ping: number | null) {
  if (status === 'offline') return 'bg-red-400';
  if (status !== 'connected') return 'bg-amber-400';
  if (ping === null) return 'bg-white/40';
  if (ping < 80) return 'bg-emerald-400';
  if (ping < 160) return 'bg-amber-400';
  return 'bg-red-400';
}

export default function PingBadge({ status }: { status: ConnectionStatus }) {
  const ping = usePing(status === 'connected');
  const text = status !== 'connected' ? status : ping === null ? '… ms' : `${ping} ms`;

  return (
    <div className="pointer-events-none fixed right-4 bottom-4 flex items-center gap-2 font-sans text-xs text-white/60 tabular-nums select-none">
      <span className={`size-1.5 rounded-full ${dotColor(status, ping)}`} aria-hidden />
      {text}
    </div>
  );
}
