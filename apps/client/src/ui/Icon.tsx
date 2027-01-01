// our own icon set: 24x24 grid, 2px round strokes, drawn in currentColor
const PATHS = {
  arrowLeft: 'M19 12H5m6-6-6 6 6 6',
  chevronLeft: 'm15 5-7 7 7 7',
  chevronRight: 'm9 5 7 7-7 7',
  turnLeft: 'M4 9h11a5 5 0 0 1 0 10h-3M8 5 4 9l4 4',
  turnRight: 'M20 9H9a5 5 0 0 0 0 10h3M16 5l4 4-4 4',
  close: 'M6 6l12 12M18 6 6 18',
  copy: 'M9 9h10v10H9zM5 15V5h10',
  check: 'm5 12 5 5 9-10',
  logOut: 'M15 4h4v16h-4M10 8l-4 4 4 4m-4-4h11',
  logIn: 'M15 4h4v16h-4M10 8l4 4-4 4m4-4H3',
  tent: 'M12 5 3 20h18zm0 0-1.5-2.5M12 5l1.5-2.5M12 12l-4 8m4-8 4 8',
  shirt: 'M8 4 3 7l2 5 2-1v9h10v-9l2 1 2-5-5-3a4 4 0 0 1-8 0z',
  bug: 'M7 13a5 5 0 0 1 10 0v2a5 5 0 0 1-10 0zm2-4.5a3 3 0 0 1 6 0M12 12v8M7 14H3m18 0h-4M7.5 10.5 4 8m12.5 2.5L20 8M7.5 17.5 4 20m12.5-2.5L20 20',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 8a7 7 0 0 1 14 0',
  users:
    'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zm-6 9a6 6 0 0 1 12 0m1-9a3.5 3.5 0 0 0 0-7m2.5 16H21a5 5 0 0 0-3.5-5',
  github:
    'M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22',
  shield: 'M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6z',
  signal: 'M4 20v-3m5 3v-7m5 7V9m5 11V4',
  alert: 'M12 3 2 20h20zm0 6v5m0 3v.01',
  flame: 'M12 21a6 6 0 0 0 6-6c0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-4-2 2-3 5-3 8a6 6 0 0 0 6 6z',
  crown: 'M4 18h16l1-11-5 4-4-6-4 6-5-4z',
  plug: 'M9 3v5m6-5v5M6 8h12v3a6 6 0 0 1-12 0zm6 9v4',
  sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4m0-14.2-1.4 1.4M6.3 17.7l-1.4 1.4',
  moon: 'M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z',
  volume: 'M4 9h4l5-4v14l-5-4H4zm12.5-.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12',
  volumeOff: 'M4 9h4l5-4v14l-5-4H4zm13 .5 5 5m0-5-5 5',
  snowflake: 'M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 2 3-2M9 20l3-2 3 2',
} as const;

export type IconName = keyof typeof PATHS;

// decorative by default; pass a label when the icon is the only content of a control
export default function Icon({
  name,
  label,
  className = 'size-4',
}: {
  name: IconName;
  label?: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
