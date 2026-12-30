import { useEffect, useState } from 'react';
import { formatSeconds, t } from '../i18n/index.ts';
import type { RoomNotice } from '../realtime/roomNotices.ts';
import ProgressBar from './ProgressBar.tsx';
import Toast from './Toast.tsx';

// who joined, dropped, came back or left.. shown over the game and the menus
export default function RoomNotices({
  notices,
  belowHud,
  onDone,
}: {
  notices: RoomNotice[];
  belowHud: boolean; // leaves room for the fire and round HUD
  onDone: (noticeId: number) => void;
}) {
  return (
    <div
      role="status"
      className={`pointer-events-none fixed inset-x-0 flex flex-col items-center gap-2 font-sans select-none ${belowHud ? 'top-40' : 'top-6'}`}
    >
      {notices.map((notice) => (
        <Notice key={notice.id} notice={notice} onDone={onDone} />
      ))}
    </div>
  );
}

function Notice({ notice, onDone }: { notice: RoomNotice; onDone: (noticeId: number) => void }) {
  const { id, text, name, countdown, showMs } = notice;

  useEffect(() => {
    const timer = window.setTimeout(() => onDone(id), showMs);
    return () => window.clearTimeout(timer);
  }, [id, showMs, onDone]);

  return (
    <Toast
      icon={countdown === undefined ? 'users' : 'alert'}
      footer={countdown !== undefined && <Countdown seconds={countdown} />}
    >
      {t(text, { name })}
    </Toast>
  );
}

function Countdown({ seconds }: { seconds: number }) {
  const [left, setLeft] = useState(seconds * 1000);

  useEffect(() => {
    const endsAt = performance.now() + seconds * 1000;
    const timer = window.setInterval(() => {
      setLeft(Math.max(0, endsAt - performance.now()));
    }, 250);
    return () => window.clearInterval(timer);
  }, [seconds]);

  return (
    <div className="flex items-center gap-3" aria-hidden>
      <ProgressBar value={left / (seconds * 1000)} label={t('room.reconnectTime')} tone="frost" />
      <span className="text-caption text-snow/60 tabular-nums">{formatSeconds(Math.ceil(left / 1000))}</span>
    </div>
  );
}
