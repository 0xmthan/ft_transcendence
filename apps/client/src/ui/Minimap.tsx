import { FIRE, type PlayerState, type Position } from '@ft/shared';
import { t } from '../i18n/index.ts';
import { OTHER_COLOR, SELF_COLOR } from '../game/entities/Player.ts';
import Card from './Card.tsx';

// world px visible across the minimap so the active play area fills the frame cleanly
const DUEL_VIEW_SIZE = 1300;
const COOP_VIEW_SIZE = 2600;
const EDGE_MARGIN_PERCENT = 4;
const DUEL_SELF_COLOR = '#22c55e';
const DUEL_OPPONENT_COLOR = '#ef4444';

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function toPositionStyle(position: Position, viewSize: number): { left: string; top: string } {
  const halfSpan = viewSize / 2;
  const rawLeft = ((position.x - (FIRE.x - halfSpan)) / viewSize) * 100;
  const rawTop = ((position.y - (FIRE.y - halfSpan)) / viewSize) * 100;
  const left = clamp(rawLeft, EDGE_MARGIN_PERCENT, 100 - EDGE_MARGIN_PERCENT);
  const top = clamp(rawTop, EDGE_MARGIN_PERCENT, 100 - EDGE_MARGIN_PERCENT);
  return { left: `${left}%`, top: `${top}%` };
}

function ArenaRings({ viewSize, warmRadius, isDuel }: { viewSize: number; warmRadius: number; isDuel: boolean }) {
  const warmPercent = Math.max(0, (warmRadius / viewSize) * 100);

  let warmClass = 'fill-fire-400/30 stroke-fire-500';
  if (isDuel === true) {
    warmClass = 'fill-fire-400/40 stroke-fire-500';
  }

  return (
    <svg
      data-testid="minimap-death-zone"
      viewBox="0 0 100 100"
      className="pointer-events-none absolute inset-0 size-full"
      aria-hidden
    >
      {warmPercent > 0 && <circle cx="50" cy="50" r={warmPercent} strokeWidth="1.5" className={warmClass} />}
    </svg>
  );
}

function Dot({ at, color, className, viewSize }: { at: Position; color: string; className: string; viewSize: number }) {
  return (
    <span
      className={`absolute -translate-1/2 rounded-full ${className}`}
      style={{ ...toPositionStyle(at, viewSize), backgroundColor: color }}
    />
  );
}

// bottom-right minimap: zoomed to the active forest/snow clearing in co-op, or tight duel arena in 1v1
export default function Minimap({
  players,
  userId,
  showOthers,
  safeRadius = null,
  fireRadius = null,
}: {
  players: PlayerState[];
  userId: number;
  showOthers: boolean;
  safeRadius?: number | null;
  fireRadius?: number | null;
}) {
  const self = players.find((player) => player.userId === userId);
  let others: PlayerState[] = [];
  if (showOthers === true) {
    others = players.filter((player) => player.userId !== userId);
  }
  const isDuel = safeRadius !== null;
  let viewSize = COOP_VIEW_SIZE;
  let warmRadius = 0;
  if (isDuel === true) {
    viewSize = DUEL_VIEW_SIZE;
    warmRadius = safeRadius;
  } else if (fireRadius !== null) {
    warmRadius = fireRadius;
  }

  let fireDotClass = 'size-3';
  if (warmRadius === 0) {
    fireDotClass = 'size-3 opacity-30';
  }
  let selfColor = SELF_COLOR;
  let otherColor = OTHER_COLOR;
  let otherBaseClass = 'size-2.5';
  if (isDuel === true) {
    selfColor = DUEL_SELF_COLOR;
    otherColor = DUEL_OPPONENT_COLOR;
    otherBaseClass = 'size-2.5 ring-2 ring-snow';
  }

  let sizeClass = 'size-40 self-end';
  if (isDuel === true) {
    sizeClass = 'size-44';
  }

  return (
    <Card
      data-testid="minimap"
      role="img"
      aria-label={t('hud.minimap')}
      className={`relative overflow-hidden backdrop-blur-sm ${sizeClass}`}
    >
      <ArenaRings viewSize={viewSize} warmRadius={warmRadius} isDuel={isDuel} />
      <Dot at={FIRE} color="var(--color-fire-500)" className={fireDotClass} viewSize={viewSize} />
      {others.map((player) => {
        let otherClass = otherBaseClass;
        if (player.connected === false) {
          otherClass = `${otherBaseClass} opacity-40`;
        }
        return <Dot key={player.userId} at={player} color={otherColor} className={otherClass} viewSize={viewSize} />;
      })}
      {self !== undefined && (
        <Dot at={self} color={selfColor} className="size-2.5 ring-2 ring-snow" viewSize={viewSize} />
      )}
    </Card>
  );
}
