import type { HeldKeys } from "./movement.ts";
import type { WorldInstance } from './world.ts';

// Shared interaction contract; the engine runs on the server (apps/server/src/realtime/interaction.ts).
// Interactable objects are WorldInstances in Room.instances, each with an interactions Map; this is how
// every gameplay object hook (campfire, future trees/chests) is added.
// Each server tick, the overlapped instance becomes the player's target. Holding a key whose `condition`
// passes fills `strokeDuration` ms; any release/target-loss/failed-condition resets it. On completion,
// `run(context, player, target)` is called once and is the only place interaction side effects belong.
// Clients never run interaction logic; they only render PlayerInteractionState from snapshots.

// Keys that can activate an interaction; same keys the client sends as held input (WASD + E).
export type InteractionKey = keyof HeldKeys;

// One interaction per activation key on a given WorldInstance. Insertion order is the order the server checks.
export type InstanceInteractions<TContext = unknown, TPlayer = unknown> = Map<
  InteractionKey,
  Interaction<TContext, TPlayer>
>;

//credit to @makrofaj67
// Single interaction definition attached to a WorldInstance.
// Server calls `condition` frequently (every tick while starting/continuing) so keep it cheap and side-effect free.
export interface Interaction<TContext = unknown, TPlayer = unknown> {
  id: string; // unique interaction name, useful for logs/analytics (e.g. "campfire-feed-wood")
  targetKind: string; // kind of the owning WorldInstance (e.g. "campfire")
  strokeDuration: number; // ms the key must be held continuously; 0 fires immediately
  key: InteractionKey; // activation key; should match the key used in InstanceInteractions
  condition?: (
    context: TContext,
    player: TPlayer,
    target: WorldInstance<TContext, TPlayer>,
  ) => boolean; // optional gate checked before starting and on every tick while holding
  run: (
    context: TContext,
    player: TPlayer,
    target: WorldInstance<TContext, TPlayer>,
  ) => void; // called once after the key is held for strokeDuration ms; mutate room/player state here
}

// Per-player interaction info included in every GameSnapshot.
// null interactionTarget means the player is not overlapping any WorldInstance.
export interface PlayerInteractionState {
  targetId: string; // WorldInstance.id currently overlapped
  kind: string; // WorldInstance.kind, clients use this to decide which prompt to show
  progress: number; // 0..1 normalized fill of strokeDuration, derived from the server's strokeAmountMs
}
