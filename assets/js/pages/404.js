// The recovery screen. 404.html already works without this script (real links, real text);
// this adds the guess, Glitch, the disk and the keys.

import { $, el, announce, reducedMotion, isTyping, hasModifier } from '../lib/dom.js';
import { countVisit, rememberLost, lostList } from '../lib/store.js';
import { guessRoute, toDosPath, displayPath } from '../core/guess.js';
import { buildDisk } from '../core/disk.js';
import { Cat, preloadStrips } from '../glitch/cat.js';
import { LINES, pick } from '../glitch/lines.js';
import { SectorMap } from '../recovery/sectors.js';
import { Inspector } from '../recovery/inspector.js';
import { Hearts } from '../recovery/hearts.js';
import { renderChkdsk } from '../recovery/chkdsk.js';

const path = location.pathname;
const shown = displayPath(path + location.search);
const visits = countVisit();
rememberLost(shown);
const guess = guessRoute(path);

/* ---------- the words on screen ---------- */

for (const node of document.querySelectorAll('[data-path]')) node.textContent = shown;
for (const node of document.querySelectorAll('[data-dos-path]')) node.textContent = toDosPath(path);

const retry = $('#retry');
retry.href = guess.route.path;
$('.why', retry).textContent = guess.word
  ? `open ${guess.route.name}, the closest page to “${guess.word}”`
  : `open ${guess.route.name}, a map of every page here`;

const back = $('#back');
const cameFromHere = (() => {
  try {
    return new URL(document.referrer).origin === location.origin;
  } catch {
    return false;
  }
})();
if (cameFromHere && history.length > 1) {
  back.hidden = false;
  back.addEventListener('click', () => history.back());
}

/* ---------- looking for something ---------- */

const find = $('#find');
const query = $('#q');
const hint = $('#hint');
const guessFor = (text) => guessRoute(`/${text.trim()}`);
find.hidden = false;
query.addEventListener('input', () => {
  const text = query.value.trim();
  if (!text) return (hint.textContent = '');
  const found = guessFor(text);
  hint.textContent = found.word
    ? `Closest page: ${found.route.name} (${found.route.title}). Enter opens it.`
    : `Nothing close to “${text}”. Enter opens README.TXT, which lists every page.`;
});
find.addEventListener('submit', (event) => {
  event.preventDefault();
  location.href = guessFor(query.value).route.path;
});

/* ---------- Glitch ---------- */

const figure = $('#cat');
const petButton = $('#pet');
const says = $('#says');
const halt = $('#halt');
figure.hidden = false;

const cat = new Cat($('#sprite'));
preloadStrips();
const say = (text) => {
  says.textContent = text;
};
say(visits > 1 ? LINES.again : LINES.hello);

let pets = [];
let crashed = false;

petButton.addEventListener('click', () => {
  if (crashed) return;
  const now = performance.now();
  pets = pets.filter((time) => now - time < 3000);
  pets.push(now);
  if (pets.length >= 6) return crash();
  cat.setMood('happy', 900);
  say(pick(LINES.pet, pets.length - 1));
  hearts.earn('pet');
});

function crash() {
  crashed = true;
  pets = [];
  say('');
  const still = reducedMotion();
  cat.tear(still ? 500 : 900, () => {
    halt.hidden = false;
    $('#reboot').focus();
    announce('Internal stack overflow. System halted. Glitch purred too hard.');
  }, still);
}

$('#reboot').addEventListener('click', () => {
  halt.hidden = true;
  crashed = false;
  cat.setMood('happy', 900);
  say(LINES.rebooted);
  petButton.focus();
});

// Glitch turns toward the pointer, and toward whatever has keyboard focus.
let frame = 0;
let pointerX = 0;
addEventListener(
  'pointermove',
  (event) => {
    pointerX = event.clientX;
    if (!frame) {
      frame = requestAnimationFrame(() => {
        frame = 0;
        cat.lookAt(pointerX);
        stir();
      });
    }
  },
  { passive: true },
);

// Leave the page alone for a while and Glitch dozes off. Any movement wakes them.
const DOZE_AFTER = 45000;
let dozeTimer = 0;
let napping = false;

function stir() {
  clearTimeout(dozeTimer);
  if (cat.mood === 'sleep' && !napping) {
    cat.setMood('happy', 900);
    say(LINES.woke);
  }
  dozeTimer = setTimeout(() => {
    if (cat.mood !== 'neutral' || crashed) return;
    cat.setMood('sleep');
    say('zzz');
  }, DOZE_AFTER);
}

for (const type of ['keydown', 'pointerdown', 'scroll']) addEventListener(type, stir, { passive: true });
stir();
document.addEventListener('focusin', (event) => {
  if (event.target instanceof HTMLElement && event.target !== petButton) cat.lookAtElement(event.target);
});

/* ---------- the disk ---------- */

const disk = $('#disk');
disk.hidden = false;

const hearts = new Hearts($('#hearts'), {
  onFull() {
    const lost = lostList();
    renderChkdsk($('#chkdsk'), { path: shown, route: guess.route, fileNo: Math.max(0, lost.length - 1) });
    cat.setMood('happy', 2400);
    say(LINES.full);
    announce(`All five hearts. CHKDSK put your address back together. The closest real page is ${guess.route.name}.`);
  },
});

const inspector = new Inspector($('#inspector'));
const map = new SectorMap($('#map'), buildDisk(shown), { onSelect });

function onSelect(cell, button) {
  inspector.show(cell);
  cat.lookAtElement(button);
  map.mark(cell.index);
  if (crashed) return;
  if (cell.kind === 'lost') {
    const fresh = hearts.earn(`chain${cell.chain}`);
    cat.setMood(fresh ? 'excited' : 'happy', 1200);
    say(fresh ? LINES.lost : LINES.lostAgain);
  } else if (cell.kind === 'toy') {
    hearts.earn('toy');
    cat.setMood('excited', 1400);
    say(LINES.toy);
  } else if (cell.kind === 'cat') {
    cat.setMood('confused', 1400);
    say(LINES.cat);
  } else if (cell.kind === 'bad') {
    cat.setMood('sulk', 1600);
    say(LINES.bad);
  } else if (cell.kind === 'free') {
    say(LINES.free);
  } else {
    cat.setMood('happy', 900);
    say(LINES.file);
  }
}

function openDisk(event) {
  event?.preventDefault();
  disk.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
  map.focus(map.firstLost());
}

const fail = $('#fail');
fail.href = '#disk';
$('.why', fail).textContent = 'let Glitch dig through the disk for your page';
fail.addEventListener('click', openDisk);

/* ---------- keys: the DOS letters still work ---------- */

addEventListener('keydown', (event) => {
  if (event.defaultPrevented || isTyping(event) || hasModifier(event)) return;
  const key = event.key.toLowerCase();
  if (key === 'a') location.href = '/';
  else if (key === 'r') location.href = retry.href;
  else if (key === 'f') openDisk(event);
  else if (key === 'p') petButton.click();
  else if (key === 'b' && !back.hidden) history.back();
  else if (key === '/') {
    event.preventDefault();
    query.focus();
  }
});

/* ---------- third visit: Glitch fell asleep on the keyboard ---------- */

if (visits === 3) keyboardNap();

function keyboardNap() {
  const cmd = $('#cmd');
  const mash = 'ffffffffffffffffgggggggggghhhhhhhhhhh;;;;;;;;;;;;;;';
  const line = el('p', { class: 'cmd', 'aria-hidden': 'true' });
  const error = el('p', { class: 'cmd', 'aria-hidden': 'true' });
  cmd.before(line, error);
  napping = true;
  cat.setMood('keyboard');
  say('zzz');

  const wake = () => {
    napping = false;
    error.textContent = 'Bad command or file name';
    cat.setMood('happy', 1600);
    say(LINES.keyboard);
  };
  if (reducedMotion()) {
    line.textContent = `C:\\> ${mash}`;
    setTimeout(wake, 1400);
    return;
  }
  let typed = 0;
  const timer = setInterval(() => {
    typed += 1 + Math.floor(Math.random() * 3);
    line.textContent = `C:\\> ${mash.slice(0, typed)}`;
    if (typed >= mash.length) {
      clearInterval(timer);
      setTimeout(wake, 700);
    }
  }, 45);
}
