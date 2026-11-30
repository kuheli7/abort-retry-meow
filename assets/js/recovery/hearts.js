// Five hearts, one for each thing Glitch wants: a pet, the mouse, and the three lost pieces.

import { el } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { pic } from '../lib/pics.js';
import { CHAINS } from '../core/disk.js';

const CHAIN_IDS = Array.from({ length: CHAINS }, (_, i) => `chain${i}`);
export const SOURCES = ['pet', 'toy', ...CHAIN_IDS];
const SEGMENTS = 10;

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
    const count = this.earned.size;
    const total = SOURCES.length;
    const activePips = count * 2;
    const hearts = SOURCES.map((_, i) => pic(i < count ? 'heart-full' : 'heart-empty', i < count ? 'heart-pic on' : 'heart-pic off'));
    const pips = Array.from({ length: SEGMENTS }, (_, i) =>
      el('span', { class: i < activePips ? (this.full ? 'seg-pip done' : 'seg-pip lit') : 'seg-pip' }),
    );
    const left = this.todo();
    this.root.replaceChildren(
      el('div', { class: 'progress-top' }, [
        el('span', { class: 'progress-label' }, [icon('drive'), el('span', { text: 'RECOVERY' })]),
        el('div', { class: 'seg-bar', 'aria-hidden': 'true' }, pips),
        el('span', { class: 'row', 'aria-hidden': 'true' }, hearts),
        el('span', { class: 'progress-count', 'aria-hidden': 'true', text: `${count} / ${total}` }),
      ]),
      el('span', {
        class: 'sr-only',
        text: `${count} of ${total} hearts. ${left.join(', ').replace('?', 'address pieces marked with question marks')}`,
      }),
      el('span', {
        class: this.full ? 'todo ok' : 'todo',
        'aria-hidden': 'true',
        text: left.length ? left.join(' · ') : 'All 5 hearts! File recovered.',
      }),
    );
  }
}
