import type { Signal } from '@ft/shared';

// in the order of the wheel, clockwise from the top.. the number keys follow it too
export const SIGNALS: Signal[] = ['come', 'danger', 'help', 'wave'];

export const SIGNAL_LABELS: Record<Signal, string> = {
  come: 'Come here!',
  danger: 'Danger!',
  help: "Help, I'm cold!",
  wave: 'Hi!',
};

const listeners = new Set<(signal: Signal) => void>();

// from the signal wheel to the scene, which knows who we are
export function requestSignal(signal: Signal) {
  for (const listener of listeners) listener(signal);
}

export function listenForSignals(listener: (signal: Signal) => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
