// Shared cozy surprises, retro cursors support, pointer trails, and floating pixel starfield.

import { el, reducedMotion, isTyping, hasModifier } from './dom.js';
import { sound } from './sound.js';

export const TAB_HIDDEN_TITLE = 'come back... file not found';
export const TAB_RETURN_TITLE = 'found you!';
export const SCREENSAVER_IDLE_MS = 60000;
export const KONAMI_SEQUENCE = [
  'ArrowUp',
  'ArrowUp',
  'ArrowDown',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ArrowLeft',
  'ArrowRight',
  'b',
  'a',
];

const LATE_STORAGE_KEY = 'glitch.lateToast';

export function isLateNight(date = new Date()) {
  const hour = date.getHours();
  return hour >= 23 || hour < 5;
}

export function shouldTriggerRareError(rand = Math.random) {
  return rand() < 1 / 12;
}

function makePixelStarSvg(fill = '#6fe8ff') {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 8 8');
  svg.setAttribute('shape-rendering', 'crispEdges');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('fill', fill);
  path.setAttribute('d', 'M3 0h2v3h3v2H5v3H3V5H0V3h3z');
  svg.append(path);
  return svg;
}

function hasFinePointer() {
  return typeof matchMedia === 'function' && matchMedia('(pointer: fine)').matches;
}

function initSurprises() {
  if (typeof document === 'undefined' || !document.body) return;
  if (document.documentElement.dataset.surprisesReady === '1') return;
  document.documentElement.dataset.surprisesReady = '1';

  const reduceQuery = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  const fineQuery = typeof matchMedia === 'function' ? matchMedia('(pointer: fine)') : null;

  /* ---------- Shared Toast (one aria-live region, bottom-left) ---------- */
  const toastRegion = el('div', {
    class: 'surprise-toast-region',
    id: 'surprise-toast',
    role: 'status',
    'aria-live': 'polite',
    'aria-atomic': 'true',
  });
  document.body.append(toastRegion);

  let toastTimer = 0;
  let toastSwapTimer = 0;
  let toastExpiresAt = 0;
  let toastRemaining = 0;
  let toastVisible = false;

  function clearToastTimers() {
    clearTimeout(toastTimer);
    clearTimeout(toastSwapTimer);
    toastTimer = 0;
    toastSwapTimer = 0;
  }

  function hideToast() {
    clearToastTimers();
    toastVisible = false;
    toastRemaining = 0;
    toastRegion.replaceChildren();
  }

  function scheduleToastHide(ms) {
    clearTimeout(toastTimer);
    toastRemaining = ms;
    toastExpiresAt = performance.now() + ms;
    if (document.hidden) return;
    toastTimer = setTimeout(hideToast, ms);
  }

  function showToast(message, icon = 'sparkles') {
    clearToastTimers();
    toastRegion.replaceChildren();
    toastVisible = true;
    toastRemaining = 3600;
    toastExpiresAt = performance.now() + 3600;
    const render = () => {
      toastSwapTimer = 0;
      const node = el('div', { class: 'surprise-toast' }, [
        el('img', {
          class: 'surprise-toast-pic',
          src: `/assets/img/stickers/${icon}.webp`,
          alt: '',
          'aria-hidden': 'true',
          decoding: 'async',
        }),
        el('span', { text: message }),
      ]);
      toastRegion.replaceChildren(node);
      scheduleToastHide(3600);
    };
    toastSwapTimer = setTimeout(render, 25);
  }

  /* ---------- 1. Tab Title ---------- */
  let realTitle = document.title;
  let wasHidden = false;
  let titleReturnTimer = 0;

  /* ---------- 2. Meow Burst ---------- */
  let meowBuffer = '';
  let meowLayer = null;
  let meowTimer = 0;

  function clearMeowBurst() {
    clearTimeout(meowTimer);
    meowTimer = 0;
    meowLayer?.remove();
    meowLayer = null;
  }

  function spawnMeowHearts() {
    clearMeowBurst();
    const still = reducedMotion();
    const layer = el('div', { class: 'surprise-hearts-layer', 'aria-hidden': 'true' });
    const count = still ? 5 : 15;

    for (let i = 0; i < count; i += 1) {
      const heart = el('img', {
        class: 'surprise-heart-burst',
        src: '/assets/img/stickers/heart-full.webp',
        alt: '',
        'aria-hidden': 'true',
        decoding: 'async',
      });
      if (still) {
        heart.style.left = `${18 + i * 16}%`;
      } else {
        heart.style.left = `${6 + ((i * 79) % 88)}%`;
        heart.style.animationDelay = `${(i % 5) * 75}ms`;
        heart.style.setProperty('--drift', `${(i % 2 === 0 ? 1 : -1) * (10 + (i % 4) * 9)}px`);
      }
      layer.append(heart);
    }

    document.body.append(layer);
    meowLayer = layer;
    meowTimer = setTimeout(clearMeowBurst, still ? 1400 : 1950);
  }

  function triggerMeow() {
    // On index.html, drawer.js already clicks #pet (which plays 'purr').
    if (document.getElementById('drawer-app')?.hidden !== false) {
      sound.play('purr');
    }
    showToast('meow.exe executed', 'heart-full');
    spawnMeowHearts();
  }

  /* ---------- 3. Screensaver (60s idle, never steals focus, off under reduced motion) ---------- */
  let saverTimer = 0;
  let saverEl = null;
  let saverRaf = 0;
  let saverItems = [];
  let saverBanner = null;
  let saverLastNow = 0;
  let saverLastDraw = 0;
  let saverOpenPointer = null;
  let lastPointer = { x: -1, y: -1 };

  function buildSaverNodes() {
    const specs = [
      { kind: 'img', src: 'floppy-pink' },
      { kind: 'img', src: 'floppy-purple' },
      { kind: 'img', src: 'heart-full' },
      { kind: 'img', src: 'sparkles' },
      { kind: 'star', color: '#6fe8ff' },
      { kind: 'img', src: 'floppy-pink' },
      { kind: 'img', src: 'heart-full' },
      { kind: 'star', color: '#ff7e9e' },
      { kind: 'img', src: 'floppy-purple' },
      { kind: 'img', src: 'sparkles' },
      { kind: 'star', color: '#bd8fb9' },
      { kind: 'img', src: 'heart-full' },
    ];
    const vw = window.innerWidth || 800;
    const vh = window.innerHeight || 600;
    const size = vw <= 640 ? 34 : 44;

    saverItems = specs.map((spec, idx) => {
      const node = el('div', { class: 'saver-floater' }, [
        spec.kind === 'img'
          ? el('img', {
              src: `/assets/img/stickers/${spec.src}.webp`,
              alt: '',
              decoding: 'async',
            })
          : makePixelStarSvg(spec.color),
      ]);
      const angle = 0.55 + idx * 0.48;
      const speed = 44 + (idx % 4) * 14;
      return {
        node,
        w: size,
        h: size,
        x: Math.max(8, ((idx * 137) % Math.max(60, vw - size - 16))),
        y: Math.max(8, ((idx * 97) % Math.max(60, vh - size - 16))),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
      };
    });

    const bannerNode = el('div', { class: 'saver-banner', text: 'GLITCH OS is resting' });
    const container = el('div', { class: 'surprise-screensaver', 'aria-hidden': 'true' }, [
      ...saverItems.map((item) => item.node),
      bannerNode,
    ]);
    document.body.append(container);

    const rect = bannerNode.getBoundingClientRect();
    saverBanner = {
      node: bannerNode,
      w: rect.width || 240,
      h: rect.height || 38,
      x: Math.max(12, Math.round((vw - (rect.width || 240)) / 2)),
      y: Math.max(12, Math.round((vh - (rect.height || 38)) / 2)),
      vx: 38,
      vy: 28,
    };

    for (const item of saverItems) {
      item.node.style.transform = `translate3d(${Math.round(item.x)}px, ${Math.round(item.y)}px, 0)`;
    }
    saverBanner.node.style.transform = `translate3d(${Math.round(saverBanner.x)}px, ${Math.round(saverBanner.y)}px, 0)`;
    return container;
  }

  function stepScreensaver(now) {
    if (!saverEl || document.hidden || reducedMotion()) {
      saverRaf = 0;
      return;
    }
    if (!saverLastDraw || now - saverLastDraw >= 32) {
      const dt = saverLastNow ? Math.min(0.08, (now - saverLastNow) / 1000) : 0.033;
      saverLastNow = now;
      saverLastDraw = now;

      const vw = window.innerWidth || 800;
      const vh = window.innerHeight || 600;
      const moveBox = (box) => {
        box.x += box.vx * dt;
        box.y += box.vy * dt;
        const maxX = Math.max(4, vw - box.w - 4);
        const maxY = Math.max(4, vh - box.h - 4);
        if (box.x <= 4) {
          box.x = 4;
          box.vx = Math.abs(box.vx);
        } else if (box.x >= maxX) {
          box.x = maxX;
          box.vx = -Math.abs(box.vx);
        }
        if (box.y <= 4) {
          box.y = 4;
          box.vy = Math.abs(box.vy);
        } else if (box.y >= maxY) {
          box.y = maxY;
          box.vy = -Math.abs(box.vy);
        }
        box.node.style.transform = `translate3d(${Math.round(box.x)}px, ${Math.round(box.y)}px, 0)`;
      };

      for (const item of saverItems) moveBox(item);
      if (saverBanner) moveBox(saverBanner);
    }
    saverRaf = requestAnimationFrame(stepScreensaver);
  }

  function stopScreensaver() {
    cancelAnimationFrame(saverRaf);
    saverRaf = 0;
    saverLastNow = 0;
    saverLastDraw = 0;
    saverOpenPointer = null;
    saverItems = [];
    saverBanner = null;
    saverEl?.remove();
    saverEl = null;
  }

  function startScreensaver() {
    if (saverEl || document.hidden || reducedMotion()) return;
    saverOpenPointer = lastPointer.x >= 0 ? { ...lastPointer } : null;
    saverEl = buildSaverNodes();
    saverLastNow = performance.now();
    saverLastDraw = 0;
    saverRaf = requestAnimationFrame(stepScreensaver);
  }

  function armScreensaver() {
    clearTimeout(saverTimer);
    saverTimer = 0;
    if (document.hidden || reducedMotion() || saverEl) return;
    saverTimer = setTimeout(startScreensaver, SCREENSAVER_IDLE_MS);
  }

  function onUserActivity(event) {
    if (event?.type === 'pointermove' && typeof event.clientX === 'number') {
      lastPointer = { x: event.clientX, y: event.clientY };
      if (saverEl) {
        if (!saverOpenPointer) {
          saverOpenPointer = { x: event.clientX, y: event.clientY };
          return;
        }
        if (Math.hypot(event.clientX - saverOpenPointer.x, event.clientY - saverOpenPointer.y) <= 2) {
          return;
        }
      }
    }
    if (saverEl) stopScreensaver();
    armScreensaver();
  }

  /* ---------- 4. Late Night Toast (once per visit, 23:00-05:00) ---------- */
  let lateTimer = 0;
  let lateQueued = isLateNight();
  try {
    if (typeof sessionStorage !== 'undefined' && sessionStorage.getItem(LATE_STORAGE_KEY) === '1') {
      lateQueued = false;
    }
  } catch {
    // Storage may be unavailable.
  }

  function tryShowLateToast() {
    if (!lateQueued || document.hidden) return;
    clearTimeout(lateTimer);
    lateTimer = setTimeout(() => {
      lateTimer = 0;
      if (!lateQueued || document.hidden) return;
      lateQueued = false;
      try {
        if (typeof sessionStorage !== 'undefined') sessionStorage.setItem(LATE_STORAGE_KEY, '1');
      } catch {
        // Storage may be unavailable.
      }
      showToast("it's late. glitch says go to bed.", 'lantern');
    }, 900);
  }

  /* ---------- 5. Rare Retro Error Dialog (1 in 12 loads) ---------- */
  // Only on calm pages: never on the 404 page or the story, where it would get in the way.
  const calmPage = ['/', '/index.html', '/pet/', '/mouse/'].includes(location.pathname);
  // At most once per visit, so it stays a joke and never a pop-up trap.
  const seenRare = () => { try { return sessionStorage.getItem('glitch.cuteErr') === '1'; } catch { return false; } };
  let rareQueued = calmPage && !seenRare() && shouldTriggerRareError();
  let rareTimer = 0;
  let dialogBackdrop = null;
  let dialogPrevFocus = null;

  function closeRareDialog() {
    if (!dialogBackdrop) return;
    sound.play('click');
    const prev = dialogPrevFocus;
    dialogBackdrop.remove();
    dialogBackdrop = null;
    dialogPrevFocus = null;
    if (prev instanceof HTMLElement && prev.isConnected && typeof prev.focus === 'function') {
      prev.focus({ preventScroll: true });
    }
  }

  function openRareDialog() {
    if (dialogBackdrop || document.hidden) return;
    if (saverEl) stopScreensaver();
    dialogPrevFocus = document.activeElement;

    const okBtn1 = el('button', {
      class: 'cute-ok-btn',
      type: 'button',
      'data-own-sound': true,
      text: 'ok',
    });
    const okBtn2 = el('button', {
      class: 'cute-ok-btn',
      type: 'button',
      'data-own-sound': true,
      text: 'ok',
    });

    const onOkClick = (event) => {
      event.stopPropagation();
      closeRareDialog();
    };
    okBtn1.addEventListener('click', onOkClick);
    okBtn2.addEventListener('click', onOkClick);

    const dialog = el(
      'div',
      {
        class: 'surprise-dialog',
        role: 'dialog',
        'aria-modal': 'true',
        'aria-labelledby': 'cute-err-title',
        'aria-describedby': 'cute-err-desc',
      },
      [
        el('div', { class: 'os-win-bar' }, [
          el('span', { class: 'os-win-title', id: 'cute-err-title', text: 'GLITCH OS · ALERT' }),
          el('span', { class: 'os-win-ctrl', 'aria-hidden': 'true' }, [el('span', { text: '!' })]),
        ]),
        el('div', { class: 'surprise-dialog-body' }, [
          el('div', { class: 'surprise-dialog-row' }, [
            el('img', {
              class: 'surprise-dialog-pic',
              src: '/assets/img/stickers/heart-full.webp',
              alt: '',
              'aria-hidden': 'true',
              decoding: 'async',
            }),
            el('p', {
              class: 'surprise-dialog-msg',
              id: 'cute-err-desc',
              text: 'ERROR 0xCUTE: too much cuteness detected',
            }),
          ]),
          el('div', { class: 'surprise-dialog-actions' }, [okBtn1, okBtn2]),
        ]),
      ],
    );

    const backdrop = el('div', { class: 'surprise-dialog-backdrop' }, [dialog]);
    backdrop.addEventListener('click', (event) => {
      if (event.target === backdrop) {
        event.stopPropagation();
        closeRareDialog();
      }
    });
    backdrop.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        closeRareDialog();
        return;
      }
      if (event.key === 'Tab') {
        event.preventDefault();
        const next = document.activeElement === okBtn1 ? okBtn2 : okBtn1;
        next.focus();
      }
    });

    document.body.append(backdrop);
    dialogBackdrop = backdrop;
    okBtn1.focus({ preventScroll: true });
  }

  function tryScheduleRareDialog() {
    if (!rareQueued || document.hidden) return;
    clearTimeout(rareTimer);
    rareTimer = setTimeout(() => {
      rareTimer = 0;
      if (!rareQueued || document.hidden) return;
      rareQueued = false;
      try { sessionStorage.setItem('glitch.cuteErr', '1'); } catch { /* private mode */ }
      openRareDialog();
    }, 650);
  }

  /* ---------- 6. Konami Code ---------- */
  let konamiIdx = 0;
  let rainbowEl = null;
  let rainbowTimer = 0;

  function clearRainbow() {
    clearTimeout(rainbowTimer);
    rainbowTimer = 0;
    rainbowEl?.remove();
    rainbowEl = null;
  }

  function triggerKonami() {
    sound.play('win');
    showToast('cheat accepted: infinite pets', 'star-jar');
    clearRainbow();
    rainbowEl = el('div', { class: 'surprise-rainbow', 'aria-hidden': 'true' });
    document.body.append(rainbowEl);
    rainbowTimer = setTimeout(clearRainbow, 1800);
  }

  /* ---------- 8. Pointer trail: the cursor sheds pixel bits ---------- */
  // Sparks and torn scanlines drop off the arrow and fall away in steps; now and then a heart
  // floats up. A small pool of nodes is reused, and nothing runs while the mouse is still.
  const TRAIL_KINDS = ['is-spark', 'is-glitch', 'is-spark is-cyan', 'is-spark is-soft', 'is-glitch', 'is-spark', 'is-spark is-cyan', 'is-heart'];
  const TRAIL_POOL = 18;
  const TRAIL_GAP = 18;
  let trailLayer = null;
  let trailNodes = [];
  let trailAnims = [];
  let trailNext = 0;
  let trailKind = 0;
  let trailLast = null;
  let trailAcc = 0;

  function ensureTrailLayer() {
    if (trailLayer) return;
    trailNodes = Array.from({ length: TRAIL_POOL }, () => el('i', { class: 'surprise-bit' }));
    trailLayer = el('div', { class: 'surprise-trail-layer', 'aria-hidden': 'true' }, trailNodes);
    document.body.append(trailLayer);
  }

  function stopTrails() {
    for (const anim of trailAnims) anim?.cancel();
    trailAnims = [];
    trailLast = null;
    trailAcc = 0;
  }

  function dropBit(x, y, speed) {
    const i = trailNext;
    trailNext = (trailNext + 1) % TRAIL_POOL;
    const kind = TRAIL_KINDS[trailKind];
    trailKind = (trailKind + 1) % TRAIL_KINDS.length;
    const node = trailNodes[i];
    trailAnims[i]?.cancel();
    node.className = `surprise-bit ${kind}`;
    const rnd = (lo, hi) => lo + Math.random() * (hi - lo);
    const sx = Math.round(x + rnd(2, 10));
    const sy = Math.round(y + rnd(8, 16));
    let dx = Math.round(rnd(-7, 7));
    let dy = Math.round(rnd(12, 24) + Math.min(10, speed * 0.15));
    if (kind === 'is-glitch') { dx = Math.round(rnd(8, 16)) * (Math.random() < 0.5 ? -1 : 1); dy = Math.round(rnd(2, 6)); }
    if (kind === 'is-heart') { dx = Math.round(rnd(-4, 4)); dy = -Math.round(rnd(18, 28)); }
    const at = (f) => `translate(${Math.round(sx + dx * f)}px, ${Math.round(sy + dy * f)}px)`;
    if (!node.animate) return;
    trailAnims[i] = node.animate([
      { opacity: 1, transform: `${at(0)} scale(1)` },
      { opacity: 0.9, transform: `${at(0.35)} scale(1)`, offset: 0.4 },
      { opacity: 0, transform: `${at(1)} scale(0.5)` },
    ], { duration: kind === 'is-heart' ? 900 : rnd(480, 700), easing: 'steps(6, end)', fill: 'forwards' });
  }

  function handleTrailMove(event) {
    if (event.pointerType === 'touch' || reducedMotion() || !hasFinePointer() || document.hidden) return;
    ensureTrailLayer();
    const x = event.clientX;
    const y = event.clientY;
    const seg = trailLast ? Math.hypot(x - trailLast.x, y - trailLast.y) : 0;
    // First move, or the pointer came back from somewhere else: start fresh here.
    if (!trailLast || seg > 400) {
      trailLast = { x, y };
      trailAcc = 0;
      return;
    }
    trailAcc += seg;
    let made = 0;
    while (trailAcc >= TRAIL_GAP && made < 3) {
      trailAcc -= TRAIL_GAP;
      const t = Math.min(1, Math.max(0, 1 - trailAcc / seg));
      dropBit(trailLast.x + (x - trailLast.x) * t, trailLast.y + (y - trailLast.y) * t, seg);
      made += 1;
    }
    if (made === 3) trailAcc = 0;
    trailLast = { x, y };
  }

  /* ---------- 10. Floating Background Pixel Starfield (<canvas>) ---------- */
  const canvas = el('canvas', { class: 'surprise-bg', 'aria-hidden': 'true' });
  document.body.prepend(canvas);
  const ctx = canvas.getContext('2d');

  const PALETTE = {
    pink: '#ff7e9e',
    soft: '#ffb8ca',
    lilac: '#bd8fb9',
    cyan: '#6fe8ff',
    plum: '#50263a',
  };

  let bgW = 0;
  let bgH = 0;
  let bgDpr = 1;
  let bgParticles = [];
  let bgRaf = 0;
  let bgLastDraw = 0;
  let bgPointer = { x: 0, y: 0, active: false, nx: 0, ny: 0, targetNx: 0, targetNy: 0 };

  function seedBgParticles(w, h) {
    const items = [];
    // 40 small pixel stars across 3 depth tiers
    const starColors = [PALETTE.lilac, PALETTE.soft, PALETTE.cyan, PALETTE.pink];
    for (let i = 0; i < 40; i += 1) {
      const tier = i % 3; // 0 far, 1 mid, 2 near
      const depth = tier === 0 ? 0.25 : tier === 1 ? 0.55 : 0.9;
      items.push({
        kind: tier === 2 && i % 2 === 0 ? 'cross' : 'star',
        size: tier === 0 ? 2 : tier === 1 ? 2 : 3,
        color: starColors[i % starColors.length],
        x: Math.random() * w,
        y: Math.random() * h,
        depth,
        speed: 5 + depth * 12,
        baseAlpha: 0.14 + depth * 0.18,
        twinkleRate: 0.35 + (i % 5) * 0.14,
        phase: (i * 0.19) % 1,
        rx: 0,
        ry: 0,
      });
    }
    // 4 tiny hearts, 3 tiny floppies, 4 tiny sparkles
    const extras = [
      { kind: 'heart', color: PALETTE.pink },
      { kind: 'heart', color: PALETTE.soft },
      { kind: 'heart', color: PALETTE.pink },
      { kind: 'heart', color: PALETTE.lilac },
      { kind: 'floppy', color: PALETTE.pink },
      { kind: 'floppy', color: PALETTE.lilac },
      { kind: 'floppy', color: PALETTE.cyan },
      { kind: 'sparkle', color: PALETTE.cyan },
      { kind: 'sparkle', color: PALETTE.soft },
      { kind: 'sparkle', color: PALETTE.lilac },
      { kind: 'sparkle', color: PALETTE.pink },
    ];
    extras.forEach((ex, idx) => {
      const depth = 0.4 + (idx % 3) * 0.25;
      items.push({
        kind: ex.kind,
        size: 2,
        color: ex.color,
        x: ((idx + 0.5) / extras.length) * w,
        y: Math.random() * h,
        depth,
        speed: 6 + depth * 11,
        baseAlpha: 0.16 + depth * 0.12,
        twinkleRate: 0.3 + (idx % 4) * 0.12,
        phase: (idx * 0.27) % 1,
        rx: 0,
        ry: 0,
      });
    });
    return items;
  }

  function resizeBg() {
    if (!ctx) return;
    const w = window.innerWidth || 800;
    const h = window.innerHeight || 600;
    const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    const prevW = bgW || w;
    const prevH = bgH || h;
    bgW = w;
    bgH = h;
    bgDpr = dpr;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;

    if (!bgParticles.length) {
      bgParticles = seedBgParticles(w, h);
    } else {
      const sx = w / prevW;
      const sy = h / prevH;
      for (const p of bgParticles) {
        p.x *= sx;
        p.y *= sy;
      }
    }
    if (reducedMotion()) drawBgFrame(0, true);
  }

  function drawPixelHeart(x, y, px, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x + px, y, px * 2, px);
    ctx.fillRect(x + px * 4, y, px * 2, px);
    ctx.fillRect(x, y + px, px * 7, px * 2);
    ctx.fillRect(x + px, y + px * 3, px * 5, px);
    ctx.fillRect(x + px * 2, y + px * 4, px * 3, px);
    ctx.fillRect(x + px * 3, y + px * 5, px, px);
  }

  function drawPixelFloppy(x, y, px, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, px * 6, px * 7);
    ctx.fillRect(x + px * 6, y + px, px, px * 6);
    ctx.fillStyle = '#0e0308';
    ctx.fillRect(x + px, y + px * 4, px * 4, px * 2);
    ctx.fillStyle = '#ffe8ef';
    ctx.fillRect(x + px * 2, y, px * 3, px * 2);
  }

  function drawPixelSparkle(x, y, px, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x + px * 2, y, px, px * 5);
    ctx.fillRect(x, y + px * 2, px * 5, px);
    ctx.fillRect(x + px, y + px, px, px);
    ctx.fillRect(x + px * 3, y + px, px, px);
    ctx.fillRect(x + px, y + px * 3, px, px);
    ctx.fillRect(x + px * 3, y + px * 3, px, px);
  }

  // A slow pixel planet with a tilted ring and a moon, drawn once to a small canvas.
  let planetSprite = null;
  const PLANET_CELL = 3;
  const PLANET_R = 9;
  function makePlanetSprite() {
    const R = PLANET_R;
    const W = 2 * R + 15;
    const H = 2 * R + 7;
    const c = document.createElement('canvas');
    c.width = W * PLANET_CELL;
    c.height = H * PLANET_CELL;
    const g = c.getContext('2d');
    const cx = Math.floor(W / 2);
    const cy = Math.floor(H / 2);
    const dot = (x, y, color) => { g.fillStyle = color; g.fillRect(x * PLANET_CELL, y * PLANET_CELL, PLANET_CELL, PLANET_CELL); };
    const ring = (front) => {
      for (let a = 0; a < 360; a += 4) {
        const rad = (a * Math.PI) / 180;
        const rx = Math.cos(rad) * (R + 6);
        const ry = Math.sin(rad) * 2.6;
        if ((ry > 0) !== front) continue;
        dot(Math.round(cx + rx), Math.round(cy + ry - rx * 0.28), front ? PALETTE.pink : PALETTE.plum);
      }
    };
    ring(false);
    for (let y = -R; y <= R; y += 1) {
      for (let x = -R; x <= R; x += 1) {
        const d = Math.hypot(x, y);
        if (d > R + 0.3) continue;
        const light = 0.5 + (-x - y) / (2.6 * R);
        const band = (y + R) % 5 === 0 ? -0.12 : 0;
        const v = light + band + ((x + y) % 2 ? 0.04 : -0.04);
        const color = v > 0.86 ? '#ffb8ca' : v > 0.62 ? '#c4466e' : v > 0.36 ? '#7a2a4a' : '#3a1226';
        dot(cx + x, cy + y, color);
      }
    }
    dot(cx - 4, cy - 5, '#ffe8ef');
    ring(true);
    return c;
  }

  function drawPlanet(timeSec, staticOnly) {
    if (!planetSprite) planetSprite = makePlanetSprite();
    const w = planetSprite.width;
    const h = planetSprite.height;
    const span = bgW + w * 2;
    const t = staticOnly ? 0 : timeSec;
    const x = Math.round(((bgW * 0.72 + t * 5) % span) - w - bgPointer.nx * 8);
    const y = Math.round(bgH * 0.16 + Math.sin(t * 0.4) * 6 - bgPointer.ny * 6);
    const ang = t * 0.55;
    const mx = Math.round(x + w / 2 + Math.cos(ang) * (w * 0.62));
    const my = Math.round(y + h / 2 + Math.sin(ang) * (h * 0.32));
    const moon = () => {
      ctx.fillStyle = PALETTE.cyan;
      ctx.fillRect(mx, my, 6, 6);
      ctx.fillStyle = '#ffe8ef';
      ctx.fillRect(mx, my, 3, 3);
    };
    ctx.globalAlpha = 0.5;
    if (Math.sin(ang) < 0) moon();
    ctx.drawImage(planetSprite, x, y);
    if (Math.sin(ang) >= 0) moon();
    ctx.globalAlpha = 1;
  }

  // Now and then a pixel shooting star streaks across the top of the screen.
  let shoot = null;
  let shootNext = 0;
  function drawShootingStar(now) {
    if (!shootNext) shootNext = now + 2500 + Math.random() * 3000;
    if (!shoot && now >= shootNext) {
      const dir = Math.random() < 0.5 ? 1 : -1;
      shoot = { x0: dir > 0 ? Math.random() * bgW * 0.5 : bgW * (0.5 + Math.random() * 0.5), y0: Math.random() * bgH * 0.3, dir, start: now };
    }
    if (!shoot) return;
    const p = (now - shoot.start) / 900;
    if (p >= 1) {
      shoot = null;
      shootNext = now + 4500 + Math.random() * 5000;
      return;
    }
    const dist = p * 360;
    const fade = p < 0.75 ? 1 : (1 - p) / 0.25;
    for (let i = 0; i < 9; i += 1) {
      const back = i * 8;
      const x = Math.round((shoot.x0 + shoot.dir * (dist - back)) / 3) * 3;
      const y = Math.round((shoot.y0 + (dist - back) * 0.42) / 3) * 3;
      ctx.globalAlpha = (1 - i / 9) * fade * 0.85;
      ctx.fillStyle = i === 0 ? '#ffe8ef' : i < 3 ? PALETTE.cyan : PALETTE.pink;
      ctx.fillRect(x, y, i < 2 ? 3 : 2, i < 2 ? 3 : 2);
    }
    ctx.globalAlpha = 1;
  }

  function drawBgFrame(now, staticOnly = false) {
    if (!ctx || !bgW || !bgH) return;
    ctx.clearRect(0, 0, bgW, bgH);

    const timeSec = now / 1000;
    const dt = staticOnly || !bgLastDraw ? 0 : Math.min(0.08, (now - bgLastDraw) / 1000);
    bgLastDraw = now;

    if (!staticOnly) {
      bgPointer.nx += (bgPointer.targetNx - bgPointer.nx) * 0.12;
      bgPointer.ny += (bgPointer.targetNy - bgPointer.ny) * 0.12;
    }

    drawPlanet(timeSec, staticOnly);

    const twinkleSteps = [0.55, 0.82, 1.0, 0.72];

    for (const p of bgParticles) {
      if (staticOnly && p.kind !== 'star' && p.kind !== 'cross') continue;

      if (!staticOnly) {
        p.y -= p.speed * dt;
        if (p.y < -20) {
          p.y = bgH + 16;
          p.x = (p.x + 73) % bgW;
        }
      }

      const paraX = staticOnly ? 0 : -bgPointer.nx * p.depth * 26;
      const paraY = staticOnly ? 0 : -bgPointer.ny * p.depth * 18;
      let drawX = p.x + paraX;
      let drawY = p.y + paraY;

      let boost = 0;
      if (!staticOnly && bgPointer.active) {
        const dx = drawX - bgPointer.x;
        const dy = drawY - bgPointer.y;
        const dist = Math.hypot(dx, dy);
        const radius = 115;
        let targetRx = 0;
        let targetRy = 0;
        if (dist < radius && dist > 0.5) {
          const prox = 1 - dist / radius;
          boost = prox * 0.36;
          targetRx = (dx / dist) * prox * 14;
          targetRy = (dy / dist) * prox * 14;
        }
        p.rx += (targetRx - p.rx) * 0.16;
        p.ry += (targetRy - p.ry) * 0.16;
        drawX += p.rx;
        drawY += p.ry;
      }

      const ix = Math.round(drawX);
      const iy = Math.round(drawY);
      const stepIdx = staticOnly ? 2 : Math.floor(((timeSec * p.twinkleRate + p.phase) % 1) * 4);
      const alpha = Math.min(0.75, p.baseAlpha * twinkleSteps[stepIdx] + boost);

      ctx.globalAlpha = alpha;
      if (p.kind === 'star') {
        ctx.fillStyle = p.color;
        ctx.fillRect(ix, iy, p.size, p.size);
      } else if (p.kind === 'cross') {
        ctx.fillStyle = p.color;
        ctx.fillRect(ix, iy - 2, 2, 6);
        ctx.fillRect(ix - 2, iy, 6, 2);
      } else if (p.kind === 'heart') {
        drawPixelHeart(ix, iy, 2, p.color);
      } else if (p.kind === 'floppy') {
        drawPixelFloppy(ix, iy, 2, p.color);
      } else if (p.kind === 'sparkle') {
        drawPixelSparkle(ix, iy, 2, p.color);
      }
    }
    ctx.globalAlpha = 1;
    if (!staticOnly) drawShootingStar(now);
  }

  function stepBg(now) {
    if (document.hidden || reducedMotion()) {
      bgRaf = 0;
      return;
    }
    if (!bgLastDraw || now - bgLastDraw >= 33) {
      drawBgFrame(now, false);
    }
    bgRaf = requestAnimationFrame(stepBg);
  }

  function startBgLoop() {
    if (!ctx) return;
    if (reducedMotion()) {
      cancelAnimationFrame(bgRaf);
      bgRaf = 0;
      drawBgFrame(0, true);
      return;
    }
    if (document.hidden || bgRaf) return;
    bgLastDraw = 0;
    bgRaf = requestAnimationFrame(stepBg);
  }

  function stopBgLoop() {
    cancelAnimationFrame(bgRaf);
    bgRaf = 0;
  }

  /* ---------- Global Event Listeners ---------- */
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (!wasHidden && !titleReturnTimer) realTitle = document.title;
      clearTimeout(titleReturnTimer);
      titleReturnTimer = 0;
      wasHidden = true;
      document.title = TAB_HIDDEN_TITLE;

      clearTimeout(saverTimer);
      saverTimer = 0;
      stopScreensaver();
      stopTrails();
      stopBgLoop();
      clearTimeout(lateTimer);
      lateTimer = 0;
      clearTimeout(rareTimer);
      rareTimer = 0;
      clearMeowBurst();
      clearRainbow();

      if (toastVisible) {
        toastRemaining = Math.max(0, toastExpiresAt - performance.now());
        clearToastTimers();
      }
      return;
    }

    if (wasHidden) {
      wasHidden = false;
      document.title = TAB_RETURN_TITLE;
      clearTimeout(titleReturnTimer);
      titleReturnTimer = setTimeout(() => {
        titleReturnTimer = 0;
        if (!document.hidden) document.title = realTitle;
      }, 2000);
    }

    if (toastVisible) {
      if (toastRemaining <= 50) hideToast();
      else scheduleToastHide(toastRemaining);
    }
    armScreensaver();
    startBgLoop();
    tryShowLateToast();
    tryScheduleRareDialog();
  });

  // Capture-phase keydown so Konami 'b'/'a' work cleanly on pages with single-letter shortcuts
  window.addEventListener(
    'keydown',
    (event) => {
      onUserActivity(event);
      if (dialogBackdrop) {
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          closeRareDialog();
          return;
        }
        if (event.key === 'Tab' && !dialogBackdrop.contains(document.activeElement)) {
          event.preventDefault();
          dialogBackdrop.querySelector('.cute-ok-btn')?.focus();
          return;
        }
      }
      if (isTyping(event) || hasModifier(event)) return;

      const rawKey = event.key;
      const norm = rawKey.startsWith('Arrow') ? rawKey : rawKey.toLowerCase();
      const expected = KONAMI_SEQUENCE[konamiIdx];

      if (norm === expected) {
        if (konamiIdx === 8 || konamiIdx === 9) {
          event.preventDefault();
        }
        konamiIdx += 1;
        if (konamiIdx >= KONAMI_SEQUENCE.length) {
          konamiIdx = 0;
          triggerKonami();
          return;
        }
      } else if (konamiIdx === 2 && norm === 'ArrowUp') {
        konamiIdx = 2;
      } else {
        konamiIdx = norm === KONAMI_SEQUENCE[0] ? 1 : 0;
      }
    },
    { capture: true },
  );

  window.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || isTyping(event) || hasModifier(event)) return;
    if (event.key.length !== 1 || !/^[a-z]$/i.test(event.key)) return;
    meowBuffer = (meowBuffer + event.key.toLowerCase()).slice(-4);
    if (meowBuffer === 'meow') {
      meowBuffer = '';
      triggerMeow();
    } else if (meowBuffer === 'fish') {
      meowBuffer = '';
      fishMod?.dropFish(true);
    }
  });

  window.addEventListener(
    'pointermove',
    (event) => {
      onUserActivity(event);
      handleTrailMove(event);
      if (event.pointerType !== 'touch' && bgW && bgH) {
        bgPointer.x = event.clientX;
        bgPointer.y = event.clientY;
        bgPointer.targetNx = event.clientX / bgW - 0.5;
        bgPointer.targetNy = event.clientY / bgH - 0.5;
        bgPointer.active = true;
      }
    },
    { passive: true },
  );

  for (const type of ['pointerdown', 'click', 'scroll', 'wheel', 'touchstart']) {
    window.addEventListener(type, onUserActivity, { passive: true, capture: true });
  }

  window.addEventListener('blur', () => {
    stopTrails();
    bgPointer.active = false;
    bgPointer.targetNx = 0;
    bgPointer.targetNy = 0;
  });

  document.addEventListener('mouseleave', () => {
    stopTrails();
    bgPointer.active = false;
    bgPointer.targetNx = 0;
    bgPointer.targetNy = 0;
  });

  window.addEventListener('resize', resizeBg, { passive: true });

  reduceQuery?.addEventListener('change', () => {
    if (reducedMotion()) {
      clearTimeout(saverTimer);
      saverTimer = 0;
      stopScreensaver();
      stopTrails();
    } else {
      armScreensaver();
    }
    startBgLoop();
  });

  fineQuery?.addEventListener('change', () => {
    if (!hasFinePointer()) stopTrails();
  });

  // An odd fish falls into the room now and then (Home and 404 only).
  let fishMod = null;
  if (document.querySelector('.room-center') && !reducedMotion()) import('./fish.js').then((m) => { fishMod = m; m.startFish(); }).catch(() => {});

  // Boot (never play sounds on load)
  resizeBg();
  startBgLoop();
  armScreensaver();
  tryShowLateToast();
  tryScheduleRareDialog();
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSurprises, { once: true });
  } else {
    initSurprises();
  }
}
