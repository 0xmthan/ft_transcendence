import { HOTBAR_SLOTS, TORCH } from '@ft/shared';
import { t } from '../i18n/index.ts';
import lanternLit from '../assets/items/lantern-lit.png';
import lanternOut from '../assets/items/lantern-out.png';
import stone from '../assets/items/stone.png';
import wood from '../assets/items/wood.png';

// durability goes from 0 to 1
export type HotbarItem =
  | { kind: 'lantern'; durability: number; lit: boolean; needsSpark?: boolean }
  | { kind: 'wood' | 'stone'; count: number; full: boolean };

function imageOf(item: HotbarItem) {
  if (item.kind === 'lantern') return item.lit ? lanternLit : lanternOut;
  return item.kind === 'wood' ? wood : stone;
}

function durabilityColor(durability: number, needsSpark: boolean) {
  if (needsSpark === true && durability > 0) {
    return 'bg-frost-400 animate-pulse';
  }
  if (durability > 0.5) return 'bg-moss-400';
  return durability > 0.25 ? 'bg-fire-400' : 'bg-ember-400';
}

function Slot({ item, hint, refuelProgress = 0 }: { item: HotbarItem | null; hint: string; refuelProgress?: number }) {
  const isLantern = item !== null && item.kind === 'lantern';
  const refuelling = isLantern === true && refuelProgress > 0;
  const active = (isLantern === true && item.lit === true) || refuelling === true;

  let slotClass = 'border-snow/15 bg-night-800/80';
  let hintClass = 'text-snow/50';
  if (active === true) {
    slotClass = 'border-fire-400 bg-night-700/90 shadow-[0_0_14px_rgba(255,165,58,0.45)]';
    hintClass = 'text-fire-300';
  }

  return (
    <li className={`relative size-14 overflow-hidden rounded border-2 ${slotClass}`}>
      {refuelling === true && (
        <span
          data-testid="lantern-refuel-fill"
          aria-hidden
          className="absolute inset-x-0 bottom-0 border-t border-fire-300/80 bg-fire-400/35"
          style={{ height: `${Math.min(refuelProgress, 1) * 100}%` }}
        />
      )}
      <span className={`absolute top-0.5 left-1 z-10 text-[10px] leading-3 font-semibold ${hintClass}`} aria-hidden>
        {hint}
      </span>
      {item !== null && (
        <img
          src={imageOf(item)}
          alt={t(`item.${item.kind}`)}
          draggable={false}
          className="absolute inset-1 z-10 size-11 object-contain"
        />
      )}
      {item !== null && item.kind !== 'lantern' && (
        <span
          data-testid={`inventory-${item.kind}`}
          className={`absolute right-1 bottom-0 z-10 text-body font-bold tabular-nums [text-shadow:0_1px_2px_#000,0_0_3px_#000] ${item.full ? 'text-fire-300' : 'text-snow'}`}
        >
          {item.count}
        </span>
      )}
      {item !== null && item.kind === 'lantern' && (
        <span
          role="progressbar"
          aria-label={t('hud.lanternDurability')}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(item.durability * 100)}
          className="absolute inset-x-1.5 bottom-1 z-10 flex gap-0.5"
        >
          {Array.from({ length: TORCH.maxWood }, (_, segmentIndex) => {
            const fill = Math.min(Math.max(item.durability * TORCH.maxWood - segmentIndex, 0), 1);
            return (
              <span key={segmentIndex} className="h-1 flex-1 overflow-hidden rounded-full bg-night-950">
                <span
                  className={`block h-full rounded-full ${durabilityColor(item.durability, item.needsSpark === true)}`}
                  style={{ width: `${fill * 100}%` }}
                />
              </span>
            );
          })}
        </span>
      )}
    </li>
  );
}

export default function Hotbar({
  items,
  refuelProgress = 0,
}: {
  items: (HotbarItem | null)[];
  refuelProgress?: number;
}) {
  const slotHints = ['Q', 'E·R', t('hud.rightClick')];
  return (
    <ol
      aria-label={t('hud.inventory')}
      className="pointer-events-none fixed bottom-4 left-1/2 flex -translate-x-1/2 gap-1 rounded-md border border-snow/10 bg-night-950/85 p-1.5 font-sans select-none"
    >
      {Array.from({ length: HOTBAR_SLOTS }, (_, i) => (
        <Slot
          key={i}
          item={items[i] ?? null}
          hint={slotHints[i] ?? `${i + 1}`}
          refuelProgress={i === 0 ? refuelProgress : 0}
        />
      ))}
    </ol>
  );
}
