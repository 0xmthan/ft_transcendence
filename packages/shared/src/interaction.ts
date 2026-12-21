import type { HeldKeys } from "./movement.ts";
import type { WorldInstance } from './world.ts';

//TODO interactions Guide

export type InteractionKey = keyof HeldKeys;

export type InstanceInteractions<TContext = unknown, TPlayer = unknown> = Map<
  InteractionKey,
  Interaction<TContext, TPlayer>
>;

//credit to @makrofaj67
export interface Interaction<TContext = unknown, TPlayer = unknown> {
  id: string;
  targetKind: string;
  strokeDuration: number; //hold the key duration (ms) for intraction
  key: InteractionKey; //key for activating interaciton
  condition?: (
    context: TContext,
    player: TPlayer,
    target: WorldInstance<TContext, TPlayer>,
  ) => boolean;  //function that checks the condition for initiating the interaction
  run: (
    context: TContext,
    player: TPlayer,
    target: WorldInstance<TContext, TPlayer>,
  ) => void; //funciton when key pressed
}
//mainscene'e de instances diye bir set ekliyeceğim. bu nun içinde instance olucak

export interface PlayerInteractionState {
  targetId: string;
  kind: string;
  progress: number; // 0..1 normalized progress for client HUD. abstraciton of Interactable.strokeDuration
}
