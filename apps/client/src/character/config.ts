import { PRESETS } from '../game/characters/catalog.js';
import { fromCode, toCode } from '../game/characters/code.js';
import { cleanConfig } from '../game/characters/options.js';

// ids and numbers only..
// which ones exist is in game/characters/options.js
export type CharacterConfig = Record<string, string | number>;

const STORAGE_KEY = 'character';

export const clean = (config: object) => cleanConfig(config) as object as CharacterConfig;
export const codeOf = (config: CharacterConfig) => toCode(config) as string | null;

// everyone looks like this until they customise
// and when their character can't be shown
export const DEFAULT_CHARACTER = clean(PRESETS.find(({ id }) => id === 'base-m')!);

// null when it isn't a character code
export function decode(code: string | null): CharacterConfig | null {
  try {
    return code === null ? null : (fromCode(code) as CharacterConfig | null);
  } catch {
    return null;
  }
}

const decoded = new Map<string, CharacterConfig>();

// no hash or a broken one gives the default
export function fromCharacterHash(hash: string | null): CharacterConfig {
  if (hash === null) return DEFAULT_CHARACTER;
  let config = decoded.get(hash);
  if (config === undefined) {
    config = decode(hash) ?? DEFAULT_CHARACTER;
    decoded.set(hash, config);
  }
  return config;
}

// the character of someone who isn't logged in.. accounts keep theirs on the server
export function loadCharacter(): CharacterConfig | null {
  let code: string | null = null;
  try {
    code = localStorage.getItem(STORAGE_KEY);
  } catch {
    // storage can be blocked..
    // then the character lasts until the page is closed
  }
  return decode(code);
}

export function storeCharacter(config: CharacterConfig) {
  try {
    localStorage.setItem(STORAGE_KEY, codeOf(config) ?? '');
  } catch {
    // same as above
  }
}

export function forgetCharacter() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // same as above
  }
}
