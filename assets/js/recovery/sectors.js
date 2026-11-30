// The cluster map: one button per cluster, walked with the arrow keys (one tab stop for the whole map).

import { el } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { pic, PIECES } from '../lib/pics.js';
import { COLS, clusterName } from '../core/disk.js';
import { FILES } from '../core/files.js';

const TILE_PICS = { toy: 'toy-mouse', file: 'folder', cat: 'yarn', bad: 'chip' };

function cellGraphic(cell, seen = false) {
  if (cell.kind === 'lost') {
    const piece = pic(PIECES[cell.chain % PIECES.length], 'tile-pic');
    return seen ? [piece, icon('check')] : piece;
  }
  const name = TILE_PICS[cell.kind];
  return name ? pic(name, 'tile-pic') : null;
}

export function describe(cell, found = false) {
  const at = `Cluster ${clusterName(cell.index)}`;
  if (cell.kind === 'lost') return `${at}: lost piece ${cell.chain + 1} of your address${found ? ', found' : ''}`;
  if (cell.kind === 'bad') return `${at}: bad sector`;
  if (cell.kind === 'free') return `${at}: free space`;
  return `${at}: ${FILES[cell.id].name}`;
}

export class SectorMap {
  constructor(root, cells, { onSelect }) {
    this.cells = cells;
    this.onSelect = onSelect;
    this.current = 0;
    this.buttons = cells.map((cell) =>
      el(
        'button',
        {
          type: 'button',
          class: 'cluster',
          'data-kind': cell.kind,
          'aria-label': describe(cell),
          tabindex: '-1',
          onclick: () => this.select(cell.index),
          onfocus: () => this.setCurrent(cell.index),
        },
        cellGraphic(cell, false),
      ),
    );
    this.buttons[0].tabIndex = 0;
    root.replaceChildren(...this.buttons);
    root.addEventListener('keydown', (event) => this.onKey(event));
  }

  setCurrent(index) {
    this.buttons[this.current].tabIndex = -1;
    this.current = index;
    this.buttons[index].tabIndex = 0;
  }

  focus(index = this.current) {
    this.setCurrent(index);
    this.buttons[index].focus();
  }

  select(index) {
    this.buttons.forEach((button) => button.removeAttribute('aria-current'));
    this.buttons[index].setAttribute('aria-current', 'true');
    this.setCurrent(index);
    this.onSelect(this.cells[index], this.buttons[index]);
  }

  /** Marks a cluster as looked at. Lost pieces get a checkmark. */
  mark(index) {
    const button = this.buttons[index];
    const cell = this.cells[index];
    button.classList.add('seen');
    if (cell.kind === 'lost') {
      button.replaceChildren(...cellGraphic(cell, true));
      button.setAttribute('aria-label', describe(cell, true));
    }
  }

  firstLost() {
    return this.cells.find((cell) => cell.kind === 'lost' && !this.buttons[cell.index].classList.contains('seen'))?.index ?? 0;
  }

  onKey(event) {
    const last = this.cells.length - 1;
    const rowStart = this.current - (this.current % COLS);
    const moves = {
      ArrowLeft: this.current - 1,
      ArrowRight: this.current + 1,
      ArrowUp: this.current - COLS,
      ArrowDown: this.current + COLS,
      Home: event.ctrlKey ? 0 : rowStart,
      End: event.ctrlKey ? last : Math.min(rowStart + COLS - 1, last),
    };
    if (!(event.key in moves)) return;
    event.preventDefault();
    const next = moves[event.key];
    if (next >= 0 && next <= last) this.focus(next);
  }
}
