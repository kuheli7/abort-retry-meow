import { $, el, announce, reducedMotion } from '../lib/dom.js';
import { Cat } from '../glitch/cat.js';
import { lostList, forgetAll } from '../lib/store.js';
import { chkName } from '../recovery/chkdsk.js';
import { sound, mountSoundToggle } from '../lib/sound.js';
import { scrollBuddy } from '../lib/scroll-buddy.js';
import { deskChase } from '../lib/desk-chase.js';
import { dreamer } from '../lib/dreamer.js';

const figure = $('#cat');
const says = $('#says');
const pet = $('#pet');
const sprite = $('#sprite');
const flipWrap = el('span', { class: 'cat-flip-wrap', 'aria-hidden': 'true' });
sprite.replaceWith(flipWrap);
flipWrap.append(sprite);
const heartsLayer = el('div', { class: 'cat-hearts', 'aria-hidden': 'true' });
figure.append(heartsLayer);

const cat = new Cat(sprite);
cat.setMood('whitesleep');
figure.hidden = false;
says.hidden = false;
pet.hidden = false;

const PET_FLIP_COUNT = 4;
const PET_FLIP_WINDOW_MS = 4000;
let timer;
let flipTimer;
let heartCleanTimer;
let petTimes = [];

function spawnHomeHearts(still) {
  clearTimeout(heartCleanTimer);
  heartsLayer.replaceChildren();
  const spots = [24, 50, 76];
  spots.forEach((leftPct, idx) => {
    const heart = el('img', {
      class: 'cat-heart-pop',
      src: '/assets/img/stickers/heart-full.webp',
      alt: '',
      'aria-hidden': 'true',
      decoding: 'async',
    });
    heart.style.left = `${leftPct}%`;
    if (still) {
      heart.style.bottom = `${8 + (idx % 2) * 10}px`;
    } else {
      heart.style.animationDelay = `${idx * 90}ms`;
    }
    heartsLayer.append(heart);
  });
  heartCleanTimer = setTimeout(() => heartsLayer.replaceChildren(), still ? 1100 : 1200);
}

pet.addEventListener('click', () => {
  const now = performance.now();
  petTimes = petTimes.filter((time) => now - time <= PET_FLIP_WINDOW_MS);
  petTimes.push(now);

  clearTimeout(timer);
  cat.setMood('whitedown');

  if (petTimes.length >= PET_FLIP_COUNT) {
    petTimes = [];
    clearTimeout(flipTimer);
    const still = reducedMotion();
    sound.play('win');
    spawnHomeHearts(still);
    if (still) {
      flipWrap.classList.remove('is-backflip');
      says.replaceChildren('*backflip in spirit* ', el('a', { class: 'says-go', href: '/pet/', text: 'play more ->' }));
      announce('Glitch does a backflip in spirit.');
    } else {
      flipWrap.classList.remove('is-backflip');
      void flipWrap.offsetWidth;
      flipWrap.classList.add('is-backflip');
      says.replaceChildren('wheee! ', el('a', { class: 'says-go', href: '/pet/', text: 'play more ->' }));
      announce('Glitch does a happy backflip!');
      flipTimer = setTimeout(() => {
        flipWrap.classList.remove('is-backflip');
      }, 920);
    }
  } else {
    sound.play('purr');
    says.textContent = 'prrrt.';
  }

  // After a backflip the bubble holds a link to /pet/, so it stays up longer.
  const linger = says.querySelector('.says-go') ? 7000 : 2600;
  timer = setTimeout(() => {
    flipWrap.classList.remove('is-backflip');
    cat.setMood('whitesleep');
    says.textContent = 'zzz';
  }, linger);
});

mountSoundToggle($('#sound-slot'));
dreamer({ figure, sprite, says, pet, flipWrap, cat });
scrollBuddy(figure);
deskChase({
  figure,
  pet,
  says,
  onHome() {
    clearTimeout(timer);
    flipWrap.classList.remove('is-backflip');
    cat.setMood('whitesleep');
    says.textContent = 'zzz';
  },
});
document.addEventListener('click', (event) => {
  const target = event.target instanceof Element ? event.target.closest('button, a') : null;
  if (target && target !== pet && !target.classList.contains('sound-toggle') && !target.hasAttribute('data-own-sound')) sound.play('click');
});

const list = $('#hoard');
const forget = $('#forget');
const formatDate = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

function diskLabel(item) {
  const target = new URL(location.origin);
  // Assigning the pathname keeps even a double-slash address on this disk.
  const href = String(item.href ?? item.path);
  const split = href.indexOf('?');
  target.pathname = split < 0 ? href : href.slice(0, split);
  target.search = split < 0 ? '' : href.slice(split);
  const date = new Date(item.at);
  return el('li', {}, [
    el('span', { text: chkName(item.no) }),
    el('a', { href: target.href, text: item.path }),
    Number.isNaN(date.getTime()) ? null : el('time', { datetime: date.toISOString(), text: formatDate.format(date) }),
  ]);
}

function showLost() {
  const lost = lostList();
  list.replaceChildren(...lost.map(diskLabel));
  list.hidden = !lost.length;
  forget.hidden = !lost.length;
  $('#empty').hidden = Boolean(lost.length);
}

forget.addEventListener('click', () => {
  forgetAll();
  showLost();
  $('#lost-title').focus();
  announce('Addresses and visits forgotten.');
});

showLost();
addEventListener('pageshow', showLost);
addEventListener('storage', showLost);
