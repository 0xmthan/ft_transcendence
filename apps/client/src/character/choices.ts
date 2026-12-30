import { EYE_COLORS, HAIR_COLORS, LIPS, PRESETS, SKINS } from '../game/characters/catalog.js';
import { FEATURES, PIECES } from '../game/characters/options.js';
import { HAIR } from '../game/characters/pieces/index.js';
import { characterText, type MessageKey } from '../i18n/index.ts';
import { clean, type CharacterConfig } from './config.ts';

// size: how close the camera is
// look: the height in the middle (feet 0, top of the head 120)
export const SHOTS = {
  full: { size: 1, look: 60 },
  upper: { size: 1.6, look: 86 },
  face: { size: 2.8, look: 100 },
  legs: { size: 1.7, look: 32 },
  feet: { size: 2.4, look: 18 },
};
export type Shot = keyof typeof SHOTS;

export interface Choice {
  label: MessageKey;
  key: string;
  shot: Shot;
  back?: boolean;
  options: [value: string | number, english: string][]; // shown with characterText()
  colorKey?: string;
  colors?: (config: CharacterConfig) => string[][];
}

type Piece = { label: string; colors?: string[][] };
type Feature = keyof typeof FEATURES;

const feature = (key: Feature, shot: Shot, more?: Partial<Choice>): Choice => ({
  label: `character.part.${key}`,
  key,
  shot,
  options: FEATURES[key] as [string, string][],
  ...more,
});
const piece = (key: keyof typeof PIECES, shot: Shot, more?: Partial<Choice>): Choice => {
  const table = PIECES[key] as Record<string, Piece>;
  return {
    label: `character.part.${key}`,
    key,
    shot,
    options: Object.entries(table).map(([id, { label: name }]) => [id, name]),
    colorKey: `${key}Color`,
    colors: (config) => table[config[key]].colors ?? [],
    ...more,
  };
};
const single = (list: { color: string }[]) => list.map(({ color }) => [color]);

export const READY_MADE = 'id';

export const TABS = {
  body: {
    label: 'character.tab.body',
    choices: [
      {
        label: 'character.part.id',
        key: READY_MADE,
        shot: 'full',
        options: PRESETS.map(({ id, role }) => [id, role]),
      },
      feature('sex', 'full'),
      {
        label: 'character.part.skin',
        key: 'skin',
        shot: 'upper',
        options: SKINS.map(({ label }, i) => [i, label]),
        colorKey: 'skin',
        colors: () => single(SKINS),
      },
    ],
  },
  face: {
    label: 'character.tab.face',
    choices: [
      feature('face', 'face'),
      feature('eyes', 'face', { colorKey: 'eyeColor', colors: () => single(EYE_COLORS) }),
      feature('brows', 'face'),
      feature('makeup', 'face', {
        colorKey: 'makeupColor',
        colors: ({ makeup, sex }) => (makeup === 'none' || sex === 'male' ? [] : LIPS),
      }),
      feature('mark', 'face'),
      feature('beard', 'face'),
      feature('expression', 'face'),
    ],
  },
  head: {
    label: 'character.tab.head',
    choices: [
      {
        label: 'character.part.hair',
        key: 'hair',
        shot: 'upper',
        options: Object.entries(HAIR as Record<string, Piece>).map(([id, { label }]) => [id, label]),
        colorKey: 'hairColor',
        colors: () => single(HAIR_COLORS),
      },
      piece('hat', 'face'),
      feature('earrings', 'face'),
    ],
  },
  outfit: {
    label: 'character.tab.outfit',
    choices: [
      piece('top', 'upper'),
      piece('bottom', 'legs'),
      piece('boots', 'feet'),
      piece('cape', 'full', { back: true }),
    ],
  },
  extras: {
    label: 'character.tab.extras',
    choices: [piece('neck', 'upper'), piece('gloves', 'upper'), piece('belt', 'upper')],
  },
} satisfies Record<string, { label: MessageKey; choices: Choice[] }>;
export type TabId = keyof typeof TABS;

const PRESET_LOOKS = PRESETS.map((preset) => ({ id: preset.id, look: clean(preset) }));

// the value that is chosen now.. a changed ready-made character is none of them anymore
export function valueOf(config: CharacterConfig, { key }: Choice): string | number | undefined {
  if (key !== READY_MADE) return config[key];
  return PRESET_LOOKS.find(({ look }) => Object.keys(look).every((k) => look[k] === config[k]))?.id;
}

// in the language of the player.. the ready-made characters have a name too
export function optionText({ key, options }: Choice, at: number): string {
  const [value, english] = options[at];
  const text = characterText(key, value, english);
  const preset = key === READY_MADE ? PRESETS.find(({ id }) => id === value) : undefined;
  return preset === undefined || preset.id.startsWith('base') ? text : `${preset.name}, ${text}`;
}

export function choose(config: CharacterConfig, { key }: Choice, value: string | number): CharacterConfig {
  if (key === READY_MADE) return PRESET_LOOKS.find(({ id }) => id === value)!.look;
  // a colour that the new piece doesn't have becomes its first one
  return clean({ ...config, [key]: value });
}

const random = (count: number) => Math.floor(Math.random() * count);

export function surprise(config: CharacterConfig): CharacterConfig {
  const next = { ...config };
  for (const choice of Object.values(TABS).flatMap((tab): Choice[] => tab.choices)) {
    if (choice.key === READY_MADE || choice.key === 'expression') continue;
    next[choice.key] = choice.options[random(choice.options.length)][0];
    const colors = choice.colors?.(next).length ?? 0;
    if (choice.colorKey !== undefined && colors > 0) next[choice.colorKey] = random(colors);
  }
  if (next.sex === 'female') next.beard = 'none';
  if (Math.random() < 0.6) next.mark = 'none';
  return clean(next);
}
