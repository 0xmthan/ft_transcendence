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

// keyboard shortcut badge; hidden on touch screens, which have no keyboard
export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="rounded border border-snow/20 px-1.5 py-0.5 font-sans text-[11px] font-medium tracking-normal text-snow/50 normal-case pointer-coarse:hidden">
      {children}
    </kbd>
  );
}

export function MenuButton({
  onClick,
  type = 'button',
  hint,
  disabled = false,
  children,
}: {
  onClick?: () => void;
  type?: 'button' | 'submit';
  hint?: string;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      className="flex w-full max-w-xs cursor-pointer items-center gap-4 rounded-md border border-snow/10 bg-night-950 h-14 px-8 text-left font-display text-label font-semibold tracking-menu text-snow uppercase shadow-[inset_0_1px_0_rgb(243_246_250/0.08)] hover:border-snow/25 focus-visible:ring-2 focus-visible:ring-snow/60 focus-visible:outline-none disabled:cursor-wait disabled:opacity-60"
      onClick={onClick}
    >
      <span className="[text-box:trim-both_cap_alphabetic]">{children}</span>
      {hint && <Kbd>{hint}</Kbd>}
    </button>
  );
}

export function TextButton({
  onClick,
  active = true,
  hint,
  children,
}: {
  onClick: () => void;
  active?: boolean;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className={`flex cursor-pointer items-center gap-3 font-display text-body tracking-label uppercase hover:text-snow focus-visible:text-snow focus-visible:outline-none ${active ? 'text-snow' : 'text-snow/60'}`}
      onClick={onClick}
    >
      {children}
      {hint && <Kbd>{hint}</Kbd>}
    </button>
  );
}
