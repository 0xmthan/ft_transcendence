import { p } from '../../draw.js';
import { centred, hairline, shaved, shortBack, stubbleCap } from './shared.js';
export default {
  label: 'Buzz cut',
  behind: shortBack,
  front(g, c) {
    stubbleCap(g, c, p('38,-12 41,-34 27,-55 3,-59.6 -25,-53.6 -39,-34 -41,-8! -33,-3 -30,-8.6 -24,-9 -21,-19 -9,-29 12,-32 30,-27'), 300, 0, 8);
    hairline(g, shaved(c), Object.assign((q) => q, {}), '36,-16 29,-27 12,-32 -9,-28 -20,-18 -23,-10 -29,-8.4 -32,-2', [-4, -56], { n: 60, long: 5, a: 0.75 });
  },
  back(g, c, S, straight) {
    const all = p('37,-10 41,-34 26,-54 0,-60 -28,-53 -44,-31 -45,-2 -36,24 -12,34 11,31 28,13');
    stubbleCap(g, c, straight ? centred('0,-60 -24,-54 -37,-34 -38,-6 -32,16 -19,30 0,33') : all, 460);
  },
  straight: {
    behind: null,
    front(g, c, S) {
      const edge = '-31.6,0 -30,-11 -25,-22 -14,-31 0,-33 14,-31 25,-22 30,-11 31.6,0';
      stubbleCap(g, c, p('33.6,9! 36.6,-9 36.6,-34 24,-55 0,-62 -24,-55 -36.6,-34 -36.6,-9 -33.6,9! ' + edge), 320, 0, 10);
      const still = Object.assign((q) => q, { hat: S.hat });
      hairline(g, shaved(c), still, edge, [0, -54], { n: 60, long: 5, a: 0.75 });
    },
  },
};
