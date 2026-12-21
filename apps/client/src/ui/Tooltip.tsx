import { useId, useState, type ReactNode } from 'react';

// shown on hover and keyboard focus, hidden again with Esc;
// children get the id to put in aria-describedby
export default function Tooltip({ text, children }: { text: string; children: (describedBy: string) => ReactNode }) {
  const id = useId();
  const [dismissed, setDismissed] = useState(false);

  return (
    <span
      className="group relative inline-flex"
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || dismissed) return;
        event.stopPropagation();
        setDismissed(true);
      }}
      onMouseLeave={() => setDismissed(false)}
      onBlur={() => setDismissed(false)}
    >
      {children(id)}
      <span
        id={id}
        role="tooltip"
        className={`pointer-events-none absolute top-full left-1/2 z-10 mt-2 w-max max-w-56 -translate-x-1/2 rounded border border-snow/10 bg-night-800 px-2.5 py-1.5 font-sans text-caption tracking-normal text-snow normal-case opacity-0 transition-opacity ${dismissed ? '' : 'group-focus-within:opacity-100 group-hover:opacity-100'}`}
      >
        {text}
      </span>
    </span>
  );
}
