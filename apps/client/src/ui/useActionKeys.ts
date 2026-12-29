import { useEffect, useEffectEvent, useState } from 'react';
import { HOTBAR_SLOTS, LANTERN_SLOT, type HotbarSlot, type Signal } from '@ft/shared';
import { requestSignal, SIGNALS } from '../game/input/signals.ts';

export const WHEEL_RADIUS = 130;
export const WHEEL_INNER_RADIUS = 42;

const WHEEL_KEY = 'KeyQ';
const MIDDLE_BUTTON = 1;
// px the mouse has to move before it picks anything, so a plain click never sends
const MIN_DRAG = 8;

export interface Wheel {
  x: number;
  y: number;
  // what letting go sends, null cancels
  picked: Signal | null;
}

const keepInside = (value: number, size: number) =>
  Math.min(Math.max(value, WHEEL_RADIUS + 8), Math.max(size - WHEEL_RADIUS - 8, WHEEL_RADIUS + 8));

function signalAt(dx: number, dy: number): Signal | null {
  if (Math.hypot(dx, dy) < WHEEL_INNER_RADIUS) return null;
  const turns = Math.atan2(dx, -dy) / (Math.PI * 2); // 0 is up, clockwise
  return SIGNALS[Math.round((turns + 1) * SIGNALS.length) % SIGNALS.length];
}

// number keys send signals while the wheel is open and pick slots otherwise.. the same slot again empties the hand
// the lantern is in the other hand, so its slot turns it on and off
export function useActionKeys(selected: HotbarSlot, onSelect: (slot: HotbarSlot) => void, onToggleLantern: () => void) {
  const [wheel, setWheel] = useState<Wheel | null>(null);
  const pickSlot = useEffectEvent((slot: number) => {
    if (slot === LANTERN_SLOT) onToggleLantern();
    else onSelect(slot === selected ? null : slot);
  });

  useEffect(() => {
    let open: (Wheel & { by: 'mouse' | 'key'; startX: number; startY: number }) | null = null;
    const update = (next: typeof open) => {
      open = next;
      setWheel(next);
    };
    const close = () => update(null);

    const onMouseDown = (event: MouseEvent) => {
      if (event.button !== MIDDLE_BUTTON) return;
      event.preventDefault(); // no autoscroll
      if (open !== null) return;
      const { clientX: startX, clientY: startY } = event;
      const x = keepInside(startX, window.innerWidth);
      const y = keepInside(startY, window.innerHeight);
      update({ by: 'mouse', x, y, startX, startY, picked: null });
    };
    const onMouseMove = ({ clientX, clientY }: MouseEvent) => {
      if (open?.by !== 'mouse') return;
      const moved = Math.hypot(clientX - open.startX, clientY - open.startY) >= MIN_DRAG;
      const picked = moved ? signalAt(clientX - open.x, clientY - open.y) : null;
      if (picked !== open.picked) update({ ...open, picked });
    };
    const onMouseUp = (event: MouseEvent) => {
      if (event.button !== MIDDLE_BUTTON || open?.by !== 'mouse') return;
      if (open.picked !== null) requestSignal(open.picked);
      close();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.code === WHEEL_KEY && open === null) {
        const [x, y] = [window.innerWidth / 2, window.innerHeight / 2];
        update({ by: 'key', x, y, startX: x, startY: y, picked: null });
        return;
      }
      const number = /^Digit([1-9])$/.exec(event.code)?.[1];
      if (number === undefined) return;
      const index = Number(number) - 1;
      if (open === null) {
        if (index < HOTBAR_SLOTS) pickSlot(index);
      } else if (index < SIGNALS.length) {
        requestSignal(SIGNALS[index]);
        close();
      }
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.code === WHEEL_KEY && open?.by === 'key') close();
    };

    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', close);
    return () => {
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', close);
    };
  }, []);

  return wheel;
}
