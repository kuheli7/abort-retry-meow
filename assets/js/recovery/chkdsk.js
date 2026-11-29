// The ending: CHKDSK turns the lost pieces back into a file, the way DOS 3.3 did.

import { el } from '../lib/dom.js';
import { CHAINS } from '../core/disk.js';

export const chkName = (n) => `FILE${String(n).padStart(4, '0')}.CHK`;

export function renderChkdsk(root, { path, route, fileNo }) {
  const name = chkName(fileNo);
  root.replaceChildren(
    el('h3', { text: 'CHKDSK A: /F' }),
    el('pre', {
      class: 'dim',
      text: `${CHAINS} lost allocation units found in ${CHAINS} chains.\nConvert lost chains to files (Y/N)? Y`,
    }),
    el('p', {}, [
      'Recovered ',
      el('code', { text: name }),
      '. It holds ',
      el('code', { text: path }),
      ': the address you typed, in one piece again. The page itself was never on this disk, so there was nothing more to save.',
    ]),
    el('p', {}, [
      'The closest page that does exist is ',
      el('a', { href: route.path, text: route.name }),
      ` (${route.title}). Glitch filed your address in `,
      el('a', { href: '/lostfnd/', text: 'LOSTFND' }),
      '.',
    ]),
  );
  root.hidden = false;
}
