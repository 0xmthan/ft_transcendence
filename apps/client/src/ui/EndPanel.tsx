import type { MatchEndReason, MatchResult, RoomState } from '@ft/shared';
import Button from './Button.tsx';
import Icon from './Icon.tsx';
import { RoomMessage } from './RoomPanels.tsx';
import { clock } from './clock.ts';

const REASONS: Record<MatchEndReason, string> = {
  survived: 'The fire is still burning and the nights are over.',
  fire_out: 'The fire went out.',
  all_frozen: 'Everyone froze.',
  ko: 'A player froze out of the duel.',
  timeout: 'Time ran out.',
  forfeit: 'A player left the duel.',
};

// shown when a match is over, until the host takes the room back to the lobby
export default function EndPanel({
  room,
  userId,
  disabled,
  message,
  onPlayAgain,
  onLeave,
}: {
  room: RoomState;
  userId: number | null;
  disabled: boolean;
  message: string | null;
  onPlayAgain: () => void;
  onLeave: () => void;
}) {
  const host = room.players.find((player) => player.userId === room.hostUserId);
  return (
    <>
      <div role="status" className="mb-5 flex max-w-xs flex-col gap-3">
        <Result result={room.result} />
      </div>
      {room.hostUserId === userId ? (
        <Button onClick={onPlayAgain} hint="Enter" disabled={disabled}>
          Play again
        </Button>
      ) : (
        <p className="min-h-6 max-w-xs text-body text-snow/60">
          Waiting for {host?.username ?? 'the host'} to play again…
        </p>
      )}
      <RoomMessage>{message}</RoomMessage>
      <Button onClick={onLeave}>Leave</Button>
    </>
  );
}

// null when the server ended the match without a winner
function Result({ result }: { result: MatchResult | null }) {
  if (result === null) return <h1 className="font-display text-display font-semibold">Match over</h1>;
  const won = result.outcome === 'won';
  return (
    <>
      <h1 data-testid="match-outcome" className="flex items-center gap-4 font-display text-display font-semibold">
        <Icon name={won ? 'flame' : 'snowflake'} className={`size-10 ${won ? 'text-fire-500' : 'text-frost-400'}`} />
        {won ? 'Victory' : 'Defeat'}
      </h1>
      <p data-testid="match-reason" className="text-label">
        {REASONS[result.reason]}
      </p>
      <p className="text-body text-snow/60">
        {won ? 'Survived' : 'Lasted'} <span className="tabular-nums">{clock(result.durationSeconds)}</span>
      </p>
    </>
  );
}
