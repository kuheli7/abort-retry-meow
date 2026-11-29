import { el } from '../lib/dom.js';
import { FILES } from '../core/files.js';
import { CHAINS, clusterName } from '../core/disk.js';

export class Inspector {
  constructor(root, { onRunMouse }) {
    this.root = root;
    this.onRunMouse = onRunMouse;
  }

  show(cell) {
    const file = FILES[cell.id];
    let label = file?.name ?? clusterName(cell.index);
    let note = file?.blurb;
    if (cell.kind === 'lost') {
      label = `Piece ${cell.chain + 1}/${CHAINS}`;
      note = cell.text ? `“${cell.text}”` : 'Empty end of the address.';
    }
    if (cell.kind === 'free') note = 'Free space.';
    if (cell.kind === 'bad') note = 'Bad sector. Mostly cat hair.';

    this.root.replaceChildren(el('p', {}, [el('strong', { text: label }), ' · ', note]));
    if (file?.href) {
      this.root.append(el('a', { class: 'opt open', href: file.href, text: `Open ${file.name}` }));
    } else if (cell.kind === 'toy') {
      this.root.append(el('button', { type: 'button', class: 'opt open', text: 'Run MOUSE.COM', onclick: this.onRunMouse }));
    }
  }
}
