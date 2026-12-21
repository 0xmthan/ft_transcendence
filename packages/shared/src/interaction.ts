//TODO interactions Guide

//credit to @makrofaj67
export interface Interactable {
  id: string;
  kind: string; //string is used instead of a custom type, because there could be a very wide variety of interactables.
  x: number;
  y: number;
  strokeDuration: number; //hold the key duration (ms) for intraction
}

export interface PlayerInteractionState {
  targetId: string;
  kind: string;
  progress: number; // abstraciton of Interactable.strokeDuration for client
}
