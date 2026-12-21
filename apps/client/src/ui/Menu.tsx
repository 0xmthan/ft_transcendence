import type { ReactNode } from 'react';

// topLeft: navigation (back); topRight: account (username, log out)
export function MenuScreen({
  open,
  topLeft,
  topRight,
  footer,
  children,
}: {
  open: boolean;
  topLeft?: ReactNode;
  topRight?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div
      inert={!open}
      className={`relative flex h-full w-full flex-col overflow-y-auto select-none bg-linear-[105deg] from-night-950 from-10% via-night-950/70 via-20% to-transparent to-35% px-10 py-8 font-sans text-snow transition-opacity duration-500 ease-out max-sm:bg-night-950/95 max-sm:bg-none sm:px-14 ${open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'}`}
    >
      <div
        className="pointer-events-none absolute inset-0 bg-linear-[285deg] from-night-950 from-10% via-night-950/70 via-20% to-transparent to-35% max-sm:hidden"
        aria-hidden
      />
      <div className="relative flex min-h-6 items-center justify-between gap-4 pb-8">
        <div className="flex items-center gap-4">{topLeft}</div>
        <div className="flex items-center gap-4">{topRight}</div>
      </div>
      <nav className="relative flex flex-1 flex-col justify-center gap-3">{children}</nav>
      {footer && <footer className="relative pt-6">{footer}</footer>}
    </div>
  );
}
