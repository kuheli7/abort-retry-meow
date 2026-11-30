// MOUSE.COM - the mouse is eating the site.
// Interactive chase game inside a fake website in a pink pixel OS window.

import { $, $$, el, announce, reducedMotion, isTyping, hasModifier } from '../lib/dom.js';
import { sound, mountSoundToggle } from '../lib/sound.js';

export const CATCH_GOAL = 3;
export const HEALTH_MAX = 100;
export const BITE_INTERVAL_NORMAL_MS = 2500;
export const BITE_INTERVAL_REDUCED_MS = 3800;

export const ERROR_CATALOG = [
  { id: 'logo', selector: '#el-logo', name: 'header logo', glitch: 'invert', code: '0xBADC0DE' },
  { id: 'nav', selector: '#el-nav', name: 'nav bar', glitch: 'holes', code: '0xSWISS88' },
  { id: 'link2', selector: '#el-link-2', name: 'naps link', glitch: 'link404', code: '0x404BITE' },
  { id: 'link4', selector: '#el-link-4', name: 'snacks link', glitch: 'link404', code: '0xNIBBLE' },
  { id: 'heroPic', selector: '#el-hero-pic', name: 'hero picture', glitch: 'static', code: '0xSTATIC9' },
  { id: 'p1', selector: '#el-p1', name: 'welcome text', glitch: 'drop', code: '0xDROPPED' },
  { id: 'p2', selector: '#el-p2', name: 'mood paragraph', glitch: 'tilt', code: '0xSLIDE07' },
  { id: 'p3', selector: '#el-p3', name: 'midnight rule', glitch: 'invert', code: '0xINVERTF' },
  { id: 'btn1', selector: '#el-btn-1', name: 'pet button', glitch: 'chewed', code: '0xCHEWED1' },
  { id: 'btn2', selector: '#el-btn-2', name: 'yarn button', glitch: 'chewed', code: '0xCHOMP02' },
  { id: 'btn3', selector: '#el-btn-3', name: 'guestbook button', glitch: 'chewed', code: '0xTEETH03' },
  { id: 'footer', selector: '#el-footer', name: 'site footer', glitch: 'drop', code: '0xCHEESE' },
];

export function clampPos(value, min = 6, max = 94) {
  return Math.max(min, Math.min(max, value));
}

export function createMouseGameState(reduced = false) {
  return {
    phase: 'start', // 'start' | 'playing' | 'paused' | 'crashed' | 'won'
    health: HEALTH_MAX,
    catches: 0,
    reduced: Boolean(reduced),
    biteTimerMs: 900,
    mouseStunMs: 0,
    seenErrors: [],
    cat: { x: 24, y: 62, facing: 1, pose: 'sit' },
    mouse: { x: 72, y: 62, facing: -1, targetId: null, badgeTimerMs: 0 },
  };
}

export function getBiteIntervalMs(catches, reduced = false) {
  if (reduced) return BITE_INTERVAL_REDUCED_MS;
  return Math.max(1850, BITE_INTERVAL_NORMAL_MS - Math.min(2, catches) * 220);
}

export function getMouseSpeedPx(catches, reduced = false) {
  if (reduced) return 58;
  return 152 + Math.min(2, catches) * 42;
}

export function stepHealth(health, brokenCount, dtSeconds, reduced = false) {
  if (brokenCount <= 0 || dtSeconds <= 0) return health;
  const perBreak = reduced ? 0.85 : 1.35;
  const drainRate = Math.min(8.5, brokenCount * perBreak);
  return Math.max(0, health - drainRate * dtSeconds);
}

export function applyFixHealth(health, boost = 8) {
  return Math.min(HEALTH_MAX, Math.max(0, health + boost));
}

export function isWinReady(catches, brokenCount) {
  return catches >= CATCH_GOAL && brokenCount === 0;
}

function preloadAssets() {
  const urls = [
    '/assets/img/play/sit.webp',
    '/assets/img/play/run.webp',
    '/assets/img/play/jump.webp',
    '/assets/img/play/land.webp',
    '/assets/img/play/surprise.webp',
    '/assets/img/stickers/star-jar.webp',
    '/assets/img/stickers/heart-full.webp',
    '/assets/img/stickers/sparkles.webp',
  ];
  const load = () => {
    for (const src of urls) new Image().src = src;
  };
  if ('requestIdleCallback' in window) requestIdleCallback(load, { timeout: 1500 });
  else setTimeout(load, 350);
}

function prepareDropText(container) {
  if (!container || container.dataset.prepared === '1') return;
  const text = container.textContent || '';
  container.dataset.originalText = text;
  container.dataset.prepared = '1';
  container.replaceChildren();

  let letterIndex = 0;
  for (const ch of text) {
    if (ch === ' ') {
      container.append(document.createTextNode(' '));
      continue;
    }
    const span = document.createElement('span');
    span.className = 'ch';
    if (letterIndex % 3 === 1) span.classList.add('is-fallen');
    else if (letterIndex % 5 === 3) span.classList.add('is-gone');
    span.textContent = ch;
    container.append(span);
    letterIndex += 1;
  }
}

function initMousePage() {
  const shell = $('#mouse-stage');
  const winTitle = $('#win-title');
  const stageArena = $('#stage-arena');
  const healthBar = $('#health-bar');
  const healthPips = $$('.seg-pip', healthBar);
  const healthPct = $('#health-pct');
  const catchPill = $('#catch-pill');
  const pauseBtn = $('#btn-pause');

  const glitchEl = $('#glitch-actor');
  const mouseEl = $('#mouse-actor');
  const mouseBadge = $('#mouse-badge');
  const crumbsLayer = $('#crumbs-layer');
  const fxLayer = $('#fx-layer');
  const tapPin = $('#tap-pin');
  const friendProps = $('#friend-props');
  const friendHearts = $('#friend-hearts');

  const startScreen = $('#start-screen');
  const startBtn = $('#btn-start');
  const pauseScreen = $('#pause-screen');
  const resumeBtn = $('#btn-resume');
  const pauseRebootBtn = $('#btn-pause-reboot');
  const crashScreen = $('#crash-screen');
  const crashStats = $('#crash-stats');
  const crashCodes = $('#crash-codes');
  const rebootBtn = $('#btn-reboot');
  const winScene = $('#win-scene');
  const againBtn = $('#btn-again');
  const statusEl = $('#stage-status');
  const tabIcon = $('#tab-icon');

  if (!shell || !stageArena || !glitchEl || !mouseEl) return;

  mountSoundToggle($('#sound-slot'));
  preloadAssets();
  startBtn.hidden = false;

  // Build target descriptors from DOM
  const targets = ERROR_CATALOG.map((item) => {
    const node = $(item.selector, stageArena);
    if (!node) return null;
    const tag = $('.err-tag', node);
    if (tag) tag.textContent = item.code;
    if (item.glitch === 'drop') {
      prepareDropText($('.drop-text', node));
    }
    const textNode = item.glitch === 'link404'
      ? $('.fake-link-text', node)
      : item.glitch === 'chewed'
        ? $('.fake-btn-text', node)
        : null;
    const originalLabel = textNode ? textNode.textContent : '';
    return {
      ...item,
      el: node,
      textNode,
      originalLabel,
      broken: false,
    };
  }).filter(Boolean);

  let state = createMouseGameState(reducedMotion());
  let rafId = 0;
  let lastFrame = 0;
  let pointerTarget = null;
  let reducedSettleTimer = 0;
  let tapPinTimer = 0;
  let stepAudioAt = 0;
  let lastUserInputAt = 0;
  let lastHealthPctRendered = -1;
  let winHeartTimer = 0;
  let touchDragging = false;

  const keysHeld = {
    up: false,
    down: false,
    left: false,
    right: false,
  };

  function setStatus(text, speak = false) {
    if (statusEl) statusEl.textContent = text;
    if (speak) announce(text);
  }

  function clearKeys() {
    keysHeld.up = false;
    keysHeld.down = false;
    keysHeld.left = false;
    keysHeld.right = false;
  }

  function countBroken() {
    let n = 0;
    for (const t of targets) if (t.broken) n += 1;
    return n;
  }

  function getArenaSize() {
    return {
      w: stageArena.clientWidth || 800,
      h: stageArena.clientHeight || 490,
    };
  }

  function getCatBounds() {
    const { w, h } = getArenaSize();
    const cw = glitchEl.offsetWidth || 150;
    const ch = glitchEl.offsetHeight || 130;
    const padX = Math.min(20, Math.max(8, (cw / w) * 34));
    const padY = Math.min(20, Math.max(9, (ch / h) * 36));
    return { minX: padX, maxX: 100 - padX, minY: padY, maxY: 100 - padY };
  }

  function renderCat() {
    const bounds = getCatBounds();
    state.cat.x = clampPos(state.cat.x, bounds.minX, bounds.maxX);
    state.cat.y = clampPos(state.cat.y, bounds.minY, bounds.maxY);
    glitchEl.style.setProperty('--x', `${state.cat.x.toFixed(2)}%`);
    glitchEl.style.setProperty('--y', `${state.cat.y.toFixed(2)}%`);
    glitchEl.style.setProperty('--facing', String(state.cat.facing));
    if (glitchEl.dataset.pose !== state.cat.pose) {
      glitchEl.dataset.pose = state.cat.pose;
    }
  }

  function renderMouse() {
    state.mouse.x = clampPos(state.mouse.x, 7, 93);
    state.mouse.y = clampPos(state.mouse.y, 10, 90);
    mouseEl.style.setProperty('--mx', `${state.mouse.x.toFixed(2)}%`);
    mouseEl.style.setProperty('--my', `${state.mouse.y.toFixed(2)}%`);
    mouseEl.style.setProperty('--mfacing', String(state.mouse.facing));

    const moving = state.phase === 'playing' && state.mouseStunMs <= 0 && state.catches < CATCH_GOAL;
    mouseEl.classList.toggle('is-moving', moving);
    mouseEl.classList.toggle('is-stunned', state.mouseStunMs > 0);
  }

  function setMouseBadge(text, durationMs = 700) {
    if (!text) {
      mouseBadge.hidden = true;
      mouseBadge.textContent = '';
      state.mouse.badgeTimerMs = 0;
      return;
    }
    mouseBadge.textContent = text;
    mouseBadge.hidden = false;
    state.mouse.badgeTimerMs = durationMs;
  }

  function renderHealth() {
    const pct = Math.max(0, Math.min(100, Math.round(state.health)));
    if (pct === lastHealthPctRendered) return;
    lastHealthPctRendered = pct;

    healthBar.setAttribute('aria-valuenow', String(pct));
    healthPct.textContent = `${pct}%`;

    const litCount = Math.ceil((pct / 100) * healthPips.length);
    const tier = pct <= 30 ? 'crit' : pct <= 60 ? 'lit' : 'done';
    healthPips.forEach((pip, idx) => {
      pip.classList.remove('done', 'lit', 'crit');
      if (idx < litCount) pip.classList.add(tier);
    });

    shell.classList.toggle('is-low-health', state.phase === 'playing' && pct <= 30);
  }

  function renderCatchPill() {
    catchPill.textContent = `caught ${state.catches}/${CATCH_GOAL}`;
    catchPill.classList.toggle('is-done', state.catches >= CATCH_GOAL);
  }

  function spawnFxPop(xPct, yPct, text, isBad = false) {
    if (reducedMotion()) return;
    const pop = el('span', {
      class: isBad ? 'fx-pop is-bad' : 'fx-pop',
      text,
    });
    pop.style.left = `${xPct.toFixed(1)}%`;
    pop.style.top = `${yPct.toFixed(1)}%`;
    fxLayer.append(pop);
    setTimeout(() => pop.remove(), 680);
  }

  function spawnCrumb(xPct, yPct) {
    const crumb = el('span', { class: 'crumb' });
    crumb.style.left = `${xPct.toFixed(1)}%`;
    crumb.style.top = `${yPct.toFixed(1)}%`;
    crumbsLayer.append(crumb);
  }

  function showTapPin(xPct, yPct) {
    if (reducedMotion()) return;
    clearTimeout(tapPinTimer);
    tapPin.style.setProperty('--px', `${xPct.toFixed(1)}%`);
    tapPin.style.setProperty('--py', `${yPct.toFixed(1)}%`);
    tapPin.hidden = false;
    tapPin.style.animation = 'none';
    void tapPin.offsetWidth;
    tapPin.style.animation = '';
    tapPinTimer = setTimeout(() => {
      tapPin.hidden = true;
    }, 430);
  }

  function getTargetCenterPct(target) {
    const arenaRect = stageArena.getBoundingClientRect();
    const elRect = target.el.getBoundingClientRect();
    if (!arenaRect.width || !arenaRect.height) return { x: 50, y: 50 };
    return {
      x: clampPos(((elRect.left + elRect.width / 2 - arenaRect.left) / arenaRect.width) * 100, 9, 91),
      y: clampPos(((elRect.top + elRect.height / 2 - arenaRect.top) / arenaRect.height) * 100, 12, 88),
    };
  }

  function breakTarget(target) {
    if (!target || target.broken) return;
    target.broken = true;
    target.el.classList.add('is-broken');
    target.el.dataset.glitch = target.glitch;
    if (target.textNode) {
      target.textNode.textContent = target.glitch === 'chewed' ? 'ERR_CHEWED' : '404';
    }
    if (!state.seenErrors.some((e) => e.code === target.code)) {
      state.seenErrors.push({ code: target.code, name: target.name });
    }
    const center = getTargetCenterPct(target);
    spawnFxPop(center.x, Math.max(8, center.y - 5), target.code, true);
    setMouseBadge('*chomp!*', 680);
    setStatus(`${target.code}! mouse chewed ${target.name}.`, true);
  }

  function fixTarget(target, playFx = true) {
    if (!target || !target.broken) return false;
    target.broken = false;
    target.el.classList.remove('is-broken');
    delete target.el.dataset.glitch;
    if (target.textNode) {
      target.textNode.textContent = target.originalLabel;
    }
    if (playFx) {
      state.health = applyFixHealth(state.health, 8);
      lastHealthPctRendered = -1;
      renderHealth();
      const center = getTargetCenterPct(target);
      spawnFxPop(center.x, Math.max(8, center.y - 4), '+8% fixed!');
    }
    return true;
  }

  function pickNextMouseTarget() {
    const unbroken = targets.filter((t) => !t.broken);
    if (!unbroken.length) {
      state.mouse.targetId = null;
      return null;
    }
    const choice = unbroken[Math.floor(Math.random() * unbroken.length)];
    state.mouse.targetId = choice.id;
    return choice;
  }

  function pickClosestUnbrokenTarget() {
    const unbroken = targets.filter((t) => !t.broken);
    if (!unbroken.length) return null;
    let best = unbroken[0];
    let bestDist = Infinity;
    for (const candidate of unbroken) {
      const c = getTargetCenterPct(candidate);
      const d = Math.hypot(c.x - state.mouse.x, c.y - state.mouse.y);
      if (d < bestDist) {
        bestDist = d;
        best = candidate;
      }
    }
    return best;
  }

  function moveMouseAwayFromCat() {
    const farX = state.cat.x < 50 ? 78 : 22;
    const farY = state.cat.y < 50 ? 74 : 26;
    state.mouse.facing = farX >= state.mouse.x ? 1 : -1;
    state.mouse.targetId = pickNextMouseTarget()?.id || null;
    // Give a gentle initial hop away when recovering from stun
    state.mouse.x = clampPos(state.mouse.x + Math.sign(farX - state.mouse.x) * 4, 8, 92);
    state.mouse.y = clampPos(state.mouse.y + Math.sign(farY - state.mouse.y) * 4, 11, 89);
    renderMouse();
  }

  function stopLoop() {
    cancelAnimationFrame(rafId);
    rafId = 0;
  }

  function spawnWinHearts() {
    friendHearts.replaceChildren();
    const still = reducedMotion();
    const spots = [28, 50, 72];
    spots.forEach((leftPct, i) => {
      const heart = el('img', {
        class: 'friend-heart-pop',
        src: '/assets/img/stickers/heart-full.webp',
        alt: '',
        'aria-hidden': 'true',
        decoding: 'async',
      });
      heart.style.left = `${leftPct}%`;
      if (still) {
        heart.style.bottom = `${18 + (i % 2) * 14}px`;
      } else {
        heart.style.animationDelay = `${i * 340}ms`;
      }
      friendHearts.append(heart);
    });
  }

  function winGame(fromUserAction = true) {
    stopLoop();
    clearKeys();
    pointerTarget = null;
    state.phase = 'won';
    state.health = HEALTH_MAX;
    lastHealthPctRendered = -1;
    renderHealth();

    stageArena.classList.remove('is-playing');
    pauseBtn.hidden = true;
    shell.classList.remove('is-low-health');
    shell.classList.add('is-won');
    winTitle.textContent = 'MOUSE.COM terminated · FRIEND.EXE installed';
    if (tabIcon) tabIcon.setAttribute('href', '/assets/img/tab/happy.svg');

    // Position Glitch sitting right next to the stopped mouse + star-jar
    state.cat = { x: 40, y: 70, facing: 1, pose: 'sit' };
    state.mouse = { x: 56, y: 71, facing: -1, targetId: null, badgeTimerMs: 0 };
    renderCat();
    renderMouse();
    setMouseBadge('*happy*', 0);

    friendProps.hidden = false;
    spawnWinHearts();
    winScene.hidden = false;

    if (fromUserAction) {
      sound.play('win');
      clearTimeout(winHeartTimer);
      winHeartTimer = setTimeout(() => {
        if (state.phase === 'won') sound.play('heart');
      }, 240);
    }

    setStatus('MOUSE.COM terminated · FRIEND.EXE installed. it was just hungry.', true);
    againBtn.focus({ preventScroll: true });
  }

  function crashGame() {
    stopLoop();
    clearKeys();
    pointerTarget = null;
    state.phase = 'crashed';
    state.cat.pose = 'surprise';
    renderCat();

    stageArena.classList.remove('is-playing');
    pauseBtn.hidden = true;
    shell.classList.add('is-low-health');

    const brokenNow = countBroken();
    const errorsToList = state.seenErrors.length
      ? state.seenErrors
      : [{ code: '0xBADC0DE', name: 'system memory' }];

    crashStats.textContent = `caught ${state.catches}/${CATCH_GOAL} · ${brokenNow} broken at halt`;
    crashCodes.replaceChildren(
      ...errorsToList.map((entry) =>
        el('li', {}, [
          el('strong', { text: entry.code }),
          el('span', { text: entry.name }),
        ]),
      ),
    );

    crashScreen.hidden = false;
    setStatus('SITE CRASHED! press reboot to restart MOUSE.COM.', true);
    rebootBtn.focus({ preventScroll: true });
  }

  function resetAll({ autoPlay = true } = {}) {
    stopLoop();
    clearTimeout(winHeartTimer);
    clearTimeout(reducedSettleTimer);
    clearTimeout(tapPinTimer);
    clearKeys();
    pointerTarget = null;

    for (const target of targets) fixTarget(target, false);
    crumbsLayer.replaceChildren();
    fxLayer.replaceChildren();
    friendHearts.replaceChildren();
    tapPin.hidden = true;
    friendProps.hidden = true;
    winScene.hidden = true;
    crashScreen.hidden = true;
    pauseScreen.hidden = true;

    shell.classList.remove('is-low-health', 'is-won');
    winTitle.textContent = 'MOUSE.COM · site.htm';
    if (tabIcon) tabIcon.setAttribute('href', '/assets/img/tab/hood.svg');

    state = createMouseGameState(reducedMotion());
    lastHealthPctRendered = -1;
    renderHealth();
    renderCatchPill();
    setMouseBadge('');
    renderCat();
    renderMouse();

    if (autoPlay) {
      startPlaying();
    } else {
      startScreen.hidden = false;
      pauseBtn.hidden = true;
      stageArena.classList.remove('is-playing');
      setStatus("a mouse escaped from MOUSE.COM. press RUN MOUSE.COM to chase it.");
    }
  }

  function startPlaying() {
    startScreen.hidden = true;
    pauseScreen.hidden = true;
    crashScreen.hidden = true;
    winScene.hidden = true;

    state.phase = 'playing';
    state.reduced = reducedMotion();
    lastUserInputAt = performance.now();
    lastFrame = 0;
    pauseBtn.hidden = false;
    stageArena.classList.add('is-playing');
    pickNextMouseTarget();
    renderCat();
    renderMouse();
    setStatus("glitch is loose! chase the mouse and touch anything it breaks.", true);
    stageArena.focus({ preventScroll: true });
    rafId = requestAnimationFrame(tick);
  }

  function pauseGame(silent = false) {
    if (state.phase !== 'playing') return;
    stopLoop();
    clearKeys();
    pointerTarget = null;
    state.phase = 'paused';
    state.cat.pose = 'sit';
    renderCat();
    renderMouse();
    stageArena.classList.remove('is-playing');
    pauseScreen.hidden = false;
    if (!silent) {
      sound.play('click');
      setStatus('MOUSE.COM paused. press resume or Esc.', true);
      resumeBtn.focus({ preventScroll: true });
    }
  }

  function resumeGame() {
    if (state.phase !== 'paused') return;
    pauseScreen.hidden = true;
    state.phase = 'playing';
    state.reduced = reducedMotion();
    lastUserInputAt = performance.now();
    lastFrame = 0;
    stageArena.classList.add('is-playing');
    sound.play('click');
    setStatus('back in the chase!', true);
    stageArena.focus({ preventScroll: true });
    rafId = requestAnimationFrame(tick);
  }

  function checkCollisions(now, fromUserAction = false) {
    if (state.phase !== 'playing') return false;
    const arenaRect = stageArena.getBoundingClientRect();
    if (!arenaRect.width || !arenaRect.height) return false;

    const catClientX = arenaRect.left + (state.cat.x / 100) * arenaRect.width;
    const catClientY = arenaRect.top + (state.cat.y / 100) * arenaRect.height;
    const catW = glitchEl.offsetWidth || 150;
    const catH = glitchEl.offsetHeight || 130;
    const halfW = Math.max(26, catW * 0.34);
    const halfH = Math.max(24, catH * 0.34);

    const catLeft = catClientX - halfW;
    const catRight = catClientX + halfW;
    const catTop = catClientY - halfH;
    const catBottom = catClientY + halfH;

    let fixedAny = false;
    const fixedNames = [];
    for (const target of targets) {
      if (!target.broken) continue;
      const rect = target.el.getBoundingClientRect();
      if (
        catLeft <= rect.right + 6 &&
        catRight >= rect.left - 6 &&
        catTop <= rect.bottom + 6 &&
        catBottom >= rect.top - 6
      ) {
        if (fixTarget(target, true)) {
          fixedAny = true;
          fixedNames.push(target.name);
        }
      }
    }

    const userActive = fromUserAction || (now - lastUserInputAt < 4000);
    if (fixedAny) {
      if (userActive) sound.play('piece');
      const remaining = countBroken();
      if (isWinReady(state.catches, remaining)) {
        winGame(userActive);
        return true;
      }
      setStatus(`fixed ${fixedNames.join(' & ')}! site health ${Math.round(state.health)}%.`, true);
    }

    // Check catching the mouse
    if (state.catches < CATCH_GOAL && state.mouseStunMs <= 0) {
      const mouseClientX = arenaRect.left + (state.mouse.x / 100) * arenaRect.width;
      const mouseClientY = arenaRect.top + (state.mouse.y / 100) * arenaRect.height;
      const distPx = Math.hypot(catClientX - mouseClientX, catClientY - mouseClientY);
      const catchRadius = Math.max(36, catW * 0.32);

      if (distPx <= catchRadius) {
        state.catches += 1;
        renderCatchPill();
        spawnCrumb(state.mouse.x, state.mouse.y);
        if (userActive) sound.play('catch');

        const remaining = countBroken();
        if (state.catches >= CATCH_GOAL) {
          if (remaining === 0) {
            winGame(userActive);
            return true;
          }
          setMouseBadge('caught!', 0);
          spawnFxPop(state.mouse.x, Math.max(10, state.mouse.y - 8), '3/3 caught!');
          setStatus(`caught the mouse 3/3! fix ${remaining} remaining glitch${remaining === 1 ? '' : 'es'}!`, true);
          renderMouse();
          return false;
        }

        state.mouseStunMs = state.reduced ? 700 : 1150;
        setMouseBadge('*squeak!*', state.mouseStunMs);
        spawnFxPop(state.mouse.x, Math.max(10, state.mouse.y - 8), `caught ${state.catches}/3!`);
        setStatus(`got it! (${state.catches}/${CATCH_GOAL}) it dropped a crumb and runs faster!`, true);
        renderMouse();
      }
    }
    return false;
  }

  function updateCatNormal(dt, now) {
    const { w, h } = getArenaSize();
    const speedPx = 340;
    let vx = 0;
    let vy = 0;

    if (keysHeld.left) vx -= 1;
    if (keysHeld.right) vx += 1;
    if (keysHeld.up) vy -= 1;
    if (keysHeld.down) vy += 1;

    if (vx !== 0 || vy !== 0) {
      const len = Math.hypot(vx, vy);
      vx /= len;
      vy /= len;
      state.cat.x += ((vx * speedPx * dt) / w) * 100;
      state.cat.y += ((vy * speedPx * dt) / h) * 100;
      if (Math.abs(vx) > 0.05) state.cat.facing = vx < 0 ? -1 : 1;
      state.cat.pose = 'run';
      lastUserInputAt = now;
    } else if (pointerTarget) {
      const dxPx = ((pointerTarget.x - state.cat.x) / 100) * w;
      const dyPx = ((pointerTarget.y - state.cat.y) / 100) * h;
      const dist = Math.hypot(dxPx, dyPx);
      if (dist <= 10) {
        state.cat.x = pointerTarget.x;
        state.cat.y = pointerTarget.y;
        pointerTarget = null;
        state.cat.pose = 'sit';
      } else {
        const step = Math.min(dist, speedPx * dt);
        const mx = (dxPx / dist) * step;
        const my = (dyPx / dist) * step;
        state.cat.x += (mx / w) * 100;
        state.cat.y += (my / h) * 100;
        if (Math.abs(dxPx) > 2) state.cat.facing = dxPx < 0 ? -1 : 1;
        state.cat.pose = 'run';
      }
    } else {
      state.cat.pose = 'sit';
    }

    if (state.cat.pose === 'run' && now - lastUserInputAt < 900 && now >= stepAudioAt) {
      sound.play('step');
      stepAudioAt = now + 185;
    }

    renderCat();
  }

  function updateMouseAI(dt, now) {
    if (state.mouse.badgeTimerMs > 0) {
      state.mouse.badgeTimerMs -= dt * 1000;
      if (state.mouse.badgeTimerMs <= 0) setMouseBadge('');
    }

    if (state.catches >= CATCH_GOAL) {
      renderMouse();
      return;
    }

    if (state.mouseStunMs > 0) {
      state.mouseStunMs -= dt * 1000;
      if (state.mouseStunMs <= 0) {
        state.mouseStunMs = 0;
        setMouseBadge('escape!', 550);
        moveMouseAwayFromCat();
      } else {
        renderMouse();
      }
      return;
    }

    const { w, h } = getArenaSize();
    state.biteTimerMs += dt * 1000;
    const biteInterval = getBiteIntervalMs(state.catches, state.reduced);

    // Choose an unbroken element to scurry toward
    let goalTarget = targets.find((t) => t.id === state.mouse.targetId && !t.broken);
    if (!goalTarget) goalTarget = pickNextMouseTarget();

    let destX = goalTarget ? getTargetCenterPct(goalTarget).x : 50 + Math.cos(now * 0.0014) * 30;
    let destY = goalTarget ? getTargetCenterPct(goalTarget).y : 50 + Math.sin(now * 0.0019) * 28;

    // Playful evade if Glitch gets close (also stops passive walk-ins when Glitch is idle)
    const dxCatPx = ((state.mouse.x - state.cat.x) / 100) * w;
    const dyCatPx = ((state.mouse.y - state.cat.y) / 100) * h;
    const distCatPx = Math.hypot(dxCatPx, dyCatPx);
    if (distCatPx < 105 && distCatPx > 1) {
      const awayX = clampPos(state.mouse.x + (dxCatPx / distCatPx) * 24, 9, 91);
      const awayY = clampPos(state.mouse.y + (dyCatPx / distCatPx) * 22, 12, 88);
      destX = awayX;
      destY = awayY;
    }

    const dxPx = ((destX - state.mouse.x) / 100) * w;
    const dyPx = ((destY - state.mouse.y) / 100) * h;
    const dist = Math.hypot(dxPx, dyPx);
    if (dist > 4) {
      const speedPx = getMouseSpeedPx(state.catches, state.reduced);
      const step = Math.min(dist, speedPx * dt);
      state.mouse.x += (((dxPx / dist) * step) / w) * 100;
      state.mouse.y += (((dyPx / dist) * step) / h) * 100;
      if (Math.abs(dxPx) > 2) state.mouse.facing = dxPx < 0 ? -1 : 1;
    }

    renderMouse();

    if (state.biteTimerMs >= biteInterval) {
      state.biteTimerMs = 0;
      const victim = pickClosestUnbrokenTarget();
      if (victim) {
        const c = getTargetCenterPct(victim);
        state.mouse.facing = c.x >= state.mouse.x ? 1 : -1;
        state.mouse.x = clampPos(c.x + (state.mouse.x < c.x ? -4 : 4), 8, 92);
        state.mouse.y = clampPos(c.y, 11, 89);
        renderMouse();
        breakTarget(victim);
        pickNextMouseTarget();
      }
    }
  }

  function tick(now) {
    if (state.phase !== 'playing') {
      rafId = 0;
      return;
    }
    if (!lastFrame) lastFrame = now;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
    lastFrame = now;

    state.reduced = reducedMotion();

    if (!state.reduced) {
      updateCatNormal(dt, now);
    }
    updateMouseAI(dt, now);

    if (checkCollisions(now, false)) return;

    const brokenNow = countBroken();
    state.health = stepHealth(state.health, brokenNow, dt, state.reduced);
    renderHealth();

    if (state.health <= 0) {
      crashGame();
      return;
    }

    rafId = requestAnimationFrame(tick);
  }

  /* ---------- Pointer, Touch & Keyboard Wiring ---------- */

  function clientToArenaPct(clientX, clientY) {
    const rect = stageArena.getBoundingClientRect();
    if (!rect.width || !rect.height) return { x: 50, y: 50 };
    const bounds = getCatBounds();
    return {
      x: clampPos(((clientX - rect.left) / rect.width) * 100, bounds.minX, bounds.maxX),
      y: clampPos(((clientY - rect.top) / rect.height) * 100, bounds.minY, bounds.maxY),
    };
  }

  function placeCatReduced(pt, playStep = true) {
    if (Math.abs(pt.x - state.cat.x) > 0.5) {
      state.cat.facing = pt.x >= state.cat.x ? 1 : -1;
    }
    state.cat.x = pt.x;
    state.cat.y = pt.y;
    state.cat.pose = 'sit';
    lastUserInputAt = performance.now();
    renderCat();
    if (playStep) sound.play('step');
    checkCollisions(performance.now(), true);
  }

  stageArena.addEventListener('pointerdown', (event) => {
    if (state.phase !== 'playing') return;
    if (event.target instanceof Element && event.target.closest('button, a')) return;
    touchDragging = event.pointerType !== 'mouse';
    clearKeys();
    const pt = clientToArenaPct(event.clientX, event.clientY);
    lastUserInputAt = performance.now();
    stageArena.focus({ preventScroll: true });

    if (reducedMotion()) {
      placeCatReduced(pt, true);
      return;
    }
    pointerTarget = pt;
    showTapPin(pt.x, pt.y);
  });

  stageArena.addEventListener('pointermove', (event) => {
    if (state.phase !== 'playing') return;
    if (event.pointerType !== 'mouse' && !touchDragging) return;
    clearKeys();
    const pt = clientToArenaPct(event.clientX, event.clientY);
    lastUserInputAt = performance.now();

    if (reducedMotion()) {
      clearTimeout(reducedSettleTimer);
      reducedSettleTimer = setTimeout(() => {
        if (state.phase === 'playing') placeCatReduced(pt, false);
      }, 130);
      return;
    }
    pointerTarget = pt;
  });

  stageArena.addEventListener('pointerleave', () => {
    clearTimeout(reducedSettleTimer);
  });

  window.addEventListener('pointerup', () => {
    touchDragging = false;
  });

  window.addEventListener('pointercancel', () => {
    touchDragging = false;
  });

  startBtn.addEventListener('click', () => {
    sound.play('boot');
    startPlaying();
  });

  pauseBtn.addEventListener('click', () => {
    if (state.phase === 'playing') pauseGame();
    else if (state.phase === 'paused') resumeGame();
  });

  resumeBtn.addEventListener('click', resumeGame);

  pauseRebootBtn.addEventListener('click', () => {
    sound.play('boot');
    resetAll({ autoPlay: true });
  });

  rebootBtn.addEventListener('click', () => {
    sound.play('boot');
    resetAll({ autoPlay: true });
  });

  againBtn.addEventListener('click', () => {
    sound.play('boot');
    resetAll({ autoPlay: true });
  });

  window.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || isTyping(event) || hasModifier(event)) return;
    const key = event.key.toLowerCase();

    if (event.key === 'Escape') {
      if (state.phase === 'playing') {
        event.preventDefault();
        pauseGame();
      } else if (state.phase === 'paused') {
        event.preventDefault();
        resumeGame();
      }
      return;
    }

    if (event.key === 'Enter') {
      if (event.target instanceof Element && event.target.closest('button, a, summary')) return;
      if (state.phase === 'start') {
        event.preventDefault();
        sound.play('boot');
        startPlaying();
      } else if (state.phase === 'paused') {
        event.preventDefault();
        resumeGame();
      } else if (state.phase === 'crashed' || state.phase === 'won') {
        event.preventDefault();
        sound.play('boot');
        resetAll({ autoPlay: true });
      }
      return;
    }

    if (state.phase !== 'playing') return;

    if (event.key === ' ' && !(event.target instanceof Element && event.target.closest('button, a, summary'))) {
      event.preventDefault();
      return;
    }

    let dirX = 0;
    let dirY = 0;
    if (event.key === 'ArrowLeft' || key === 'a') {
      keysHeld.left = true;
      dirX = -1;
    } else if (event.key === 'ArrowRight' || key === 'd') {
      keysHeld.right = true;
      dirX = 1;
    } else if (event.key === 'ArrowUp' || key === 'w') {
      keysHeld.up = true;
      dirY = -1;
    } else if (event.key === 'ArrowDown' || key === 's') {
      keysHeld.down = true;
      dirY = 1;
    } else {
      return;
    }

    event.preventDefault();
    pointerTarget = null;
    lastUserInputAt = performance.now();

    if (reducedMotion()) {
      const bounds = getCatBounds();
      const next = {
        x: clampPos(state.cat.x + dirX * 7, bounds.minX, bounds.maxX),
        y: clampPos(state.cat.y + dirY * 9, bounds.minY, bounds.maxY),
      };
      if (dirX !== 0) state.cat.facing = dirX;
      placeCatReduced(next, true);
    }
  });

  window.addEventListener('keyup', (event) => {
    const key = event.key.toLowerCase();
    if (event.key === 'ArrowLeft' || key === 'a') keysHeld.left = false;
    if (event.key === 'ArrowRight' || key === 'd') keysHeld.right = false;
    if (event.key === 'ArrowUp' || key === 'w') keysHeld.up = false;
    if (event.key === 'ArrowDown' || key === 's') keysHeld.down = false;
  });

  window.addEventListener('blur', clearKeys);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state.phase === 'playing') {
      pauseGame(true);
    }
  });
  window.addEventListener('resize', () => {
    renderCat();
    renderMouse();
  });

  // Initial render (never play sound on load)
  renderHealth();
  renderCatchPill();
  renderCat();
  renderMouse();
}

if (typeof document !== 'undefined') {
  initMousePage();
}
