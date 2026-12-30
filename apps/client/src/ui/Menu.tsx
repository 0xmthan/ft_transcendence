import type { ReactNode } from 'react';

// showWorld: on small screens the menu keeps to the bottom, so the game stays visible above it
// topLeft: navigation (back); topRight: account (username, log out) and sound
export function MenuScreen({
  open,
  showWorld = false,
  topLeft,
  topRight,
  footer,
  children,
}: {
  open: boolean;
  showWorld?: boolean;
  topLeft?: ReactNode;
  topRight?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div
      inert={!open}
      className={`relative flex h-full w-full flex-col overflow-y-auto select-none bg-linear-[105deg] from-night-950 from-10% via-night-950/70 via-20% to-transparent to-35% px-10 py-8 font-sans text-snow transition-opacity duration-500 ease-out sm:px-14 ${showWorld ? 'max-sm:bg-linear-to-t max-sm:from-night-950 max-sm:from-50% max-sm:to-60%' : 'max-sm:bg-night-950/95 max-sm:bg-none'} ${open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'}`}
    >
      <div
        className="pointer-events-none absolute inset-0 bg-linear-[285deg] from-night-950 from-10% via-night-950/70 via-20% to-transparent to-35% max-sm:hidden"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-linear-to-b from-night-950/90 via-night-950/60 to-transparent max-sm:hidden"
        aria-hidden
      />
      <div className="relative flex min-h-7 flex-wrap items-start justify-between gap-4 pb-8">
        <div className="flex min-h-7 flex-wrap items-center gap-4">{topLeft}</div>
        <div className="ml-auto flex flex-col items-end gap-3">{topRight}</div>
      </div>
      <nav className={`relative flex flex-1 flex-col justify-center gap-3 ${showWorld ? 'max-sm:justify-end' : ''}`}>
        {children}
      </nav>
      {footer && <footer className="relative pt-6">{footer}</footer>}
    </div>
  );
}
