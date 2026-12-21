import { useEffect, useState, type SubmitEvent } from 'react';
import { REALTIME, roomCodeSchema } from '@ft/shared';
import type { Room } from '../realtime/useRoom.ts';
import Avatar from './Avatar.tsx';
import Badge from './Badge.tsx';
import Button from './Button.tsx';
import Card from './Card.tsx';
import Input from './Input.tsx';
import Tooltip from './Tooltip.tsx';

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
      <Input
        label="Game code"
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
        error={error !== null}
        className="text-2xl font-semibold tracking-code"
      />
      <RoomMessage>{error}</RoomMessage>
      <Button type="submit" hint="Enter" disabled={disabled}>
        Join
      </Button>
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

  // "Copied" goes back to "Copy" after a moment so the code can be copied again
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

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
      <p className="text-caption tracking-wide text-snow/60">Game code</p>
      <div className="flex items-center gap-6">
        <span data-testid="room-code" className="text-code font-semibold tracking-label select-text">
          {room.code}
        </span>
        <Tooltip text="Send this code to your friends so they can join">
          {(describedBy) => (
            <Button
              variant="text"
              active={false}
              icon={copied ? 'check' : 'copy'}
              describedBy={describedBy}
              onClick={() => void copy()}
            >
              {copied ? 'Copied' : 'Copy'}
            </Button>
          )}
        </Tooltip>
      </div>
      <Card className="mt-5 mb-5 flex max-w-xs flex-col gap-3 p-4">
        <p className="flex justify-between text-caption tracking-wide text-snow/60">
          Players
          <span className="tabular-nums">
            {room.players.length}/{REALTIME.maxPlayers}
          </span>
        </p>
        <ul className="flex flex-col gap-2 text-body">
          {room.players.map((player) => {
            const self = player.userId === userId;
            return (
              <li key={player.userId} className="flex items-center gap-3">
                <Avatar name={player.username} tone={!player.connected ? 'away' : self ? 'self' : 'other'} />
                <span className={`flex-1 ${player.connected ? '' : 'text-snow/60'}`}>{player.username}</span>
                {self && <Badge tone="frost">you</Badge>}
                {!player.connected && (
                  <Badge tone="warning" dot>
                    disconnected
                  </Badge>
                )}
              </li>
            );
          })}
          {room.players.length === 1 && <li className="text-snow/60">Waiting for players…</li>}
        </ul>
      </Card>
      <Button onClick={onEnter} hint="Enter">
        Enter game
      </Button>
      <Button onClick={onLeave}>Leave</Button>
    </>
  );
}
