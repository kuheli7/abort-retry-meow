import { el } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { pic, PIECES } from '../lib/pics.js';
import { CHAINS } from '../core/disk.js';

export const chkName = (n) => `FILE${String(n).padStart(4, '0')}.CHK`;

export function renderFragments(root, cells, foundChains) {
  const lostCells = cells
    .filter((cell) => cell.kind === 'lost')
    .sort((a, b) => a.chain - b.chain);
  const foundCount = lostCells.filter((cell) => foundChains.has(cell.chain)).length;

  const slots = lostCells.map((cell) => {
    const found = foundChains.has(cell.chain);
    const chunk = cell.text || 'EOF';
    return el('div', { class: found ? 'frag-slot found' : 'frag-slot' }, [
      pic(PIECES[cell.chain % PIECES.length], 'frag-pic'),
      el('span', { text: found ? chunk : `Piece ${cell.chain + 1}` }),
    ]);
  });

  root.replaceChildren(
    el('div', { class: 'frag-head' }, [
      el('span', { text: 'FRAGMENTS FOUND' }),
      el('span', { class: 'frag-count', text: `${foundCount} / ${CHAINS}` }),
    ]),
    el('div', { class: 'frag-slots' }, slots),
  );
}

export function renderChkdsk(root, { path, route, fileNo }) {
  root.replaceChildren(
    el('div', { class: 'chk-head' }, [
      icon('whiteCat'),
      el('h3', { text: `File recovered! · ${chkName(fileNo)}` }),
    ]),
    el('p', {}, [el('code', { text: path }), ' saved as ', el('code', { text: chkName(fileNo) }), '.']),
    el('div', { class: 'chk-actions' }, [
      el('a', { class: 'opt', href: '/' }, [icon('home'), el('span', { text: 'Home' })]),
      el('a', { class: 'opt', href: '/#lost' }, [el('span', { text: 'Open lost & found' }), icon('arrowRight')]),
      el('a', { class: 'opt', href: route.path }, [el('span', { text: `Retry ${route.name}` }), icon('arrowRight')]),
      el('a', { class: 'opt', href: '#room' }, [el('span', { text: 'See Glitch' }), icon('arrowUp')]),
    ]),
  );
  root.hidden = false;
}
