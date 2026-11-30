// Small ambient life for the still pictures: lantern glows, twinkling stars, blinking LEDs,
// steam, drifting papers, and an idle wiggle for the stickers. Decoration only (aria-hidden,
// pointer-events none), paused off screen, and switched off for reduced motion.

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

// Spots in % of the painted picture: [kind, x, y, ...]
// g = glow (size %, colour), t = twinkle, b = blink (w px, h px, colour), s = steam, p = paper.
/*SPOTS*/
const SPOTS = {
  "scene-1": [["g",18,22,9,"m"],["g",32.7,24,11,"w"],["g",90,14,7,"w"],["t",12,15],["t",20.5,38],["t",9.5,42],["t",15,30],["b",11,57,3,4,"w"],["b",17,55,3,4,"w"],["b",20,58,3,4,"c"],["s",92.3,71]],
  "scene-2": [["g",27.7,38.7,9,"w"],["g",92.9,26,9,"w"],["b",79,23,6,6,"c"],["b",46,4,8,3,"c"],["b",19,48,3,6,"c"],["b",98.6,43,3,6,"c"],["b",37.5,89.8,5,3,"p"],["b",50.5,89.8,5,3,"c"],["b",77.3,89.8,5,3,"p"]],
  "scene-3": [["g",8,25,9,"w"],["p",30,8],["p",46,14],["p",62,6],["p",78,12],["p",88,20],["b",14,52,3,5,"c"],["t",16,12],["t",88,10]],
  "scene-4": [["g",34,25,9,"w"],["g",86,25,9,"w"],["b",38,44,3,4,"c"],["b",42,50,3,4,"p"],["b",47,40,3,4,"w"],["b",52,47,3,4,"c"],["b",58,42,3,4,"p"],["b",63,52,3,4,"w"],["b",68,45,3,4,"c"],["b",72,40,3,4,"p"],["b",76,50,3,4,"c"],["b",49,88,3,4,"c"],["b",55,85,3,4,"p"],["b",61,90,3,4,"w"],["b",66,86,3,4,"c"]],
  "scene-5": [["g",32.5,8,3,"p"],["g",36.6,7,3,"c"],["g",41.4,6,3,"w"],["g",46.8,5.5,3,"p"],["g",51.8,5.5,3,"c"],["g",56.8,5.5,3,"w"],["g",61.6,6,3,"p"],["g",66.4,6.5,3,"c"],["g",70.9,7,3,"w"],["g",75.4,8,3,"p"],["g",79.8,9,3,"c"],["t",28.6,15.9],["t",24.6,23.8],["t",84.8,15.9],["t",87.9,36.5],["t",27.7,36.5],["t",83,44.4],["g",21.4,45,6,"w"],["g",97,45,6,"w"],["g",3.2,22,8,"w"]],
  "scene-6": [["g",27,15.9,10,"m"],["t",37,6],["t",61.6,19],["t",48,10],["t",70,8],["t",55,28],["t",33,30],["t",76,22],["g",27,36.5,4,"p"],["g",63,50.8,4,"p"],["g",96.4,27,9,"w"],["b",81,50,3,4,"w"],["b",85,48,3,4,"w"]],
  "room-wide": [["g",20.3,19,7,"m"],["t",10.4,19],["t",22,12.4],["t",17.5,38],["t",13,30],["b",12,50,3,4,"w"],["b",19,48,3,4,"w"],["b",23,52,3,4,"c"],["g",18.9,80,12,"w"],["g",84.9,29.3,7,"w"],["t",60,6.3],["t",77.2,53.4],["t",75,61.3],["s",72.8,74],["b",62.7,76.6,3,3,"c"]],
  "room-tall": [["g",58.3,13,8,"m"],["g",7.7,78.4,12,"w"],["g",92.3,39.2,7,"w"],["s",77.7,82],["t",43,9.8],["t",85,72.5],["t",11,49.7],["t",70,20]]
};
/*END*/

const COLOURS = { w: '255,190,120', m: '255,236,205', p: '255,126,158', c: '111,232,255', l: '189,143,185' };
const rnd = (a, b) => a + Math.random() * (b - a);

function spot([kind, x, y, a, b, c]) {
  const el = document.createElement('i');
  el.className = `alive-${kind}`;
  el.style.left = `${x}%`;
  el.style.top = `${y}%`;
  el.style.animationDelay = `${-rnd(0, 6).toFixed(2)}s`;
  if (kind === 'g') {
    el.style.width = `${a}%`;
    el.style.setProperty('--rgb', COLOURS[b] || COLOURS.w);
    el.style.animationDuration = `${rnd(2.4, 4.2).toFixed(2)}s`;
  } else if (kind === 'b') {
    el.style.width = `${a}px`;
    el.style.height = `${b}px`;
    el.style.setProperty('--rgb', COLOURS[c] || COLOURS.c);
    el.style.animationDuration = `${rnd(1.6, 5).toFixed(2)}s`;
  } else if (kind === 't') {
    el.style.animationDuration = `${rnd(2.5, 5).toFixed(2)}s`;
  } else if (kind === 'p') {
    el.style.setProperty('--dx', `${rnd(-30, 50).toFixed(0)}px`);
    el.style.animationDuration = `${rnd(9, 14).toFixed(2)}s`;
    el.style.animationDelay = `${-rnd(0, 12).toFixed(2)}s`;
  } else if (kind === 's') {
    for (let i = 0; i < 3; i += 1) {
      const puff = document.createElement('i');
      puff.style.animationDelay = `${(i * 0.9).toFixed(1)}s`;
      el.append(puff);
    }
  }
  return el;
}

// The night sky in the room's window: a shooting star now and then, and a floppy satellite.
const SKIES = { 'room-wide': [7.6, 3.5, 20.5, 38], 'room-tall': [37, 2, 42, 27] };
function sky([x, y, w, h]) {
  const box = document.createElement('i');
  box.className = 'alive-sky';
  Object.assign(box.style, { left: `${x}%`, top: `${y}%`, width: `${w}%`, height: `${h}%` });
  for (const kind of ['alive-shoot', 'alive-shoot is-late', 'alive-sat']) {
    const i = document.createElement('i');
    i.className = kind;
    box.append(i);
  }
  return box;
}

// The moon in the window: now and then a little eye opens in the crescent, looks at you, blinks, closes.
const EYES = { 'room-wide': [18.6, 21], 'room-tall': [55.6, 13.3] };
const eyes = [];
function moonEye([x, y]) {
  const eye = document.createElement('i');
  eye.className = 'alive-eye';
  Object.assign(eye.style, { left: `${x}%`, top: `${y}%` });
  const ball = document.createElement('i');
  ball.className = 'alive-eyeball';
  const pupil = document.createElement('i');
  pupil.className = 'alive-pupil';
  ball.append(pupil);
  eye.append(ball);
  eyes.push({ eye, pupil });
  return eye;
}

function lookAt(event) {
  for (const { eye, pupil } of eyes) {
    if (!eye.classList.contains('is-open')) continue;
    const r = eye.getBoundingClientRect();
    if (!r.width) continue;
    const dx = event.clientX - (r.left + r.width / 2);
    const dy = event.clientY - (r.top + r.height / 2);
    const tx = dx < -30 ? -50 : dx > 30 ? 50 : 0;
    const ty = dy < -30 ? -50 : 0;
    pupil.style.transform = `translate(${tx}%, ${ty}%)`;
  }
}

function moonWatch() {
  if (!eyes.length) return;
  window.addEventListener('pointermove', lookAt, { passive: true });
  const cycle = (wait) => setTimeout(() => {
    const shown = eyes.find(({ eye }) => eye.getClientRects().length && !eye.closest('.alive-off'));
    if (shown && !document.hidden && !reduce.matches) {
      const { eye } = shown;
      eye.classList.add('is-open');
      setTimeout(() => eye.classList.add('is-blink'), 1700);
      setTimeout(() => eye.classList.remove('is-blink'), 1850);
      setTimeout(() => eye.classList.remove('is-open'), 3600);
    }
    cycle(rnd(9000, 16000));
  }, wait);
  cycle(rnd(6000, 9000));
}

function layer(name, motes) {
  const box = document.createElement('div');
  box.className = 'alive-layer';
  box.setAttribute('aria-hidden', 'true');
  (SPOTS[name] || []).forEach((s) => box.append(spot(s)));
  if (SKIES[name]) box.append(sky(SKIES[name]));
  if (EYES[name]) box.append(moonEye(EYES[name]));
  for (let i = 0; i < motes; i += 1) {
    const m = document.createElement('i');
    m.className = 'alive-mote';
    m.style.left = `${rnd(5, 95).toFixed(1)}%`;
    m.style.top = `${rnd(20, 70).toFixed(1)}%`;
    m.style.setProperty('--dx', `${rnd(-24, 24).toFixed(0)}px`);
    m.style.animationDuration = `${rnd(7, 12).toFixed(2)}s`;
    m.style.animationDelay = `${-rnd(0, 12).toFixed(2)}s`;
    box.append(m);
  }
  return box;
}

const watched = new Set();
const io = 'IntersectionObserver' in window
  ? new IntersectionObserver((entries) => {
    entries.forEach((e) => e.target.classList.toggle('alive-off', !e.isIntersecting));
  })
  : null;
const watch = (el) => { if (io && !watched.has(el)) { watched.add(el); io.observe(el); } };

// Story scenes: the painting is drawn centre/cover, so the layer copies that box.
function storyLayers() {
  const scenes = [...document.querySelectorAll('.story-strip .scene')];
  if (!scenes.length) return;
  const layers = scenes.map((scene, i) => {
    const l = layer(`scene-${i + 1}`, 5);
    l.classList.add('is-cover');
    scene.prepend(l);
    watch(l);
    return l;
  });
  const fit = () => {
    const { width: w, height: h } = scenes[0].getBoundingClientRect();
    if (!w || !h) return;
    const s = Math.max(w / 1280, h / 720);
    const dw = 1280 * s;
    const dh = 720 * s;
    layers.forEach((l) => {
      l.style.width = `${dw}px`;
      l.style.height = `${dh}px`;
      l.style.left = `${(w - dw) / 2}px`;
      l.style.top = `${(h - dh) / 2}px`;
    });
  };
  fit();
  if ('ResizeObserver' in window) new ResizeObserver(fit).observe(scenes[0]);
  else window.addEventListener('resize', fit);
}

// Home room picture: drawn at 100% x 100% of .room-center, wide or tall by width.
function roomLayer() {
  const room = document.querySelector('.room-center');
  if (!room || getComputedStyle(room).position === 'static') return;
  const wide = layer('room-wide', 4);
  const tall = layer('room-tall', 3);
  wide.classList.add('is-wide');
  tall.classList.add('is-tall');
  room.prepend(tall);
  room.prepend(wide);
  watch(wide);
  watch(tall);
  moonWatch();
}

// Stickers: each kind gets its own idle, only where nothing else already moves it.
const IDLE = {
  lantern: 'flicker', 'star-jar': 'shine', chip: 'shine', key: 'glint', sparkles: 'twinkle',
  'heart-full': 'beat', plant: 'sway', vine: 'sway', yarn: 'wobble', 'toy-mouse': 'twitch',
};
const FILTER_IDLES = new Set(['flicker', 'shine', 'glint']);
// When a sticker already has a filter (its own glow), move it instead of re-lighting it.
const FALLBACK = { lantern: 'swing', 'star-jar': 'pulse', key: 'wobble' };

function stickers(calm) {
  document.querySelectorAll('img[src*="/stickers/"]').forEach((img) => {
    if (img.closest('button, a, [data-no-alive]')) return;
    const kind = (img.getAttribute('src').match(/stickers\/([a-z-]+)\.webp/) || [])[1];
    let idle = IDLE[kind] || 'bob';
    if (calm && !FILTER_IDLES.has(idle) && idle !== 'twinkle') return;
    const cs = getComputedStyle(img);
    if (cs.animationName !== 'none') return;
    if (cs.translate !== 'none' || cs.rotate !== 'none' || cs.scale !== 'none') return;
    if (FILTER_IDLES.has(idle) && cs.filter !== 'none') idle = FALLBACK[kind] || 'bob';
    if ((idle === 'sway' || idle === 'swing') && cs.transform !== 'none') idle = 'bob';
    img.classList.add('alive-st', `alive-${idle}`);
    img.style.animationDelay = `${-rnd(0, 5).toFixed(2)}s`;
    watch(img);
  });
}

function start() {
  if (reduce.matches) return;
  const calm = /\(404\)/.test(document.title);
  if (!calm) {
    storyLayers();
    roomLayer();
  }
  stickers(calm);
  // Stickers that pages add later (drawer, museum, story props) join in too.
  setTimeout(() => stickers(calm), 2500);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
else start();
