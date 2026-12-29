import { DUEL, FIRE, HEALTH, getCarryLimit, getFireProgress } from '@ft/shared';
import { usePlayerHud, type PlayerHudState } from '../realtime/usePlayerHud.ts';
import Card from './Card.tsx';
import DuelHud from './DuelHud.tsx';
import Icon, { type IconName } from './Icon.tsx';
import Minimap from './Minimap.tsx';
import ProgressBar from './ProgressBar.tsx';
import RoundHud from './RoundHud.tsx';

function SprintCard({
  sprinting,
  sprintRemainingMs,
  sprintCooldownMs,
  exhausted,
}: {
  sprinting: boolean;
  sprintRemainingMs: number;
  sprintCooldownMs: number;
  exhausted: boolean;
}) {
  let statusText = '';
  let statusClass = 'text-snow/60 tabular-nums';
  let percent = 100;
  let barClass = 'bg-fire-400';

  if (sprinting === true) {
    const remainingRatio = sprintRemainingMs / DUEL.sprintDurationMs;
    percent = Math.max(0, Math.min(100, remainingRatio * 100));
    barClass = 'bg-fire-400';
  } else if (sprintCooldownMs > 0) {
    statusText = `${(sprintCooldownMs / 1000).toFixed(1)}s`;
    const ratio = (DUEL.sprintCooldownMs - sprintCooldownMs) / DUEL.sprintCooldownMs;
    percent = Math.max(0, Math.min(100, ratio * 100));
    barClass = 'bg-moss-400';
  } else if (exhausted === true) {
    statusText = 'Frozen';
    statusClass = 'text-frost-400';
    percent = 0;
    barClass = 'bg-frost-400';
  }

  return (
    <Card
      data-testid="duel-sprint"
      className="pointer-events-none fixed bottom-4 left-4 flex w-44 flex-col gap-1.5 px-3 py-2 font-sans text-caption text-snow backdrop-blur-sm select-none"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-snow/70">Sprint</span>
        {statusText !== '' && <span className={statusClass}>{statusText}</span>}
      </div>
      <div
        role="progressbar"
        aria-label="Sprint readiness"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(percent)}
        className="h-1.5 w-full overflow-hidden rounded-full bg-snow/10"
      >
        <div className={`h-full rounded-full ${barClass}`} style={{ width: `${percent}%` }} />
      </div>
    </Card>
  );
}

//renders the gameplay HUD: HP/Temp top-right, mode HUD top-center, and sprint + minimap bottom-left
//carry limits come from the shared getCarryLimit so HUD and server always agree on the cap
//read-only display driven completely by server state snapshots (or by the debug world)
export function HudView({ hud }: { hud: PlayerHudState | null }) {
  let isDuel = false;
  let temp = 0;
  let health = 0;
  let exhausted = false;
  let sprinting = false;
  let sprintRemainingMs = 0;
  let sprintCooldownMs = 0;
  let wood = 0;
  let stone = 0;
  let nearFire = false;
  let fireWood = '';
  let fireLevel = 1;
  let feedProgress = 0;
  let minimapSafeRadius: number | null = null;
  if (hud !== null) {
    isDuel = hud.mode === 'duel';
    temp = Math.round(hud.body_temp);
    health = Math.round(hud.health);
    exhausted = hud.exhausted;
    sprinting = hud.sprinting;
    sprintRemainingMs = hud.sprintRemainingMs;
    sprintCooldownMs = hud.sprintCooldownMs;
    wood = hud.inventory.wood;
    stone = hud.inventory.stone;
    nearFire = isDuel === false && hud.interactionTarget?.kind === 'campfire';
    feedProgress = hud.interactionTarget?.progress ?? 0;
    fireLevel = hud.fire.level;
    const { woodInPool, requiredWood } = getFireProgress(hud.fire.woodPool);
    if (requiredWood === null) {
      fireWood = 'max';
    } else {
      fireWood = `${woodInPool}/${requiredWood}`;
    }
    if (isDuel === true && hud.duel !== null) {
      minimapSafeRadius = hud.duel.fireRadius;
    }
  }

  const woodLimit = getCarryLimit('wood', fireLevel);
  const stoneLimit = getCarryLimit('stone', fireLevel);
  const percentage = (temp / FIRE.maxTemp) * 100;
  const healthPercentage = (health / HEALTH.max) * 100;

  let vignetteOpacity = 'opacity-0';
  let barColor = '#ffa53a';
  let tempIcon: IconName = 'flame';
  let tempIconClass = 'text-fire-400';
  if (exhausted === true) {
    vignetteOpacity = 'opacity-100';
    barColor = '#4fc3f7';
    tempIcon = 'snowflake';
    tempIconClass = 'text-frost-400';
  }

  let healthBarColor = '#81c784';
  let healthTextClass = 'text-moss-400';
  if (health <= HEALTH.lowThreshold) {
    healthBarColor = '#ff7a6b';
    healthTextClass = 'text-ember-400';
  }

  let woodCountClass = 'text-snow';
  if (wood >= woodLimit) {
    woodCountClass = 'text-fire-300';
  }

  let stoneCountClass = 'text-snow';
  if (stone >= stoneLimit) {
    stoneCountClass = 'text-fire-300';
  }

  return (
    <>
      {hud !== null && hud.duel !== null && (
        <DuelHud
          duel={hud.duel}
          players={hud.players}
          userId={hud.userId}
          pauseRemainingSeconds={hud.pauseRemainingSeconds}
        />
      )}
      {hud !== null && hud.duel === null && hud.round !== null && <RoundHud round={hud.round} fire={hud.fire} />}
      <div
        className={`pointer-events-none fixed inset-0 transition-opacity duration-500 ${vignetteOpacity}`}
        style={{
          boxShadow: 'inset 0 0 160px 30px rgba(131,174,255,0.55), inset 0 0 40px 0 rgba(131,174,255,0.35)',
        }}
      />
      <div className="pointer-events-none fixed top-4 right-4 flex w-56 flex-col gap-2 font-sans text-snow select-none">
        <Card className="flex flex-col gap-2 px-3 py-2.5 backdrop-blur-sm">
          <div className="flex items-center gap-2">
            <span className="flex w-14 items-center gap-1.5 text-caption text-snow/70">
              <span
                className={`flex w-3.5 justify-center text-sm leading-none font-bold ${healthTextClass}`}
                aria-hidden
              >
                +
              </span>
              HP
            </span>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-snow/10">
              <div
                data-testid="hud-health"
                className="h-full rounded-full transition-[width] duration-150"
                style={{
                  width: `${healthPercentage}%`,
                  backgroundColor: healthBarColor,
                }}
              />
            </div>
            <span className="w-7 text-right text-caption font-semibold text-snow/85 tabular-nums">{health}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="flex w-14 items-center gap-1.5 text-caption text-snow/70">
              <Icon name={tempIcon} className={`size-3.5 ${tempIconClass}`} />
              Temp
            </span>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-snow/10">
              <div
                className="h-full rounded-full transition-[width] duration-150"
                style={{
                  width: `${percentage}%`,
                  backgroundColor: barColor,
                }}
              />
            </div>
            <span className="w-7 text-right text-caption font-semibold text-snow/85 tabular-nums">{temp}</span>
          </div>
        </Card>
        {isDuel === false && (
          <Card className="flex items-center justify-between px-3 py-1.5 text-caption backdrop-blur-sm">
            <span className="flex items-center gap-1.5">
              <span className="inline-block h-2 w-4 rounded-xs border border-[#3e2723] bg-[#8d5524]" aria-hidden />
              <span className="text-snow/70">Wood</span>
              <span data-testid="inventory-wood" className={`font-semibold tabular-nums ${woodCountClass}`}>
                {wood}/{woodLimit}
              </span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block size-2.5 rounded-full border border-[#334155] bg-[#94a3b8]" aria-hidden />
              <span className="text-snow/70">Stone</span>
              <span data-testid="inventory-stone" className={`font-semibold tabular-nums ${stoneCountClass}`}>
                {stone}/{stoneLimit}
              </span>
            </span>
          </Card>
        )}
        {nearFire === true && (
          <Card
            data-testid="fire-panel"
            className="flex flex-col gap-1.5 border-fire-500/40 px-3 py-1.5 text-caption backdrop-blur-sm"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5">
                <span className="text-snow/70">Fire wood</span>
                <span data-testid="fire-wood-pool" className="font-semibold text-fire-300 tabular-nums">
                  {fireWood}
                </span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="text-snow/70">Your wood</span>
                <span data-testid="fire-inventory-wood" className="font-semibold text-snow tabular-nums">
                  {wood}/{woodLimit}
                </span>
              </span>
            </div>
            {feedProgress > 0 && (
              <div data-testid="fire-feed-progress" className="flex items-center gap-2">
                <span className="text-snow/70">Hold E</span>
                <ProgressBar value={feedProgress} label="Feed fire" className="flex-1" />
              </div>
            )}
          </Card>
        )}
      </div>
      {isDuel === true && (
        <SprintCard
          sprinting={sprinting}
          sprintRemainingMs={sprintRemainingMs}
          sprintCooldownMs={sprintCooldownMs}
          exhausted={exhausted}
        />
      )}
      <div className="pointer-events-none fixed right-4 bottom-4 flex w-44 flex-col gap-2 font-sans text-snow select-none">
        {hud !== null && (
          <Minimap
            players={hud.players}
            userId={hud.userId}
            showOthers={isDuel === false}
            safeRadius={minimapSafeRadius}
          />
        )}
      </div>
    </>
  );
}

export function PlayerHud({ userId }: { userId: number | null }) {
  return <HudView hud={usePlayerHud(userId)} />;
}
