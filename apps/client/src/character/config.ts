import { PRESETS } from '../game/characters/catalog.js';
import { fromCode, toCode } from '../game/characters/code.js';
import { cleanConfig } from '../game/characters/options.js';

// ids and numbers only..
// which ones exist is in game/characters/options.js
export type CharacterConfig = Record<string, string | number>;

const STORAGE_KEY = 'character';

export const clean = (config: object) => cleanConfig(config) as object as CharacterConfig;
export const codeOf = (config: CharacterConfig) => toCode(config) as string | null;

const LOOKS = PRESETS.filter((preset) => !preset.id.startsWith('base')).map(clean);
export const lookFor = (userId: number) => LOOKS[userId % LOOKS.length];

export function loadCharacter(): CharacterConfig {
  let code: string | null = null;
  try {
    code = localStorage.getItem(STORAGE_KEY);
  } catch {
    // storage can be blocked..
    // then the character lasts until the page is closed
  }
  return (code === null ? null : (fromCode(code) as CharacterConfig | null)) ?? LOOKS[0];
}

export function storeCharacter(config: CharacterConfig) {
  try {
    localStorage.setItem(STORAGE_KEY, codeOf(config) ?? '');
  } catch {
    // same as above
  }
}
