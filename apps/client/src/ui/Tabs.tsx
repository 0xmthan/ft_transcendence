import type { KeyboardEvent } from 'react';

// tab ids are `${panelId}-tab-${id}`; the panel itself is the caller's, with role="tabpanel"
export const tabId = (panelId: string, id: string) => `${panelId}-tab-${id}`;

export default function Tabs<T extends string>({
  label,
  panelId,
  tabs,
  value,
  onChange,
}: {
  label: string;
  panelId: string;
  tabs: { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
}) {
  // arrow keys move between tabs (WAI-ARIA tabs pattern, automatic activation)
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = tabs.findIndex((tab) => tab.id === value);
    const next = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: tabs.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const tab = tabs[(next + tabs.length) % tabs.length];
    onChange(tab.id);
    document.getElementById(tabId(panelId, tab.id))?.focus();
  };

  return (
    <div role="tablist" aria-label={label} className="flex gap-6" onKeyDown={onKeyDown}>
      {tabs.map((tab) => {
        const selected = tab.id === value;
        return (
          <button
            key={tab.id}
            id={tabId(panelId, tab.id)}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={panelId}
            tabIndex={selected ? 0 : -1}
            className={`cursor-pointer border-b-2 pb-1 font-display text-body tracking-label uppercase hover:text-snow focus-visible:text-snow focus-visible:outline-none ${selected ? 'border-fire-500 text-snow' : 'border-transparent text-snow/60 focus-visible:border-snow/40'}`}
            onClick={() => onChange(tab.id)}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
