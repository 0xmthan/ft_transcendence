import { p } from './draw.js';

export const mirror = (q) => q.map(([x, y, k]) => [-x, y, k]);
export const whole = (half) => {
  const q = p(half);
  return [...q, ...mirror(q.slice(1, -1)).reverse()];
};
export const across = (half) => {
  const q = p(half);
  return [...q, ...mirror(q.slice(0, -1)).reverse()];
};
