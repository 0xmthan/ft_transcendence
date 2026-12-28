import long from './long.js';
import longcurls from './longcurls.js';
import fringe from './fringe.js';
import waves from './waves.js';
import bob from './bob.js';
import bun from './bun.js';
import ponytail from './ponytail.js';
import braid from './braid.js';
import messy from './messy.js';
import swept from './swept.js';
import buzz from './buzz.js';
import topknot from './topknot.js';
import curls from './curls.js';
import midcurls from './midcurls.js';
import cropcurls from './cropcurls.js';
import locs from './locs.js';
import bald from './bald.js';

export const HAIR = {
  long,
  longcurls,
  fringe,
  waves,
  bob,
  bun,
  ponytail,
  braid,
  messy,
  swept,
  buzz,
  topknot,
  curls,
  midcurls,
  cropcurls,
  locs,
  bald,
};
for (const hair of Object.values(HAIR)) hair.straight = { behind: hair.behind, ...hair.straight };
