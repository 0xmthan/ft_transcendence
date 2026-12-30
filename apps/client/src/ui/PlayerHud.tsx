import { DUEL, FIRE, HEALTH, ROUND, TORCH, getCarryLimit, snowRadius, type HotbarSlot } from '@ft/shared';
import { formatSeconds, t } from '../i18n/index.ts';
import { socket } from '../realtime/socket.ts';
import { usePlayerHud, type PlayerHudState } from '../realtime/usePlayerHud.ts';
import Card from './Card.tsx';
import DuelHud from './DuelHud.tsx';
import Hotbar, { type HotbarItem } from './Hotbar.tsx';
import Icon, { type IconName } from './Icon.tsx';
import Minimap from './Minimap.tsx';
import RoundHud from './RoundHud.tsx';
import SignalWheel from './SignalWheel.tsx';
import { useActionKeys } from './useActionKeys.ts';

const setLantern = (on: boolean) => socket.emit('lantern:set', on);
const refuelLantern = () => socket.emit('lantern:refuel');

// every item keeps its own slot, so nothing moves when one runs out
function hotbarItems({ torch, inventory, fire }: PlayerHudState): (HotbarItem | null)[] {
  const resource = (kind: 'wood' | 'stone'): HotbarItem | null => {
    const count = inventory[kind];
    return count > 0 ? { kind, count, full: count >= getCarryLimit(kind, fire.level) } : null;
  };
  return [
    torch === null
      ? null
      : {
          kind: 'lantern',
          durability: torch.fuel / TORCH.fuelSeconds,
          lit: torch.lit,
          needsSpark: torch.needsSpark === true,
        },
    resource('wood'),
    resource('stone'),
  ];
}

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
    statusText = formatSeconds(sprintCooldownMs / 1000, 1);
    const ratio = (DUEL.sprintCooldownMs - sprintCooldownMs) / DUEL.sprintCooldownMs;
    percent = Math.max(0, Math.min(100, ratio * 100));
    barClass = 'bg-moss-400';
  } else if (exhausted === true) {
    statusText = t('hud.frozen');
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
        <span className="text-snow/70">{t('hud.sprint')}</span>
        {statusText !== '' && <span className={statusClass}>{statusText}</span>}
      </div>
      <div
        role="progressbar"
        aria-label={t('hud.sprintReady')}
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

//renders the gameplay HUD: HP/Temp top-right, mode HUD top-center, hotbar/sprint at bottom, and minimap bottom-right
//carry limits come from the shared getCarryLimit so HUD and server always agree on the cap
//read-only display driven completely by server state snapshots (or by the debug world)
export function HudView({
  hud,
  onSetLantern,
  onRefuelLantern,
}: {
  hud: PlayerHudState | null;
  onSelectSlot?: (slot: HotbarSlot) => void;
  onSetLantern: (on: boolean) => void;
  onRefuelLantern?: () => void;
}) {
  let isDuel = false;
  let temp = 0;
  let health = 0;
  let exhausted = false;
  let sprinting = false;
  let sprintRemainingMs = 0;
  let sprintCooldownMs = 0;
  let minimapSafeRadius: number | null = null;
  let minimapFireRadius: number | null = null;
  if (hud !== null) {
    isDuel = hud.mode === 'duel';
    temp = Math.round(hud.body_temp);
    health = Math.round(hud.health);
    exhausted = hud.exhausted;
    sprinting = hud.sprinting;
    sprintRemainingMs = hud.sprintRemainingMs;
    sprintCooldownMs = hud.sprintCooldownMs;
    if (isDuel === true && hud.duel !== null) {
      minimapSafeRadius = hud.duel.fireRadius;
    } else if (isDuel === false) {
      if (hud.fire.level > 0) {
        minimapFireRadius = snowRadius(hud.fire.level);
      } else {
        minimapFireRadius = 0;
      }
    }
  }

  let canRefuelLantern = false;
  if (
    isDuel === false &&
    hud !== null &&
    hud.health > HEALTH.min &&
    hud.inventory.wood > 0 &&
    hud.torch !== null &&
    TORCH.fuelSeconds - hud.torch.fuel >= TORCH.minRefuelMissingSeconds
  ) {
    canRefuelLantern = true;
  }

  const handleToggleLantern = () => {
    if (isDuel === false) {
      onSetLantern(hud?.lanternOn !== true);
    }
  };
  const handleRefuelLantern = () => {
    if (isDuel === false && onRefuelLantern !== undefined) {
      onRefuelLantern();
    }
  };
  const { wheel, refuelProgress } = useActionKeys(handleToggleLantern, handleRefuelLantern, canRefuelLantern);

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

  let fireAlarmVignette = false;
  let frozenNotice: string | null = null;
  if (isDuel === false && hud !== null) {
    const dyingFire = hud.fire.level === 1 && hud.fire.fuel > 0 && hud.fire.fuel <= FIRE.criticalFuel;
    fireAlarmVignette = hud.fireUnderAttack === true || dyingFire === true;
    if (hud.health <= HEALTH.min) {
      const totalDays = ROUND.phaseCount / 2;
      if (hud.round !== null && hud.round.dayNumber < totalDays) {
        frozenNotice = t('hud.frozenUntilDawn');
      } else {
        frozenNotice = t('hud.frozenForTeam');
      }
    }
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
      {hud !== null && hud.duel === null && (
        <>
          <RoundHud round={hud.round} fire={hud.fire} fireUnderAttack={hud.fireUnderAttack} boss={hud.boss} />
          {frozenNotice !== null && (
            <Card
              data-testid="frozen-notice"
              className="pointer-events-none fixed bottom-24 left-1/2 flex -translate-x-1/2 items-center gap-2 border-frost-400/50 px-3.5 py-2 font-sans text-caption font-semibold text-frost-200 backdrop-blur-sm select-none"
            >
              <Icon name="snowflake" className="size-4 text-frost-400" />
              <span>{frozenNotice}</span>
            </Card>
          )}
          <Hotbar items={hotbarItems(hud)} refuelProgress={refuelProgress} />
        </>
      )}
      {wheel !== null && <SignalWheel wheel={wheel} />}
      {fireAlarmVignette === true && (
        <div
          data-testid="fire-alarm-vignette"
          className="pointer-events-none fixed inset-0 animate-pulse"
          style={{
            boxShadow: 'inset 0 0 120px 24px rgba(247,74,52,0.48), inset 0 0 36px 0 rgba(255,140,50,0.32)',
          }}
        />
      )}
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
              {t('hud.health')}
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
              {t('hud.temperature')}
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
      </div>
      {hud !== null && (
        <>
          <SprintCard
            sprinting={sprinting}
            sprintRemainingMs={sprintRemainingMs}
            sprintCooldownMs={sprintCooldownMs}
            exhausted={exhausted}
          />
          <div className="pointer-events-none fixed right-4 bottom-4 flex flex-col gap-2 font-sans text-snow select-none">
            <Minimap
              players={hud.players}
              userId={hud.userId}
              showOthers={true}
              safeRadius={minimapSafeRadius}
              fireRadius={minimapFireRadius}
            />
          </div>
        </>
      )}
    </>
  );
}

export function PlayerHud({ userId }: { userId: number | null }) {
  return <HudView hud={usePlayerHud(userId)} onSetLantern={setLantern} onRefuelLantern={refuelLantern} />;
}
