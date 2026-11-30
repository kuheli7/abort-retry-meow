// Sticker pictures from Glitch's room (assets/img/stickers). Always decoration:
// the words next to them (or an aria-label) carry the meaning.

import { el } from './dom.js';

export const PIECES = ['piece-pink', 'piece-lilac', 'piece-cyan'];

export function pic(name, cls = 'pic') {
  return el('img', {
    class: cls,
    src: `/assets/img/stickers/${name}.webp`,
    alt: '',
    'aria-hidden': 'true',
    decoding: 'async',
    draggable: 'false',
  });
}
