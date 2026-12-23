import { FIRE, RESOURCES, TORCH } from '@ft/shared';
import { usePlayerHud, type PlayerHudState } from '../realtime/usePlayerHud.ts';

export function PlayerHud({ userId }: { userId: number | null }) {
  return <HudView hud={usePlayerHud(userId)} />;
}

//renders the top-right gameplay HUD: body temperature bar, freezing screen vignette, and wood/stone inventory counts
//carry limits come straight from shared RESOURCES so HUD and server always agree on the cap
//read-only display driven completely by server state snapshots (or by the debug world)
export function HudView({ hud }: { hud: PlayerHudState | null }) {
  let temp = 0;
  let exhausted = false;
  let wood = 0;
  let stone = 0;
  let torchFuel = 0;
  let outsideFire = false;
  if (hud !== null) {
    temp = Math.round(hud.body_temp);
    exhausted = hud.exhausted;
    wood = hud.inventory.wood;
    stone = hud.inventory.stone;
    torchFuel = hud.torch.fuel;
    outsideFire = hud.outsideFire;
  }

  const percentage = (temp / FIRE.maxTemp) * 100;
  const torchPercentage = (torchFuel / TORCH.fuelSeconds) * 100;

  let vignetteOpacity = 'opacity-0';
  let barColor = '#FFAC1C';
  if (exhausted === true) {
    vignetteOpacity = 'opacity-100';
    barColor = '#83aeff';
  }

  let woodCountClass = 'text-white';
  if (wood >= RESOURCES.carryLimit.wood) {
    woodCountClass = 'text-amber-300';
  }

  let stoneCountClass = 'text-white';
  if (stone >= RESOURCES.carryLimit.stone) {
    stoneCountClass = 'text-amber-300';
  }

  return (
    <>
      <div
        className={`pointer-events-none fixed inset-0 transition-opacity duration-500 ${vignetteOpacity}`}
        style={{
          boxShadow: 'inset 0 0 160px 30px rgba(131,174,255,0.55), inset 0 0 40px 0 rgba(131,174,255,0.35)',
        }}
      />
      <div className="pointer-events-none fixed top-4 right-4 flex select-none flex-col items-end gap-2 font-sans text-sm text-white">
        <div className="flex flex-col gap-2 rounded-lg border border-white/10 bg-black/60 px-3 py-2 backdrop-blur-sm">
          <div className="flex items-center gap-2">
            <span className="w-36">Body temperature</span>
            <div className="h-2 w-40 rounded bg-white/10">
              <div
                className="h-full rounded"
                style={{
                  width: `${percentage}%`,
                  backgroundColor: barColor,
                }}
              />
            </div>
          </div>

          {outsideFire === true && (
            <div className="flex items-center gap-2">
              <span className="w-36">Torch</span>
              <div className="h-2 w-40 rounded bg-white/10">
                <div
                  data-testid="torch-bar"
                  className="h-full rounded"
                  style={{
                    width: `${torchPercentage}%`,
                    backgroundColor: '#FFAC1C',
                  }}
                />
              </div>
            </div>
          )}
        </div>
        <div className="flex items-center gap-4 rounded-lg border border-white/10 bg-black/60 px-3 py-1.5 text-xs backdrop-blur-sm">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2 w-4 rounded-xs border border-[#3e2723] bg-[#8d5524]" aria-hidden />
            <span className="text-white/70">Wood</span>
            <span data-testid="inventory-wood" className={`font-semibold tabular-nums ${woodCountClass}`}>
              {wood}/{RESOURCES.carryLimit.wood}
            </span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block size-2.5 rounded-full border border-[#334155] bg-[#94a3b8]" aria-hidden />
            <span className="text-white/70">Stone</span>
            <span data-testid="inventory-stone" className={`font-semibold tabular-nums ${stoneCountClass}`}>
              {stone}/{RESOURCES.carryLimit.stone}
            </span>
          </span>
        </div>
      </div>
    </>
  );
}
