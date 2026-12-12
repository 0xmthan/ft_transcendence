import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Kbd } from './Menu.tsx';

export default function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);

  // move focus into the popup
  useEffect(() => {
    closeRef.current?.focus();
  }, [title]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      onClose();
    };
    window.addEventListener('keydown', onKeyDown, { capture: true });
    return () => window.removeEventListener('keydown', onKeyDown, { capture: true });
  }, [onClose]);

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-50 grid place-items-center bg-black/80 p-6 font-sans text-white select-none"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="flex max-h-full w-full max-w-3xl flex-col gap-6 overflow-y-auto rounded-md border border-white/10 bg-black p-8"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4">
          <h2 id={titleId} className="font-display text-2xl font-semibold tracking-wide">
            {title}
          </h2>
          <button
            ref={closeRef}
            type="button"
            className="flex cursor-pointer items-center gap-3 font-display text-sm tracking-[0.2em] text-white/40 uppercase hover:text-white focus-visible:text-white focus-visible:outline-none"
            onClick={onClose}
          >
            Close
            <Kbd>Esc</Kbd>
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
