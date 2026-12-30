import { DUEL, type DuelState, type PlayerState } from '@ft/shared';
import { formatSeconds, t } from '../i18n/index.ts';
import Card from './Card.tsx';
import Icon, { type IconName } from './Icon.tsx';
import { clock } from './clock.ts';

function stageRemainingPercent(elapsedSeconds: number, startSeconds: number, endSeconds: number): number {
  if (elapsedSeconds <= startSeconds) {
    return 100;
  }
  if (elapsedSeconds >= endSeconds) {
    return 0;
  }
  const duration = endSeconds - startSeconds;
  if (duration <= 0) {
    return 0;
  }
  return ((endSeconds - elapsedSeconds) / duration) * 100;
}

// draws fire levels 1..4 left-to-right so the active rightmost segment drains smoothly as each stage ticks down
function FireStageSteps({ duel }: { duel: DuelState }) {
  const elapsedSeconds = duel.totalSeconds - duel.remainingSeconds;
  const segments = [];
  let stageIndex = DUEL.fireStages.length - 1;

  while (stageIndex >= 0) {
    const stage = DUEL.fireStages[stageIndex];
    let startSeconds = 0;
    if (stageIndex > 0) {
      startSeconds = DUEL.fireStages[stageIndex - 1].endsAtSeconds;
    }
    const percent = stageRemainingPercent(elapsedSeconds, startSeconds, stage.endsAtSeconds);
    let fillClass = 'bg-fire-400';
    if (stage.level === 1 && percent > 0 && percent < 100) {
      fillClass = 'bg-ember-400';
    }
    segments.push(
      <div key={stage.level} className="h-1.5 flex-1 overflow-hidden rounded-full bg-snow/10">
        <div className={`h-full rounded-full ${fillClass}`} style={{ width: `${percent}%` }} />
      </div>,
    );
    stageIndex--;
  }

  return (
    <div className="flex gap-1" aria-hidden>
      {segments}
    </div>
  );
}

// 1v1 only: match countdown, smoothly draining fire stages, and disconnect pause banner
export default function DuelHud({
  duel,
  players,
  userId,
  pauseRemainingSeconds,
}: {
  duel: DuelState;
  players: PlayerState[];
  userId: number;
  pauseRemainingSeconds: number | null;
}) {
  const opponent = players.find((player) => player.userId !== userId);
  const firePhaseSeconds = DUEL.fireStages[DUEL.fireStages.length - 1].endsAtSeconds;
  const elapsedSeconds = duel.totalSeconds - duel.remainingSeconds;
  const fireOut = duel.fireLevel === 0;

  let displaySeconds = Math.max(0, firePhaseSeconds - elapsedSeconds);
  let stageIcon: IconName = 'flame';
  let stageIconClass = 'text-fire-400';
  let stageLabel = t('hud.fire', { level: duel.fireLevel });
  let stageLabelClass = 'text-body font-semibold text-snow';
  let clockClass = 'ml-auto text-body font-semibold text-snow tabular-nums';
  if (fireOut === true) {
    displaySeconds = duel.remainingSeconds;
    stageIcon = 'snowflake';
    stageIconClass = 'text-ember-400';
    stageLabel = t('hud.fireOut');
    stageLabelClass = 'text-body font-semibold text-ember-400';
    clockClass = 'ml-auto text-body font-semibold text-ember-400 tabular-nums';
  }

  let pauseLabel = t('hud.paused');
  if (opponent !== undefined && duel.pausedByUserId === opponent.userId) {
    pauseLabel = t('hud.playerDisconnected', { name: opponent.username });
  }

  return (
    <Card
      data-testid="duel-hud"
      className="pointer-events-none fixed top-4 left-1/2 flex w-60 -translate-x-1/2 flex-col gap-2 px-3 py-2.5 font-sans text-caption text-snow backdrop-blur-sm select-none"
    >
      <div className="flex items-center gap-2">
        <Icon name={stageIcon} className={`size-4 ${stageIconClass}`} />
        <span data-testid="duel-stage" className={stageLabelClass}>
          {stageLabel}
        </span>
        <span data-testid="duel-timer" className={clockClass}>
          {clock(displaySeconds)}
        </span>
      </div>
      <FireStageSteps duel={duel} />
      {duel.pausedUntil !== null && (
        <div
          data-testid="duel-pause-banner"
          className="flex items-center gap-2 rounded border border-fire-500/40 bg-night-950/70 px-2 py-1 text-fire-300"
        >
          <Icon name="plug" className="size-3.5 text-fire-400" />
          <span className="truncate">{pauseLabel}</span>
          {pauseRemainingSeconds !== null && (
            <span className="ml-auto font-semibold tabular-nums">{formatSeconds(pauseRemainingSeconds)}</span>
          )}
        </div>
      )}
    </Card>
  );
}
