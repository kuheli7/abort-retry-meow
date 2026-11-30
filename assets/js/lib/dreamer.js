// Glitch is asleep on Home, but not quietly: now and then he sleep-sings,
// or wakes up, does a backflip, says "did i do that?" and goes back to sleep.
import { reducedMotion } from './dom.js';
import { sound } from './sound.js';

const SONGS = [
  '~ la la 404 ~',
  '~ abort, retry, meowww ~',
  '~ floppy disk, my floppy disk ~',
  '~ i am the cursor now ~',
  '~ mmm... tuna.exe ~',
];

const rand = (min, max) => min + Math.random() * (max - min);

export function dreamer({ figure, sprite, says, pet, flipWrap, cat }) {
  let timers = [];
  let busy = false;

  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const asleep = () => (
    !document.hidden
    && !busy
    && sprite.dataset.anim === 'whitesleep'
    && says.textContent.trim() === 'zzz'
    && !figure.classList.contains('is-away')
    && !document.body.classList.contains('is-desk-chase')
    && figure.getBoundingClientRect().bottom > 0
    && figure.getBoundingClientRect().top < innerHeight
  );

  function stop() {
    timers.forEach(clearTimeout);
    timers = [];
    flipWrap.classList.remove('is-backflip');
    says.setAttribute('aria-live', 'polite');
    busy = false;
  }

  function sleepAgain() {
    says.setAttribute('aria-live', 'polite');
    flipWrap.classList.remove('is-backflip');
    cat.setMood('whitesleep');
    says.textContent = 'zzz';
    busy = false;
    schedule(rand(20000, 45000));
  }

  function sing() {
    busy = true;
    says.setAttribute('aria-live', 'off');
    says.textContent = SONGS[Math.floor(Math.random() * SONGS.length)];
    sound.play('sing');
    later(sleepAgain, 4200);
  }

  function backflip() {
    busy = true;
    says.setAttribute('aria-live', 'off');
    cat.setMood('whitedown');
    says.textContent = 'huh?!';
    later(() => {
      if (!reducedMotion()) {
        flipWrap.classList.remove('is-backflip');
        void flipWrap.offsetWidth;
        flipWrap.classList.add('is-backflip');
      }
      sound.play('catch');
      says.textContent = 'did i do that?';
    }, 700);
    later(() => { says.textContent = '...'; }, 2200);
    later(sleepAgain, 3200);
  }

  function schedule(ms) {
    later(() => {
      if (!asleep()) return schedule(6000);
      return Math.random() < 0.5 ? sing() : backflip();
    }, ms);
  }

  // Petting or chasing takes over: drop whatever the dream was doing.
  pet.addEventListener('click', () => { stop(); schedule(rand(25000, 50000)); });
  schedule(rand(9000, 15000));
}
