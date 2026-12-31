import type { ReactNode, Ref } from 'react';
import Icon, { type IconName } from './Icon.tsx';
import Kbd from './Kbd.tsx';

const VARIANTS = {
  // big menu entry
  menu: 'h-14 w-full max-w-xs gap-4 rounded-md border border-snow/10 bg-night-950 px-8 text-left text-label font-semibold tracking-menu shadow-[inset_0_1px_0_rgb(255_255_255/0.08)] hover:border-snow/25 focus-visible:ring-2 focus-visible:ring-frost-400 disabled:cursor-wait disabled:opacity-60',
  // small inline action
  text: 'gap-3 text-body tracking-label hover:text-snow focus-visible:text-snow focus-visible:underline focus-visible:underline-offset-4 disabled:cursor-not-allowed disabled:opacity-60',
  // third-party sign-in action
  provider:
    'h-14 w-full max-w-xs justify-center gap-3 rounded-md border border-snow/10 bg-night-950 px-4 text-body font-semibold tracking-label shadow-[inset_0_1px_0_rgb(255_255_255/0.08)] hover:border-snow/25 focus-visible:ring-2 focus-visible:ring-frost-400 disabled:cursor-not-allowed disabled:opacity-60',
};

export default function Button({
  variant = 'menu',
  type = 'button',
  onClick,
  hint,
  icon,
  active = true,
  disabled = false,
  describedBy,
  ref,
  children,
}: {
  variant?: keyof typeof VARIANTS;
  type?: 'button' | 'submit';
  onClick?: () => void;
  hint?: string;
  icon?: IconName;
  active?: boolean; // text buttons only: dimmed when false
  disabled?: boolean;
  describedBy?: string;
  ref?: Ref<HTMLButtonElement>;
  children: ReactNode;
}) {
  let iconClassName = 'size-4';
  if (variant === 'menu' || variant === 'provider') {
    iconClassName = 'size-5';
  }

  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled}
      aria-describedby={describedBy}
      className={`flex cursor-pointer items-center font-display uppercase focus-visible:outline-none ${VARIANTS[variant]} ${active ? 'text-snow' : 'text-snow/60'}`}
      onClick={onClick}
    >
      {icon && <Icon name={icon} className={iconClassName} />}
      <span className={variant === 'menu' ? '[text-box:trim-both_cap_alphabetic]' : undefined}>{children}</span>
      {hint && <Kbd>{hint}</Kbd>}
    </button>
  );
}
