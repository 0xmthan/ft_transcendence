import { FIRE, MAP, type PlayerState, type Position } from '@ft/shared';
import { OTHER_COLOR, SELF_COLOR } from '../game/entities/Player.ts';
import Card from './Card.tsx';

// world px visible across the minimap in 1v1 so the active fire circle fills the frame cleanly
const DUEL_VIEW_SIZE = 1300;
const EDGE_MARGIN_PERCENT = 4;
const DUEL_SELF_COLOR = '#22c55e';
const DUEL_OPPONENT_COLOR = '#ef4444';

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function toPositionStyle(position: Position, zoomedToArena: boolean): { left: string; top: string } {
  if (zoomedToArena === true) {
    const halfSpan = DUEL_VIEW_SIZE / 2;
    const rawLeft = ((position.x - (FIRE.x - halfSpan)) / DUEL_VIEW_SIZE) * 100;
    const rawTop = ((position.y - (FIRE.y - halfSpan)) / DUEL_VIEW_SIZE) * 100;
    const left = clamp(rawLeft, EDGE_MARGIN_PERCENT, 100 - EDGE_MARGIN_PERCENT);
    const top = clamp(rawTop, EDGE_MARGIN_PERCENT, 100 - EDGE_MARGIN_PERCENT);
    return { left: `${left}%`, top: `${top}%` };
  }

  return {
    left: `${(position.x / MAP.width) * 100}%`,
    top: `${(position.y / MAP.height) * 100}%`,
  };
}

function DeathCircleOverlay({ safeRadius }: { safeRadius: number }) {
  const safePercentRadius = Math.max(0, (safeRadius / DUEL_VIEW_SIZE) * 100);

  return (
    <svg
      data-testid="minimap-death-zone"
      viewBox="0 0 100 100"
      className="pointer-events-none absolute inset-0 size-full"
      aria-hidden
    >
      {safePercentRadius > 0 && (
        <circle cx="50" cy="50" r={safePercentRadius} strokeWidth="1.5" className="fill-fire-400/40 stroke-fire-500" />
      )}
    </svg>
  );
}

function Dot({
  at,
  color,
  className,
  zoomedToArena,
}: {
  at: Position;
  color: string;
  className: string;
  zoomedToArena: boolean;
}) {
  return (
    <span
      className={`absolute -translate-1/2 rounded-full ${className}`}
      style={{ ...toPositionStyle(at, zoomedToArena), backgroundColor: color }}
    />
  );
}

// bottom-right minimap: full map in co-op, or dark arena with active amber safe circle in 1v1
export default function Minimap({
  players,
  userId,
  showOthers,
  safeRadius = null,
}: {
  players: PlayerState[];
  userId: number;
  showOthers: boolean;
  safeRadius?: number | null;
}) {
  const self = players.find((player) => player.userId === userId);
  let others: PlayerState[] = [];
  if (showOthers === true) {
    others = players.filter((player) => player.userId !== userId);
  }
  const zoomedToArena = safeRadius !== null;
  let fireDotClass = 'size-3';
  if (safeRadius === 0) {
    fireDotClass = 'size-3 opacity-30';
  }
  let selfColor = SELF_COLOR;
  let otherColor = OTHER_COLOR;
  let otherBaseClass = 'size-2.5';
  if (zoomedToArena === true) {
    selfColor = DUEL_SELF_COLOR;
    otherColor = DUEL_OPPONENT_COLOR;
    otherBaseClass = 'size-2.5 ring-2 ring-snow';
  }

  let sizeClass = 'size-36 self-end';
  if (zoomedToArena === true) {
    sizeClass = 'size-44';
  }

  return (
    <Card
      data-testid="minimap"
      role="img"
      aria-label="Minimap"
      className={`relative overflow-hidden backdrop-blur-sm ${sizeClass}`}
    >
      {safeRadius !== null && <DeathCircleOverlay safeRadius={safeRadius} />}
      <Dot at={FIRE} color="var(--color-fire-500)" className={fireDotClass} zoomedToArena={zoomedToArena} />
      {others.map((player) => {
        let otherClass = otherBaseClass;
        if (player.connected === false) {
          otherClass = `${otherBaseClass} opacity-40`;
        }
        return (
          <Dot
            key={player.userId}
            at={player}
            color={otherColor}
            className={otherClass}
            zoomedToArena={zoomedToArena}
          />
        );
      })}
      {self !== undefined && (
        <Dot at={self} color={selfColor} className="size-2.5 ring-2 ring-snow" zoomedToArena={zoomedToArena} />
      )}
    </Card>
  );
}
