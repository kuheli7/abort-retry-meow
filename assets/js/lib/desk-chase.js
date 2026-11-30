// Move the mouse around the room on the home page and Glitch wakes up for it: he hops down the
// books to the desk, runs under the cursor, hops for it, climbs back up for a better try,
// misses, falls, and cries a little before climbing home to sleep. Mouse only and decoration
// only (aria-hidden). Still one cat: the monitor Glitch and the scroll walker hide meanwhile.

import { reducedMotion } from './dom.js';
import { sound } from './sound.js';

// Spots in % of the room picture (wide.webp, drawn at 100% x 100% of .room-center).
const MONITOR = { x: 50.3, y: 18.4 };
const BOOKS = { x: 29.6, y: 81 };
const FLOPPY = { x: 86.5, y: 72.4 };
const DESK = 92.8;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function deskChase({ figure, pet, says, onHome }) {
  const room = document.querySelector('.room-center');
  const wide = matchMedia('(min-width: 40.01rem) and (hover: hover) and (pointer: fine)');
  if (!room || !figure || reducedMotion()) return;

  const actor = document.createElement('div');
  actor.className = 'desk-chaser';
  actor.setAttribute('aria-hidden', 'true');
  actor.hidden = true;
  const body = document.createElement('span');
  body.className = 'desk-chaser-sprite';
  const bubble = document.createElement('span');
  bubble.className = 'desk-chaser-says';
  bubble.hidden = true;
  actor.append(body, bubble);
  room.append(actor);

  const cur = { x: 50, y: 50 };
  let token = 0;
  let busy = false;
  let travelled = 0;
  let lastMove = null;
  let roomSince = 0;
  let restUntil = 0;
  let x = MONITOR.x;
  let y = MONITOR.y;
  let face = -1;

  const alive = (t) => t === token;
  const wait = (ms, t) => new Promise((done) => setTimeout(() => done(alive(t)), ms));
  const frames = (ms, t, draw) => new Promise((done) => {
    const start = performance.now();
    const step = (now) => {
      if (!alive(t)) { done(false); return; }
      const p = Math.min(1, (now - start) / ms);
      draw(p);
      if (p >= 1) { done(true); return; }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });

  const place = () => {
    actor.style.left = `${x.toFixed(2)}%`;
    actor.style.top = `${y.toFixed(2)}%`;
    actor.style.setProperty('--facing', String(face));
  };
  const pose = (name, restart = false) => {
    if (!restart && actor.dataset.pose === name) return;
    actor.dataset.pose = '';
    void actor.offsetWidth;
    actor.dataset.pose = name;
  };
  const say = (text) => {
    bubble.textContent = text;
    bubble.hidden = !text;
  };
  const lookAtCursor = () => {
    if (Math.abs(cur.x - x) > 0.5) face = cur.x >= x ? 1 : -1;
    place();
  };

  // One hop along an arc. lift is the extra height in % of the room height.
  async function hop(to, lift, ms, t, { land = true } = {}) {
    const from = { x, y };
    if (Math.abs(to.x - from.x) > 0.5) face = to.x >= from.x ? 1 : -1;
    pose('jump', true);
    sound.play('step');
    const ok = await frames(ms, t, (p) => {
      x = from.x + (to.x - from.x) * p;
      y = from.y + (to.y - from.y) * p - lift * 4 * p * (1 - p);
      place();
    });
    if (!ok || !land) return ok;
    pose('land', true);
    return wait(200, t);
  }

  // Run along the desk under the cursor until he has stood under it for a moment.
  function follow(ms, t) {
    return new Promise((done) => {
      const end = performance.now() + ms;
      let last = performance.now();
      let under = 0;
      const step = (now) => {
        if (!alive(t)) { done(false); return; }
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        const dx = clamp(cur.x, 5, 95) - x;
        if (Math.abs(dx) > 1.2) {
          const far = Math.abs(dx) > 9;
          x += Math.sign(dx) * Math.min(Math.abs(dx), (far ? 30 : 16) * dt);
          face = dx > 0 ? 1 : -1;
          pose(far ? 'run' : 'walk');
          under = 0;
        } else {
          pose('sit');
          under += dt;
        }
        place();
        if (under > 0.45 || now > end) { done(true); return; }
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }

  async function walkTo(tx, t) {
    const from = x;
    face = tx >= from ? 1 : -1;
    pose('walk');
    const ok = await frames(Math.max(200, Math.abs(tx - from) * 55), t, (p) => {
      x = from + (tx - from) * p;
      place();
    });
    if (ok) pose('sit');
    return ok;
  }

  function goHome() {
    token += 1;
    busy = false;
    actor.hidden = true;
    actor.className = 'desk-chaser';
    say('');
    figure.classList.remove('is-away');
    document.body.classList.remove('is-desk-chase');
    says.hidden = false;
    onHome?.();
    restUntil = performance.now() + 15000;
    travelled = 0;
  }

  async function chase() {
    busy = true;
    const t = ++token;
    document.body.classList.add('is-desk-chase');
    says.hidden = true;
    figure.classList.add('is-away');
    x = MONITOR.x;
    y = MONITOR.y;
    lookAtCursor();
    pose('surprise', true);
    say('!');
    actor.hidden = false;
    sound.play('key');
    if (!(await wait(650, t))) return;
    say('');

    // Down the books to the desk.
    if (!(await hop(BOOKS, 9, 620, t))) return;
    if (!(await hop({ x: BOOKS.x - 5, y: DESK }, 5, 360, t))) return;

    // After the cursor, then a few hops under it.
    if (!(await follow(4200, t))) return;
    lookAtCursor();
    pose('surprise', true);
    say('?');
    if (!(await wait(420, t))) return;
    say('');
    for (const lift of [6, 9, 12]) {
      if (!(await hop({ x, y }, lift, 300 + lift * 12, t))) return;
    }
    say('hmm.');
    pose('sit');
    if (!(await wait(700, t))) return;
    say('');

    // Climb the nearer pile for a better try.
    const pile = Math.abs(cur.x - BOOKS.x) <= Math.abs(cur.x - FLOPPY.x) ? BOOKS : FLOPPY;
    const side = x <= pile.x ? -1 : 1;
    if (!(await walkTo(pile.x + side * 7, t))) return;
    actor.classList.add('is-climbing');
    if (!(await hop({ x: pile.x + side * 3, y: (pile.y + DESK) / 2 }, 3, 260, t, { land: false }))) return;
    if (!(await hop(pile, 4, 300, t))) return;
    actor.classList.remove('is-climbing');
    lookAtCursor();
    pose('sit');
    actor.classList.add('is-wiggle');
    if (!(await wait(800, t))) return;
    actor.classList.remove('is-wiggle');

    // The big leap. Not even close.
    const dir = cur.x >= x ? 1 : -1;
    const landX = clamp(x + dir * 16, 6, 94);
    sound.play('catch');
    say('!!');
    if (!(await hop({ x: (x + landX) / 2, y: pile.y - 16 }, 6, 360, t, { land: false }))) return;
    actor.classList.add('is-falling');
    pose('surprise', true);
    say('');
    if (!(await hop({ x: landX, y: DESK }, 2, 420, t, { land: false }))) return;
    actor.classList.remove('is-falling');
    actor.classList.add('is-thud');
    pose('land', true);
    sound.play('error');
    if (!(await wait(500, t))) return;
    actor.classList.remove('is-thud');

    // Crying.
    pose('cry');
    actor.classList.add('is-crying');
    say('waaah');
    if (!(await wait(1700, t))) return;
    say('it was RIGHT there');
    if (!(await wait(1800, t))) return;
    say('*sniff*');
    if (!(await wait(1000, t))) return;
    actor.classList.remove('is-crying');
    say('');

    // Back up to the monitor to sulk asleep.
    if (!(await walkTo(BOOKS.x - 6, t))) return;
    if (!(await hop(BOOKS, 4, 300, t))) return;
    if (!(await hop(MONITOR, 8, 640, t))) return;
    goHome();
  }

  function onMove(event) {
    if (!wide.matches || event.pointerType !== 'mouse') return;
    const r = room.getBoundingClientRect();
    cur.x = ((event.clientX - r.left) / r.width) * 100;
    cur.y = ((event.clientY - r.top) / r.height) * 100;
    const now = performance.now();
    // Heading for the monitor cat to pet him? Then he stays put.
    const nearCat = Math.abs(cur.x - MONITOR.x) < 14 && cur.y < 42;
    if (busy || now < restUntil || nearCat || pet.matches(':hover')) {
      lastMove = null;
      return;
    }
    if (!lastMove) roomSince = now;
    else travelled += Math.hypot(event.clientX - lastMove[0], event.clientY - lastMove[1]);
    lastMove = [event.clientX, event.clientY];
    const f = figure.getBoundingClientRect();
    if (travelled > 380 && now - roomSince > 900 && f.top >= 0 && f.bottom <= innerHeight) chase();
  }

  room.addEventListener('pointermove', onMove, { passive: true });
  pet.addEventListener('click', () => { restUntil = performance.now() + 9000; travelled = 0; });
  room.addEventListener('pointerleave', () => { lastMove = null; travelled = Math.min(travelled, 120); });
  // Never leave him stranded: scrolling the room away, a narrow window or a hidden tab sends him home.
  addEventListener('scroll', () => {
    if (!busy) return;
    const r = room.getBoundingClientRect();
    if (r.bottom < 80 || r.top > innerHeight - 80) goHome();
  }, { passive: true });
  wide.addEventListener?.('change', () => { if (busy) goHome(); });
  document.addEventListener('visibilitychange', () => { if (busy && document.hidden) goHome(); });
}
