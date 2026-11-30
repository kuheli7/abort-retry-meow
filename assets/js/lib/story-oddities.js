// GLITCH.EXE: two things that have no business being inside a computer.
// Scene 2 has a rubber duck (squeeze it: it squeaks and becomes three ducks for a moment).
// Scene 6 has a toaster (press the lever: it pops a floppy disk instead of toast).
// Click, Enter/Space on the button, or E while Glitch is in that scene.

import { $, announce, isTyping, hasModifier } from './dom.js';
import { sound } from './sound.js';

function initStoryOddities() {
  const duck = $('#odd-duck');
  const toaster = $('#odd-toaster');
  const actor = $('#glitch-actor');
  if (!duck && !toaster) return;

  // Restart a CSS class so the effect plays again on every press.
  function replay(btn, cls, ms) {
    clearTimeout(btn._oddTimer);
    btn.classList.remove(cls);
    void btn.offsetWidth;
    btn.classList.add(cls);
    btn._oddTimer = setTimeout(() => btn.classList.remove(cls), ms);
  }

  function squeak() {
    sound.play('heart');
    replay(duck, 'is-split', 1400);
    announce('Squeak. There are three ducks now. Now there is one.');
  }

  function pop() {
    sound.play('piece');
    replay(toaster, 'is-popped', 1500);
    announce('The toaster pops out a floppy disk. No toast.');
  }

  duck?.addEventListener('click', squeak);
  toaster?.addEventListener('click', pop);

  window.addEventListener('keydown', (event) => {
    if (event.key.toLowerCase() !== 'e' || event.defaultPrevented || isTyping(event) || hasModifier(event)) return;
    if (document.querySelector('.story-shell.is-intro')) return;
    // Only while the story has the keyboard (same idea as the arrow keys), so E elsewhere stays quiet.
    const focus = document.activeElement;
    const onStage = !focus || focus === document.body || $('#story-stage')?.contains(focus) || document.fullscreenElement;
    if (!onStage) return;
    const scene = actor?.dataset.scene;
    if (scene === '1' && duck) squeak();
    else if (scene === '5' && toaster) pop();
  });
}

if (typeof document !== 'undefined') {
  initStoryOddities();
}
