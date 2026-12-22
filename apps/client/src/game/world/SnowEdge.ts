import { FIRE, MAP } from '@ft/shared';

// px the snow fades on each side of the edge
const EDGE_FADE = 70;
// px the patches push the edge in or out
const EDGE_PATCHES = 90;
// lowest and highest edge value a pixel can have, with room to spare
const MIN_VALUE = -EDGE_PATCHES - 20;
const MAX_VALUE = Math.ceil(Math.hypot(MAP.width, MAP.height)) + EDGE_PATCHES + 20;

// fixed sines, so every player sees the same edge
function wobble(angle: number) {
  return 6 * Math.sin(angle * 7) + 4 * Math.sin(angle * 17 + 2);
}

// the same on every run
function valueNoise(cell: number, stretch = 1) {
  const hash = (i: number, j: number) => {
    const h = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
    return h - Math.floor(h);
  };
  const smooth = (t: number) => t * t * (3 - 2 * t);
  return (x: number, y: number) => {
    const fx = x / (cell * stretch);
    const fy = y / cell;
    const i = Math.floor(fx);
    const j = Math.floor(fy);
    const u = smooth(fx - i);
    const v = smooth(fy - j);
    const top = hash(i, j) * (1 - u) + hash(i + 1, j) * u;
    const bottom = hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u;
    return top * (1 - v) + bottom * v;
  };
}

function speckle(x: number, y: number) {
  const h = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return h - Math.floor(h);
}

// a pixel is snow when its value is past the edge radius.. the value is its distance from the fire, pushed in or out by noise
function edgeValue(x: number, y: number, noises: ((x: number, y: number) => number)[]) {
  const dx = x - FIRE.x;
  const dy = y - FIRE.y;
  const [large, medium, streaks] = noises;
  const patches = (large(x, y) * 0.4 + medium(x, y) * 0.25 + streaks(x, y) * 0.25 + speckle(x, y) * 0.1 - 0.5) * 2;
  return Math.hypot(dx, dy) - wobble(Math.atan2(dy, dx)) + patches * EDGE_PATCHES;
}

// 0 = no snow, 1 = full snow
function snowAmount(value: number, radius: number) {
  let s = Math.min(1, Math.max(0, (value - radius) / (2 * EDGE_FADE) + 0.5));
  // steep in the middle.. painted patches, not a blur
  for (let i = 0; i < 2; i++) s = s * s * (3 - 2 * s);
  return s;
}

// works out every pixel's edge value once, so moving the edge only repaints the pixels near it
export class SnowEdge {
  private readonly values: Float32Array;
  // pixel indices sorted by edge value: pixels with value v are byValue[starts[v - MIN_VALUE]..starts[v - MIN_VALUE + 1]]
  private readonly byValue: Uint32Array;
  private readonly starts: Uint32Array;

  constructor(width: number, height: number) {
    const noises = [valueNoise(140), valueNoise(50), valueNoise(14, 3)];
    this.values = new Float32Array(width * height);
    const buckets = MAX_VALUE - MIN_VALUE + 1;
    const counts = new Uint32Array(buckets + 1);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const value = edgeValue(x, y, noises);
        this.values[y * width + x] = value;
        counts[this.bucket(value) + 1]++;
      }
    }
    for (let i = 1; i <= buckets; i++) counts[i] += counts[i - 1];
    this.starts = counts.slice();
    this.byValue = new Uint32Array(width * height);
    for (let i = 0; i < this.values.length; i++) this.byValue[counts[this.bucket(this.values[i])]++] = i;
  }

  // sets the alpha of every pixel
  paintAll(pixels: ImageData, radius: number) {
    for (let i = 0; i < this.values.length; i++) pixels.data[i * 4 + 3] = 255 * snowAmount(this.values[i], radius);
  }

  // the edge moved from one radius to the other.. repaints only the pixels in between
  paintChange(pixels: ImageData, from: number, to: number) {
    const first = this.bucket(Math.min(from, to) - EDGE_FADE);
    const last = this.bucket(Math.max(from, to) + EDGE_FADE);
    for (let i = this.starts[first]; i < this.starts[last + 1]; i++) {
      const pixel = this.byValue[i];
      pixels.data[pixel * 4 + 3] = 255 * snowAmount(this.values[pixel], to);
    }
  }

  private bucket(value: number) {
    return Math.min(MAX_VALUE, Math.max(MIN_VALUE, Math.round(value))) - MIN_VALUE;
  }
}
