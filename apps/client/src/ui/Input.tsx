import { useId, type ComponentProps } from 'react';

// labelled text field with its error under it; error={true} marks it invalid when the caller shows the message itself
export default function Input({
  label,
  error,
  className = 'text-body',
  ...input
}: ComponentProps<'input'> & { label: string; error?: string | boolean | null }) {
  const errorId = useId();
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-caption tracking-wide text-snow/60">{label}</span>
      <input
        {...input}
        aria-invalid={error ? true : undefined}
        aria-describedby={typeof error === 'string' && error ? errorId : undefined}
        className={`rounded-md border bg-night-950/70 px-4 py-3 text-snow outline-none select-text focus-visible:ring-2 ${error ? 'border-ember-400/60 focus:border-ember-400 focus-visible:ring-ember-400/40' : 'border-snow/10 focus:border-snow/30 focus-visible:ring-frost-400/40'} ${className}`}
      />
      {typeof error === 'string' && error && (
        <span id={errorId} className="text-caption text-ember-400">
          {error}
        </span>
      )}
    </label>
  );
}
