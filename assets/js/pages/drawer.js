// Glitch's 3D explorable desk drawer: souvenirs brought back from /story/.

import { $, $$, el, reducedMotion, isTyping, hasModifier } from '../lib/dom.js';
import { sound } from '../lib/sound.js';

export const SOUVENIR_ORDER = ['lantern', 'mug', 'pieces', 'floppy', 'yarn', 'mouse', 'key'];

export const DRAWER_ITEMS = {
  lantern: {
    id: 'lantern',
    name: 'cable lantern',
    chapter: 2,
    chapterName: 'inside the wires',
    line: 'kept the dark cables friendly.',
    sound: 'boot',
  },
  mug: {
    id: 'mug',
    name: '3am mug',
    chapter: 1,
    chapterName: 'the desk, 3am',
    line: 'cold coffee, 3am.',
    sound: 'click',
  },
  pieces: {
    id: 'pieces',
    name: '3 address pieces',
    chapter: 3,
    chapterName: 'the folder forest',
    line: 'three scraps rescued from lost folders.',
    sound: 'piece',
  },
  floppy: {
    id: 'floppy',
    name: 'bridge floppy',
    chapter: 4,
    chapterName: 'the 404 gap',
    line: 'a plank from the floppy bridge.',
    sound: 'boot',
  },
  yarn: {
    id: 'yarn',
    name: 'tangled yarn',
    chapter: 5,
    chapterName: 'play with me!',
    line: 'dropped out of the catch box.',
    sound: 'purr',
  },
  mouse: {
    id: 'mouse',
    name: 'toy mouse',
    chapter: 5,
    chapterName: 'play with me!',
    line: 'still wound up from the chase.',
    sound: 'catch',
  },
  key: {
    id: 'key',
    name: 'tiny brass key',
    chapter: 6,
    chapterName: 'the way home',
    line: 'saved for a locked box at the very back.',
    sound: 'heart',
  },
};

export function createDrawerState() {
  return {
    open: false,
    lit: false,
    selectedId: null,
    used: new Set(),
    yaw: 0,
    lean: 0,
    yarnRolled: false,
    mouseEscaped: false,
    secretUnlocked: false,
  };
}

export function clampCamera(yaw, lean) {
  return {
    yaw: Math.max(-25, Math.min(25, Math.round(yaw))),
    lean: Math.max(-36, Math.min(66, Math.round(lean))),
  };
}

export function useSouvenir(state, id) {
  if (!DRAWER_ITEMS[id]) return { ok: false, reason: 'unknown', completedNow: false };
  if (!state.lit && id !== 'lantern') {
    return { ok: false, reason: 'dark', completedNow: false };
  }

  const beforeSize = state.used.size;
  if (id === 'lantern') state.lit = true;
  if (id === 'yarn') state.yarnRolled = !state.yarnRolled;
  if (id === 'mouse') state.mouseEscaped = true;
  if (id === 'key') state.secretUnlocked = true;

  state.used.add(id);
  const completedNow = beforeSize < SOUVENIR_ORDER.length && state.used.size >= SOUVENIR_ORDER.length;

  return {
    ok: true,
    reason: 'used',
    completedNow,
    usedCount: state.used.size,
    total: SOUVENIR_ORDER.length,
  };
}

function initDrawer() {
  const section = $('#drawer');
  if (!section) return;

  const nojsEl = $('#drawer-nojs', section);
  const appEl = $('#drawer-app', section);
  const workspaceEl = $('#drawer-workspace', section);
  const viewportEl = $('#drawer-viewport', section);
  const closedViewEl = $('#drawer-closed-view', section);
  const stage3dEl = $('#drawer-3d-stage', section);
  const cameraEl = $('#drawer-camera', section);
  const handleBtn = $('#drawer-handle', section);
  const closeBtn = $('#drawer-close', section);
  const controlsEl = $('#drawer-controls', section);
  const trackerEl = $('#drawer-tracker', section);
  const liveEl = $('#drawer-live', section);
  const liveBarEl = $('.drawer-live-bar', section);

  const lookLeftBtn = $('#drawer-look-left', section);
  const lookRightBtn = $('#drawer-look-right', section);
  const leanInBtn = $('#drawer-lean-in', section);
  const leanOutBtn = $('#drawer-lean-out', section);

  const cardEl = $('#drawer-card', section);
  const cardNameEl = $('#drawer-card-name', section);
  const cardChapEl = $('#drawer-card-chap', section);
  const cardLineEl = $('#drawer-card-line', section);
  const outcomeEl = $('#drawer-outcome', section);
  const useBtn = $('#drawer-use-btn', section);

  const crtEl = $('#drawer-crt', section);
  const crtTextEl = $('#drawer-crt-text', section);
  const secretBoxBtn = $('#drawer-secret-box', section);
  const mouseTrailEl = $('#drawer-mouse-trail', section);
  const addressCardEl = $('#drawer-address-card', section);
  const sparklesEl = $('#drawer-sparkles', section);
  const objButtons = $$('.drawer-obj', section);

  if (!appEl || !viewportEl || !handleBtn || !cameraEl || !cardEl || !useBtn || !liveEl) return;

  if (nojsEl) nojsEl.hidden = true;
  appEl.hidden = false;

  const state = createDrawerState();
  let crtTypeTimer = 0;
  let steamTimer = 0;
  let rollTimer = 0;
  let mouseTimer = 0;
  let rattleTimer = 0;
  let dragState = null;
  let suppressObjClick = false;
  let darkNeedLantern = false;
  let keyBuffer = '';

  function sayLive(text) {
    liveEl.textContent = text;
  }

  function applyCamera() {
    const clamped = clampCamera(state.yaw, state.lean);
    state.yaw = clamped.yaw;
    state.lean = clamped.lean;
    cameraEl.style.setProperty('--yaw', `${state.yaw}deg`);
    cameraEl.style.setProperty('--lean', `${state.lean}px`);
  }

  function updateTracker() {
    const count = state.used.size;
    const total = SOUVENIR_ORDER.length;
    if (count >= total) {
      trackerEl.textContent = `souvenirs used ${count}/${total} ♥`;
      trackerEl.classList.add('is-done');
      viewportEl.classList.add('is-complete');
      if (sparklesEl) sparklesEl.hidden = false;
    } else {
      trackerEl.textContent = `souvenirs used ${count}/${total}`;
      trackerEl.classList.remove('is-done');
      viewportEl.classList.remove('is-complete');
      if (sparklesEl) sparklesEl.hidden = true;
    }
  }

  function setSelectedClass(id) {
    for (const btn of objButtons) {
      const active = btn.dataset.souvenir === id;
      btn.classList.toggle('is-selected', active);
      btn.setAttribute('aria-pressed', String(active));
    }
  }

  function renderOutcome(id) {
    outcomeEl.replaceChildren();
    outcomeEl.hidden = true;
    if (!id || !state.used.has(id)) return;

    if (id === 'lantern') {
      outcomeEl.hidden = false;
      outcomeEl.append(el('span', { text: 'warm glow fills the whole drawer.' }));
      return;
    }

    if (id === 'mug') {
      outcomeEl.hidden = false;
      outcomeEl.append(el('span', { text: 'sip. cold coffee, 3am.' }));
      return;
    }

    if (id === 'pieces') {
      outcomeEl.hidden = false;
      outcomeEl.append(
        el('span', { text: 'snapped together:' }),
        el('strong', { text: '/the-way-home' }),
      );
      return;
    }

    if (id === 'floppy') {
      outcomeEl.hidden = false;
      outcomeEl.append(
        el('span', { text: 'crt memory:' }),
        el('strong', { text: 'the road home is broken... fixed it. mostly.' }),
      );
      return;
    }

    if (id === 'yarn') {
      outcomeEl.hidden = false;
      outcomeEl.append(el('span', { text: 'the yarn rolled across the drawer floor.' }));
      return;
    }

    if (id === 'mouse') {
      outcomeEl.hidden = false;
      outcomeEl.append(
        el('span', { text: 'squeak! it scurried off the back edge.' }),
        el('a', { href: '/mouse/', text: 'it ran to MOUSE.COM ->' }),
      );
      return;
    }

    if (id === 'key') {
      outcomeEl.hidden = false;
      outcomeEl.append(
        el('strong', { text: 'secret compartment · folded note' }),
        el('span', { text: '"you found the back of the drawer. try typing meow anywhere."' }),
        el('a', { href: '/pet/', text: 'glitch wants to play' }),
      );
    }
  }

  function renderCard() {
    if (darkNeedLantern && !state.lit) {
      cardNameEl.textContent = 'too dark to see';
      cardChapEl.textContent = 'inside the dark drawer';
      cardLineEl.textContent = 'light the glowing cable lantern first.';
      outcomeEl.hidden = true;
      useBtn.hidden = false;
      useBtn.textContent = 'find lantern';
      return;
    }

    const item = state.selectedId ? DRAWER_ITEMS[state.selectedId] : null;
    if (!item) {
      cardNameEl.textContent = 'pick a souvenir';
      cardChapEl.textContent = 'chapter 1-6';
      cardLineEl.textContent = 'click any object inside the drawer to inspect it.';
      outcomeEl.hidden = true;
      useBtn.hidden = true;
      return;
    }

    cardNameEl.textContent = item.name;
    cardChapEl.textContent = `from chapter ${item.chapter} · ${item.chapterName}`;
    cardLineEl.textContent = item.line;
    useBtn.hidden = false;
    useBtn.textContent = state.used.has(item.id) ? 'use again' : 'use';
    renderOutcome(item.id);
  }

  function openDrawer() {
    if (state.open) return;
    state.open = true;
    viewportEl.classList.remove('is-closed');
    viewportEl.classList.add('is-open');
    workspaceEl.classList.add('is-open');
    closedViewEl.hidden = true;
    stage3dEl.hidden = false;
    controlsEl.hidden = false;
    cardEl.hidden = false;
    handleBtn.setAttribute('aria-expanded', 'true');
    applyCamera();
    renderCard();
    sound.play('whoosh');

    if (!state.lit) {
      sayLive("drawer slid open. it's dark in here — use the glowing lantern first.");
      $('.obj-lantern', section)?.focus({ preventScroll: true });
    } else {
      sayLive('drawer slid open. pick a souvenir or look around.');
      viewportEl.focus({ preventScroll: true });
    }
  }

  function closeDrawer() {
    if (!state.open) return;
    state.open = false;
    state.selectedId = null;
    darkNeedLantern = false;
    setSelectedClass(null);
    viewportEl.classList.remove('is-open', 'is-dragging');
    viewportEl.classList.add('is-closed');
    workspaceEl.classList.remove('is-open');
    stage3dEl.hidden = true;
    closedViewEl.hidden = false;
    controlsEl.hidden = true;
    cardEl.hidden = true;
    handleBtn.setAttribute('aria-expanded', 'false');
    sound.play('whoosh');
    sayLive('drawer pushed shut.');
    handleBtn.focus({ preventScroll: true });
  }

  function selectSouvenir(id) {
    if (!state.open) return;
    if (!state.lit && id !== 'lantern') {
      darkNeedLantern = true;
      state.selectedId = null;
      setSelectedClass(null);
      sound.play('error');
      renderCard();
      sayLive("too dark in here. light the glowing lantern first.");
      return;
    }

    darkNeedLantern = false;
    state.selectedId = id;
    setSelectedClass(id);
    sound.play('click');
    renderCard();
    const item = DRAWER_ITEMS[id];
    sayLive(`selected ${item.name}, from chapter ${item.chapter}: ${item.chapterName}.`);
  }

  function playCrtMemory() {
    if (!crtEl || !crtTextEl) return;
    const msg = 'the road home is broken... fixed it. mostly.';
    clearInterval(crtTypeTimer);
    crtEl.classList.add('is-on');

    if (reducedMotion()) {
      crtTextEl.textContent = msg;
      return;
    }

    crtTextEl.textContent = '';
    let idx = 0;
    crtTypeTimer = setInterval(() => {
      idx += 1;
      crtTextEl.textContent = msg.slice(0, idx);
      if (idx >= msg.length) clearInterval(crtTypeTimer);
    }, 32);
  }

  function triggerUse() {
    if (!state.open) return;
    if (darkNeedLantern && !state.lit) {
      selectSouvenir('lantern');
      $('.obj-lantern', section)?.focus({ preventScroll: true });
      return;
    }

    const id = state.selectedId;
    if (!id) return;
    const item = DRAWER_ITEMS[id];
    const res = useSouvenir(state, id);
    if (!res.ok) {
      sound.play('error');
      sayLive('light the lantern first.');
      return;
    }

    const still = reducedMotion();
    const btn = objButtons.find((node) => node.dataset.souvenir === id);
    btn?.classList.add('is-used');

    if (id === 'lantern') {
      viewportEl.classList.remove('is-dark');
      viewportEl.classList.add('is-lit');
    } else if (id === 'mug') {
      clearTimeout(steamTimer);
      btn?.classList.add('is-steaming');
      steamTimer = setTimeout(() => btn?.classList.remove('is-steaming'), 2200);
    } else if (id === 'pieces') {
      if (addressCardEl) addressCardEl.hidden = false;
    } else if (id === 'floppy') {
      playCrtMemory();
    } else if (id === 'yarn') {
      btn?.classList.toggle('is-rolled', state.yarnRolled);
      if (!still) {
        clearTimeout(rollTimer);
        btn?.classList.remove('is-rolling');
        void btn?.offsetWidth;
        btn?.classList.add('is-rolling');
        rollTimer = setTimeout(() => btn?.classList.remove('is-rolling'), 680);
      }
    } else if (id === 'mouse') {
      if (still) {
        btn?.classList.add('is-escaped');
        if (mouseTrailEl) mouseTrailEl.hidden = false;
      } else if (!btn?.classList.contains('is-escaped')) {
        btn?.classList.remove('is-selected');
        btn?.classList.add('is-scurrying');
        clearTimeout(mouseTimer);
        mouseTimer = setTimeout(() => {
          btn?.classList.remove('is-scurrying');
          btn?.classList.add('is-escaped');
          if (mouseTrailEl) mouseTrailEl.hidden = false;
        }, 380);
      }
    } else if (id === 'key') {
      if (secretBoxBtn) {
        secretBoxBtn.classList.remove('is-locked');
        secretBoxBtn.classList.add('is-unlocked');
        secretBoxBtn.setAttribute('aria-label', 'Opened secret compartment with folded note');
      }
    }

    if (res.completedNow) {
      sound.play('win');
    } else {
      sound.play(item.sound || 'click');
    }

    updateTracker();
    renderCard();

    if (res.completedNow) {
      sayLive('glitch remembers everything now.');
    } else if (id === 'lantern') {
      sayLive('drawer lit up! all souvenirs are visible.');
    } else if (id === 'mug') {
      sayLive('sip. cold coffee, 3am.');
    } else if (id === 'pieces') {
      sayLive('the three pieces snapped into one card: /the-way-home.');
    } else if (id === 'floppy') {
      sayLive('tiny crt plays: the road home is broken... fixed it. mostly.');
    } else if (id === 'yarn') {
      sayLive('the yarn rolls across the drawer floor.');
    } else if (id === 'mouse') {
      sayLive('the toy mouse squeaked and ran to MOUSE.COM!');
    } else if (id === 'key') {
      sayLive('secret compartment unlocked! found a note: try typing meow anywhere.');
    }
  }

  function nudgeCamera(dyaw, dlean, label) {
    if (!state.open) return;
    if (reducedMotion()) {
      sound.play('key');
      sayLive(`reduced motion is on; drawer stays steady (${label}).`);
      return;
    }
    state.yaw += dyaw;
    state.lean += dlean;
    applyCamera();
    sound.play('key');
    sayLive(label);
  }

  handleBtn.addEventListener('click', openDrawer);
  closeBtn?.addEventListener('click', closeDrawer);
  useBtn.addEventListener('click', triggerUse);

  lookLeftBtn?.addEventListener('click', () => nudgeCamera(-9, 0, 'looking left inside drawer.'));
  lookRightBtn?.addEventListener('click', () => nudgeCamera(9, 0, 'looking right inside drawer.'));
  leanInBtn?.addEventListener('click', () => nudgeCamera(0, 22, 'leaning closer into drawer.'));
  leanOutBtn?.addEventListener('click', () => nudgeCamera(0, -22, 'leaning back out.'));

  for (const btn of objButtons) {
    btn.addEventListener('click', () => {
      if (suppressObjClick) {
        suppressObjClick = false;
        return;
      }
      selectSouvenir(btn.dataset.souvenir);
    });
  }

  secretBoxBtn?.addEventListener('click', () => {
    if (!state.open) return;
    if (!state.lit) {
      darkNeedLantern = true;
      state.selectedId = null;
      setSelectedClass(null);
      sound.play('error');
      renderCard();
      sayLive('too dark to see the box. light the glowing lantern first.');
      return;
    }
    if (state.secretUnlocked) {
      selectSouvenir('key');
      return;
    }
    sound.play('error');
    if (!reducedMotion()) {
      clearTimeout(rattleTimer);
      secretBoxBtn.classList.remove('is-rattling');
      void secretBoxBtn.offsetWidth;
      secretBoxBtn.classList.add('is-rattling');
      rattleTimer = setTimeout(() => secretBoxBtn.classList.remove('is-rattling'), 300);
    }
    sayLive('the tiny box at the back is locked. maybe the brass key opens it.');
  });

  // Pointer drag to look around inside the open 3D drawer
  viewportEl.addEventListener('pointerdown', (event) => {
    if (!state.open || reducedMotion()) return;
    if (event.button !== 0) return;
    if (event.target instanceof Element && event.target.closest('button, a')) return;
    dragState = {
      startX: event.clientX,
      startY: event.clientY,
      startYaw: state.yaw,
      startLean: state.lean,
      moved: false,
    };
    viewportEl.classList.add('is-dragging');
  });

  window.addEventListener('pointermove', (event) => {
    if (!dragState) return;
    const dx = event.clientX - dragState.startX;
    const dy = event.clientY - dragState.startY;
    if (Math.hypot(dx, dy) > 5) dragState.moved = true;
    state.yaw = dragState.startYaw + dx * 0.16;
    state.lean = dragState.startLean - dy * 0.35;
    applyCamera();
  });

  const endDrag = () => {
    if (!dragState) return;
    if (dragState.moved) {
      suppressObjClick = true;
      setTimeout(() => { suppressObjClick = false; }, 40);
    }
    dragState = null;
    viewportEl.classList.remove('is-dragging');
  };
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);

  // Keyboard look-around inside the open drawer + Escape to step back
  viewportEl.addEventListener('keydown', (event) => {
    if (!state.open || event.defaultPrevented || isTyping(event) || hasModifier(event)) return;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      nudgeCamera(-9, 0, 'looking left inside drawer.');
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      nudgeCamera(9, 0, 'looking right inside drawer.');
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      nudgeCamera(0, 22, 'leaning closer into drawer.');
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      nudgeCamera(0, -22, 'leaning back out.');
    } else if (event.key === 'Escape') {
      event.preventDefault();
      if (state.selectedId || darkNeedLantern) {
        state.selectedId = null;
        darkNeedLantern = false;
        setSelectedClass(null);
        renderCard();
        sound.play('key');
        sayLive('put souvenir back down.');
      } else {
        closeDrawer();
      }
    }
  });

  // Secret "meow" anywhere easter egg promised by the folded note
  window.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || isTyping(event) || hasModifier(event)) return;
    if (event.key.length !== 1 || !/[a-z]/i.test(event.key)) return;
    keyBuffer = (keyBuffer + event.key.toLowerCase()).slice(-4);
    if (keyBuffer !== 'meow') return;

    keyBuffer = '';
    const petBtn = $('#pet');
    const saysEl = $('#says');
    if (petBtn) {
      petBtn.click();
      if (saysEl) saysEl.textContent = 'meow! ♥';
    } else {
      sound.play('purr');
    }
    if (liveBarEl) {
      liveBarEl.classList.add('is-meow');
      setTimeout(() => liveBarEl.classList.remove('is-meow'), 2600);
    }
    sayLive('m-e-o-w! glitch heard you from the monitor.');
  });

  updateTracker();
}

if (typeof document !== 'undefined') {
  initDrawer();
}
