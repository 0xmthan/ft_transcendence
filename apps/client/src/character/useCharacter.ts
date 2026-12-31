import { useEffect, useMemo, useState } from 'react';
import type { AuthUser } from '@ft/shared';
import { toFormErrors } from '../auth/apiErrors.ts';
import { useUpdateCharacter } from '../auth/useAuth.ts';
import { FACINGS } from '../game/entities/MenuCharacter.ts';
import type { Customising } from '../game/scenes/MainScene.ts';
import type { MessageKey } from '../i18n/index.ts';
import { bakeCharacter } from './bakery.ts';
import { SHOTS, surprise, type Choice } from './choices.ts';
import {
  codeOf,
  DEFAULT_CHARACTER,
  forgetCharacter,
  fromCharacterHash,
  loadCharacter,
  storeCharacter,
  type CharacterConfig,
} from './config.ts';

const BACK_FACING = 5;

// character.. and the changes to it while the character screen is open
export function useCharacter(user: AuthUser | null) {
  const userId = user?.id ?? null;
  const hash = user?.characterHash ?? null;
  const [guest, setGuest] = useState(loadCharacter);
  const { mutate: upload, mutateAsync: uploadNow } = useUpdateCharacter();
  const saved = useMemo(() => (hash === null ? (guest ?? DEFAULT_CHARACTER) : fromCharacterHash(hash)), [hash, guest]);
  const [draft, setDraft] = useState(saved);
  const [side, setSide] = useState(0);
  // the side picked with the turn buttons..
  // it stays until the screen is opened again
  const [turned, setTurned] = useState<number | null>(null);
  const facing = turned ?? side;
  const [shot, setShot] = useState(SHOTS.full);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<MessageKey | null>(null);

  const customising = useMemo<Customising>(() => ({ config: draft, facing, ...shot }), [draft, facing, shot]);

  // a character made before logging in moves to the account..
  // forgotten here after that, or the next account would get it too
  useEffect(() => {
    if (userId === null || hash !== null || guest === null) return;
    const onSuccess = () => {
      forgetCharacter();
      setGuest(null);
    };
    upload({ characterHash: codeOf(guest) }, { onSuccess });
  }, [userId, hash, guest, upload]);

  const open = () => {
    setDraft(saved);
    setSide(0);
    setTurned(null);
    setShot(SHOTS.full);
    setError(null);
  };

  // brings the part of the character into view that this choice changes
  const lookAt = (choice: Choice) => {
    setShot(SHOTS[choice.shot]);
    setSide(choice.back ? BACK_FACING : 0);
  };

  const surpriseMe = () => {
    change(surprise(draft));
    setShot(SHOTS.full);
    setSide(0);
  };

  const turn = (by: number) => setTurned((facing + by + FACINGS.length) % FACINGS.length);

  // true when it is baked and saved, so the game can show it right away
  const save = async (): Promise<boolean> => {
    setSaving(true);
    setError(null);
    try {
      await bakeCharacter(draft);
      if (userId === null) {
        storeCharacter(draft);
        setGuest(draft);
      } else {
        await uploadNow({ characterHash: codeOf(draft) });
      }
      return true;
    } catch (cause) {
      console.error('could not save the character', cause);
      setError(toFormErrors(cause).form ?? 'error.saveCharacter');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const change = (config: CharacterConfig) => {
    setDraft(config);
    setError(null);
  };

  return { saved, draft, customising, saving, error, open, change, surpriseMe, lookAt, turn, save };
}

export type Character = ReturnType<typeof useCharacter>;
