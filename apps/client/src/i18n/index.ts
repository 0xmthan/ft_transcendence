import { useSyncExternalStore } from 'react';
import { characterTexts } from './characters.ts';
import { de } from './de.ts';
import { en, type MessageKey, type Messages } from './en.ts';
import { fr } from './fr.ts';
import { tr } from './tr.ts';

export type { MessageKey } from './en.ts';

// each language is written in itself, so everyone can find theirs
export const LANGUAGES = { en: 'English', tr: 'Türkçe', fr: 'Français', de: 'Deutsch' };
export type Language = keyof typeof LANGUAGES;

const MESSAGES: Record<Language, Messages> = { en, tr, fr, de };
const STORAGE_KEY = 'language';

export const isLanguage = (value: string | null): value is Language =>
  value !== null && Object.hasOwn(LANGUAGES, value);

// the saved choice, else the first browser language we have, else English
function firstLanguage(): Language {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(STORAGE_KEY);
  } catch {
    // storage can be blocked.. then the choice lasts until the page is closed
  }
  const wanted = [saved, ...navigator.languages.map((tag) => tag.toLowerCase().split('-')[0])];
  return wanted.find(isLanguage) ?? 'en';
}

let language = firstLanguage();
document.documentElement.lang = language;

const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const getLanguage = () => language;

export function setLanguage(next: Language) {
  language = next;
  document.documentElement.lang = next; // also makes CSS uppercase right for Turkish: i becomes İ
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // same as above
  }
  for (const listener of listeners) listener();
}

// App uses this, so a new language renders the whole tree again and every t() in it runs again..
// keep MessageKeys in state and memo, not the text that t() gives
export const useLanguage = () => useSyncExternalStore(subscribe, getLanguage);

// works outside React too (the game scene).. replaces {name} with params.name
export function t(key: MessageKey, params: Record<string, string | number> = {}): string {
  return MESSAGES[language][key].replace(/\{(\w+)\}/g, (match, name: string) => String(params[name] ?? match));
}

// the text around the {params}, to put elements between: 'a {b} c' -> ['a ', 'b', ' c']
export const splitMessage = (key: MessageKey) => MESSAGES[language][key].split(/[{}]/);

export const hasMessage = (key: string): key is MessageKey => Object.hasOwn(en, key);

// 1 decimal, with the comma or point of the language
export const formatSeconds = (seconds: number, digits = 0) =>
  t('app.seconds', {
    seconds: seconds.toLocaleString(language, { minimumFractionDigits: digits, maximumFractionDigits: digits }),
  });

export const formatDate = (date: string) =>
  new Date(date).toLocaleDateString(language, { dateStyle: 'long', timeZone: 'UTC' });

// english: the label from game/characters
export function characterText(choice: string, option: string | number, english: string): string {
  if (language === 'en') return english;
  const texts: Record<string, Record<string, string> | string[]> = characterTexts[language];
  return (texts[choice] as Record<string, string> | undefined)?.[option] ?? english;
}
