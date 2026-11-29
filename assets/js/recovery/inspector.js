import { el } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { FILES } from '../core/files.js';
import { CHAINS, clusterName } from '../core/disk.js';

const GLYPHS = {
  lost: 'sparkle',
  toy: 'mouse',
  cat: 'cat',
  bad: 'bad',
  free: 'floppy',
  file: 'folder',
};

export class Inspector {
  constructor(root, { onRunMouse }) {
    this.root = root;
    this.onRunMouse = onRunMouse;
  }

  show(cell) {
    const file = FILES[cell.id];
    const addr = clusterName(cell.index);
    let label = file?.name ?? `Cluster ${addr}`;
    let note = file?.blurb;
    if (cell.kind === 'lost') {
      label = `Piece ${cell.chain + 1}/${CHAINS}`;
      note = cell.text ? `“${cell.text}”` : 'Empty end of the address.';
    } else if (cell.kind === 'free') {
      note = 'Free space.';
    } else if (cell.kind === 'bad') {
      note = 'Bad sector. Mostly cat hair.';
    }

    const action = file?.href
      ? el('a', { class: 'opt open', href: file.href }, [el('span', { text: `Open ${file.name}` }), icon('arrowRight')])
      : cell.kind === 'toy'
        ? el('button', { type: 'button', class: 'opt open', text: 'Run MOUSE.COM', onclick: this.onRunMouse })
        : null;

    this.root.replaceChildren(
      el('div', { class: 'insp-card' }, [
        el('div', { class: `insp-preview kind-${cell.kind}` }, icon(GLYPHS[cell.kind] ?? 'folder')),
        el('div', { class: 'insp-info' }, [
          el('strong', { text: label }),
          el('span', { class: 'insp-addr', text: `Cluster ${addr}` }),
        ]),
      ]),
      el('p', { text: note }),
      action,
    );
  }
}
