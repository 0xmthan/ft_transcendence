import { FIRE, MAP, type PlayerState, type Position } from '@ft/shared';
import { OTHER_COLOR, SELF_COLOR } from '../game/entities/Player.ts';
import Card from './Card.tsx';

const percent = ({ x, y }: Position) => ({ left: `${(x / MAP.width) * 100}%`, top: `${(y / MAP.height) * 100}%` });

// the whole map, north up.. small enemies are left out on purpose
export default function Minimap({
  players,
  userId,
  showOthers,
}: {
  players: PlayerState[];
  userId: number;
  showOthers: boolean; // off in a duel, or the opponent could never hide
}) {
  const self = players.find((player) => player.userId === userId);
  const others = showOthers ? players.filter((player) => player.userId !== userId) : [];

  return (
    <Card
      data-testid="minimap"
      role="img"
      aria-label="Minimap"
      className="relative size-36 self-end overflow-hidden backdrop-blur-sm"
    >
      <Dot at={FIRE} color="var(--color-fire-500)" className="size-3" />
      {others.map((player) => (
        <Dot
          key={player.userId}
          at={player}
          color={OTHER_COLOR}
          className={`size-2.5 ${player.connected ? '' : 'opacity-40'}`}
        />
      ))}
      {self !== undefined && <Dot at={self} color={SELF_COLOR} className="size-2.5 ring-2 ring-snow" />}
    </Card>
  );
}

function Dot({ at, color, className }: { at: Position; color: string; className: string }) {
  return (
    <span
      className={`absolute -translate-1/2 rounded-full ${className}`}
      style={{ ...percent(at), backgroundColor: color }}
    />
  );
}
