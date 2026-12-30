const TONES = {
  self: 'bg-frost-400 text-night-950', // same colors as the players in the game
  other: 'bg-moss-400 text-night-950',
  away: 'bg-night-700 text-snow/60',
};

// first letter of the username in a circle; the name is always shown next to it
export default function Avatar({ name, tone = 'other' }: { name: string; tone?: keyof typeof TONES }) {
  return (
    <span
      className={`grid size-7 shrink-0 place-items-center rounded-full font-display text-caption font-semibold uppercase ${TONES[tone]}`}
      lang="en" // usernames are ASCII.. Turkish uppercase would turn i into İ
      aria-hidden
    >
      {name.charAt(0)}
    </span>
  );
}
