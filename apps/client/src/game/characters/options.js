import { AXES, LANTERNS } from './gear.js';
import { BELTS, BOOTS, BOTTOMS, CAPES, GLOVES, HAIR, HATS, NECK, PACKS, TOPS } from './pieces/index.js';
import { EYE_COLORS, HAIR_COLORS, LIPS, PLAYER_COLORS, PRESETS, SKINS } from './catalog.js';

const named = Object.entries;
export const FEATURES = {
  sex: named({ female: 'Female', male: 'Male' }),
  face: named({ soft: 'Soft', sharp: 'Sharp', strong: 'Strong' }),
  eyes: named({ round: 'Round', almond: 'Almond', sharp: 'Sharp', sleepy: 'Sleepy' }),
  brows: named({ thin: 'Thin', straight: 'Straight', thick: 'Thick', arched: 'Arched' }),
  mark: named({
    none: 'None',
    freckles: 'Freckles',
    scar: 'Scar',
    mole: 'Beauty mark',
    warpaint: 'War paint',
    soot: 'Soot',
    eyemark: 'Marked eye',
  }),
  makeup: named({ none: 'None', natural: 'Natural', bold: 'Bold' }),
  earrings: named({ none: 'None', pearl: 'Pearl', hoop: 'Hoop' }),
  beard: named({
    none: 'None',
    stubble: 'Stubble',
    moustache: 'Moustache',
    goatee: 'Goatee',
    full: 'Full beard',
    braided: 'Braided beard',
  }),
  expression: named({
    normal: 'Normal',
    peaceful: 'Peaceful',
    happy: 'Happy',
    determined: 'Determined',
    freezing: 'Freezing',
  }),
};
export const PIECES = {
  hat: HATS,
  top: TOPS,
  bottom: BOTTOMS,
  boots: BOOTS,
  cape: CAPES,
  gloves: GLOVES,
  neck: NECK,
  belt: BELTS,
};

const has = (table, value) => typeof value === 'string' && Object.hasOwn(table, value);
const oneOf = (value, table, fallback) => (has(table, value) ? value : has(table, fallback) ? fallback : Object.keys(table)[0]);
const index = (value, length, fallback = 0) => (Number.isInteger(value) && value >= 0 && value < length ? value : fallback);

export function cleanConfig(saved) {
  const from = saved && typeof saved === 'object' ? saved : {};
  const base = PRESETS.find((p) => p.id === (from.sex === 'male' ? 'base-m' : 'base-f'));
  const out = {};
  for (const [key, choices] of Object.entries(FEATURES)) out[key] = oneOf(from[key], Object.fromEntries(choices), base[key]);
  out.hair = oneOf(from.hair, HAIR, base.hair);
  for (const [key, table] of Object.entries(PIECES)) {
    out[key] = oneOf(from[key], table, base[key]);
    out[key + 'Color'] = out[key] === from[key] ? index(from[key + 'Color'], table[out[key]].colors?.length ?? 1) : 0;
  }
  out.skin = index(from.skin, SKINS.length, base.skin);
  for (const [key, list] of Object.entries({ hairColor: HAIR_COLORS, eyeColor: EYE_COLORS, makeupColor: LIPS, packColor: PACKS.canvas.colors, axeColor: AXES.colors, lanternColor: LANTERNS.colors })) out[key] = index(from[key], list.length);
  out.player = index(from.player, PLAYER_COLORS.length + 1);
  return out;
}
