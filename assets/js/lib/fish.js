// Now and then an odd fish with little legs falls from the ceiling into the room, lands on the
// desk, flops, says "blub." and walks off. Click it and it boings back up. Type "fish" for one.
// Decoration only: hidden from screen readers, never focusable, gone in a few seconds.
import { reducedMotion } from './dom.js';
import { sound } from './sound.js';

const ART = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 14' shape-rendering='crispEdges'><path fill='#0e0308' d='M8 0h3v1H8zM7 1h1v1H7zM11 1h1v1H11zM3 2h4v1H3zM11 2h4v1H11zM1 3h2v1H1zM15 3h2v1H15zM0 4h1v1H0zM2 4h1v1H2zM17 4h1v1H17zM0 5h1v1H0zM3 5h1v1H3zM15 5h1v1H15zM17 5h1v1H17zM0 6h1v1H0zM3 6h1v1H3zM18 6h1v1H18zM0 7h1v1H0zM3 7h1v1H3zM17 7h1v1H17zM0 8h1v1H0zM2 8h1v1H2zM16 8h1v1H16zM1 9h2v1H1zM14 9h3v1H14zM3 10h2v1H3zM13 10h1v1H13zM5 11h1v1H5zM7 11h1v1H7zM10 11h1v1H10zM12 11h1v1H12zM5 12h1v1H5zM7 12h1v1H7zM10 12h1v1H10zM12 12h1v1H12zM4 13h1v1H4zM8 13h1v1H8zM10 13h1v1H10zM14 13h1v1H14z'/><path fill='#ff7e9e' d='M8 1h3v1H8zM1 4h1v1H1zM1 5h2v1H1zM1 6h2v1H1zM1 7h2v1H1zM1 8h1v1H1z'/><path fill='#ffa24a' d='M7 2h4v1H7zM3 3h12v1H3zM3 4h2v1H3zM8 4h6v1H8zM4 5h1v1H4zM7 5h7v1H7zM4 6h14v1H4zM4 7h3v1H4zM8 7h4v1H8zM13 7h4v1H13zM4 8h3v1H4zM8 8h4v1H8zM13 8h3v1H13zM5 9h9v1H5z'/><path fill='#ffd890' d='M5 4h3v1H5zM5 5h2v1H5z'/><path fill='#ffe8ef' d='M14 4h3v1H14zM14 5h1v1H14zM16 5h1v1H16z'/><path fill='#d9562e' d='M7 7h1v1H7zM12 7h1v1H12zM3 8h1v1H3zM7 8h1v1H7zM12 8h1v1H12zM3 9h2v1H3zM5 10h8v1H5z'/><path fill='#ffb8ca' d='M6 11h1v1H6zM11 11h1v1H11zM6 12h1v1H6zM11 12h1v1H11z'/><path fill='#6fe8ff' d='M5 13h3v1H5zM11 13h3v1H11z'/></svg>";
const FIRST_MS = 15000;
const GAP_MS = 45000;
const MAX_AUTO = 3;
let autoCount = 0;
let live = null;
let timer = 0;

const room = () => document.querySelector('.room-center');
const isTall = () => matchMedia('(max-width: 40rem)').matches;

function ensureCss() {
  if (document.querySelector('link[data-fish]')) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = '/assets/css/fish.css';
  link.dataset.fish = '';
  document.head.append(link);
}

function canDrop() {
  return !live && !!room() && !reducedMotion() && !document.hidden && !document.body.classList.contains('is-desk-chase');
}

// A clipping box over the room, so the fish really comes through the ceiling.
function sky() {
  const host = room();
  let box = host.querySelector(':scope > .fish-sky');
  if (!box) {
    box = document.createElement('div');
    box.className = 'fish-sky';
    box.setAttribute('aria-hidden', 'true');
    host.append(box);
  }
  return box;
}

function gone(fish) {
  fish.node.remove();
  if (live === fish) live = null;
}

// Falls with gravity, in pixel steps.
function fall(node, land) {
  const frames = [];
  for (let i = 0; i <= 8; i += 1) frames.push({ top: `${-14 + (land + 14) * (i / 8) ** 2}%` });
  return node.animate(frames, { duration: 640, easing: 'steps(8, end)', fill: 'forwards' });
}

export function dropFish(typed = false) {
  if (!canDrop()) return false;
  ensureCss();
  const land = isTall() ? 90 : 92.8;
  const left = Math.random() < 0.5 ? 37 + Math.random() * 7 : 58 + Math.random() * 18;
  const flip = Math.random() < 0.5;
  const body = document.createElement('i');
  body.className = 'fish-body';
  body.innerHTML = ART;
  const blub = document.createElement('b');
  blub.className = 'fish-blub';
  blub.textContent = 'blub.';
  const node = document.createElement('i');
  node.className = `fish-drop${flip ? ' is-flip' : ''}`;
  node.setAttribute('aria-hidden', 'true');
  node.tabIndex = -1;
  node.style.left = `${left.toFixed(1)}%`;
  node.style.top = '-14%';
  node.append(blub, body);
  sky().append(node);
  const fish = { node, timers: [], anim: null };
  live = fish;
  const later = (ms, fn) => fish.timers.push(setTimeout(fn, ms));

  fish.anim = fall(node, land);
  later(640, () => {
    if (typed) sound.play('step');
    node.classList.add('is-landed');
  });
  later(1500, () => node.classList.add('is-blub'));
  later(3000, () => node.classList.remove('is-blub'));
  // Stands up on its little legs and walks off the desk.
  later(5600, () => {
    node.classList.remove('is-landed');
    node.classList.add('is-walk');
    const away = flip ? -16 : 16;
    fish.anim = node.animate(
      [{ transform: 'translate(-50%, -100%)', opacity: 1 }, { transform: `translate(calc(-50% + ${away * 20}%), -100%)`, opacity: 1, offset: 0.8 }, { transform: `translate(calc(-50% + ${away * 24}%), -100%)`, opacity: 0 }],
      { duration: 2600, easing: 'steps(13, end)', fill: 'forwards' },
    );
    fish.anim.onfinish = () => gone(fish);
  });
  later(9000, () => gone(fish));

  node.addEventListener('click', () => {
    if (node.classList.contains('is-boing')) return;
    fish.timers.forEach(clearTimeout);
    fish.anim?.cancel();
    sound.play('catch');
    node.className = `fish-drop is-boing${flip ? ' is-flip' : ''}`;
    node.style.top = `${land}%`;
    const up = node.animate([{ top: `${land}%` }, { top: `${land - 8}%`, offset: 0.15 }, { top: '-30%' }], { duration: 700, easing: 'steps(7, end)', fill: 'forwards' });
    up.onfinish = () => gone(fish);
  });
  return true;
}

function schedule(ms) {
  clearTimeout(timer);
  timer = setTimeout(() => {
    if (autoCount >= MAX_AUTO) return;
    if (dropFish()) {
      autoCount += 1;
      schedule(GAP_MS);
    } else schedule(5000);
  }, ms);
}

export function startFish() {
  if (!room() || reducedMotion()) return;
  ensureCss();
  schedule(FIRST_MS);
}
