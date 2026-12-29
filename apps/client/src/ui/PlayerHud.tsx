import { FIRE, HEALTH, TORCH, getCarryLimit, type HotbarSlot } from '@ft/shared';
import { socket } from '../realtime/socket.ts';
import { usePlayerHud, type PlayerHudState } from '../realtime/usePlayerHud.ts';
import Card from './Card.tsx';
import Hotbar, { type HotbarItem } from './Hotbar.tsx';
import Icon, { type IconName } from './Icon.tsx';
import Minimap from './Minimap.tsx';
import RoundHud from './RoundHud.tsx';
import SignalWheel from './SignalWheel.tsx';
import { useActionKeys } from './useActionKeys.ts';

const selectSlot = (slot: HotbarSlot) => socket.emit('slot:select', slot);
const setLantern = (on: boolean) => socket.emit('lantern:set', on);

export function PlayerHud({ userId }: { userId: number | null }) {
  return <HudView hud={usePlayerHud(userId)} onSelectSlot={selectSlot} onSetLantern={setLantern} />;
}

// every item keeps its own slot, so nothing moves when one runs out
function hotbarItems({ torch, inventory, fire }: PlayerHudState): (HotbarItem | null)[] {
  const resource = (kind: 'wood' | 'stone'): HotbarItem | null => {
    const count = inventory[kind];
    return count > 0 ? { kind, count, full: count >= getCarryLimit(kind, fire.level) } : null;
  };
  return [
    torch === null ? null : { kind: 'lantern', durability: torch.fuel / TORCH.fuelSeconds, lit: torch.lit },
    resource('wood'),
    resource('stone'),
  ];
}

//renders the gameplay HUD: health and temperature, freezing screen vignette, the fire at the top and the hotbar at the bottom
//carry limits come from the shared getCarryLimit so HUD and server always agree on the cap
//read-only display driven completely by server state snapshots (or by the debug world)
export function HudView({
  hud,
  onSelectSlot,
  onSetLantern,
}: {
  hud: PlayerHudState | null;
  onSelectSlot: (slot: HotbarSlot) => void;
  onSetLantern: (on: boolean) => void;
}) {
  const selected = hud?.selectedSlot ?? null;
  const wheel = useActionKeys(selected, onSelectSlot, () => onSetLantern(hud?.lanternOn !== true));
  let temp = 0;
  let health = 0;
  let exhausted = false;
  if (hud !== null) {
    temp = Math.round(hud.body_temp);
    health = Math.round(hud.health);
    exhausted = hud.exhausted;
  }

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

  return (
    <>
      {hud !== null && (
        <>
          <RoundHud
            round={hud.round}
            fire={hud.fire}
            feedProgress={hud.interactionTarget?.kind === 'campfire' ? hud.interactionTarget.progress : 0}
          />
          <Hotbar items={hotbarItems(hud)} selected={selected} />
        </>
      )}
      {wheel !== null && <SignalWheel wheel={wheel} />}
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
        {hud !== null && <Minimap players={hud.players} userId={hud.userId} showOthers={hud.round !== null} />}
      </div>
    </>
  );
}
