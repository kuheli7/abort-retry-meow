// The recovery screen. 404.html already works without this script (real links, real text);
// this adds the guess, Glitch, the disk and the keys.

import { $, el, announce, reducedMotion, isTyping, hasModifier } from '../lib/dom.js';
import { countVisit, rememberLost } from '../lib/store.js';
import { guessRoute, toDosPath, displayPath } from '../core/guess.js';
import { buildDisk } from '../core/disk.js';
import { Cat, preloadStrips } from '../glitch/cat.js';
import { runMouse } from '../glitch/mouse.js';
import { LINES, pick } from '../glitch/lines.js';
import { SectorMap } from '../recovery/sectors.js';
import { Inspector } from '../recovery/inspector.js';
import { Hearts } from '../recovery/hearts.js';
import { renderChkdsk, renderFragments } from '../recovery/chkdsk.js';
import { sound, mountSoundToggle } from '../lib/sound.js';
import { liveRoom } from '../lib/room-video.js';

const path = location.pathname;
const shown = displayPath(path + location.search);
const crtShown = displayPath(path + location.search, 36);
const visits = countVisit();
const lostFile = rememberLost(shown, location.pathname + location.search);
const guess = guessRoute(path);

/* ---------- the words on screen ---------- */

for (const node of document.querySelectorAll('[data-path]')) {
  node.textContent = crtShown;
  if (crtShown !== shown) node.title = shown;
}
for (const node of document.querySelectorAll('[data-dos-path]')) node.textContent = toDosPath(path);

const retry = $('#retry');
retry.href = guess.route.path;
$('.why', retry).textContent = guess.route.name;
// The DOS line on the CRT: the same ways out, inside the first screen.
const crtRetry = $('#crt-retry');
crtRetry.href = guess.route.path;
crtRetry.setAttribute('aria-label', `Retry, go to ${guess.route.name}`);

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
    ? `${found.route.name} · ${found.route.title}`
    : `No match. Try ${found.route.name}.`;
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
says.hidden = false;

const cat = new Cat($('#sprite'));
preloadStrips();
const say = (text) => {
  says.textContent = text;
};
say(visits > 1 ? LINES.again : LINES.hello);

let pets = [];
let crashed = false;
let chasing = false;

petButton.addEventListener('click', () => {
  if (crashed || chasing) return;
  const now = performance.now();
  pets = pets.filter((time) => now - time < 3000);
  pets.push(now);
  if (pets.length >= 6) {
    sound.play('error');
    return crash();
  }
  sound.play('purr');
  if (!hearts.full) cat.setMood('happy', 900);
  say(pick(LINES.pet, pets.length - 1));
  hearts.earn('pet');
});
$('#crt-meow-wrap').hidden = false;
$('#crt-meow').addEventListener('click', () => petButton.click());

// The CRT taunts you a little, then points at the way out (which was there all along).
(() => {
  const typed = $('#crt-typed');
  const prompt = $('#crt-prompt');
  if (!typed || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const final = typed.textContent;
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));
  const type = async (text, ms) => { for (const ch of text) { typed.textContent += ch; await wait(ms); } };
  const erase = async (ms) => { while (typed.textContent) { typed.textContent = typed.textContent.slice(0, -1); await wait(ms); } };
  typed.textContent = '';
  typed.classList.add('is-typing');
  (async () => {
    await wait(700);
    await type('...and still, you came.', 60);
    await wait(1100);
    await erase(22);
    await wait(250);
    await type(final, 55);
    prompt.classList.add('is-called');
    setTimeout(eatPath, 600);
  })();
})();

// Glitch ate the missing page. Every address has its own taste: same path, same taste.
const TASTES = ['warm static', 'a 1998 modem', 'cold floppy', 'beige', 'a sneeze in Comic Sans', 'unplugged cable', 'sticky keyboard', 'rain on a fax', 'Tuesday', 'dial tone', 'screensaver', 'printer smell', 'a dusty fan', 'blue screen', 'old mouse ball', 'a missing semicolon'];
const taste = (() => {
  let h = 2166136261;
  for (const ch of path.toLowerCase()) h = Math.imul(h ^ ch.codePointAt(0), 16777619) >>> 0;
  return TASTES[h % TASTES.length];
})();
const ateLine = `${displayPath(path, 16)}? ate it. tasted like ${taste}.`;
let eating = false;
let ateOnce = false;

function eatPath() {
  if (eating || crashed || chasing) return;
  const code = $('.crt-screen [data-path]');
  const sprite = $('#sprite');
  const text = code?.firstChild;
  const tell = () => {
    if (!crashed && !chasing) say(ateLine);
    if (!ateOnce) announce(`Glitch ate ${displayPath(path, 40)}. It tasted like ${taste}.`);
    ateOnce = true;
  };
  if (!code || !sprite || !text || text.nodeType !== 3 || reducedMotion() || !document.body.animate) return tell();
  eating = true;
  code.classList.remove('is-eaten');
  const style = getComputedStyle(code);
  const box = sprite.getBoundingClientRect();
  const mouthX = box.left + box.width * 0.5 + scrollX;
  const mouthY = box.top + box.height * 0.52 + scrollY;
  const layer = el('div', { class: 'eat-layer', 'aria-hidden': 'true' });
  const range = document.createRange();
  const letters = [];
  let offset = 0;
  for (const ch of text.data) {
    if (ch.trim()) {
      range.setStart(text, offset);
      range.setEnd(text, offset + ch.length);
      const r = range.getBoundingClientRect();
      if (r.width) {
        const node = el('span', { class: 'eat-letter', text: ch });
        Object.assign(node.style, {
          left: `${r.left + scrollX}px`, top: `${r.top + scrollY}px`, height: `${r.height}px`, lineHeight: `${r.height}px`,
          fontFamily: style.fontFamily, fontSize: style.fontSize, fontWeight: style.fontWeight,
          letterSpacing: style.letterSpacing, color: style.color, textShadow: style.textShadow,
        });
        layer.append(node);
        letters.push({ node, x: r.left + scrollX + r.width / 2, y: r.top + scrollY + r.height / 2 });
      }
    }
    offset += ch.length;
  }
  if (!letters.length) {
    eating = false;
    return tell();
  }
  document.body.append(layer);
  code.classList.add('is-eaten');
  let left = letters.length;
  let over = false;
  const finish = () => {
    if (over) return;
    over = true;
    layer.remove();
    eating = false;
    if (!crashed && !chasing && !hearts.full) cat.setMood('happy', 1200);
    tell();
  };
  const gap = Math.max(45, Math.min(120, 1700 / letters.length));
  letters.forEach((item, n) => {
    const dx = Math.round(mouthX - item.x);
    const dy = Math.round(mouthY - item.y);
    const side = n % 2 ? 1 : -1;
    const anim = item.node.animate([
      { transform: 'translate(0, 0) scale(1)', opacity: 1 },
      { transform: `translate(${Math.round(dx * 0.3 + side * 14)}px, ${Math.round(dy * 0.5)}px) scale(1.2) rotate(${side * 14}deg)`, opacity: 1, offset: 0.45 },
      { transform: `translate(${dx}px, ${dy}px) scale(0.2) rotate(0deg)`, opacity: 0 },
    ], { duration: 760, delay: 350 + n * gap, easing: 'steps(8, end)', fill: 'both' });
    anim.onfinish = () => {
      item.node.remove();
      if (n % 2 === 0 || left === 1) sound.play('key');
      figure.classList.remove('is-nom');
      void figure.offsetWidth;
      figure.classList.add('is-nom');
      left -= 1;
      if (!left) finish();
    };
  });
  // In case a hidden tab never finishes the animations.
  setTimeout(finish, 350 + letters.length * gap + 2500);
}

// Click the eaten address to watch him do it again.
$('.crt-screen .explain')?.addEventListener('click', () => eatPath());
if (matchMedia('(prefers-reduced-motion: reduce)').matches || !$('#crt-typed')) setTimeout(eatPath, 1500);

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
  sound.play('boot');
  halt.hidden = true;
  crashed = false;
  cat.setMood(hearts.full ? 'whitedown' : 'happy', hearts.full ? 0 : 900);
  say(LINES.rebooted);
  petButton.focus();
});

// Glitch turns toward the pointer, and toward whatever has keyboard focus.
let frame = 0;
let pointerX = 0;
addEventListener(
  'pointermove',
  (event) => {
    if (chasing) return;
    pointerX = event.clientX;
    if (!frame) {
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (chasing) return;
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
  if (chasing) return;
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
  if (!chasing && event.target instanceof HTMLElement && event.target !== petButton) cat.lookAtElement(event.target);
});

/* ---------- the disk ---------- */

const disk = $('#disk');
disk.hidden = false;
$('#progress-dock').hidden = false;

const cells = buildDisk(shown);
const foundChains = new Set();
const fragmentsEl = $('#fragments');
renderFragments(fragmentsEl, cells, foundChains);

const hearts = new Hearts($('#hearts'), {
  reward: { href: guess.route.path, name: guess.route.name },
  actions: {
    pet: () => petButton.click(),
    pieces: (event) => openDisk(event),
    mouse: (event) => {
      openDisk(event);
      const toy = cells.findIndex((cell) => cell.kind === 'toy');
      if (toy < 0) return;
      map.focus(toy);
      map.select(toy);
      $('#inspector .open')?.focus();
    },
  },
  onFull() {
    $('#room').classList.add('is-recovered');
    $('#tab-icon')?.setAttribute('href', '/assets/img/tab/happy.svg');
    $('#crt-recovered').hidden = false;
    renderChkdsk($('#chkdsk'), { path: shown, route: guess.route, fileNo: lostFile.no });
    if (!chasing) cat.takeHoodOff(reducedMotion());
    say('File recovered!');
    announce(`All five hearts. File recovered. The closest real page is ${guess.route.name}.`);
  },
});

// Every heart chimes; address pieces get their own three notes, and the last heart plays the jingle.
const earnHeart = hearts.earn.bind(hearts);
hearts.earn = (source) => {
  const fresh = earnHeart(source);
  if (fresh) sound.play(hearts.full ? 'win' : source.startsWith('chain') ? 'piece' : 'heart');
  return fresh;
};

// A small blip for every button and link, except the ones with their own sound.
mountSoundToggle($('#sound-slot'));
liveRoom(document.querySelector('.room-center'));
document.addEventListener('click', (event) => {
  const target = event.target instanceof Element ? event.target.closest('button, a') : null;
  if (target && target !== petButton && target.id !== 'reboot' && !target.classList.contains('sound-toggle')) {
    sound.play('click');
  }
});

const inspector = new Inspector($('#inspector'), {
  onRunMouse(event) {
    if (crashed) return announce('Reboot Glitch to run MOUSE.COM.');
    if (chasing) return;
    chasing = true;
    clearTimeout(dozeTimer);
    say(LINES.toy);
    announce('Mouse driver loaded. Glitch follows your pointer or keyboard focus. Escape recalls them.');
    runMouse(event, figure, {
      onCatch() {
        say('caught it!');
        sound.play('catch');
        if (!hearts.full) announce('Glitch caught the mouse.');
        hearts.earn('toy');
      },
      onReturn(caught) {
        chasing = false;
        if (hearts.full) {
          cat.takeHoodOff(reducedMotion());
          say('File recovered!');
        } else {
          cat.setMood(caught ? 'happy' : 'neutral', caught ? 900 : 0);
          if (!caught) say('back in my sector.');
        }
        stir();
      },
    });
  },
});
const map = new SectorMap($('#map'), cells, { onSelect });

function onSelect(cell, button) {
  inspector.show(cell);
  if (!chasing) cat.lookAtElement(button);
  if (crashed) return;
  map.mark(cell.index);
  if (cell.kind === 'lost') {
    foundChains.add(cell.chain);
    renderFragments(fragmentsEl, cells, foundChains);
    const fresh = hearts.earn(`chain${cell.chain}`);
    if (hearts.full) return;
    cat.setMood(fresh ? 'excited' : 'happy', 1200);
    say(fresh ? LINES.lost : LINES.lostAgain);
  } else if (cell.kind === 'toy') {
    if (!hearts.full) cat.setMood('confused', 900);
    say('did that file squeak?');
  } else if (cell.kind === 'cat') {
    if (!hearts.full) cat.setMood('confused', 1400);
    say(LINES.cat);
  } else if (cell.kind === 'bad') {
    sound.play('error');
    if (!hearts.full) cat.setMood('sulk', 1600);
    say(LINES.bad);
  } else if (cell.kind === 'free') {
    say(LINES.free);
  } else {
    if (!hearts.full) cat.setMood('happy', 900);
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
$('.why', fail).textContent = 'Disk map';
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
    if (crashed || chasing || hearts.full || cat.mood !== 'keyboard') return;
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
