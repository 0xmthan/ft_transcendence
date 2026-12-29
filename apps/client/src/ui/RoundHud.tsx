import { getFireProgress, ROUND, type FireState, type RoundState } from '@ft/shared';
import Card from './Card.tsx';
import Icon from './Icon.tsx';
import ProgressBar from './ProgressBar.tsx';
import { clock } from './clock.ts';

// day or night, the time left and the fire.. round is null in a duel
// everything comes from the server
export default function RoundHud({
  round,
  fire,
  feedProgress,
}: {
  round: RoundState | null;
  fire: FireState;
  feedProgress: number; // 0 to 1 while E is held at the fire
}) {
  const { woodInPool, requiredWood } = getFireProgress(fire.woodPool);
  const fuel = fire.maxFuel > 0 ? fire.fuel / fire.maxFuel : 0;
  const low = fuel <= 0.25;

  return (
    <Card className="pointer-events-none fixed top-4 left-1/2 flex w-64 -translate-x-1/2 flex-col gap-2 px-3 py-2.5 font-sans text-caption text-snow backdrop-blur-sm select-none">
      {round !== null && <RoundRows round={round} />}
      <div className="flex items-center gap-2">
        <Icon name="flame" className={`size-3.5 ${low ? 'text-ember-400' : 'text-fire-400'}`} />
        <span data-testid="fire-level" className="text-snow/70">
          Fire {fire.level}
        </span>
        <ProgressBar value={fuel} label="Fire fuel" tone={low ? 'danger' : 'fire'} className="flex-1" />
        <span
          data-testid="fire-fuel"
          className={`w-7 text-right font-semibold tabular-nums ${low ? 'text-ember-400' : ''}`}
        >
          {Math.ceil(fire.fuel)}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-snow/70">{requiredWood === null ? 'Wood' : 'Wood to next level'}</span>
        <span data-testid="fire-wood-pool" className="ml-auto font-semibold text-fire-300 tabular-nums">
          {requiredWood === null ? 'max' : `${woodInPool}/${requiredWood}`}
        </span>
      </div>
      {feedProgress > 0 && (
        <div data-testid="fire-feed-progress" className="flex items-center gap-2">
          <span className="text-snow/70">Hold E</span>
          <ProgressBar value={feedProgress} label="Feed fire" className="flex-1" />
        </div>
      )}
    </Card>
  );
}

function PhaseSteps({ round }: { round: RoundState }) {
  const phaseSeconds = round.totalSeconds / ROUND.phaseCount;
  const elapsed = round.totalSeconds - round.remainingSeconds;
  return (
    <div className="flex gap-1" aria-hidden>
      {Array.from({ length: ROUND.phaseCount }, (_, i) => {
        const done = Math.min(1, Math.max(0, elapsed / phaseSeconds - i));
        return (
          <div key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-snow/10">
            <div
              className={`h-full ${i % 2 === 1 ? 'bg-frost-400' : 'bg-fire-300'}`}
              style={{ width: `${done * 100}%` }}
            />
          </div>
        );
      })}
    </div>
  );
}

function RoundRows({ round }: { round: RoundState }) {
  const night = round.phase === 'night';
  return (
    <>
      <div className="flex items-center gap-2">
        <Icon name={night ? 'moon' : 'sun'} className={`size-5 ${night ? 'text-frost-200' : 'text-fire-300'}`} />
        <span data-testid="round-phase" className="text-body font-semibold">
          {night ? 'Night' : 'Day'} {round.dayNumber}
        </span>
        <span data-testid="round-phase-left" className="text-body font-semibold tabular-nums">
          {clock(round.phaseRemainingSeconds)}
        </span>
        <span data-testid="round-left" className="ml-auto text-snow/70 tabular-nums">
          {clock(round.remainingSeconds)} left
        </span>
      </div>
      <PhaseSteps round={round} />
    </>
  );
}
