import { FIRE, HEALTH, TORCH, getCarryLimit, getFireProgress } from '@ft/shared';
import { usePlayerHud, type PlayerHudState } from '../realtime/usePlayerHud.ts';
import Card from './Card.tsx';
import Icon, { type IconName } from './Icon.tsx';
import Minimap from './Minimap.tsx';
import ProgressBar from './ProgressBar.tsx';
import RoundHud from './RoundHud.tsx';

export function PlayerHud({ userId }: { userId: number | null }) {
  return <HudView hud={usePlayerHud(userId)} />;
}

//renders the top-right gameplay HUD: body temperature bar, freezing screen vignette, and wood/stone inventory counts
//carry limits come from the shared getCarryLimit so HUD and server always agree on the cap
//read-only display driven completely by server state snapshots (or by the debug world)
export function HudView({ hud }: { hud: PlayerHudState | null }) {
  let temp = 0;
  let health = 0;
  let exhausted = false;
  let wood = 0;
  let stone = 0;
  let nearFire = false;
  let fireWood = '';
  let fireLevel = 1;
  let feedProgress = 0;
  if (hud !== null) {
    temp = Math.round(hud.body_temp);
    health = Math.round(hud.health);
    exhausted = hud.exhausted;
    wood = hud.inventory.wood;
    stone = hud.inventory.stone;
    nearFire = hud.interactionTarget?.kind === 'campfire';
    feedProgress = hud.interactionTarget?.progress ?? 0;
    fireLevel = hud.fire.level;
    const { woodInPool, requiredWood } = getFireProgress(hud.fire.woodPool);
    fireWood = requiredWood === null ? 'max' : `${woodInPool}/${requiredWood}`;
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
      {hud !== null && hud.round !== null && <RoundHud round={hud.round} fire={hud.fire} />}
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
        {hud !== null && hud.torch !== null && (
          <Card className="flex items-center gap-2 px-3 py-1.5 text-caption backdrop-blur-sm">
            <span className="flex w-16 items-center gap-1.5 text-snow/70">
              <span
                className={`inline-block size-2.5 rounded-full ${hud.torch.lit ? 'bg-fire-400' : 'bg-snow/25'}`}
                aria-hidden
              />
              Lantern
            </span>
            <div data-testid="hud-lantern" className="flex-1">
              <ProgressBar
                value={hud.torch.fuel / TORCH.fuelSeconds}
                label="Lantern fuel"
                tone={hud.torch.lit ? 'fire' : 'frost'}
              />
            </div>
          </Card>
        )}
        {hud !== null && <Minimap players={hud.players} userId={hud.userId} showOthers={hud.round !== null} />}
        {nearFire && (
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
    </>
  );
}
