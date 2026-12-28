import { EYE_COLORS, HAIR_COLORS, LIPS, PRESETS, SKINS } from '../game/characters/catalog.js';
import { FEATURES, PIECES } from '../game/characters/options.js';
import { HAIR } from '../game/characters/pieces/index.js';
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
  label: string;
  key: string;
  shot: Shot;
  back?: boolean;
  options: [value: string | number, label: string][];
  colorKey?: string;
  colors?: (config: CharacterConfig) => string[][];
}

type Piece = { label: string; colors?: string[][] };
type Feature = keyof typeof FEATURES;

const feature = (label: string, key: Feature, shot: Shot, more?: Partial<Choice>): Choice => ({
  label,
  key,
  shot,
  options: FEATURES[key] as [string, string][],
  ...more,
});
const piece = (label: string, key: keyof typeof PIECES, shot: Shot, more?: Partial<Choice>): Choice => {
  const table = PIECES[key] as Record<string, Piece>;
  return {
    label,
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
    label: 'Body',
    choices: [
      {
        label: 'Ready-made',
        key: READY_MADE,
        shot: 'full',
        options: PRESETS.map(({ id, name, role }) => [id, id.startsWith('base') ? role : `${name}, ${role}`]),
      },
      feature('Body', 'sex', 'full'),
      {
        label: 'Skin',
        key: 'skin',
        shot: 'upper',
        options: SKINS.map(({ label }, i) => [i, label]),
        colorKey: 'skin',
        colors: () => single(SKINS),
      },
    ],
  },
  face: {
    label: 'Face',
    choices: [
      feature('Shape', 'face', 'face'),
      feature('Eyes', 'eyes', 'face', { colorKey: 'eyeColor', colors: () => single(EYE_COLORS) }),
      feature('Eyebrows', 'brows', 'face'),
      feature('Makeup', 'makeup', 'face', {
        colorKey: 'makeupColor',
        colors: ({ makeup, sex }) => (makeup === 'none' || sex === 'male' ? [] : LIPS),
      }),
      feature('Marks', 'mark', 'face'),
      feature('Beard', 'beard', 'face'),
      feature('Expression', 'expression', 'face'),
    ],
  },
  head: {
    label: 'Head',
    choices: [
      {
        label: 'Hair',
        key: 'hair',
        shot: 'upper',
        options: Object.entries(HAIR as Record<string, Piece>).map(([id, { label }]) => [id, label]),
        colorKey: 'hairColor',
        colors: () => single(HAIR_COLORS),
      },
      piece('Hat', 'hat', 'face'),
      feature('Earrings', 'earrings', 'face'),
    ],
  },
  outfit: {
    label: 'Outfit',
    choices: [
      piece('Top', 'top', 'upper'),
      piece('Bottom', 'bottom', 'legs'),
      piece('Boots', 'boots', 'feet'),
      piece('Cloak', 'cape', 'full', { back: true }),
    ],
  },
  extras: {
    label: 'Extras',
    choices: [piece('Neck', 'neck', 'upper'), piece('Gloves', 'gloves', 'upper'), piece('Belt', 'belt', 'upper')],
  },
} satisfies Record<string, { label: string; choices: Choice[] }>;
export type TabId = keyof typeof TABS;

const PRESET_LOOKS = PRESETS.map((preset) => ({ id: preset.id, look: clean(preset) }));

// the value that is chosen now.. a changed ready-made character is none of them anymore
export function valueOf(config: CharacterConfig, { key }: Choice): string | number | undefined {
  if (key !== READY_MADE) return config[key];
  return PRESET_LOOKS.find(({ look }) => Object.keys(look).every((k) => look[k] === config[k]))?.id;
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
