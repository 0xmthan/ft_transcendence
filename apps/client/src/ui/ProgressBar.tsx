const TONES = {
  fire: 'bg-fire-500',
  frost: 'bg-frost-400',
  danger: 'bg-ember-400',
};

// value goes from 0 to 1
export default function ProgressBar({
  value,
  label,
  tone = 'fire',
  className = 'w-full',
}: {
  value: number;
  label: string;
  tone?: keyof typeof TONES;
  className?: string;
}) {
  const percent = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      className={`h-1.5 overflow-hidden rounded-full bg-snow/10 ${className}`}
    >
      <div
        className={`h-full rounded-full transition-[width] duration-300 ease-linear ${TONES[tone]}`}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}
