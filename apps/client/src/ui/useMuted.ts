import { useState } from 'react';

const STORAGE_KEY = 'muted';

// kept in this browser, so a refresh doesn't turn the sound back on
export function useMuted() {
  const [muted, setMuted] = useState(() => localStorage.getItem(STORAGE_KEY) === 'true');

  const toggle = () => {
    localStorage.setItem(STORAGE_KEY, String(!muted));
    setMuted(!muted);
  };

  return { muted, toggle };
}
