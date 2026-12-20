import type { ComponentProps } from 'react';

// the dark panel every floating surface sits on
export default function Card({ className = '', ...div }: ComponentProps<'div'>) {
  return <div {...div} className={`rounded-md border border-snow/10 bg-night-950/85 ${className}`} />;
}
