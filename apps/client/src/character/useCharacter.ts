import { useMemo, useState } from 'react';
import { FACINGS } from '../game/entities/MenuCharacter.ts';
import type { Customising } from '../game/scenes/MainScene.ts';
import { bakeCharacter } from './bakery.ts';
import { SHOTS, surprise, type Choice } from './choices.ts';
import { loadCharacter, storeCharacter, type CharacterConfig } from './config.ts';

const BACK_FACING = 5;

// character.. and the changes to it while the character screen is open
export function useCharacter() {
  const [saved, setSaved] = useState(loadCharacter);
  const [draft, setDraft] = useState(saved);
  const [facing, setFacing] = useState(0);
  const [shot, setShot] = useState(SHOTS.full);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const customising = useMemo<Customising>(() => ({ config: draft, facing, ...shot }), [draft, facing, shot]);

  const open = () => {
    setDraft(saved);
    setFacing(0);
    setShot(SHOTS.full);
    setError(null);
  };

  // brings the part of the character into view that this choice changes
  const lookAt = (choice: Choice) => {
    setShot(SHOTS[choice.shot]);
    setFacing(choice.back ? BACK_FACING : 0);
  };

  const surpriseMe = () => {
    change(surprise(draft));
    setShot(SHOTS.full);
    setFacing(0);
  };

  const turn = (by: number) => setFacing((facing + by + FACINGS.length) % FACINGS.length);

  // true when it is baked and stored, so the game can show it right away
  const save = async (): Promise<boolean> => {
    setSaving(true);
    setError(null);
    try {
      await bakeCharacter(draft, 0.75);
      storeCharacter(draft);
      setSaved(draft);
      return true;
    } catch (cause) {
      console.error('could not bake the character', cause);
      setError('Could not save your character. Please try again.');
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
