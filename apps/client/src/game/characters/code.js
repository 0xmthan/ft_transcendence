import { cleanConfig } from './options.js';
import { PRESETS } from './catalog.js';

const LEDGER = [
  {
    sex: 'female male',
    skin: 6,
    face: 'soft sharp strong',
    eyes: 'round almond sharp sleepy',
    eyeColor: 6,
    brows: 'thin straight thick arched',
    mark: 'none freckles scar mole warpaint soot eyemark',
    makeup: 'none natural:6 bold:6',
    earrings: 'none pearl hoop',
    beard: 'none stubble moustache goatee full braided',
    expression: 'normal peaceful happy determined freezing',
    hair: 'long longcurls fringe waves bob bun ponytail braid messy swept buzz topknot curls midcurls cropcurls locs bald',
    hairColor: 9,
    hat: 'none bandana:8 cowboy:8 ushanka:8 beanie:8 tricorn:8 widebrim:6 hood:8 darkhood:6 crown:6 circlet:6 earmuffs:8',
    top: 'tunic:8 corset:8 tee:8 hoodie:8 hoodie42:1 flannel:8 puffer:8 offshoulder:6 captain:6 robe:6 poncho:6 ' + 'bodice:6 vest:8 furcoat:8 apron:8 parka:8 sweater:8',
    bottom: 'baggy:8 striped:8 patched:8 cargo:8 jeans:6 joggers:6 leggings:8 plain:5 shorts:6 mini:6 skirt:8',
    boots: 'sneakers:7 hightops:6 casual:8 laced:8 thigh:6 cowboy:8 fur:8 wraps:8 work:8',
    cape: 'none cloak:8 halfcape:6 pelt:6',
    gloves: 'none gauntlets:8 long:6 mittens:8 fingerless:8 wraps:8',
    neck: 'none scarf:8 cowl:6 kerchief:8 choker:8 pendant:6',
    belt: 'none leather:8 buckle:8 sash:8 double:6',
    packColor: 8,
    axeColor: 7,
    lanternColor: 7,
    player: 5,
  },
];

const VERSIONS = LEDGER.map((_, v) => {
  const slots = new Map();
  for (const block of LEDGER.slice(0, v + 1)) for (const [key, list] of Object.entries(block)) {
    const choices = slots.get(key) ?? [];
    if (typeof list === 'number') for (let i = 0; i < list; i++) choices.push({ value: choices.length });
    else for (const [id, colors] of list.split(' ').map((c) => c.split(':'))) {
      if (!colors) choices.push({ value: id });
      else {
        const from = choices.filter((c) => c.value === id).length;
        for (let i = 0; i < Number(colors); i++) choices.push({ value: id, color: from + i });
      }
    }
    slots.set(key, choices);
  }
  return [...slots];
});

const LETTERS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const LENGTH = 20;
const BITS = BigInt(LENGTH * 5);
const MASK = (1n << BITS) - 1n;
const MOST = 32n;
const FACTOR = 0x9e3779b97f4a7c15f39cc0605n;
const HALF = BITS / 2n;
const INVERSE = (() => {
  let n = 1n;
  for (let i = 0; i < 8; i++) n = (n * (2n - FACTOR * n)) & MASK;
  return n & MASK;
})();
const mix = (n) => {
  for (let i = 0; i < 3; i++) n = ((n ^ (n >> HALF)) * FACTOR) & MASK;
  return n ^ (n >> HALF);
};
const unmix = (n) => {
  n ^= n >> HALF;
  for (let i = 0; i < 3; i++) {
    n = (n * INVERSE) & MASK;
    n ^= n >> HALF;
  }
  return n;
};

export function toCode(config) {
  const c = cleanConfig(config);
  for (const [v, slots] of VERSIONS.entries()) {
    let n = 0n;
    const known = slots.every(([key, choices]) => {
      const i = choices.findIndex((q) => q.value === c[key] && (q.color ?? c[key + 'Color']) === c[key + 'Color']);
      const gone = !(key in c);
      n = n * BigInt(choices.length) + BigInt(gone ? 0 : i);
      return gone || i >= 0;
    });
    n = n * MOST + BigInt(v + 1);
    if (!known || n > MASK) continue;
    n = mix(n);
    let text = '';
    for (let i = 0; i < LENGTH; i++) {
      text = LETTERS[Number(n & 31n)] + text;
      n >>= 5n;
    }
    return text.match(/.{5}/g).join('-');
  }
  return null;
}
export function fromCode(text) {
  const letters = String(text).toUpperCase().replace(/[\s-]/g, '').replace(/[IL]/g, '1').replace(/O/g, '0');
  if (letters.length !== LENGTH || [...letters].some((l) => !LETTERS.includes(l))) return null;
  let n = unmix([...letters].reduce((sum, l) => sum * 32n + BigInt(LETTERS.indexOf(l)), 0n));
  const slots = VERSIONS[Number(n % MOST) - 1];
  if (!slots) return null;
  n /= MOST;
  const out = {};
  for (const [key, choices] of slots.toReversed()) {
    const { value, color } = choices[Number(n % BigInt(choices.length))];
    n /= BigInt(choices.length);
    out[key] = value;
    if (color !== undefined) out[key + 'Color'] = color;
  }
  return n ? null : cleanConfig(out);
}

const named = (config) => {
  const code = toCode(config);
  const { id, name, role } = PRESETS.find((p) => toCode(p) === code) ?? { id: 'custom', name: 'Custom', role: '' };
  return { ...config, id, name, role };
};
export const toHash = (config) => '#' + (toCode(config) ?? encodeURIComponent(JSON.stringify(config)));
export function fromHash(hash) {
  const text = hash.slice(1);
  const config = fromCode(text);
  if (config) return named(config);
  try {
    return named(cleanConfig(JSON.parse(decodeURIComponent(text))));
  } catch {
    return null;
  }
}
