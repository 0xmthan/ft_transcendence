import type { ReactNode } from 'react';

// keyboard shortcut badge; hidden on touch screens, which have no keyboard
export default function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="rounded border border-snow/20 px-1.5 py-0.5 font-sans text-[11px] font-medium tracking-normal text-snow/60 normal-case pointer-coarse:hidden">
      {children}
    </kbd>
  );
}
