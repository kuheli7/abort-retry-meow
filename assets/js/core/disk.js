// Lays out drive A: for one lost address. The same address always gives the same disk.

import { hash, rng, shuffle } from '../lib/rng.js';
import { FILES, FUR } from './files.js';

export const COLS = 10;
export const ROWS = 8;
export const CHAINS = 3;

/** How many clusters each file takes up. */
const LAYOUT = [
  ['index', 2],
  ['readme', 2],
  ['manual', 3],
  ['lostfnd', 2],
  ['autoexec', 1],
  ['config', 1],
  ['todo', 1],
  ['mouse', 1],
  ['glitch', 1],
];

const BAD_SECTORS = 4;

/** Splits the lost address into `parts` pieces of near-equal length (some may be empty). */
export function splitPath(path, parts = CHAINS) {
  const size = Math.max(1, Math.ceil(path.length / parts));
  return Array.from({ length: parts }, (_, i) => path.slice(i * size, (i + 1) * size));
}

/**
 * Returns one cell per cluster. Each cell has `index` and `kind`:
 * free, lost (with `chain` and `text`), file / toy / cat (with `id`, `part`, `count`), or bad (with `text`).
 */
export function buildDisk(path) {
  const rand = rng(hash(path));
  const total = COLS * ROWS;
  const slots = shuffle([...Array(total).keys()], rand);
  const cells = Array.from({ length: total }, (_, index) => ({ index, kind: 'free' }));
  const place = (cell) => {
    const index = slots.pop();
    cells[index] = { index, ...cell };
  };

  splitPath(path).forEach((text, chain) => place({ kind: 'lost', chain, text }));
  for (const [id, count] of LAYOUT) {
    for (let part = 0; part < count; part++) place({ kind: FILES[id].kind, id, part, count });
  }
  for (let n = 0; n < BAD_SECTORS; n++) place({ kind: 'bad', text: FUR[Math.floor(rand() * FUR.length)] });
  return cells;
}

export const clusterName = (index) => `0x${index.toString(16).toUpperCase().padStart(2, '0')}`;
