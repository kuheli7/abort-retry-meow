// Glitch, drawn as a 32x32 pixel grid in amber-monitor colours.
// The head and body are symmetric: each row below is the left half (16 cells) and
// is mirrored to make the right half. The tail and the </> tag are not symmetric,
// so they are laid over the top afterwards.
//
//   o outline   k fur   h hoodie   w muzzle and paws   p inner ear
//   n nose      d whiskers   g tag letters   z tail pixels coming loose
//   x eyes (drawn separately, so they can move and change shape)

export const SIZE = 32;

const HALF = [
  '......o.........',
  '.....opo........',
  '.....oppo.......',
  '.....oppko......',
  '....okppkko.....',
  '....okkkkkkooooo',
  '....okkkkkkkkkkk',
  '....okkkkkkkkkkk',
  '....okkkxkkkxkkk',
  '....okkkkxkxkkkk',
  '....okkkkkxkkkkk',
  '.dddokkkkxkxkkkk',
  '....okkkxkkkxkwn',
  '..dddokkkkkkwwkw',
  '......okkkwwwwwk',
  '.......okkkwwwww',
  '........oooooooo',
  '.......ohhhhhhhh',
  '......ohhhhhhhhh',
  '......ohhooooooo',
  '.....ohhhokkkkkk',
  '.....ohhhokkkkkk',
  '....ohhhhokkkkkk',
  '....ohhhhooooooo',
  '....ohhhhhhhhhhh',
  '....ohhhhhhhhhhh',
  '....ohhhhhhhhhhh',
  '....ohhhhhhhhhhh',
  '....ohhhhwwwhhhh',
  '....ohhhwwwwwhhh',
  '.....ohhwwdwwhhh',
  '......oooooooooo',
];

/** The tail curls up the left side and dissolves into loose pixels. Rows 17 to 29, columns 0 to 3. */
const TAIL = {
  top: 17,
  rows: ['..z.', 'z...', '...z', '.z..', '..z.', 'z...', '.oz.', 'oko.', 'okko', 'okkk', 'okkk', '.okk', '..oo'],
};

/** The collar tag reads </>, one pixel per stroke. */
const TAG = [
  [13, 20], [12, 21], [13, 22], // <
  [17, 20], [16, 21], [15, 22], // /
  [19, 20], [20, 21], [19, 22], // >
];

/** Builds the full body grid (without eyes) as an array of rows of single-letter keys. */
export function bodyGrid() {
  const grid = HALF.map((half) => [...(half + [...half].reverse().join('')).replace(/x/g, 'k')]);
  TAIL.rows.forEach((row, i) => {
    [...row].forEach((key, x) => {
      if (key !== '.') grid[TAIL.top + i][x] = key;
    });
  });
  for (const [x, y] of TAG) grid[y][x] = 'g';
  return grid;
}

/** Eye shapes, 5x5. `left` and `right` sit at columns 8 and 19, row 8. */
const X = ['x...x', '.x.x.', '..x..', '.x.x.', 'x...x'];
const HAPPY = ['.....', '..x..', '.x.x.', 'x...x', '.....'];
const SHUT = ['.....', '.....', 'xxxxx', '.....', '.....'];
const SQUINT_L = ['xx...', '..xx.', '....x', '..xx.', 'xx...'];
const SQUINT_R = ['...xx', '.xx..', 'x....', '.xx..', '...xx'];
const ROUND = ['.xxx.', 'x...x', 'x...x', 'x...x', '.xxx.'];

export const EYES = {
  neutral: { left: X, right: X },
  happy: { left: HAPPY, right: HAPPY },
  sleep: { left: SHUT, right: SHUT },
  excited: { left: SQUINT_L, right: SQUINT_R },
  confused: { left: X, right: ROUND },
  error: { left: X, right: X },
};

export const EYE_ORIGIN = { left: [8, 8], right: [19, 8] };

/** Amber phosphor in five strengths, with the inode green kept for the eyes alone. */
export const PALETTE = {
  o: '#ffcf7b',
  k: '#2b2719',
  h: '#3b3322',
  w: '#d9b277',
  p: '#9a7444',
  n: '#ffcf7b',
  d: '#a8865a',
  g: '#ffcf7b',
  z: '#ffcf7b',
  x: '#9dff7a',
};
