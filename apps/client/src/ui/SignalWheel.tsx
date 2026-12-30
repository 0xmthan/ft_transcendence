import type { Signal } from '@ft/shared';
import { SIGNALS } from '../game/input/signals.ts';
import { t } from '../i18n/index.ts';
import Icon, { type IconName } from './Icon.tsx';
import { WHEEL_INNER_RADIUS, WHEEL_RADIUS, type Wheel } from './useActionKeys.ts';

const ICONS: Record<Signal, IconName> = { come: 'users', danger: 'alert', help: 'snowflake', wave: 'user' };
const STEP = (Math.PI * 2) / SIGNALS.length;
const GAP = 3; // px between the sections

// clockwise from the top
const pointAt = (angle: number, radius: number) => [Math.sin(angle) * radius, -Math.cos(angle) * radius];

function sectionPath(index: number) {
  const corner = (side: number, radius: number) =>
    pointAt(index * STEP + side * (STEP / 2 - GAP / radius), radius).join(' ');
  const inner = WHEEL_INNER_RADIUS + GAP;
  return `M${corner(-1, WHEEL_RADIUS)} A${WHEEL_RADIUS} ${WHEEL_RADIUS} 0 0 1 ${corner(1, WHEEL_RADIUS)} L${corner(1, inner)} A${inner} ${inner} 0 0 0 ${corner(-1, inner)}Z`;
}

// the quick signals around a cancel button.. useActionKeys decides what is picked
export default function SignalWheel({ wheel: { x, y, picked } }: { wheel: Wheel }) {
  return (
    <div
      data-testid="signal-wheel"
      className="pointer-events-none fixed z-40 font-sans text-snow select-none"
      style={{ left: x, top: y }}
    >
      <svg
        viewBox={`${-WHEEL_RADIUS} ${-WHEEL_RADIUS} ${WHEEL_RADIUS * 2} ${WHEEL_RADIUS * 2}`}
        className="absolute -translate-x-1/2 -translate-y-1/2 overflow-visible"
        style={{ width: WHEEL_RADIUS * 2, maxWidth: 'none' }}
        aria-hidden
      >
        {SIGNALS.map((signal, index) => (
          <path
            key={signal}
            d={sectionPath(index)}
            strokeWidth={signal === picked ? 2 : 1}
            className={signal === picked ? 'fill-night-700/95 stroke-fire-400' : 'fill-night-950/85 stroke-snow/15'}
          />
        ))}
        <circle
          r={WHEEL_INNER_RADIUS - GAP}
          strokeWidth={picked === null ? 2 : 1}
          className={picked === null ? 'fill-night-700/95 stroke-snow/50' : 'fill-night-950/85 stroke-snow/15'}
        />
      </svg>
      {SIGNALS.map((signal, index) => {
        const [left, top] = pointAt(index * STEP, (WHEEL_RADIUS + WHEEL_INNER_RADIUS) / 2);
        return (
          <div
            key={signal}
            className={`absolute flex w-20 -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-0.5 text-center text-caption font-semibold ${signal === picked ? 'text-fire-300' : ''}`}
            style={{ left, top }}
          >
            <span className="flex items-center gap-1.5">
              <Icon name={ICONS[signal]} className="size-5" />
              <span className="text-snow/50">{index + 1}</span>
            </span>
            {t(`signal.${signal}`)}
          </div>
        );
      })}
      <div className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center text-caption text-snow/70">
        <Icon name="close" />
        {t('signal.cancel')}
      </div>
    </div>
  );
}
