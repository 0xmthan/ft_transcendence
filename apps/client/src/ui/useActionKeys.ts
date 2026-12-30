import { useEffect, useEffectEvent, useState } from 'react';
import type { Signal } from '@ft/shared';
import { requestSignal, SIGNALS } from '../game/input/signals.ts';

export const WHEEL_RADIUS = 130;
export const WHEEL_INNER_RADIUS = 42;

const LANTERN_KEY = 'KeyQ';
const REFUEL_KEY = 'KeyR';
const WHEEL_KEY = 'KeyF';
const REFUEL_HOLD_MS = 600;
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

// Q toggles the lantern, holding R refuels it with 1 wood, F / middle-click opens the signal wheel, and 1-4 send signals
export function useActionKeys(
  onToggleLantern: () => void,
  onRefuelLantern?: () => void,
  canRefuelLantern: boolean = false,
) {
  const [wheel, setWheel] = useState<Wheel | null>(null);
  const [refuelProgress, setRefuelProgress] = useState(0);

  const toggleLantern = useEffectEvent(() => {
    onToggleLantern();
  });
  const completeRefuel = useEffectEvent(() => {
    if (onRefuelLantern !== undefined) {
      onRefuelLantern();
    }
  });
  const canRefuelNow = useEffectEvent(() => {
    return canRefuelLantern === true;
  });

  useEffect(() => {
    let open: (Wheel & { by: 'mouse' | 'key'; startX: number; startY: number }) | null = null;
    let refuelStartAt: number | null = null;
    let refuelRaf: number | null = null;
    let refuelDoneForHold = false;

    const updateWheel = (next: typeof open) => {
      open = next;
      setWheel(next);
    };
    const closeWheel = () => updateWheel(null);

    const cancelRefuel = (resetHoldLock: boolean) => {
      if (refuelRaf !== null) {
        window.cancelAnimationFrame(refuelRaf);
        refuelRaf = null;
      }
      refuelStartAt = null;
      if (resetHoldLock === true) {
        refuelDoneForHold = false;
      }
      setRefuelProgress(0);
    };

    const stepRefuel = () => {
      if (refuelStartAt === null || canRefuelNow() === false || open !== null) {
        cancelRefuel(false);
        return;
      }
      const elapsed = performance.now() - refuelStartAt;
      const ratio = Math.min(elapsed / REFUEL_HOLD_MS, 1);
      if (ratio >= 1) {
        refuelDoneForHold = true;
        cancelRefuel(false);
        completeRefuel();
        return;
      }
      setRefuelProgress(ratio);
      refuelRaf = window.requestAnimationFrame(stepRefuel);
    };

    const onMouseDown = (event: MouseEvent) => {
      if (event.button !== MIDDLE_BUTTON) return;
      event.preventDefault(); // no autoscroll
      if (open !== null) return;
      cancelRefuel(false);
      const { clientX: startX, clientY: startY } = event;
      const x = keepInside(startX, window.innerWidth);
      const y = keepInside(startY, window.innerHeight);
      updateWheel({ by: 'mouse', x, y, startX, startY, picked: null });
    };
    const onMouseMove = ({ clientX, clientY }: MouseEvent) => {
      if (open?.by !== 'mouse') return;
      const moved = Math.hypot(clientX - open.startX, clientY - open.startY) >= MIN_DRAG;
      const picked = moved ? signalAt(clientX - open.x, clientY - open.y) : null;
      if (picked !== open.picked) updateWheel({ ...open, picked });
    };
    const onMouseUp = (event: MouseEvent) => {
      if (event.button !== MIDDLE_BUTTON || open?.by !== 'mouse') return;
      if (open.picked !== null) requestSignal(open.picked);
      closeWheel();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.code === WHEEL_KEY && open === null) {
        cancelRefuel(false);
        const [x, y] = [window.innerWidth / 2, window.innerHeight / 2];
        updateWheel({ by: 'key', x, y, startX: x, startY: y, picked: null });
        return;
      }
      if (event.code === LANTERN_KEY && open === null) {
        toggleLantern();
        return;
      }
      if (event.code === REFUEL_KEY && open === null) {
        if (refuelDoneForHold === false && refuelStartAt === null && canRefuelNow() === true) {
          refuelStartAt = performance.now();
          refuelRaf = window.requestAnimationFrame(stepRefuel);
        }
        return;
      }
      const number = /^Digit([1-9])$/.exec(event.code)?.[1];
      if (number === undefined) return;
      const index = Number(number) - 1;
      if (index < SIGNALS.length) {
        requestSignal(SIGNALS[index]);
        if (open !== null) {
          closeWheel();
        }
      }
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.code === WHEEL_KEY && open?.by === 'key') closeWheel();
      if (event.code === REFUEL_KEY) cancelRefuel(true);
    };
    const onBlur = () => {
      closeWheel();
      cancelRefuel(true);
    };

    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      cancelRefuel(true);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  return { wheel, refuelProgress };
}
