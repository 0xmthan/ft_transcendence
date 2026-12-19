import { useEffect, useState } from 'react';
import type { RoomNotice } from '../realtime/roomNotices.ts';

// who joined, dropped, came back or left.. shown over the game and the menus
export default function RoomNotices({
  notices,
  onDone,
}: {
  notices: RoomNotice[];
  onDone: (noticeId: number) => void;
}) {
  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 top-6 flex flex-col items-center gap-2 font-sans text-body text-snow select-none"
    >
      {notices.map((notice) => (
        <Notice key={notice.id} notice={notice} onDone={onDone} />
      ))}
    </div>
  );
}

function Notice({ notice, onDone }: { notice: RoomNotice; onDone: (noticeId: number) => void }) {
  const { id, text, countdown, showMs } = notice;

  useEffect(() => {
    const timer = window.setTimeout(() => onDone(id), showMs);
    return () => window.clearTimeout(timer);
  }, [id, showMs, onDone]);

  return (
    <p className="flex gap-3 rounded-md border border-snow/10 bg-night-950/80 px-4 py-2">
      {text}
      {countdown !== undefined && <Countdown seconds={countdown} />}
    </p>
  );
}

function Countdown({ seconds }: { seconds: number }) {
  const [left, setLeft] = useState(seconds);

  useEffect(() => {
    const endsAt = performance.now() + seconds * 1000;
    const timer = window.setInterval(() => {
      setLeft(Math.max(0, Math.ceil((endsAt - performance.now()) / 1000)));
    }, 250);
    return () => window.clearInterval(timer);
  }, [seconds]);

  return (
    <span className="text-snow/50 tabular-nums" aria-hidden>
      {left}s
    </span>
  );
}
