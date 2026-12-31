import { useState } from 'react';

const TONES = {
  self: 'bg-frost-400 text-night-950', // same colors as the players in the game
  other: 'bg-moss-400 text-night-950',
  away: 'bg-night-700 text-snow/60',
};
const SIZES = { small: 'size-7 text-caption', large: 'size-16 text-title' };

// the picture of the user, or the first letter of the username; the name is always shown next to it
export default function Avatar({
  name,
  avatar,
  tone = 'other',
  size = 'small',
}: {
  name: string;
  avatar: string | null;
  tone?: keyof typeof TONES;
  size?: keyof typeof SIZES;
}) {
  const [broken, setBroken] = useState<string | null>(null);

  if (avatar !== null && avatar !== broken) {
    return (
      <img
        src={`/api/avatars/${avatar}`}
        alt=""
        className={`shrink-0 rounded-full object-cover ${SIZES[size]} ${tone === 'away' ? 'opacity-50' : ''}`}
        onError={() => setBroken(avatar)}
      />
    );
  }

  return (
    <span
      className={`grid shrink-0 place-items-center rounded-full font-display font-semibold uppercase ${SIZES[size]} ${TONES[tone]}`}
      lang="en" // usernames are ASCII.. Turkish uppercase would turn i into İ
      aria-hidden
    >
      {name.charAt(0)}
    </span>
  );
}
