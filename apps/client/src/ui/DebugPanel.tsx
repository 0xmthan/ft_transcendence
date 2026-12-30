import { useSyncExternalStore, type ReactNode } from 'react';
import { PLACES, type DebugWorld, type TemperatureMode } from '../game/debug/DebugWorld.ts';
import { FIRE_LEVELS } from '../game/world/FireArt.ts';
import Card from './Card.tsx';
import { HudView } from './PlayerHud.tsx';

const TEMPERATURES: TemperatureMode[] = ['normal', 'warm', 'frozen'];

function Chip({
  onClick,
  pressed,
  disabled,
  children,
}: {
  onClick: () => void;
  pressed?: boolean; // only for buttons that stay on
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      className={`cursor-pointer rounded border px-2 py-1 text-caption capitalize focus-visible:ring-2 focus-visible:ring-frost-400 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 ${pressed ? 'border-fire-500 text-fire-300' : 'border-snow/20 text-snow hover:border-snow/30'}`}
    >
      {children}
    </button>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label} className="flex flex-col gap-1.5">
      <span className="text-caption text-snow/60">{label}</span>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

export default function DebugPanel({ world }: { world: DebugWorld }) {
  const view = useSyncExternalStore(world.subscribe, world.getView);

  return (
    <>
      <HudView hud={view} onSelectSlot={world.selectSlot} onSetLantern={world.setLantern} />
      <Card className="fixed top-4 left-4 flex w-60 flex-col gap-3 p-3 font-sans text-snow select-none">
        <div className="flex justify-between text-caption">
          <span className="font-semibold">Debug world</span>
          <span className="text-snow/60 tabular-nums">
            x {view.x}, y {view.y}
          </span>
        </div>
        <Row label="Go to">
          {Object.entries(PLACES).map(([name, position]) => (
            <Chip key={name} onClick={() => world.teleport(position)}>
              {name}
            </Chip>
          ))}
        </Row>
        <Row label="Temperature">
          {TEMPERATURES.map((mode) => (
            <Chip key={mode} pressed={view.temperature === mode} onClick={() => world.setTemperature(mode)}>
              {mode}
            </Chip>
          ))}
        </Row>
        <Row label={`Bots (${view.botCount})`}>
          <Chip disabled={!view.canAddBot} onClick={() => world.addBot()}>
            Add
          </Chip>
          <Chip disabled={view.botCount === 0} onClick={() => world.removeBots()}>
            Remove all
          </Chip>
        </Row>
        <Row label="Items">
          <Chip onClick={() => world.dropResource('wood')}>Drop wood</Chip>
          <Chip onClick={() => world.dropResource('stone')}>Drop stone</Chip>
          <Chip onClick={() => world.emptyInventory()}>Empty bag</Chip>
        </Row>
        <Row label={`Enemies (${view.enemyCount})`}>
          <Chip onClick={() => world.spawnEnemy('mite')}>Add mite</Chip>
          <Chip onClick={() => world.spawnEnemy('stalker')}>Add stalker</Chip>
          <Chip disabled={view.enemyCount === 0} onClick={() => world.clearEnemies()}>
            Remove all
          </Chip>
        </Row>
        <Row label="Time">
          {(['day', 'night'] as const).map((phase) => (
            <Chip key={phase} pressed={view.round.phase === phase} onClick={() => world.setPhase(phase)}>
              {phase}
            </Chip>
          ))}
        </Row>
        <Row label="Fire level">
          {Array.from({ length: FIRE_LEVELS }, (_, i) => i + 1).map((level) => (
            <Chip key={level} pressed={view.fire.level === level} onClick={() => world.setFireLevel(level)}>
              {level}
            </Chip>
          ))}
        </Row>
        <Row label="Show">
          <Chip pressed={view.hitboxes} onClick={() => world.toggleHitboxes()}>
            Hitboxes
          </Chip>
        </Row>
      </Card>
    </>
  );
}
