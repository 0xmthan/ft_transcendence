import { useSyncExternalStore, type ReactNode } from 'react';
import { FIRE, RESOURCES, TORCH } from '@ft/shared';
import { PLACES, type DebugBotSummary, type DebugWorld, type TemperatureMode } from '../game/debug/DebugWorld.ts';
import Card from './Card.tsx';
import { HudView } from './PlayerHud.tsx';

const TEMPERATURES: TemperatureMode[] = ['normal', 'warm', 'frozen'];

function formatRate(rate: number): string {
  const sign = rate > 0 ? '+' : '';
  return `${sign}${rate.toFixed(1)}/s`;
}

function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex justify-between gap-3 text-caption">
      <span className="text-snow/60">{label}</span>
      <span className="text-right text-snow tabular-nums">{value}</span>
    </div>
  );
}

function TorchControls({
  world,
  userId,
  lit,
  overridden,
}: {
  world: DebugWorld;
  userId: number;
  lit: boolean;
  overridden: boolean;
}) {
  return (
    <>
      <Chip pressed={lit} onClick={() => world.setTorchLit(userId, true)}>
        Light
      </Chip>
      <Chip pressed={!lit} onClick={() => world.setTorchLit(userId, false)}>
        Extinguish
      </Chip>
      <Chip onClick={() => world.refillTorch(userId)}>Refill</Chip>
      <Chip pressed={!overridden} onClick={() => world.resetTorch(userId)}>
        Auto
      </Chip>
    </>
  );
}

function BodyTempControls({
  world,
  userId,
  value,
  mode,
  overridden,
}: {
  world: DebugWorld;
  userId: number;
  value: number;
  mode: TemperatureMode;
  overridden: boolean;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap gap-1.5">
        {TEMPERATURES.map((entry) => (
          <Chip
            key={entry}
            pressed={!overridden && mode === entry}
            onClick={() => world.setTemperatureMode(userId, entry)}
          >
            {entry}
          </Chip>
        ))}
      </div>
      <div className="flex flex-wrap gap-1.5">
        <Chip onClick={() => world.setBodyTemp(userId, value - 10)}>-10</Chip>
        <Chip onClick={() => world.setBodyTemp(userId, value + 10)}>+10</Chip>
        <Chip onClick={() => world.setBodyTemp(userId, FIRE.minTemp)}>0</Chip>
        <Chip onClick={() => world.setBodyTemp(userId, FIRE.maxTemp)}>100</Chip>
        <Chip pressed={!overridden && mode === 'normal'} onClick={() => world.resetBodyTemp(userId)}>
          Auto
        </Chip>
      </div>
    </div>
  );
}

function BotStats({ bot }: { bot: DebugBotSummary }) {
  return (
    <div className="flex w-full flex-col gap-1">
      <Stat label="Position" value={`x ${bot.x}, y ${bot.y}`} />
      <Stat label="Body temp" value={`${bot.body_temp.toFixed(1)} / ${FIRE.maxTemp}`} />
      <Stat label="Body temp rate" value={formatRate(bot.body_temp_rate)} />
      <Stat label="Temp mode" value={bot.bodyTempOverride ? 'manual' : bot.temperatureMode} />
      <Stat label="Exhausted" value={String(bot.exhausted)} />
      <Stat label="Outside fire" value={String(bot.outside_fire)} />
      <Stat
        label="Torch"
        value={`${bot.torch.fuel.toFixed(1)}s / ${TORCH.fuelSeconds}s (${bot.torch.lit ? 'lit' : 'out'}${bot.torchOverride ? ', manual' : ''})`}
      />
      <Stat label="Merged light" value={bot.isMerged ? 'yes' : 'no'} />
      <Stat label="Inventory" value={`wood ${bot.inventory.wood}, stone ${bot.inventory.stone}`} />
      <Stat label="Auto move" value={bot.autoMove ? 'on' : 'off'} />
      <Stat label="Target" value={bot.hasTarget ? 'moving' : 'none'} />
    </div>
  );
}

function Chip({
  onClick,
  pressed,
  disabled,
  children,
}: {
  onClick: () => void;
  pressed?: boolean;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      className={`cursor-pointer rounded border px-2 py-1 text-caption capitalize focus-visible:ring-2 focus-visible:ring-frost-400 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 ${
        pressed ? 'border-fire-500 text-fire-300' : 'border-snow/20 text-snow hover:border-snow/30'
      }`}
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
      <div data-debug-ui className="fixed top-4 left-4 flex items-start gap-3">
        <Card className="flex w-64 flex-col gap-3 p-3 font-sans text-snow select-none">
          <div className="flex justify-between text-caption">
            <span className="font-semibold">Debug world</span>
            <span className="text-snow/60 tabular-nums">
              x {view.x}, y {view.y}
            </span>
          </div>

          <Row label="My stats">
            <div className="flex w-full flex-col gap-1">
              <Stat label="Body temp" value={`${view.body_temp.toFixed(1)} / ${FIRE.maxTemp}`} />
              <Stat label="Body temp rate" value={formatRate(view.body_temp_rate)} />
              <Stat label="Temp mode" value={view.bodyTempOverride ? 'manual' : view.temperatureMode} />
              <Stat label="Exhausted" value={String(view.exhausted)} />
              <Stat label="Outside fire" value={String(view.outsideFire)} />
              <Stat
                label="Torch"
                value={`${view.torch.fuel.toFixed(1)}s / ${TORCH.fuelSeconds}s (${view.torch.lit ? 'lit' : 'out'}${view.torchOverride ? ', manual' : ''})`}
              />
              <Stat label="Merged light" value={view.isMerged ? 'yes' : 'no'} />
              <Stat
                label="Inventory"
                value={`wood ${view.inventory.wood}/${RESOURCES.carryLimit.wood}, stone ${view.inventory.stone}/${RESOURCES.carryLimit.stone}`}
              />
              <Stat label="World drops" value={view.resourceCount} />
            </div>
          </Row>

          <Row label="My torch">
            <TorchControls world={world} userId={world.selfId} lit={view.torch.lit} overridden={view.torchOverride} />
          </Row>

          <Row label="My temp">
            <BodyTempControls
              world={world}
              userId={world.selfId}
              value={view.body_temp}
              mode={view.temperatureMode}
              overridden={view.bodyTempOverride}
            />
          </Row>

          <Row label="Go to">
            {Object.entries(PLACES).map(([name, position]) => (
              <Chip key={name} onClick={() => world.teleport(position)}>
                {name}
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
            <Chip disabled={view.botCount === 0} pressed={view.botsPaused} onClick={() => world.toggleBotsPaused()}>
              {view.botsPaused ? 'Play' : 'Pause'}
            </Chip>
            <Chip disabled={view.botCount === 0} onClick={() => world.gatherBotsNearSelf()}>
              Gather
            </Chip>
            <Chip disabled={view.botCount === 0} onClick={() => world.clearBotTargets()}>
              Stop moves
            </Chip>
          </Row>

          <Row label="Select bot">
            <Chip
              disabled={view.botCount === 0}
              pressed={view.selectedBotId === null}
              onClick={() => world.selectBot(null)}
            >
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

          <Row label="Items">
            <Chip onClick={() => world.dropResource('wood')}>Drop wood</Chip>
            <Chip onClick={() => world.dropResource('stone')}>Drop stone</Chip>
            <Chip onClick={() => world.emptyInventory()}>Empty bag</Chip>
          </Row>

          <Row label="Show">
            <Chip pressed={view.hitboxes} onClick={() => world.toggleHitboxes()}>
              Hitboxes
            </Chip>
            <Chip onClick={() => world.resetAllOverrides()}>Reset overrides</Chip>
          </Row>
        </Card>

        {selectedBot !== null && (
          <Card className="flex w-64 flex-col gap-3 p-3 font-sans text-snow select-none">
            <div className="flex items-center justify-between text-caption">
              <span className="font-semibold">
                {selectedBot.username} <span className="text-snow/60 tabular-nums">(id {selectedBot.userId})</span>
              </span>
              <Chip onClick={() => world.selectBot(null)}>Close</Chip>
            </div>

            <Row label="Bot stats">
              <BotStats bot={selectedBot} />
            </Row>

            <Row label="Bot options">
              <Chip pressed={selectedBot.autoMove} onClick={() => world.toggleBotAutoMove(selectedBot.userId)}>
                Auto move
              </Chip>
              <Chip disabled={!selectedBot.hasTarget} onClick={() => world.clearBotTargets(selectedBot.userId)}>
                Clear target
              </Chip>
            </Row>

            <Row label="Bot temp">
              <BodyTempControls
                world={world}
                userId={selectedBot.userId}
                value={selectedBot.body_temp}
                mode={selectedBot.temperatureMode}
                overridden={selectedBot.bodyTempOverride}
              />
            </Row>

            <Row label="Bot torch">
              <TorchControls
                world={world}
                userId={selectedBot.userId}
                lit={selectedBot.torch.lit}
                overridden={selectedBot.torchOverride}
              />
            </Row>

            <p className="text-caption text-snow/50">Click the map to move this bot.</p>
          </Card>
        )}
      </div>
    </>
  );
}
