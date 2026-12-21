import type { ReactNode } from 'react';

const TONES = {
  neutral: { text: 'text-snow/60', dot: 'bg-snow/50' },
  frost: { text: 'text-frost-200', dot: 'bg-frost-400' },
  success: { text: 'text-moss-400', dot: 'bg-moss-400' },
  warning: { text: 'text-fire-300', dot: 'bg-fire-400' },
  danger: { text: 'text-ember-400', dot: 'bg-ember-400' },
};

export type BadgeTone = keyof typeof TONES;

// short status text; the dot repeats the tone, the text carries the meaning
export default function Badge({
  tone = 'neutral',
  dot = false,
  children,
}: {
  tone?: BadgeTone;
  dot?: boolean;
  children: ReactNode;
}) {
  return (
    <span className={`inline-flex items-center gap-2 text-caption tabular-nums ${TONES[tone].text}`}>
      {dot && <span className={`size-1.5 rounded-full ${TONES[tone].dot}`} aria-hidden />}
      {children}
    </span>
  );
}
