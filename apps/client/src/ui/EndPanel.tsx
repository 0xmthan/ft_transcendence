import type { MatchResult, RoomMode, RoomState } from '@ft/shared';
import { t, type MessageKey } from '../i18n/index.ts';
import Button from './Button.tsx';
import Icon, { type IconName } from './Icon.tsx';
import { RoomMessage } from './RoomPanels.tsx';
import { clock } from './clock.ts';

interface ResultCopy {
  title: MessageKey;
  icon: IconName;
  iconClass: string;
  reasonText: MessageKey;
  durationLabel: MessageKey;
}

function getDuelResultCopy(result: MatchResult, userId: number | null): ResultCopy {
  const isDraw = result.outcome === 'draw' || result.winnerUserId === null || result.winnerUserId === undefined;
  if (isDraw === true) {
    let reasonText: MessageKey = 'end.draw.other';
    if (result.reason === 'ko') {
      reasonText = 'end.draw.ko';
    } else if (result.reason === 'timeout') {
      reasonText = 'end.draw.timeout';
    }
    return {
      title: 'end.draw',
      icon: 'snowflake',
      iconClass: 'text-frost-200',
      reasonText,
      durationLabel: 'end.lasted',
    };
  }

  if (result.winnerUserId === userId) {
    let reasonText: MessageKey = `end.reason.${result.reason}`;
    if (result.reason === 'ko') {
      reasonText = 'end.won.ko';
    } else if (result.reason === 'timeout') {
      reasonText = 'end.won.timeout';
    } else if (result.reason === 'forfeit') {
      reasonText = 'end.won.forfeit';
    }
    return {
      title: 'end.victory',
      icon: 'crown',
      iconClass: 'text-fire-400',
      reasonText,
      durationLabel: 'end.wonIn',
    };
  }

  let reasonText: MessageKey = `end.reason.${result.reason}`;
  if (result.reason === 'ko') {
    reasonText = 'end.lost.ko';
  } else if (result.reason === 'timeout') {
    reasonText = 'end.lost.timeout';
  } else if (result.reason === 'forfeit') {
    reasonText = 'end.lost.forfeit';
  }
  return {
    title: 'end.defeat',
    icon: 'snowflake',
    iconClass: 'text-frost-400',
    reasonText,
    durationLabel: 'end.lasted',
  };
}

function getCoopResultCopy(result: MatchResult): ResultCopy {
  if (result.outcome === 'won') {
    return {
      title: 'end.victory',
      icon: 'flame',
      iconClass: 'text-fire-500',
      reasonText: `end.reason.${result.reason}`,
      durationLabel: 'end.survived',
    };
  }
  return {
    title: 'end.defeat',
    icon: 'snowflake',
    iconClass: 'text-frost-400',
    reasonText: `end.reason.${result.reason}`,
    durationLabel: 'end.lasted',
  };
}

// null when the server ended the match without a winner
function Result({ result, mode, userId }: { result: MatchResult | null; mode: RoomMode; userId: number | null }) {
  if (result === null) {
    return <h1 className="font-display text-display font-semibold">{t('end.over')}</h1>;
  }

  let copy: ResultCopy;
  if (mode === 'duel') {
    copy = getDuelResultCopy(result, userId);
  } else {
    copy = getCoopResultCopy(result);
  }

  return (
    <>
      <h1
        data-testid="match-outcome"
        className="flex items-center gap-4 font-display text-display font-semibold max-sm:text-code"
      >
        <Icon name={copy.icon} className={`size-10 ${copy.iconClass}`} />
        {t(copy.title)}
      </h1>
      <p data-testid="match-reason" className="text-label">
        {t(copy.reasonText)}
      </p>
      <p className="text-body text-snow/60 tabular-nums">
        {t(copy.durationLabel, { time: clock(result.durationSeconds) })}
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
  message: MessageKey | null;
  onPlayAgain: () => void;
  onLeave: () => void;
}) {
  const host = room.players.find((player) => player.userId === room.hostUserId);

  return (
    <>
      <div role="status" className="mb-5 flex max-w-xs flex-col gap-3">
        <Result result={room.result} mode={room.mode} userId={userId} />
      </div>
      {room.hostUserId === userId ? (
        <Button onClick={onPlayAgain} hint={t('key.enter')} disabled={disabled}>
          {t('end.playAgain')}
        </Button>
      ) : (
        <p className="min-h-6 max-w-xs text-body text-snow/60">
          {host === undefined ? t('end.waitingHost') : t('end.waitingReplay', { name: host.username })}
        </p>
      )}
      <RoomMessage>{message}</RoomMessage>
      <Button onClick={onLeave}>{t('room.leave')}</Button>
    </>
  );
}
