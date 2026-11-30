// PET.EXE - play with Glitch: interactive cozy pixel playroom.

import { $, $$, el, announce, reducedMotion, isTyping, hasModifier } from '../lib/dom.js';
import { sound, mountSoundToggle } from '../lib/sound.js';

export const TRICK_IDS = ['jump', 'spin', 'nap', 'zoomies', 'fetch', 'boo', 'flip'];
export const BASKET_X = 82;
export const TOY_MOUSE_X = 24;
export const WALK_FAR_THRESHOLD = 22;
export const HIGH_CLICK_Y_PCT = 50;
export const IDLE_DELAY_MS = 8000;
export const IDLE_REPEAT_MS = 12000;
export const SLEEP_DELAY_MS = 40000;
export const PET_NAP_STREAK = 5;
export const PET_NAP_MS = 4500;
export const PET_STREAK_WINDOW_MS = 8000;

const PLAY_STRIPS = [
  'sit',
  'walk',
  'run',
  'start',
  'stop',
  'jump',
  'land',
  'spin',
  'surprise',
  'sleep',
];

const LINES = {
  greet: 'hi! wanna play?',
  pet: [
    'purr.exe running',
    "i'm a good cat",
    'more pets please',
    'cozy black hoodie',
    'happy cat noises',
  ],
  petNap: 'purred right to sleep',
  walk: [
    'on my way!',
    'new spot, cozy spot',
    'tap tap tap',
    'good floor right here',
  ],
  jump: [
    'that was a 404 jump',
    'cleared the gap!',
    'boing!',
  ],
  spin: [
    '360 pixel spin!',
    'dizzy little cat',
    'round and round',
  ],
  nap: 'zzz',
  zoomies: [
    'nyoooom!',
    '3am hallway energy',
    'too fast to buffer',
  ],
  zoomiesStill: 'tiny indoor zoomies!',
  fetch: [
    'got the yarn!',
    'again!',
    'best fetch ever',
  ],
  boo: [
    'hehe. got me!',
    '404: bravery not found',
    'eep! ...hehehe',
  ],
  flip: [
    'backflip!',
    'ta-da! nailed it',
    '8-bit gymnastics',
  ],
  mouse: [
    'squeak! caught it',
    'tiny mouse down',
  ],
  yarn: [
    'tangled on purpose',
    'got the yarn!',
  ],
  ballCatch: [
    'got it!',
    'mine.',
    'pounced it!',
    'too slow, yarn',
  ],
  ballRebat: [
    'boop! again!',
    'one more!',
    'nope, still going!',
  ],
  ballTurn: 'whoa!',
  reachFail: [
    'too high.',
    "i wasn't even trying.",
    'the ceiling moved.',
  ],
  idle: [
    'just checking pixels',
    'sniffing the floor',
    'listening to the fans',
  ],
  sleep: 'zzz',
};

export function createPetState() {
  return {
    x: 50,
    facing: 1,
    mode: 'sit',
    seenTricks: new Set(),
    petStreak: 0,
    lastPetAt: 0,
    actionId: 0,
  };
}

export function getWalkMode(distance) {
  return Math.abs(distance) >= WALK_FAR_THRESHOLD ? 'run' : 'walk';
}

export function isHighPlayroomClick(yPct) {
  return yPct < HIGH_CLICK_Y_PCT;
}

export function markTrickSeen(state, trickId) {
  if (!TRICK_IDS.includes(trickId)) {
    return { added: false, count: state.seenTricks.size, master: state.seenTricks.size >= TRICK_IDS.length };
  }
  const before = state.seenTricks.size;
  state.seenTricks.add(trickId);
  const count = state.seenTricks.size;
  return {
    added: count > before,
    count,
    master: count >= TRICK_IDS.length,
  };
}

export function clampX(x, min = 11, max = 89) {
  return Math.max(min, Math.min(max, x));
}

export function pickFetchSpot(currentX, min = 14, max = 68, rand = Math.random) {
  let candidate = min + rand() * (max - min);
  for (let i = 0; i < 6; i += 1) {
    if (Math.abs(candidate - currentX) >= 14) break;
    candidate = min + rand() * (max - min);
  }
  return clampX(candidate, min, max);
}

function pickLine(pool, lastLine) {
  if (!Array.isArray(pool)) return pool;
  if (pool.length <= 1) return pool[0] || '';
  const filtered = pool.filter((item) => item !== lastLine);
  const list = filtered.length ? filtered : pool;
  return list[Math.floor(Math.random() * list.length)];
}

function preloadPlaySprites() {
  const load = () => {
    for (const name of PLAY_STRIPS) {
      new Image().src = `/assets/img/play/${name}.webp`;
    }
  };
  if ('requestIdleCallback' in window) requestIdleCallback(load, { timeout: 1500 });
  else setTimeout(load, 350);
}

function initPetPage() {
  const stage = $('#play-stage');
  const floorPin = $('#floor-pin');
  const reachMarker = $('#reach-marker');
  const rig = $('#glitch-rig');
  const actor = $('#glitch-actor');
  const sprite = $('#glitch-sprite', actor || document);
  const bubble = $('#glitch-bubble');
  const bubbleText = $('#bubble-text');
  const zzzEl = $('#glitch-zzz');
  const heartsLayer = $('#glitch-hearts');
  const toyMouseBtn = $('#toy-mouse');
  const toyYarnBtn = $('#toy-yarn');
  const yarnTossEl = $('#yarn-toss');
  const tricksCounter = $('#tricks-counter');
  const trickBar = $('#trick-bar');

  if (!stage || !actor || !rig) return;

  let flipWrap = null;
  if (sprite) {
    flipWrap = el('span', { class: 'glitch-flip-wrap', 'aria-hidden': 'true' });
    sprite.replaceWith(flipWrap);
    flipWrap.append(sprite);
  }

  if (trickBar && !$('[data-trick="flip"]', trickBar)) {
    trickBar.append(
      el('button', { class: 'trick-btn', type: 'button', 'data-trick': 'flip' }, [
        el('img', {
          class: 'trick-sticker',
          src: '/assets/img/stickers/heart-full.webp',
          alt: '',
          'aria-hidden': 'true',
          decoding: 'async',
        }),
        el('span', { text: 'flip' }),
      ]),
    );
  }

  const keyHintEl = $('.key-hint');
  if (keyHintEl && !keyHintEl.textContent.includes('flip')) {
    const flipHint = el('span', {}, [el('kbd', { text: 'L' }), ' flip']);
    const petHint = $$('span', keyHintEl).find((node) => node.textContent.includes('pet'));
    if (petHint) petHint.before(flipHint);
    else keyHintEl.append(flipHint);
  }

  const trickButtons = $$('.trick-btn');
  if (tricksCounter) {
    tricksCounter.textContent = `tricks seen 0/${TRICK_IDS.length}`;
  }

  mountSoundToggle($('#sound-slot'));
  preloadPlaySprites();

  const state = createPetState();
  const activeTimers = new Set();
  const heartTimers = new Set();
  const toyTimers = new WeakMap();
  let activeRaf = 0;
  let heldDir = 0;
  let heldWalkRaf = 0;
  let lastLine = '';
  let bubbleTimer = 0;
  let pinTimer = 0;
  let idleTimer = 0;
  let sleepTimer = 0;
  let idleStep = 0;

  const ball = {
    x: BASKET_X,
    y: 0,
    vx: 0,
    vy: 0,
    angle: 0,
    loose: false,
  };
  let ballChaseActive = false;
  let ballChaseToken = 0;
  let skidUntil = 0;
  let skidDir = 1;
  let skidSpeed = 0;
  let catchableAt = 0;
  let pointerStartedOnYarn = false;
  let lastYarnPointerKickAt = 0;
  let lastYarnKeyDownAt = 0;
  let reachMarkerTimer = 0;
  let reachFadeTimer = 0;

  function getStageBounds() {
    const stageW = stage.clientWidth || 800;
    const catW = actor.offsetWidth || 160;
    const halfPct = (catW / stageW) * 50;
    const pad = Math.min(26, Math.max(10, Math.ceil(halfPct + 1.5)));
    return { min: pad, max: 100 - pad };
  }

  function getBallBounds() {
    const stageW = stage.clientWidth || 800;
    const ballW = toyYarnBtn?.offsetWidth || 46;
    const halfPct = (ballW / stageW) * 50;
    const pad = Math.min(18, Math.max(4.5, halfPct + 0.8));
    return { min: pad, max: 100 - pad };
  }

  function renderBall() {
    if (!toyYarnBtn) return;
    const bounds = getBallBounds();
    ball.x = clampX(ball.x, bounds.min, bounds.max);
    toyYarnBtn.style.left = `${ball.x.toFixed(2)}%`;
    toyYarnBtn.style.setProperty('--ball-y', `${Math.max(0, ball.y).toFixed(1)}px`);
    toyYarnBtn.style.setProperty('--ball-rot', `${ball.angle.toFixed(1)}deg`);
    toyYarnBtn.classList.toggle('is-loose', ball.loose);
  }

  function resetBallToBasket() {
    ball.x = BASKET_X;
    ball.y = 0;
    ball.vx = 0;
    ball.vy = 0;
    ball.angle = 0;
    ball.loose = false;
    renderBall();
  }

  function clearReachMarker() {
    clearTimeout(reachMarkerTimer);
    clearTimeout(reachFadeTimer);
    reachMarkerTimer = 0;
    reachFadeTimer = 0;
    if (reachMarker) {
      reachMarker.classList.remove('is-fading');
      reachMarker.hidden = true;
    }
  }

  function showReachMarker(xPct, yPct) {
    if (!reachMarker) return;
    clearReachMarker();
    reachMarker.style.left = `${xPct.toFixed(2)}%`;
    reachMarker.style.top = `${yPct.toFixed(2)}%`;
    reachMarker.hidden = false;
    if (!reducedMotion()) {
      reachMarker.style.animation = 'none';
      void reachMarker.offsetWidth;
      reachMarker.style.animation = '';
    }
  }

  function fadeReachMarker(delayMs = 0) {
    if (!reachMarker || reachMarker.hidden) return;
    clearTimeout(reachMarkerTimer);
    clearTimeout(reachFadeTimer);
    if (reducedMotion()) {
      reachMarkerTimer = setTimeout(() => {
        reachMarker.hidden = true;
      }, Math.max(1200, delayMs));
      return;
    }
    reachFadeTimer = setTimeout(() => {
      reachMarker.classList.add('is-fading');
      reachMarkerTimer = setTimeout(() => {
        reachMarker.classList.remove('is-fading');
        reachMarker.hidden = true;
      }, 560);
    }, delayMs);
  }

  function renderPosition() {
    const bounds = getStageBounds();
    state.x = clampX(state.x, bounds.min, bounds.max);
    rig.style.setProperty('--x', `${state.x.toFixed(2)}%`);
    rig.style.setProperty('--facing', String(state.facing));
    rig.classList.toggle('is-edge-left', state.x < 24);
    rig.classList.toggle('is-edge-right', state.x > 76);
  }

  function setPose(pose, { restart = false } = {}) {
    state.mode = pose;
    if (restart || actor.dataset.pose === pose) {
      actor.dataset.pose = '';
      void actor.offsetWidth;
    }
    actor.dataset.pose = pose;
  }

  function say(text, holdMs = 3600) {
    clearTimeout(bubbleTimer);
    if (!text) {
      bubble.hidden = true;
      return;
    }
    lastLine = text;
    bubbleText.textContent = text;
    bubble.hidden = false;
    if (holdMs > 0) {
      bubbleTimer = setTimeout(() => {
        if (state.mode !== 'sleep') bubble.hidden = true;
      }, holdMs);
    }
  }

  function clearYarnVisual() {
    yarnTossEl.hidden = true;
    yarnTossEl.style.left = `${BASKET_X}%`;
    yarnTossEl.style.transform = 'translate(-50%, 0)';
    toyYarnBtn.classList.remove('is-fetched');
  }

  function setActiveTrickButton(trickId = null) {
    for (const btn of trickButtons) {
      btn.classList.toggle('is-active', btn.dataset.trick === trickId);
    }
  }

  function cancelAction({ resetPetStreak = false } = {}) {
    state.actionId += 1;
    for (const timer of activeTimers) clearTimeout(timer);
    activeTimers.clear();
    if (activeRaf) {
      cancelAnimationFrame(activeRaf);
      activeRaf = 0;
    }
    if (heldWalkRaf) {
      cancelAnimationFrame(heldWalkRaf);
      heldWalkRaf = 0;
    }
    heldDir = 0;
    ballChaseActive = false;
    ballChaseToken = 0;
    skidUntil = 0;
    skidSpeed = 0;
    if (ball.y > 0 || ball.vx !== 0 || ball.vy !== 0) {
      ball.y = 0;
      ball.vx = 0;
      ball.vy = 0;
      renderBall();
    }
    actor.style.setProperty('--jump-y', '0px');
    flipWrap?.classList.remove('is-backflip', 'is-paw-wiggle');
    zzzEl.hidden = true;
    clearReachMarker();
    clearYarnVisual();
    setActiveTrickButton(null);
    if (resetPetStreak) state.petStreak = 0;
    return state.actionId;
  }

  function wait(ms, token) {
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        activeTimers.delete(timer);
        resolve(token === state.actionId);
      }, ms);
      activeTimers.add(timer);
    });
  }

  function animateFrames(durationMs, token, onFrame) {
    return new Promise((resolve) => {
      const start = performance.now();
      const step = (now) => {
        if (token !== state.actionId) {
          activeRaf = 0;
          resolve(false);
          return;
        }
        const progress = Math.min(1, (now - start) / durationMs);
        onFrame(progress);
        if (progress >= 1) {
          activeRaf = 0;
          resolve(true);
          return;
        }
        activeRaf = requestAnimationFrame(step);
      };
      activeRaf = requestAnimationFrame(step);
    });
  }

  function moveHorizontal(targetX, pose, speedPctPerSec, token, { stepSound = false } = {}) {
    return new Promise((resolve) => {
      const bounds = getStageBounds();
      const dest = clampX(targetX, bounds.min, bounds.max);
      if (Math.abs(dest - state.x) < 0.5) {
        state.x = dest;
        renderPosition();
        resolve(token === state.actionId);
        return;
      }

      state.facing = dest >= state.x ? 1 : -1;
      renderPosition();
      setPose(pose);

      let lastNow = performance.now();
      let nextStepAt = stepSound ? lastNow + 60 : Infinity;
      const stepEvery = pose === 'run' ? 165 : 260;

      const tick = (now) => {
        if (token !== state.actionId) {
          activeRaf = 0;
          resolve(false);
          return;
        }
        const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
        lastNow = now;

        const diff = dest - state.x;
        const stepDist = speedPctPerSec * dt;
        if (Math.abs(diff) <= stepDist) {
          state.x = dest;
          renderPosition();
          activeRaf = 0;
          resolve(true);
          return;
        }

        state.x += Math.sign(diff) * stepDist;
        renderPosition();

        if (stepSound && now >= nextStepAt) {
          sound.play('step');
          nextStepAt = now + stepEvery;
        }

        activeRaf = requestAnimationFrame(tick);
      };

      activeRaf = requestAnimationFrame(tick);
    });
  }

  async function goToSpot(targetX, token, { alwaysRun = false, stopAnim = true, stepSound = true } = {}) {
    const bounds = getStageBounds();
    const dest = clampX(targetX, bounds.min, bounds.max);
    const dist = Math.abs(dest - state.x);
    if (dest !== state.x) {
      state.facing = dest >= state.x ? 1 : -1;
      renderPosition();
    }
    if (dist < 1.5) return true;

    if (reducedMotion()) {
      state.x = dest;
      renderPosition();
      if (stepSound) sound.play('step');
      return true;
    }

    const mode = alwaysRun ? 'run' : getWalkMode(dist);
    setPose('start', { restart: true });
    if (!(await wait(240, token))) return false;

    const speed = mode === 'run' ? 46 : 22;
    if (!(await moveHorizontal(dest, mode, speed, token, { stepSound }))) return false;

    if (stopAnim) {
      setPose('stop', { restart: true });
      if (!(await wait(260, token))) return false;
    }

    return token === state.actionId;
  }

  async function playHopJump(
    token,
    { heightRatio = 0.11, durationMs = 460, peakPx = null, apexHoldMs = 0, onApex = null } = {},
  ) {
    setPose('jump', { restart: true });
    if (reducedMotion()) {
      return wait(320, token);
    }
    const jumpPeak = peakPx ?? Math.max(22, Math.round((stage.clientHeight || 360) * heightRatio));
    if (apexHoldMs <= 0) {
      const ok = await animateFrames(durationMs, token, (t) => {
        const y = Math.sin(t * Math.PI) * jumpPeak;
        actor.style.setProperty('--jump-y', `${y.toFixed(1)}px`);
      });
      actor.style.setProperty('--jump-y', '0px');
      return ok;
    }

    const upMs = Math.max(120, Math.round(durationMs * 0.52));
    const downMs = Math.max(120, Math.round(durationMs * 0.48));
    const upOk = await animateFrames(upMs, token, (t) => {
      const y = Math.sin(t * Math.PI * 0.5) * jumpPeak;
      actor.style.setProperty('--jump-y', `${y.toFixed(1)}px`);
    });
    if (!upOk) {
      actor.style.setProperty('--jump-y', '0px');
      return false;
    }

    onApex?.(true);
    const apexOk = await animateFrames(apexHoldMs, token, (t) => {
      const y = jumpPeak + Math.sin(t * Math.PI) * 3;
      actor.style.setProperty('--jump-y', `${y.toFixed(1)}px`);
    });
    onApex?.(false);
    if (!apexOk) {
      actor.style.setProperty('--jump-y', '0px');
      return false;
    }

    const downOk = await animateFrames(downMs, token, (t) => {
      const y = (1 - t * t) * jumpPeak;
      actor.style.setProperty('--jump-y', `${y.toFixed(1)}px`);
    });
    actor.style.setProperty('--jump-y', '0px');
    return downOk;
  }

  async function playBackflip(token) {
    sound.play('win');
    spawnPetHearts();
    if (reducedMotion()) {
      setPose('jump', { restart: true });
      say('*does a backflip in spirit*');
      if (!(await wait(520, token))) return false;
      setPose('sit');
      return true;
    }
    setPose('jump', { restart: true });
    if (flipWrap) {
      flipWrap.classList.remove('is-backflip');
      void flipWrap.offsetWidth;
      flipWrap.classList.add('is-backflip');
    }
    if (!(await wait(690, token))) return false;
    setPose('land', { restart: true });
    if (!(await wait(240, token))) return false;
    flipWrap?.classList.remove('is-backflip');
    setPose('sit');
    return true;
  }

  function spawnPetHearts() {
    const still = reducedMotion();
    const count = 1 + Math.floor(Math.random() * 3);
    while (heartsLayer.childElementCount > 6) {
      heartsLayer.firstElementChild?.remove();
    }
    for (let i = 0; i < count; i += 1) {
      const heart = el('img', {
        class: 'pet-heart-pop',
        src: '/assets/img/stickers/heart-full.webp',
        alt: '',
        'aria-hidden': 'true',
        decoding: 'async',
      });
      const offsetPct = 50 + (i - (count - 1) / 2) * 26 + (still ? 0 : (Math.random() * 10 - 5));
      heart.style.left = `${offsetPct}%`;
      heart.style.bottom = still ? `${10 + i * 10}px` : '0px';
      if (!still) {
        heart.style.animationDelay = `${i * 90}ms`;
      }
      heartsLayer.append(heart);
      const timer = setTimeout(() => {
        heartTimers.delete(timer);
        heart.remove();
      }, 950 + i * 90);
      heartTimers.add(timer);
    }
  }

  function showFloorPin(xPct) {
    if (reducedMotion()) return;
    clearTimeout(pinTimer);
    floorPin.style.left = `${xPct.toFixed(2)}%`;
    floorPin.hidden = false;
    floorPin.style.animation = 'none';
    void floorPin.offsetWidth;
    floorPin.style.animation = '';
    pinTimer = setTimeout(() => {
      floorPin.hidden = true;
    }, 460);
  }

  function pulseToy(toyBtn) {
    if (reducedMotion()) return;
    clearTimeout(toyTimers.get(toyBtn));
    toyBtn.classList.remove('is-pounced');
    void toyBtn.offsetWidth;
    toyBtn.classList.add('is-pounced');
    toyTimers.set(
      toyBtn,
      setTimeout(() => toyBtn.classList.remove('is-pounced'), 380),
    );
  }

  /* ---------- Idle (8s) & Auto-sleep (40s) ---------- */

  function clearIdleTimers() {
    clearTimeout(idleTimer);
    clearTimeout(sleepTimer);
  }

  function scheduleNextIdle(delayMs) {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      runIdleThing();
    }, delayMs);
  }

  function bumpUserActivity() {
    clearIdleTimers();
    scheduleNextIdle(IDLE_DELAY_MS);
    sleepTimer = setTimeout(() => {
      triggerAutoSleep();
    }, SLEEP_DELAY_MS);
  }

  async function runIdleThing() {
    if (state.mode === 'sleep') return;
    if (state.mode !== 'sit' || heldDir !== 0 || activeRaf) {
      scheduleNextIdle(IDLE_REPEAT_MS);
      return;
    }
    const token = cancelAction({ resetPetStreak: false });
    const line = pickLine(LINES.idle, lastLine);

    if (reducedMotion()) {
      state.facing = state.facing === 1 ? -1 : 1;
      renderPosition();
      say(line, 2600);
      scheduleNextIdle(IDLE_REPEAT_MS);
      return;
    }

    const doSpin = idleStep % 2 === 0;
    idleStep += 1;

    if (doSpin) {
      say(line, 2400);
      setPose('spin', { restart: true });
      if (!(await wait(720, token))) return;
      setPose('sit');
    } else {
      const bounds = getStageBounds();
      const stepDelta = (Math.random() < 0.5 ? -1 : 1) * (9 + Math.random() * 6);
      const target = clampX(
        state.x + stepDelta < bounds.min || state.x + stepDelta > bounds.max
          ? state.x - stepDelta
          : state.x + stepDelta,
        bounds.min,
        bounds.max,
      );
      say(line, 2400);
      if (!(await moveHorizontal(target, 'walk', 18, token, { stepSound: false }))) return;
      setPose('sit');
    }

    if (token === state.actionId) {
      scheduleNextIdle(IDLE_REPEAT_MS);
    }
  }

  function triggerAutoSleep() {
    clearTimeout(idleTimer);
    if (state.mode === 'sleep') return;
    cancelAction({ resetPetStreak: true });
    setPose('sleep');
    zzzEl.hidden = false;
    say(LINES.sleep, 0);
    announce('Glitch fell asleep.');
  }

  /* ---------- Trick counter & triggers ---------- */

  function updateTricksCounter(trickId) {
    const res = markTrickSeen(state, trickId);
    const btn = trickButtons.find((item) => item.dataset.trick === trickId);
    if (btn) btn.classList.add('is-seen');

    if (res.master) {
      tricksCounter.textContent = 'trick master';
      tricksCounter.classList.add('has-any', 'is-master');
    } else {
      tricksCounter.textContent = `tricks seen ${res.count}/${TRICK_IDS.length}`;
      tricksCounter.classList.toggle('has-any', res.count > 0);
    }
    return res;
  }

  async function runTrick(trickId) {
    if (!TRICK_IDS.includes(trickId)) return;
    bumpUserActivity();
    const token = cancelAction({ resetPetStreak: true });
    setActiveTrickButton(trickId);

    const progress = updateTricksCounter(trickId);
    const masterSuffix = progress.added && progress.master ? ` Trick master! All ${TRICK_IDS.length} tricks seen.` : '';
    if (progress.added && progress.master && trickId !== 'flip') {
      const winTimer = setTimeout(() => {
        activeTimers.delete(winTimer);
        sound.play('win');
      }, 280);
      activeTimers.add(winTimer);
    }

    if (trickId === 'jump') {
      sound.play('heart');
      const line = pickLine(LINES.jump, lastLine);
      say(line);
      announce(`Glitch jumps and lands. ${line}${masterSuffix}`);
      if (!(await playHopJump(token))) return;
      setPose('land', { restart: true });
      if (!(await wait(280, token))) return;
      setPose('sit');
      setActiveTrickButton(null);
      return;
    }

    if (trickId === 'spin') {
      sound.play('whoosh');
      const line = pickLine(LINES.spin, lastLine);
      say(line);
      announce(`Glitch spins around. ${line}${masterSuffix}`);
      setPose('spin', { restart: true });
      if (!(await wait(reducedMotion() ? 360 : 720, token))) return;
      setPose('sit');
      setActiveTrickButton(null);
      return;
    }

    if (trickId === 'nap') {
      sound.play('purr');
      setPose('sleep');
      zzzEl.hidden = false;
      say(LINES.nap, 0);
      announce(`Glitch curls up for a nap.${masterSuffix}`);
      return;
    }

    if (trickId === 'zoomies') {
      sound.play('whoosh');
      if (reducedMotion()) {
        const line = LINES.zoomiesStill;
        say(line);
        announce(`Glitch does tiny indoor zoomies. ${line}${masterSuffix}`);
        setPose('jump', { restart: true });
        if (!(await wait(320, token))) return;
        setPose('sit');
        setActiveTrickButton(null);
        return;
      }

      const bounds = getStageBounds();
      const origin = state.x;
      const firstSide = origin < 50 ? bounds.max : bounds.min;
      const secondSide = firstSide === bounds.max ? bounds.min : bounds.max;
      const line = pickLine(LINES.zoomies, lastLine);
      say(line, 3200);
      announce(`Glitch gets the zoomies! ${line}${masterSuffix}`);

      if (!(await goToSpot(firstSide, token, { alwaysRun: true, stopAnim: false, stepSound: true }))) return;
      sound.play('catch');
      if (!(await goToSpot(secondSide, token, { alwaysRun: true, stopAnim: false, stepSound: true }))) return;
      sound.play('whoosh');
      if (!(await goToSpot(origin, token, { alwaysRun: true, stopAnim: true, stepSound: true }))) return;
      setPose('sit');
      setActiveTrickButton(null);
      return;
    }

    if (trickId === 'fetch') {
      resetBallToBasket();
      const bounds = getStageBounds();
      const landX = pickFetchSpot(state.x, Math.max(14, bounds.min + 2), Math.min(68, bounds.max - 12));
      const line = pickLine(LINES.fetch, lastLine);

      sound.play('whoosh');
      toyYarnBtn.classList.add('is-fetched');
      yarnTossEl.hidden = false;
      announce(`Yarn tossed! Glitch fetches the yarn ball.${masterSuffix}`);

      if (reducedMotion()) {
        yarnTossEl.style.left = `${landX.toFixed(2)}%`;
        yarnTossEl.style.transform = 'translate(-50%, 0)';
        state.facing = landX >= state.x ? 1 : -1;
        state.x = clampX(landX + (state.x < landX ? -3 : 3), bounds.min, bounds.max);
        renderPosition();
        if (!(await wait(160, token))) return;
        sound.play('catch');
        setPose('jump', { restart: true });
        say(line);
        if (!(await wait(320, token))) return;
        clearYarnVisual();
        setPose('sit');
        setActiveTrickButton(null);
        return;
      }

      const peakPx = Math.max(40, Math.round((stage.clientHeight || 360) * 0.28));
      const tossed = await animateFrames(460, token, (t) => {
        const ease = 1 - (1 - t) * (1 - t);
        const curX = BASKET_X + (landX - BASKET_X) * ease;
        const arcY = 4 * peakPx * t * (1 - t);
        yarnTossEl.style.left = `${curX.toFixed(2)}%`;
        yarnTossEl.style.transform = `translate(-50%, ${(-arcY).toFixed(1)}px)`;
      });
      if (!tossed) return;

      const pounceX = clampX(landX + (state.x < landX ? -3.5 : 3.5), bounds.min, bounds.max);
      if (!(await goToSpot(pounceX, token, { alwaysRun: true, stopAnim: false, stepSound: true }))) return;

      state.facing = landX >= state.x ? 1 : -1;
      renderPosition();
      sound.play('catch');
      say(line);
      if (!(await playHopJump(token, { heightRatio: 0.1, durationMs: 420 }))) return;
      clearYarnVisual();
      pulseToy(toyYarnBtn);

      setPose('land', { restart: true });
      if (!(await wait(260, token))) return;
      setPose('sit');
      setActiveTrickButton(null);
      return;
    }

    if (trickId === 'boo') {
      sound.play('error');
      setPose('surprise', { restart: true });
      say('!', 1200);
      if (!(await wait(reducedMotion() ? 380 : 640, token))) return;
      setPose('sit');
      const giggle = pickLine(LINES.boo, lastLine);
      say(giggle);
      announce(`Boo! Glitch is startled, then giggles: ${giggle}${masterSuffix}`);
      setActiveTrickButton(null);
      return;
    }

    if (trickId === 'flip') {
      if (reducedMotion()) {
        announce(`Glitch does a backflip in spirit.${masterSuffix}`);
        if (!(await playBackflip(token))) return;
      } else {
        const line = pickLine(LINES.flip, lastLine);
        say(line);
        announce(`Glitch does a backflip! ${line}${masterSuffix}`);
        if (!(await playBackflip(token))) return;
      }
      setActiveTrickButton(null);
    }
  }

  /* ---------- Floor, upper-room reach, ball chase, toy & pet actions ---------- */

  async function pounceAndMaybeRebat(token, autoBatCount = 0) {
    const ballBounds = getBallBounds();
    ball.vx = 0;
    ball.vy = 0;
    ball.y = 0;
    ball.loose = true;
    if (Math.abs(ball.x - state.x) > 0.5) {
      state.facing = ball.x >= state.x ? 1 : -1;
    }
    renderPosition();
    renderBall();

    sound.play('catch');
    spawnPetHearts();
    const line = pickLine(LINES.ballCatch, lastLine);
    say(line);
    announce(`Glitch pounces on the yarn ball! ${line}`);

    if (!(await playHopJump(token, { heightRatio: 0.095, durationMs: 400 }))) return;

    const stageW = stage.clientWidth || 800;
    const catW = actor.offsetWidth || 160;
    const pawOffsetPct = (catW / stageW) * 18;
    ball.x = clampX(state.x + state.facing * pawOffsetPct, ballBounds.min, ballBounds.max);
    renderBall();
    pulseToy(toyYarnBtn);

    setPose('land', { restart: true });
    if (!(await wait(240, token))) return;
    setPose('sit');
    bumpUserActivity();

    if (autoBatCount < 1 && Math.random() < 1 / 3) {
      if (!(await wait(380, token))) return;
      const stageH = stage.clientHeight || 360;
      let batDir = ball.x < 50 ? 1 : -1;
      if (ball.x <= ballBounds.min + 8) batDir = 1;
      if (ball.x >= ballBounds.max - 8) batDir = -1;
      ball.vx = batDir * (64 + Math.random() * 14);
      ball.vy = Math.max(150, stageH * 0.58);
      ball.y = 2;
      ball.loose = true;
      renderBall();
      sound.play('catch');
      const rebatLine = pickLine(LINES.ballRebat, lastLine);
      say(rebatLine, 1800);
      announce(`Glitch bats the ball away again and chases it! ${rebatLine}`);
      catchableAt = performance.now() + 340;
      runBallChase(token, autoBatCount + 1);
    }
  }

  function runBallChase(token, autoBatCount = 0) {
    ballChaseActive = true;
    ballChaseToken = token;

    if (Math.abs(ball.x - state.x) > 0.5) {
      state.facing = ball.x >= state.x ? 1 : -1;
      renderPosition();
    }
    setPose(getWalkMode(Math.abs(ball.x - state.x)));

    let lastNow = performance.now();
    let nextStepAt = lastNow + 60;

    const step = (now) => {
      if (token !== state.actionId) {
        ballChaseActive = false;
        activeRaf = 0;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;

      const stageW = stage.clientWidth || 800;
      const stageH = stage.clientHeight || 360;
      const ballBounds = getBallBounds();
      const catBounds = getStageBounds();
      const gravity = Math.max(680, stageH * 2.5);

      const drag = ball.y > 0.5 ? 0.28 : 0.9;
      ball.vx *= Math.exp(-drag * dt);
      ball.x += ball.vx * dt;

      if (ball.x <= ballBounds.min) {
        ball.x = ballBounds.min;
        ball.vx = Math.abs(ball.vx) * 0.78;
      } else if (ball.x >= ballBounds.max) {
        ball.x = ballBounds.max;
        ball.vx = -Math.abs(ball.vx) * 0.78;
      }

      if (ball.y > 0 || ball.vy > 0) {
        ball.vy -= gravity * dt;
        ball.y += ball.vy * dt;
        if (ball.y <= 0) {
          ball.y = 0;
          if (Math.abs(ball.vy) > 48) {
            ball.vy = -ball.vy * 0.54;
          } else {
            ball.vy = 0;
          }
        }
      }

      const ballRadiusPx = Math.max(16, (toyYarnBtn?.offsetWidth || 46) * 0.45);
      const dxPx = (ball.vx * dt / 100) * stageW;
      ball.angle = (ball.angle + (dxPx / ballRadiusPx) * (180 / Math.PI)) % 360;
      if (Math.abs(ball.vx) < 2 && ball.y === 0) ball.vx = 0;
      renderBall();

      if (now < skidUntil) {
        skidSpeed *= Math.exp(-6.5 * dt);
        state.x = clampX(state.x + skidDir * skidSpeed * dt, catBounds.min, catBounds.max);
        renderPosition();
      } else {
        const targetX = clampX(ball.x, catBounds.min, catBounds.max);
        const diffToBall = ball.x - state.x;
        const diffToTarget = targetX - state.x;
        const absDist = Math.abs(diffToBall);

        if (Math.abs(diffToBall) > 0.3) {
          state.facing = diffToBall >= 0 ? 1 : -1;
        }

        const desiredPose = getWalkMode(absDist);
        if (state.mode !== desiredPose) {
          setPose(desiredPose);
        }

        const catSpeed = desiredPose === 'run' ? 48 : 25;
        if (Math.abs(diffToTarget) > 0.3) {
          const moveStep = Math.min(Math.abs(diffToTarget), catSpeed * dt);
          state.x = clampX(state.x + Math.sign(diffToTarget) * moveStep, catBounds.min, catBounds.max);
        }
        renderPosition();

        if (desiredPose === 'run' && now >= nextStepAt) {
          sound.play('step');
          nextStepAt = now + 165;
        } else if (desiredPose === 'walk' && now >= nextStepAt) {
          nextStepAt = now + 60;
        }

        const maxWallReach = Math.max(6.5, (catBounds.min - ballBounds.min) + 4.5);
        const canCatchNow =
          now >= catchableAt &&
          ball.y <= 24 &&
          Math.abs(diffToTarget) <= 4.5 &&
          absDist <= maxWallReach;

        if (canCatchNow) {
          ballChaseActive = false;
          ballChaseToken = 0;
          activeRaf = 0;
          pounceAndMaybeRebat(token, autoBatCount);
          return;
        }
      }

      activeRaf = requestAnimationFrame(step);
    };

    activeRaf = requestAnimationFrame(step);
  }

  async function kickBall() {
    bumpUserActivity();

    if (!reducedMotion() && ballChaseActive && ballChaseToken === state.actionId) {
      const dir = Math.abs(ball.vx) > 2 ? -Math.sign(ball.vx) : (ball.x >= 50 ? -1 : 1);
      const stageH = stage.clientHeight || 360;
      ball.vx = dir * (70 + Math.random() * 16);
      ball.vy = Math.max(160, stageH * 0.65);
      ball.y = Math.max(ball.y, 2);
      ball.loose = true;
      renderBall();

      sound.play('whoosh');
      skidDir = state.facing;
      skidSpeed = state.mode === 'run' ? 28 : 14;
      skidUntil = performance.now() + 440;
      catchableAt = performance.now() + 480;
      setPose('spin', { restart: true });
      say(LINES.ballTurn, 1100);
      announce('Ball kicked the other way! Glitch skids and spins to chase it.');
      return;
    }

    const token = cancelAction({ resetPetStreak: true });
    const ballBounds = getBallBounds();
    const catBounds = getStageBounds();

    if (reducedMotion()) {
      const nextBallX = pickFetchSpot(
        ball.x,
        Math.max(ballBounds.min + 2, catBounds.min),
        Math.min(ballBounds.max - 2, catBounds.max),
      );
      ball.x = nextBallX;
      ball.y = 0;
      ball.vx = 0;
      ball.vy = 0;
      ball.loose = true;
      renderBall();

      const side = state.x <= ball.x ? -5 : 5;
      state.x = clampX(ball.x + side, catBounds.min, catBounds.max);
      state.facing = ball.x >= state.x ? 1 : -1;
      renderPosition();

      sound.play('catch');
      spawnPetHearts();
      setPose('jump', { restart: true });
      const line = pickLine(LINES.ballCatch, lastLine);
      say(line);
      announce(`Yarn ball moved. Glitch is right beside it. ${line}`);
      if (!(await wait(320, token))) return;
      setPose('sit');
      return;
    }

    let dir;
    if (ball.x >= 72) dir = -1;
    else if (ball.x <= 28) dir = 1;
    else dir = ball.x >= state.x ? 1 : -1;

    const stageH = stage.clientHeight || 360;
    ball.vx = dir * (68 + Math.random() * 18);
    ball.vy = Math.max(175, stageH * 0.72);
    ball.y = Math.max(ball.y, 2);
    ball.loose = true;
    renderBall();

    sound.play('whoosh');
    say('!', 800);
    announce('Yarn ball kicked! Glitch chases it across the floor.');
    catchableAt = performance.now() + 360;
    runBallChase(token, 0);
  }

  async function reachUpAt(rawX, rawY, { focusStage = true } = {}) {
    if (focusStage) stage.focus({ preventScroll: true });
    bumpUserActivity();
    const token = cancelAction({ resetPetStreak: true });

    const markerX = clampX(rawX, 6, 94);
    const markerY = clampX(rawY, 8, 47);
    const bounds = getStageBounds();
    const destX = clampX(rawX, bounds.min, bounds.max);

    showReachMarker(markerX, markerY);

    if (reducedMotion()) {
      if (Math.abs(markerX - state.x) > 1) {
        state.facing = markerX >= state.x ? 1 : -1;
        renderPosition();
      }
      sound.play('click');
      setPose('surprise', { restart: true });
      const line = pickLine(LINES.reachFail, lastLine);
      say(line);
      announce(`High spot marked. Glitch looks up in place. ${line}`);
      fadeReachMarker(1600);
      if (!(await wait(650, token))) return;
      setPose('sit');
      return;
    }

    announce('High spot marked. Glitch goes under it and looks up.');
    if (Math.abs(destX - state.x) >= 1.5) {
      if (!(await goToSpot(destX, token, { alwaysRun: false, stopAnim: true, stepSound: true }))) return;
    }

    if (Math.abs(markerX - state.x) > 0.8) {
      state.facing = markerX >= state.x ? 1 : -1;
      renderPosition();
    }

    sound.play('key');
    setPose('surprise', { restart: true });
    say('?', 900);
    if (!(await wait(480, token))) return;

    const stageH = stage.clientHeight || 360;
    const catH = actor.offsetHeight || Math.round((actor.offsetWidth || 160) * (200 / 230));
    const catHeadY = stageH * 0.805 - catH * 0.82;
    const markerTopY = stageH * (markerY / 100);
    const gapPx = Math.max(24, catHeadY - markerTopY);
    const maxHop = Math.max(16, Math.min(Math.round(stageH * 0.24), Math.round(gapPx * 0.5)));

    const hops = [
      { height: Math.max(10, Math.round(maxHop * 0.52)), dur: 320, sound: 'step' },
      { height: Math.max(13, Math.round(maxHop * 0.76)), dur: 370, sound: 'step' },
      { height: maxHop, dur: 440, apexHoldMs: 360, sound: 'catch' },
    ];

    for (const hop of hops) {
      sound.play(hop.sound);
      const ok = await playHopJump(token, {
        peakPx: hop.height,
        durationMs: hop.dur,
        apexHoldMs: hop.apexHoldMs || 0,
        onApex: hop.apexHoldMs
          ? (active) => flipWrap?.classList.toggle('is-paw-wiggle', active)
          : null,
      });
      if (!ok) return;
      if (!hop.apexHoldMs) {
        setPose('land', { restart: true });
        if (!(await wait(95, token))) return;
      }
    }

    sound.play('error');
    setPose('land', { restart: true });
    if (!(await wait(240, token))) return;
    setPose('sit');
    const line = pickLine(LINES.reachFail, lastLine);
    say(line);
    announce(`Glitch hopped 3 times, couldn't reach, and sat down. ${line}`);
    fadeReachMarker(750);
    bumpUserActivity();
  }

  function triggerReachUpKey() {
    const bounds = getStageBounds();
    const targetX = clampX(state.x, bounds.min, bounds.max);
    const targetY = reducedMotion() ? 20 : 14 + Math.random() * 14;
    reachUpAt(targetX, targetY, { focusStage: false });
  }

  async function handleStageClick(event) {
    if (pointerStartedOnYarn) {
      pointerStartedOnYarn = false;
      return;
    }
    if (event.target instanceof Element && event.target.closest('button')) return;

    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const rawX = ((event.clientX - rect.left) / rect.width) * 100;
    const rawY = ((event.clientY - rect.top) / rect.height) * 100;

    if (isHighPlayroomClick(rawY)) {
      await reachUpAt(rawX, rawY, { focusStage: true });
      return;
    }

    const bounds = getStageBounds();
    const targetX = clampX(rawX, bounds.min, bounds.max);

    stage.focus({ preventScroll: true });
    bumpUserActivity();
    const token = cancelAction({ resetPetStreak: true });
    showFloorPin(targetX);

    const dist = Math.abs(targetX - state.x);
    if (dist < 1.5) {
      sound.play('click');
      setPose('sit');
      say('right here!');
      announce('Glitch is already there.');
      return;
    }

    const mode = getWalkMode(dist);
    const line = pickLine(LINES.walk, lastLine);
    say(line);
    announce(`Glitch ${mode === 'run' ? 'runs' : 'walks'} across the floor.`);

    if (!(await goToSpot(targetX, token, { alwaysRun: false, stopAnim: true, stepSound: true }))) return;
    setPose('sit');
  }

  async function handleToyClick(kind, toyBtn) {
    bumpUserActivity();
    const token = cancelAction({ resetPetStreak: true });
    const toyX = kind === 'mouse' ? TOY_MOUSE_X : BASKET_X;
    const bounds = getStageBounds();
    const pounceX = clampX(toyX + (state.x < toyX ? -5.5 : 5.5), bounds.min, bounds.max);
    const line = pickLine(kind === 'mouse' ? LINES.mouse : LINES.yarn, lastLine);

    if (reducedMotion()) {
      state.facing = toyX >= state.x ? 1 : -1;
      state.x = pounceX;
      renderPosition();
      sound.play('catch');
      setPose('jump', { restart: true });
      say(line);
      announce(`Glitch pounces on the ${kind === 'mouse' ? 'toy mouse' : 'yarn ball'}. ${line}`);
      if (!(await wait(320, token))) return;
      setPose('sit');
      return;
    }

    announce(`Glitch runs to the ${kind === 'mouse' ? 'toy mouse' : 'yarn ball'}.`);
    if (Math.abs(pounceX - state.x) >= 4) {
      if (!(await goToSpot(pounceX, token, { alwaysRun: true, stopAnim: false, stepSound: true }))) return;
    }
    state.facing = toyX >= state.x ? 1 : -1;
    renderPosition();
    sound.play('catch');
    pulseToy(toyBtn);
    say(line);
    if (!(await playHopJump(token, { heightRatio: 0.09, durationMs: 420 }))) return;
    setPose('land', { restart: true });
    if (!(await wait(260, token))) return;
    setPose('sit');
  }

  async function handlePet() {
    const now = performance.now();
    const streak = now - state.lastPetAt <= PET_STREAK_WINDOW_MS ? state.petStreak + 1 : 1;
    state.lastPetAt = now;

    bumpUserActivity();
    const token = cancelAction({ resetPetStreak: false });

    if (streak >= PET_NAP_STREAK) {
      state.petStreak = 0;
      if (reducedMotion()) {
        announce('Glitch does a backflip in spirit, then settles for a nap.');
      } else {
        say('so happy! backflip!');
        announce('Glitch does a happy backflip before curling up for a nap.');
      }
      if (!(await playBackflip(token))) return;
      if (!(await wait(160, token))) return;
      setPose('sleep');
      zzzEl.hidden = false;
      say(LINES.petNap, 0);
      announce('Glitch purred right to sleep for a quick nap.');
      if (!(await wait(PET_NAP_MS, token))) return;
      zzzEl.hidden = true;
      setPose('sit');
      say('good nap!', 2600);
      scheduleNextIdle(IDLE_DELAY_MS);
      return;
    }

    sound.play('purr');
    spawnPetHearts();
    state.petStreak = streak;
    setPose('sit');
    const line = pickLine(LINES.pet, lastLine);
    say(line);
    announce(`Glitch purrs. ${line}`);
  }

  /* ---------- Arrow keys while stage focused ---------- */

  function startArrowWalk(dir) {
    if (reducedMotion()) {
      bumpUserActivity();
      cancelAction({ resetPetStreak: true });
      const bounds = getStageBounds();
      state.facing = dir;
      state.x = clampX(state.x + dir * 6, bounds.min, bounds.max);
      renderPosition();
      setPose('sit');
      sound.play('step');
      announce(`Glitch steps ${dir < 0 ? 'left' : 'right'}.`);
      return;
    }

    if (heldDir === dir) return;
    bumpUserActivity();
    const token = cancelAction({ resetPetStreak: true });
    heldDir = dir;
    state.facing = dir;
    renderPosition();
    setPose('walk');
    sound.play('step');

    let lastNow = performance.now();
    let nextStepAt = lastNow + 250;

    const frame = (now) => {
      if (heldDir !== dir || token !== state.actionId) {
        heldWalkRaf = 0;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      const bounds = getStageBounds();
      state.x = clampX(state.x + dir * 24 * dt, bounds.min, bounds.max);
      renderPosition();

      if (now >= nextStepAt) {
        sound.play('step');
        nextStepAt = now + 260;
      }

      heldWalkRaf = requestAnimationFrame(frame);
    };

    heldWalkRaf = requestAnimationFrame(frame);
  }

  function stopArrowWalk() {
    if (heldDir === 0) return;
    const dir = heldDir;
    heldDir = 0;
    if (heldWalkRaf) {
      cancelAnimationFrame(heldWalkRaf);
      heldWalkRaf = 0;
    }
    setPose('sit');
    announce(`Glitch walked ${dir < 0 ? 'left' : 'right'}.`);
  }

  /* ---------- Event wiring ---------- */

  window.addEventListener(
    'pointerdown',
    (event) => {
      if (!(event.target instanceof Element) || !event.target.closest('#toy-yarn')) {
        pointerStartedOnYarn = false;
      }
    },
    { capture: true },
  );

  stage.addEventListener('click', handleStageClick);
  actor.addEventListener('click', (event) => {
    event.stopPropagation();
    handlePet();
  });
  toyMouseBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    handleToyClick('mouse', toyMouseBtn);
  });
  toyYarnBtn.addEventListener('pointerdown', (event) => {
    if (event.button !== undefined && event.button !== 0) return;
    event.stopPropagation();
    pointerStartedOnYarn = true;
    lastYarnPointerKickAt = performance.now();
    kickBall();
  });
  const markYarnKey = (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      lastYarnKeyDownAt = performance.now();
    }
  };
  toyYarnBtn.addEventListener('keydown', markYarnKey);
  toyYarnBtn.addEventListener('keyup', markYarnKey);
  toyYarnBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    pointerStartedOnYarn = false;
    const now = performance.now();
    if (now - lastYarnPointerKickAt < 500 && now - lastYarnKeyDownAt > 500) return;
    kickBall();
  });

  // The cucumber: someone sneaks it behind Glitch. Cats do not forgive this.
  const cucumberBtn = $('#toy-cucumber');
  let cucumberBusy = false;

  function resetCucumber() {
    if (!cucumberBtn) return;
    cucumberBtn.classList.remove('is-placed', 'is-rolling');
    cucumberBtn.style.left = '';
    cucumberBusy = false;
  }

  async function scareWithCucumber() {
    if (!cucumberBtn || cucumberBusy) return;
    cucumberBusy = true;
    const token = cancelAction();
    bumpUserActivity();
    // Own timers: cancelAction() clears the shared ones, which would leave this hanging.
    const ok = (ms) => new Promise((resolve) => setTimeout(resolve, ms)).then(() => {
      if (token === state.actionId) return true;
      resetCucumber();
      return false;
    });

    // Glitch faces the open middle; the cucumber lands behind him, on the wall side.
    const side = state.x > 50 ? 1 : -1;
    const stageW = stage.clientWidth || 800;
    const gapPct = (((actor.offsetWidth || 160) * 0.5 + 18) / stageW) * 100;
    state.facing = -side;
    renderPosition();
    setPose('sit');
    cucumberBtn.style.left = `${Math.min(95, Math.max(5, state.x + side * gapPct)).toFixed(2)}%`;
    cucumberBtn.classList.add('is-placed');
    sound.play('click');

    if (reducedMotion()) {
      state.facing = side;
      renderPosition();
      setPose('surprise', { restart: true });
      say('!!', 2200);
      announce('A cucumber appears behind Glitch. Glitch is deeply offended.');
      if (!(await ok(2600))) return;
      setPose('sit');
      resetCucumber();
      return;
    }

    if (!(await ok(700))) return;
    state.facing = side;
    renderPosition();
    sound.play('error');
    setPose('surprise', { restart: true });
    say('!!', 1700);
    announce('A cucumber! Glitch leaps away.');
    if (!(await ok(380))) return;

    const bounds = getStageBounds();
    const fromX = state.x;
    const toX = clampX(fromX - side * Math.max(20, gapPct * 2.2), bounds.min, bounds.max);
    const peak = Math.max(40, Math.round((stage.clientHeight || 360) * 0.3));
    setPose('jump', { restart: true });
    sound.play('whoosh');
    const leapt = await new Promise((resolve) => {
      const start = performance.now();
      const frame = (now) => {
        if (token !== state.actionId) return resolve(false);
        const t = Math.min(1, (now - start) / 640);
        state.x = fromX + (toX - fromX) * t;
        renderPosition();
        actor.style.setProperty('--jump-y', `${(Math.sin(t * Math.PI) * peak).toFixed(1)}px`);
        if (t >= 1) return resolve(true);
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    });
    actor.style.setProperty('--jump-y', '0px');
    if (!leapt) {
      resetCucumber();
      return;
    }
    setPose('land', { restart: true });
    sound.play('step');
    if (!(await ok(320))) return;

    // Sulk: back turned to the cucumber.
    state.facing = -side;
    renderPosition();
    setPose('sit');
    say('...', 2600);
    if (!(await ok(1500))) return;
    cucumberBtn.classList.add('is-rolling');
    cucumberBtn.style.setProperty('--roll-dir', String(side));
    if (!(await ok(1100))) return;
    resetCucumber();
  }

  cucumberBtn?.addEventListener('click', (event) => {
    event.stopPropagation();
    scareWithCucumber();
  });

  for (const btn of trickButtons) {
    btn.addEventListener('click', () => runTrick(btn.dataset.trick));
  }

  window.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || isTyping(event) || hasModifier(event)) return;

    if ((event.key === 'ArrowLeft' || event.key === 'ArrowRight') && stage.contains(document.activeElement)) {
      event.preventDefault();
      startArrowWalk(event.key === 'ArrowLeft' ? -1 : 1);
      return;
    }

    const key = event.key.toLowerCase();
    const map = {
      j: 'jump',
      s: 'spin',
      n: 'nap',
      z: 'zoomies',
      f: 'fetch',
      k: 'boo',
      l: 'flip',
    };
    if (map[key]) {
      event.preventDefault();
      runTrick(map[key]);
    } else if (key === 'b') {
      event.preventDefault();
      kickBall();
    } else if (key === 'u') {
      event.preventDefault();
      triggerReachUpKey();
    } else if (key === 'p') {
      event.preventDefault();
      handlePet();
    }
  });

  window.addEventListener('keyup', (event) => {
    if ((event.key === 'ArrowLeft' && heldDir === -1) || (event.key === 'ArrowRight' && heldDir === 1)) {
      stopArrowWalk();
    }
  });

  window.addEventListener('blur', stopArrowWalk);
  window.addEventListener('resize', () => {
    renderPosition();
    renderBall();
  });

  // Initial state (no sound on page load)
  renderPosition();
  renderBall();
  setPose('sit');
  say(LINES.greet, 4000);
  bumpUserActivity();
}

if (typeof document !== 'undefined') {
  initPetPage();
}
