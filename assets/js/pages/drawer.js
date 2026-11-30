// Glitch's desk drawer: 8-sticker soundboard with hop animation, one-liners, and completion counter.

import { $, $$, reducedMotion } from '../lib/dom.js';
import { sound } from '../lib/sound.js';

export const DRAWER_ITEMS = {
  mug: { sound: 'click', line: "cold coffee from 3am. don't." },
  lantern: { sound: 'boot', line: 'for when the sectors get spooky.' },
  yarn: { sound: 'purr', line: 'tangled on purpose. do not fix.' },
  'toy-mouse': { sound: 'catch', line: 'squeaks in 8-bit. my favorite.' },
  'floppy-pink': { sound: 'piece', line: 'holds 1.44mb of emergency naps.' },
  'star-jar': { sound: 'win', line: 'caught a falling pixel. kept it.' },
  key: { sound: 'heart', line: 'opens something. forgot what.' },
  plant: { sound: 'step', line: 'survives purely on monitor glow.' },
};

function initDrawer() {
  const section = $('#drawer');
  if (!section) return;

  const buttons = $$('.drawer-item', section);
  const footer = $('#drawer-footer', section);
  const lineEl = $('#drawer-line', section);
  const countEl = $('#drawer-count', section);
  if (!buttons.length || !footer || !lineEl || !countEl) return;

  const total = buttons.length;
  const poked = new Set();
  const hopTimers = new WeakMap();

  footer.hidden = false;
  countEl.textContent = `poked 0/${total}`;

  function triggerHop(button) {
    if (reducedMotion()) return;
    clearTimeout(hopTimers.get(button));
    button.classList.remove('is-hopping');
    void button.offsetWidth;
    button.classList.add('is-hopping');
    const timer = setTimeout(() => button.classList.remove('is-hopping'), 380);
    hopTimers.set(button, timer);
  }

  function updateCounter() {
    const count = poked.size;
    if (count >= total) {
      countEl.textContent = 'drawer emptied ♥';
      countEl.classList.add('is-done');
    } else {
      countEl.textContent = `poked ${count}/${total}`;
      countEl.classList.remove('is-done');
    }
  }

  function handlePoke(button, event) {
    event.stopPropagation();

    const key = button.dataset.item;
    const item = DRAWER_ITEMS[key];
    if (!item) return;

    sound.play(button.dataset.sound || item.sound);
    triggerHop(button);

    lineEl.classList.remove('is-idle');
    lineEl.textContent = item.line;

    poked.add(key);
    button.classList.add('is-poked');
    updateCounter();
  }

  for (const button of buttons) {
    button.addEventListener('click', (event) => handlePoke(button, event));
    button.addEventListener('animationend', () => {
      clearTimeout(hopTimers.get(button));
      button.classList.remove('is-hopping');
    });
  }
}

if (typeof document !== 'undefined') {
  initDrawer();
}
