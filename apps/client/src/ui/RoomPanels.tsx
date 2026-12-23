import { useEffect, useState, type SubmitEvent } from 'react';
import { REALTIME, roomCodeSchema, type RoomState } from '@ft/shared';
import { MODE_LABELS, startProblem } from '../realtime/startProblem.ts';
import Avatar from './Avatar.tsx';
import Badge from './Badge.tsx';
import Button from './Button.tsx';
import Card from './Card.tsx';
import Icon from './Icon.tsx';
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
  disabled,
  message,
  onStart,
  onResume,
  onLeave,
}: {
  room: RoomState;
  userId: number | null;
  disabled: boolean;
  message: string | null;
  onStart: () => void;
  onResume: () => void;
  onLeave: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const playing = room.phase === 'playing';
  const problem = startProblem(room, userId);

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
          Players · {MODE_LABELS[room.mode]}
          <span className="tabular-nums">
            {room.players.length}/{room.maxPlayers}
          </span>
        </p>
        <ul className="flex flex-col gap-2 text-body">
          {room.players.map((player) => {
            const self = player.userId === userId;
            return (
              <li key={player.userId} className="flex items-center gap-3">
                <Avatar name={player.username} tone={!player.connected ? 'away' : self ? 'self' : 'other'} />
                <span className={`flex-1 ${player.connected ? '' : 'text-snow/60'}`}>{player.username}</span>
                {player.userId === room.hostUserId && (
                  <Icon name="crown" label="Host" className="size-4 text-fire-300" />
                )}
                {self && <Badge tone="frost">you</Badge>}
                {!player.connected && <Icon name="plug" label="Disconnected" className="size-4 text-ember-400" />}
              </li>
            );
          })}
        </ul>
      </Card>
      {playing ? (
        <Button onClick={onResume} hint="Esc">
          Resume
        </Button>
      ) : (
        <>
          <p role="status" className="min-h-6 max-w-xs text-body text-snow/60">
            {problem}
          </p>
          {room.hostUserId === userId && (
            <Button
              onClick={onStart}
              hint={problem === null ? 'Enter' : undefined}
              disabled={disabled || problem !== null}
            >
              Start game
            </Button>
          )}
        </>
      )}
      <RoomMessage>{message}</RoomMessage>
      <Button onClick={onLeave}>Leave</Button>
    </>
  );
}
