import { useState, type SubmitEvent } from 'react';
import { REALTIME, roomCodeSchema } from '@ft/shared';
import type { Room } from '../realtime/useRoom.ts';
import { MenuButton, TextButton } from './Menu.tsx';

export function RoomMessage({ children }: { children: string | null }) {
  return (
    children !== null && (
      <p role="alert" className="max-w-xs text-body text-ember-400">
        {children}
      </p>
    )
  );
}

export function JoinPanel({
  disabled,
  message,
  onChange,
  onJoin,
}: {
  disabled: boolean;
  message: string | null;
  onChange: () => void;
  onJoin: (code: string) => void;
}) {
  const [code, setCode] = useState('');
  const [invalid, setInvalid] = useState<string | null>(null);
  const error = invalid ?? message;

  const onSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (disabled) return;
    const parsed = roomCodeSchema.safeParse(code);
    if (!parsed.success) return setInvalid(parsed.error.issues[0].message);
    onJoin(parsed.data);
  };

  return (
    <form noValidate className="flex w-full max-w-xs flex-col gap-3" onSubmit={onSubmit}>
      <label className="flex flex-col gap-1.5">
        <span className="text-caption tracking-wide text-snow/50">Game code</span>
        <input
          name="code"
          autoFocus
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          value={code}
          onChange={(event) => {
            const typed = event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
            setCode(typed.slice(0, REALTIME.roomCodeLength));
            setInvalid(null);
            onChange();
          }}
          aria-invalid={error !== null}
          className={`rounded-md border bg-night-950/70 px-4 py-3 text-title font-semibold tracking-code text-snow outline-none select-text ${error !== null ? 'border-ember-400/60 focus:border-ember-400' : 'border-snow/10 focus:border-snow/30'}`}
        />
      </label>
      <RoomMessage>{error}</RoomMessage>
      <MenuButton type="submit" hint="Enter" disabled={disabled}>
        Join
      </MenuButton>
    </form>
  );
}

export function RoomPanel({
  room,
  userId,
  onEnter,
  onLeave,
}: {
  room: Room;
  userId: number | null;
  onEnter: () => void;
  onLeave: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(room.code);
      setCopied(true);
    } catch {
      setCopied(false); // not allowed by the browser.. the code can still be selected by hand
    }
  };

  return (
    <>
      <p className="text-caption tracking-wide text-snow/50">Game code</p>
      <div className="flex items-center gap-6">
        <span data-testid="room-code" className="text-code font-semibold tracking-label select-text">
          {room.code}
        </span>
        <TextButton active={false} onClick={() => void copy()}>
          {copied ? 'Copied' : 'Copy'}
        </TextButton>
      </div>
      <p className="mt-5 flex max-w-xs justify-between text-caption tracking-wide text-snow/50">
        Players
        <span className="tabular-nums">
          {room.players.length}/{REALTIME.maxPlayers}
        </span>
      </p>
      <ul className="mb-5 flex max-w-xs flex-col gap-2 text-body">
        {room.players.map((player) => (
          <li key={player.userId} className="flex justify-between gap-4">
            <span className={player.connected ? '' : 'text-snow/60'}>{player.username}</span>
            <span className="text-snow/60">
              {player.userId === userId ? 'you' : player.connected ? '' : 'disconnected'}
            </span>
          </li>
        ))}
        {room.players.length === 1 && <li className="text-snow/60">Waiting for players…</li>}
      </ul>
      <MenuButton onClick={onEnter} hint="Enter">
        Enter game
      </MenuButton>
      <MenuButton onClick={onLeave}>Leave</MenuButton>
    </>
  );
}
