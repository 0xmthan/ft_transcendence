import type { ReactNode } from 'react';

export function MenuScreen({ open, children }: { open: boolean; children: ReactNode }) {
  return (
    <div
      inert={!open}
      className={`relative flex h-full w-full flex-col bg-linear-[105deg] from-black from-10% via-black/70 via-20% to-transparent to-35% px-10 py-12 font-sans text-white transition-opacity duration-500 ease-out max-sm:bg-black/95 max-sm:bg-none sm:px-14 ${open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'}`}
    >
      <div
        className="pointer-events-none absolute inset-0 bg-linear-[285deg] from-black from-10% via-black/70 via-20% to-transparent to-35% max-sm:hidden"
        aria-hidden
      />
      <nav className="relative flex flex-1 flex-col justify-center gap-3">{children}</nav>
    </div>
  );
}

export function MenuButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      className="w-full max-w-xs cursor-pointer rounded-md border border-white/10 bg-black px-8 py-4 text-left font-display text-base font-semibold tracking-[0.25em] text-white uppercase shadow-[inset_0_1px_0_rgb(255_255_255/0.08)] hover:border-white/25 focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:outline-none"
      onClick={onClick}
    >
      {children}
    </button>
  );
}
