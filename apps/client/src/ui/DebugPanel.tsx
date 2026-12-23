import { useSyncExternalStore, type ReactNode } from 'react';
import { PLACES, type DebugWorld } from '../game/debug/DebugWorld.ts';
import Card from './Card.tsx';
import { HudView } from './PlayerHud.tsx';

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
  const selectedBot = view.bots.find((bot) => bot.userId === view.selectedBotId) ?? null;

  return (
    <>
      <HudView hud={view} />
      <div className="fixed top-4 left-4 flex gap-3">
        <Card className="flex w-64 flex-col gap-3 p-3 font-sans text-snow select-none">
          <div className="flex justify-between text-caption">
            <span className="font-semibold">Debug world</span>
            <span className="text-snow/60 tabular-nums">
              x {view.x}, y {view.y}
            </span>
          </div>
          <div className="text-caption text-snow/80">
            Temp Rate: {view.temp_rate?.toFixed(2) ?? '0.00'}/s | Torch: {view.torch.lit ? 'ON' : 'OFF'} (
            {view.torch.fuel.toFixed(1)}s)
          </div>
          <Row label="Go to">
            {Object.entries(PLACES).map(([name, position]) => (
              <Chip key={name} onClick={() => world.teleport(position)}>
                {name}
              </Chip>
            ))}
          </Row>
          <Row label="Bots">
            <Chip disabled={!view.canAddBot} onClick={() => world.addBot()}>
              Add
            </Chip>
            <Chip disabled={view.botCount === 0} onClick={() => world.removeBots()}>
              Remove all
            </Chip>
            <Chip disabled={view.botCount === 0} pressed={view.botsPaused} onClick={() => world.toggleBotsPaused()}>
              {view.botsPaused ? 'Play' : 'Pause'}
            </Chip>
          </Row>
          <Row label="Select bot">
            <Chip pressed={view.selectedBotId === null} onClick={() => world.selectPlayer(null)}>
              All
            </Chip>
            {view.bots.map((bot) => (
              <Chip
                key={bot.userId}
                pressed={view.selectedBotId === bot.userId}
                onClick={() => world.selectBot(bot.userId)}
              >
                {bot.username}
              </Chip>
            ))}
          </Row>
        </Card>

        {selectedBot !== null && (
          <Card className="flex w-64 flex-col gap-3 p-3 font-sans text-snow select-none">
            <span className="font-semibold">{selectedBot.username} Options</span>
            <div className="text-caption text-snow/80">
              Temp: {selectedBot.body_temp.toFixed(1)} | Fuel: {selectedBot.torch.fuel.toFixed(1)}s
            </div>
            <Chip onClick={() => world.toggleTorch(selectedBot.userId)}>Toggle Torch</Chip>
            <Chip pressed={selectedBot.autoMove} onClick={() => world.toggleBotAutoMove()}>
              Auto move
            </Chip>
            <p className="text-caption text-snow/50">Click map to move bot.</p>
          </Card>
        )}
      </div>
    </>
  );
}
