import { useEffect, useId, useRef, type ReactNode } from 'react';
import { t } from '../i18n/index.ts';
import Button from './Button.tsx';
import Card from './Card.tsx';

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
      className="pointer-events-auto fixed inset-0 z-50 grid place-items-center bg-night-950/80 p-6 font-sans text-snow select-none"
      onClick={onClose}
    >
      <Card
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="flex max-h-full w-full max-w-3xl flex-col gap-6 overflow-y-auto p-8"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4">
          <h2 id={titleId} className="font-display text-title font-semibold tracking-wide">
            {title}
          </h2>
          <Button ref={closeRef} variant="text" active={false} hint={t('key.esc')} onClick={onClose}>
            {t('app.close')}
          </Button>
        </div>
        {children}
      </Card>
    </div>
  );
}
