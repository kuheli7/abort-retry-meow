import { el } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { pic, PIECES } from '../lib/pics.js';
import { FILES } from '../core/files.js';
import { CHAINS, clusterName } from '../core/disk.js';

const PICS = {
  toy: 'toy-mouse',
  cat: 'yarn',
  bad: 'chip',
  free: 'floppy-purple',
  file: 'folder',
};

const TYPE_INFO = {
  lost: ['Lost piece', 'Recoverable'],
  toy: ['Mouse driver', 'Ready'],
  cat: ['Cat bed', 'Warm'],
  bad: ['Bad sector', 'Damaged'],
  free: ['Free space', 'Empty'],
  file: ['File', 'Intact'],
};

export class Inspector {
  constructor(root, { onRunMouse }) {
    this.root = root;
    this.onRunMouse = onRunMouse;
  }

  show(cell) {
    const file = FILES[cell.id];
    const addr = clusterName(cell.index);
    const [kindLabel, statusLabel] = TYPE_INFO[cell.kind] ?? TYPE_INFO.file;
    let label = file?.name ?? `Cluster ${addr}`;
    let note = file?.blurb;
    if (cell.kind === 'lost') {
      label = `Piece ${cell.chain + 1}/${CHAINS}`;
      note = cell.text ? `Recovered chunk: “${cell.text}”` : 'Recovered end-of-path marker.';
    } else if (cell.kind === 'free') {
      note = 'Empty cluster. Try another sector.';
    } else if (cell.kind === 'bad') {
      note = 'Unreadable sector. Mostly cat hair.';
    }

    const action = file?.href
      ? el('a', { class: 'opt open', href: file.href }, [el('span', { text: `Open ${file.name}` }), icon('arrowRight')])
      : cell.kind === 'toy'
        ? el('button', { type: 'button', class: 'opt open', text: 'Run MOUSE.COM', onclick: this.onRunMouse })
        : null;

    this.root.replaceChildren(
      el('div', { class: 'insp-card' }, [
        el('div', { class: `insp-preview kind-${cell.kind}` }, pic(cell.kind === 'lost' ? PIECES[cell.chain % PIECES.length] : PICS[cell.kind] ?? 'folder', 'insp-pic')),
        el('div', { class: 'insp-info' }, [
          el('strong', { text: label }),
          el('span', { class: 'insp-addr', text: `Cluster ${addr}` }),
        ]),
      ]),
      el('dl', { class: 'insp-meta' }, [
        el('div', {}, [el('dt', { text: 'Type' }), el('dd', { text: kindLabel })]),
        el('div', {}, [el('dt', { text: 'Status' }), el('dd', { text: statusLabel })]),
      ]),
      el('p', { text: note }),
      action,
    );
  }
}
