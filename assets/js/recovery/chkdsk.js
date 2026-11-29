import { el } from '../lib/dom.js';

export const chkName = (n) => `FILE${String(n).padStart(4, '0')}.CHK`;

export function renderChkdsk(root, { path, route, fileNo }) {
  root.replaceChildren(
    el('h3', { text: 'CHKDSK · Recovery complete' }),
    el('p', {}, [el('code', { text: path }), ' recovered as ', el('code', { text: chkName(fileNo) }), '.']),
    el('p', {}, [
      el('a', { href: '/#lost', text: 'Open lost & found' }),
      ' · ',
      el('a', { href: route.path, text: `Retry ${route.name}` }),
    ]),
  );
  root.hidden = false;
}
