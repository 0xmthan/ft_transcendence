import { FIRE, ROUND, isFinalBossNight, type FireState, type RoundState } from '@ft/shared';
import { t } from '../i18n/index.ts';
import type { BossHudState } from '../realtime/usePlayerHud.ts';
import Card from './Card.tsx';
import Icon from './Icon.tsx';
import ProgressBar from './ProgressBar.tsx';
import { clock } from './clock.ts';

// current phase bar + fire fuel bar.. round is null in a duel
export default function RoundHud({
  round,
  fire,
  fireUnderAttack = false,
  boss = null,
}: {
  round: RoundState | null;
  fire: FireState;
  fireUnderAttack?: boolean;
  boss?: BossHudState | null;
}) {
  const fuel = fire.maxFuel > 0 ? fire.fuel / fire.maxFuel : 0;
  const low = fuel <= 0.25;
  const fireDying = fire.level === 1 && fire.fuel > 0 && fire.fuel <= FIRE.criticalFuel;
  const urgent = fireUnderAttack === true || fireDying === true;

  let alertLabel: string | null = null;
  if (fireUnderAttack === true && fireDying === true) {
    alertLabel = t('hud.fireAttackedDying');
  } else if (fireUnderAttack === true) {
    alertLabel = t('hud.fireAttacked');
  } else if (fireDying === true) {
    alertLabel = t('hud.fireDying');
  }

  let cardAlertClass = '';
  if (urgent === true) {
    cardAlertClass = 'border-ember-400/80 shadow-[0_0_24px_rgba(247,104,79,0.45)]';
  }

  let remainingEnemies = 0;
  if (boss !== null && boss.remainingEnemies !== undefined) {
    remainingEnemies = boss.remainingEnemies;
  }
  const clearingRemaining = boss !== null && boss.remaining === 0 && remainingEnemies > 0;

  let bossSection = null;
  if (boss !== null && boss.maxHealth > 0) {
    if (clearingRemaining === true) {
      bossSection = (
        <div data-testid="boss-health" className="flex flex-col gap-1 border-t border-snow/10 pt-1.5">
          <div className="flex items-center gap-1.5">
            <Icon name="alert" className="size-3.5 text-fire-300" />
            <span className="font-semibold tracking-wide text-fire-300 uppercase">
              {t('hud.enemiesLeft', { count: remainingEnemies })}
            </span>
          </div>
        </div>
      );
    } else {
      bossSection = (
        <div data-testid="boss-health" className="flex flex-col gap-1 border-t border-snow/10 pt-1.5">
          <div className="flex items-center gap-1.5">
            <Icon name="snowflake" className="size-3.5 text-purple-300" />
            <span className="font-semibold tracking-wide text-purple-200 uppercase">
              {t('hud.titans')} {boss.remaining}/{boss.total}
            </span>
            <span className="ml-auto font-semibold text-purple-200 tabular-nums">
              {Math.ceil(boss.health)}/{boss.maxHealth}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-snow/10" aria-hidden>
            <div
              className="h-full rounded-full bg-purple-400 transition-[width] duration-150"
              style={{ width: `${Math.min(Math.max(boss.health / boss.maxHealth, 0), 1) * 100}%` }}
            />
          </div>
        </div>
      );
    }
  }

  return (
    <Card
      className={`pointer-events-none fixed top-4 left-1/2 flex w-64 -translate-x-1/2 flex-col gap-2 px-3 py-2.5 font-sans text-caption text-snow backdrop-blur-sm select-none ${cardAlertClass}`}
    >
      {round !== null && <RoundRow round={round} clearingRemaining={clearingRemaining} />}
      <div className="flex items-center gap-2">
        <Icon name="flame" className={`size-3.5 ${low || urgent ? 'text-ember-400' : 'text-fire-400'}`} />
        <span data-testid="fire-level" className="text-snow/70">
          {t('hud.fire', { level: fire.level })}
        </span>
        <ProgressBar
          value={fuel}
          label={t('hud.fireFuel')}
          tone={low || urgent ? 'danger' : 'fire'}
          className="flex-1"
        />
        <span
          data-testid="fire-fuel"
          className={`w-7 text-right font-semibold tabular-nums ${low || urgent ? 'text-ember-400' : ''}`}
        >
          {Math.ceil(fire.fuel)}
        </span>
      </div>
      {bossSection}
      {alertLabel !== null && (
        <div
          data-testid="fire-alert"
          className="flex animate-pulse items-center justify-center gap-1.5 rounded bg-ember-400/20 px-2 py-1 text-[11px] font-bold tracking-wide text-ember-400 uppercase"
        >
          <Icon name="alert" className="size-3.5" />
          <span>{alertLabel}</span>
        </div>
      )}
    </Card>
  );
}

function RoundRow({ round, clearingRemaining }: { round: RoundState; clearingRemaining: boolean }) {
  const finalNight = isFinalBossNight(round);
  if (finalNight === true) {
    let objectiveLabel = t('hud.slayTitans');
    if (clearingRemaining === true) {
      objectiveLabel = t('hud.clearEnemies');
    }
    return (
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-2">
          <Icon name="moon" className="size-4 text-purple-300" />
          <span data-testid="round-phase" className="text-body font-semibold text-purple-200">
            {t('hud.finalNight')}
          </span>
          <span data-testid="round-phase-left" className="ml-auto text-caption font-semibold text-purple-300 uppercase">
            {objectiveLabel}
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-snow/10" aria-hidden>
          <div className="h-full w-full animate-pulse rounded-full bg-purple-400" />
        </div>
      </div>
    );
  }

  const night = round.phase === 'night';
  const totalDays = ROUND.phaseCount / 2;
  const phaseDuration = round.totalSeconds / ROUND.phaseCount;
  let remainingRatio = 0;
  if (phaseDuration > 0) {
    remainingRatio = Math.min(1, Math.max(0, round.phaseRemainingSeconds / phaseDuration));
  }

  let phaseIcon: 'moon' | 'sun' = 'sun';
  let phaseIconClass = 'text-fire-300';
  let phaseLabel = t('hud.day', { day: round.dayNumber, total: totalDays });
  let barClass = 'bg-fire-300';
  if (night === true) {
    phaseIcon = 'moon';
    phaseIconClass = 'text-frost-200';
    phaseLabel = t('hud.night', { day: round.dayNumber, total: totalDays });
    barClass = 'bg-frost-400';
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-2">
        <Icon name={phaseIcon} className={`size-4 ${phaseIconClass}`} />
        <span data-testid="round-phase" className="text-body font-semibold">
          {phaseLabel}
        </span>
        <span data-testid="round-phase-left" className="ml-auto text-body font-semibold tabular-nums">
          {clock(round.phaseRemainingSeconds)}
        </span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-snow/10" aria-hidden>
        <div className={`h-full rounded-full ${barClass}`} style={{ width: `${remainingRatio * 100}%` }} />
      </div>
    </div>
  );
}
