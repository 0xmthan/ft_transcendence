import { HOTBAR_SLOTS } from '@ft/shared';
import lanternLit from '../assets/items/lantern-lit.png';
import lanternOut from '../assets/items/lantern-out.png';
import stone from '../assets/items/stone.png';
import wood from '../assets/items/wood.png';

// durability goes from 0 to 1
export type HotbarItem =
  { kind: 'lantern'; durability: number; lit: boolean } | { kind: 'wood' | 'stone'; count: number; full: boolean };

function imageOf(item: HotbarItem) {
  if (item.kind === 'lantern') return item.lit ? lanternLit : lanternOut;
  return item.kind === 'wood' ? wood : stone;
}

function durabilityColor(durability: number) {
  if (durability > 0.5) return 'bg-moss-400';
  return durability > 0.2 ? 'bg-fire-400' : 'bg-ember-400';
}

function Slot({ item, number, selected }: { item: HotbarItem | null; number: number; selected: boolean }) {
  return (
    <li
      aria-current={selected}
      className={`relative size-14 rounded border-2 ${selected ? 'border-fire-400 bg-night-700/90 shadow-[0_0_14px_rgba(255,165,58,0.45)]' : 'border-snow/15 bg-night-800/80'}`}
    >
      <span
        className={`absolute top-0.5 left-1 text-[10px] leading-3 font-semibold ${selected ? 'text-fire-300' : 'text-snow/50'}`}
        aria-hidden
      >
        {number}
      </span>
      {item !== null && (
        <img
          src={imageOf(item)}
          alt={item.kind}
          draggable={false}
          className="absolute inset-1 size-11 object-contain"
        />
      )}
      {item !== null && item.kind !== 'lantern' && (
        <span
          data-testid={`inventory-${item.kind}`}
          className={`absolute right-1 bottom-0 text-body font-bold tabular-nums [text-shadow:0_1px_2px_#000,0_0_3px_#000] ${item.full ? 'text-fire-300' : 'text-snow'}`}
        >
          {item.count}
        </span>
      )}
      {item !== null && item.kind === 'lantern' && (
        <span
          role="progressbar"
          aria-label="Lantern durability"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(item.durability * 100)}
          className="absolute inset-x-1.5 bottom-1 h-1 overflow-hidden rounded-full bg-night-950"
        >
          <span
            className={`block h-full rounded-full ${durabilityColor(item.durability)}`}
            style={{ width: `${item.durability * 100}%` }}
          />
        </span>
      )}
    </li>
  );
}

export default function Hotbar({ items, selected }: { items: (HotbarItem | null)[]; selected: number | null }) {
  return (
    <ol
      aria-label="Inventory"
      className="pointer-events-none fixed bottom-4 left-1/2 flex -translate-x-1/2 gap-1 rounded-md border border-snow/10 bg-night-950/85 p-1.5 font-sans select-none"
    >
      {Array.from({ length: HOTBAR_SLOTS }, (_, i) => (
        <Slot key={i} item={items[i] ?? null} number={i + 1} selected={i === selected} />
      ))}
    </ol>
  );
}
