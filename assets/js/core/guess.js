// Turns a broken address into the closest real page, and into a 1987 file path.
// Pure functions: no DOM, so they run in tests under Node.

import { ROUTES, FALLBACK } from './routes.js';

/** Edit distance where swapping two neighbouring letters counts as one edit. */
export function editDistance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[a.length][b.length];
}

export function safeDecode(text) {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
}

/** The words a visitor typed: path segments without extensions, split on - _ . and spaces. */
export function wordsIn(path) {
  const words = new Set();
  const segments = safeDecode(path).toLowerCase().split(/[/\\]+/).filter(Boolean);
  for (const segment of segments) {
    const bare = segment.replace(/\.[a-z0-9]{1,5}$/, '');
    words.add(bare.replace(/[^a-z0-9]/g, ''));
    for (const piece of bare.split(/[^a-z0-9]+/)) words.add(piece);
  }
  words.delete('');
  return [...words];
}

/**
 * Finds the real page closest to `path`.
 * Returns { route, exact, word }: `word` is what matched, or null when nothing came close.
 */
export function guessRoute(path, routes = ROUTES) {
  let best = null;
  for (const word of wordsIn(path)) {
    for (const route of routes) {
      for (const known of route.words) {
        const distance = editDistance(word, known);
        const limit = known.length <= 4 ? 1 : 2;
        if (distance <= limit && (!best || distance < best.distance)) {
          best = { route, distance, word };
        }
      }
    }
  }
  if (!best) return { route: FALLBACK, exact: false, word: null };
  return { route: best.route, exact: best.distance === 0, word: best.word };
}

const dosify = (text) => text.toUpperCase().replace(/[^A-Z0-9_~-]/g, '');

/** "/deep/lost/page" becomes "C:\DEEP\LOST\PAGE.HTM": 8.3 names, as DOS would show them. */
export function toDosPath(path) {
  const decoded = safeDecode(path);
  const parts = decoded.split('/').filter(Boolean);
  const isDir = decoded.endsWith('/');
  const names = parts.map((part, i) => {
    const pieces = part.split('.');
    const ext = pieces.length > 1 ? dosify(pieces.pop()).slice(0, 3) : '';
    const name = dosify(pieces.join('')).slice(0, 8) || '_';
    const isFile = i === parts.length - 1 && !isDir;
    if (!isFile) return name;
    return `${name}.${ext || 'HTM'}`;
  });
  const shown = names.length > 6 ? [...names.slice(0, 2), '...', ...names.slice(-3)] : names;
  return `C:\\${shown.join('\\')}`;
}

/** The address as the visitor typed it, decoded and kept to a sensible length. */
export function displayPath(path, max = 72) {
  const text = safeDecode(path);
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}
