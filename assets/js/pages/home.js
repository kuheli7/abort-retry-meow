// The home page: Glitch asleep on the warm part of the screen. A click wakes them for a moment.

import { $ } from '../lib/dom.js';
import { Cat, preloadStrips } from '../glitch/cat.js';

const figure = $('#cat');
const cat = new Cat($('#sprite'));
const says = $('#says');
let timer = 0;

cat.setMood('sleep');
figure.hidden = false;
preloadStrips();

$('#pet').addEventListener('click', () => {
  clearTimeout(timer);
  cat.setMood('happy');
  says.textContent = "go and break a link. I'll be here.";
  timer = setTimeout(() => {
    cat.setMood('sleep');
    says.textContent = 'zzz';
  }, 2600);
});
