import type { MatchEndReason, MatchResult, RoomMode, RoomState } from '@ft/shared';
import Button from './Button.tsx';
import Icon, { type IconName } from './Icon.tsx';
import { RoomMessage } from './RoomPanels.tsx';
import { clock } from './clock.ts';

const COOP_REASONS: Record<MatchEndReason, string> = {
  survived: 'The fire is still burning and the nights are over.',
  boss_defeated: 'You defeated the Frost Titans!',
  fire_out: 'The fire went out.',
  all_frozen: 'Everyone froze.',
  ko: 'A player froze out of the duel.',
  timeout: 'Time ran out.',
  forfeit: 'A player left the duel.',
};

interface ResultCopy {
  title: string;
  icon: IconName;
  iconClass: string;
  reasonText: string;
  durationLabel: string;
}

function getDuelResultCopy(result: MatchResult, userId: number | null): ResultCopy {
  const isDraw = result.outcome === 'draw' || result.winnerUserId === null || result.winnerUserId === undefined;
  if (isDraw === true) {
    let reasonText = 'The duel ended in a draw.';
    if (result.reason === 'ko') {
      reasonText = 'Both players froze at the same time.';
    } else if (result.reason === 'timeout') {
      reasonText = 'Time ran out with a tie.';
    }
    return {
      title: 'Draw',
      icon: 'snowflake',
      iconClass: 'text-frost-200',
      reasonText,
      durationLabel: 'Lasted',
    };
  }

  if (result.winnerUserId === userId) {
    let reasonText = COOP_REASONS[result.reason];
    if (result.reason === 'ko') {
      reasonText = 'Your opponent froze.';
    } else if (result.reason === 'timeout') {
      reasonText = 'Time ran out — you led on health.';
    } else if (result.reason === 'forfeit') {
      reasonText = 'Your opponent left the match.';
    }
    return {
      title: 'Victory',
      icon: 'crown',
      iconClass: 'text-fire-400',
      reasonText,
      durationLabel: 'Won in',
    };
  }

  let reasonText = COOP_REASONS[result.reason];
  if (result.reason === 'ko') {
    reasonText = 'You froze.';
  } else if (result.reason === 'timeout') {
    reasonText = 'Time ran out — your opponent led on health.';
  } else if (result.reason === 'forfeit') {
    reasonText = 'You left the match.';
  }
  return {
    title: 'Defeat',
    icon: 'snowflake',
    iconClass: 'text-frost-400',
    reasonText,
    durationLabel: 'Lasted',
  };
}

function getCoopResultCopy(result: MatchResult): ResultCopy {
  if (result.outcome === 'won') {
    return {
      title: 'Victory',
      icon: 'flame',
      iconClass: 'text-fire-500',
      reasonText: COOP_REASONS[result.reason],
      durationLabel: 'Survived',
    };
  }
  return {
    title: 'Defeat',
    icon: 'snowflake',
    iconClass: 'text-frost-400',
    reasonText: COOP_REASONS[result.reason],
    durationLabel: 'Lasted',
  };
}

// null when the server ended the match without a winner
function Result({ result, mode, userId }: { result: MatchResult | null; mode: RoomMode; userId: number | null }) {
  if (result === null) {
    return <h1 className="font-display text-display font-semibold">Match over</h1>;
  }

  let copy: ResultCopy;
  if (mode === 'duel') {
    copy = getDuelResultCopy(result, userId);
  } else {
    copy = getCoopResultCopy(result);
  }

  return (
    <>
      <h1 data-testid="match-outcome" className="flex items-center gap-4 font-display text-display font-semibold">
        <Icon name={copy.icon} className={`size-10 ${copy.iconClass}`} />
        {copy.title}
      </h1>
      <p data-testid="match-reason" className="text-label">
        {copy.reasonText}
      </p>
      <p className="text-body text-snow/60">
        {copy.durationLabel} <span className="tabular-nums">{clock(result.durationSeconds)}</span>
      </p>
    </>
  );
}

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
  let hostName = 'the host';
  if (host !== undefined) {
    hostName = host.username;
  }

  return (
    <>
      <div role="status" className="mb-5 flex max-w-xs flex-col gap-3">
        <Result result={room.result} mode={room.mode} userId={userId} />
      </div>
      {room.hostUserId === userId ? (
        <Button onClick={onPlayAgain} hint="Enter" disabled={disabled}>
          Play again
        </Button>
      ) : (
        <p className="min-h-6 max-w-xs text-body text-snow/60">Waiting for {hostName} to play again…</p>
      )}
      <RoomMessage>{message}</RoomMessage>
      <Button onClick={onLeave}>Leave</Button>
    </>
  );
}
