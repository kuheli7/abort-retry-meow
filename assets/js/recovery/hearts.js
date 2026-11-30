// Five hearts, one for each thing Glitch wants: a pet, the mouse, and the three lost pieces.

import { el } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { pic } from '../lib/pics.js';
import { CHAINS } from '../core/disk.js';

const CHAIN_IDS = Array.from({ length: CHAINS }, (_, i) => `chain${i}`);
export const SOURCES = ['pet', 'toy', ...CHAIN_IDS];
const SEGMENTS = 10;

export class Hearts {
  constructor(root, { onFull, actions = {}, reward = null } = {}) {
    this.root = root;
    this.onFull = onFull;
    this.actions = actions;
    this.reward = reward;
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
    const hadFocus = this.root.contains(document.activeElement);
    this.root.replaceChildren(
      el('div', { class: 'progress-top' }, [
        el('span', { class: 'progress-label' }, [icon('drive'), el('span', { text: this.full ? 'RECOVERED' : 'HELP GLITCH' })]),
        el('div', { class: 'seg-bar', 'aria-hidden': 'true' }, pips),
        el('span', { class: 'row', 'aria-hidden': 'true' }, hearts),
        el('span', { class: 'progress-count', 'aria-hidden': 'true', text: `${count} / ${total}` }),
      ]),
      el('span', {
        class: 'sr-only',
        text: `${count} of ${total} hearts. ${left.length ? `Still to do: ${left.join(', ').replace('?', 'address pieces')}.` : 'File recovered.'}`,
      }),
      this.quest(),
    );
    // Clicking a step re-draws the list, so keep the keyboard on the next thing to do.
    if (hadFocus) this.root.querySelector('.is-now .q-card:is(button, a)')?.focus();
  }

  /** The three things to do, in order, plus the reward. The next one to do is lit up. */
  quest() {
    const found = CHAIN_IDS.filter((id) => this.earned.has(id)).length;
    const steps = [
      { id: 'pet', n: '1', pics: ['paw'], title: 'Pet Glitch', how: 'click the cat', done: this.earned.has('pet'), hearts: 1 },
      { id: 'pieces', n: '2', pics: ['piece-pink', 'piece-lilac', 'piece-cyan'], title: 'Find 3 pieces', how: `on the disk map · ${found}/${CHAINS}`, done: found === CHAINS, hearts: CHAINS },
      { id: 'mouse', n: '3', pics: ['toy-mouse'], title: 'Catch the mouse', how: 'run MOUSE.COM', done: this.earned.has('toy'), hearts: 1 },
    ];
    const next = steps.find((step) => !step.done);
    const items = steps.map((step) => {
      const state = step.done ? 'done' : step === next ? 'now' : 'later';
      const body = [
        el('span', { class: 'q-num', 'aria-hidden': 'true' }, step.done ? [icon('check')] : [step.n]),
        el('span', { class: 'q-pics', 'aria-hidden': 'true' }, step.pics.map((name) => pic(name, 'q-pic'))),
        el('span', { class: 'q-text' }, [
          el('strong', { text: step.title }),
          el('small', { text: step.done ? 'done!' : step.how }),
        ]),
        el('span', { class: 'q-hearts', 'aria-hidden': 'true' }, Array.from({ length: step.hearts }, () => pic('heart-full', 'q-heart'))),
      ];
      if (state === 'now') body.push(el('span', { class: 'q-now', 'aria-hidden': 'true', text: 'do this' }));
      const action = this.actions[step.id];
      const label = `Step ${step.n}: ${step.title}${step.done ? ', done' : ''}`;
      return el('li', { class: `q-step is-${state}` }, [
        action && !step.done
          ? el('button', { type: 'button', class: 'q-card', 'aria-label': label, onclick: action }, body)
          : el('div', { class: 'q-card', 'aria-label': label, role: 'group' }, body),
      ]);
    });
    const home = this.reward;
    const rewardBody = [
      el('span', { class: 'q-pics', 'aria-hidden': 'true' }, [pic('house', 'q-pic q-pic-big')]),
      el('span', { class: 'q-text' }, [
        el('strong', { text: this.full ? `Go to ${home?.name ?? 'Home'}` : 'Glitch walks you home' }),
        el('small', { text: this.full ? 'the page you wanted' : 'all 5 hearts = hood off' }),
      ]),
    ];
    items.push(
      el('li', { class: `q-step q-reward ${this.full ? 'is-now' : 'is-later'}` }, [
        this.full && home
          ? el('a', { class: 'q-card', href: home.href }, rewardBody)
          : el('div', { class: 'q-card' }, rewardBody),
      ]),
    );
    return el('ol', { class: 'quest' }, items);
  }
}
