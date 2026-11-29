// Five hearts, one for each thing Glitch wants: a pet, the mouse, and the three lost pieces.

import { el } from '../lib/dom.js';
import { CHAINS } from '../core/disk.js';

const CHAIN_IDS = Array.from({ length: CHAINS }, (_, i) => `chain${i}`);
export const SOURCES = ['pet', 'toy', ...CHAIN_IDS];

export class Hearts {
  constructor(root, { onFull } = {}) {
    this.root = root;
    this.onFull = onFull;
    this.earned = new Set();
    this.render();
  }

  /** Returns true the first time a source is earned. */
  earn(source) {
    if (this.earned.has(source) || !SOURCES.includes(source)) return false;
    this.earned.add(source);
    this.render();
    if (this.earned.size === SOURCES.length) this.onFull?.();
    return true;
  }

  get full() {
    return this.earned.size === SOURCES.length;
  }

  todo() {
    const chainsLeft = CHAIN_IDS.filter((id) => !this.earned.has(id)).length;
    const left = [];
    if (!this.earned.has('pet')) left.push('pet Glitch');
    if (chainsLeft) left.push(`find ${chainsLeft} ?`);
    if (!this.earned.has('toy')) left.push('catch the mouse');
    return left;
  }

  render() {
    const hearts = SOURCES.map((_, i) => el('span', { class: i < this.earned.size ? 'on' : 'off', text: '♥' }));
    const left = this.todo();
    this.root.replaceChildren(
      el('span', { class: 'row', 'aria-hidden': 'true' }, hearts),
      el('span', { class: 'sr-only', text: `${this.earned.size} of ${SOURCES.length} hearts. ${left.join(', ').replace('?', 'address pieces marked with question marks')}` }),
      el('span', {
        class: 'todo', 'aria-hidden': 'true',
        text: left.length ? left.join(' · ') : 'All five. Disk recovered.',
      }),
    );
  }
}
