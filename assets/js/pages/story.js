// GLITCH.EXE - the way home: interactive 6-scene side-scrolling story.

import { $, $$, el, announce, reducedMotion, isTyping, hasModifier } from '../lib/dom.js';
import { sound, mountSoundToggle } from '../lib/sound.js';

export const SCENES = [
  {
    id: 0,
    title: 'the desk, 3am',
    before: "it's late. glitch is poking the computer again.",
    after: 'oh no. glitch fell in.',
    maxUses: 1,
  },
  {
    id: 1,
    title: 'inside the wires',
    before: "it's dark in here.",
    after: 'better. follow the cables.',
    maxUses: 1,
  },
  {
    id: 2,
    title: 'the folder forest',
    before: "every folder here is someone's lost page.",
    after: 'three pieces of your address!',
    maxUses: 3,
  },
  {
    id: 3,
    title: 'the 404 gap',
    before: 'the road home is broken.',
    after: 'fixed it. mostly.',
    maxUses: 1,
  },
  {
    id: 4,
    title: 'play with me!',
    before: 'one game? pleeease?',
    after: "you're fun. ok, let's get you home.",
    maxUses: 1,
  },
  {
    id: 5,
    title: 'the way home',
    before: "where were you going? i'll walk you there.",
    after: "where were you going? i'll walk you there.",
    maxUses: 1,
  },
];

export const CATCH_GOOD = ['yarn', 'toy-mouse', 'heart-full', 'floppy-pink'];
export const CATCH_BAD = 'chip';
export const GAME_LIVES = 3;
export const GAME_TARGET_NORMAL = 8;
export const GAME_TARGET_REDUCED = 5;
const BEST_KEY = 'glitch.catch.best';

export function getCatchTarget(reduced = false) {
  return reduced ? GAME_TARGET_REDUCED : GAME_TARGET_NORMAL;
}

export function createStoryState() {
  return {
    scene: 0,
    unlockedMax: 0,
    uses: [0, 0, 0, 0, 0, 0],
    gameWon: false,
    celebrated: false,
  };
}

export function isSceneComplete(state, sceneIdx = state.scene) {
  if (sceneIdx === 4) return Boolean(state.gameWon);
  if (sceneIdx === 5) return true;
  const meta = SCENES[sceneIdx];
  if (!meta) return false;
  return (state.uses[sceneIdx] || 0) >= meta.maxUses;
}

export function canAdvance(state) {
  return state.scene < SCENES.length - 1 && isSceneComplete(state, state.scene);
}

export function canRetreat(state) {
  return state.scene > 0;
}

export function advanceScene(state) {
  if (!canAdvance(state)) return { moved: false, scene: state.scene };
  state.scene += 1;
  state.unlockedMax = Math.max(state.unlockedMax, state.scene);
  return { moved: true, scene: state.scene };
}

export function retreatScene(state) {
  if (!canRetreat(state)) return { moved: false, scene: state.scene };
  state.scene -= 1;
  return { moved: true, scene: state.scene };
}

export function jumpToScene(state, index) {
  if (!Number.isInteger(index) || index < 0 || index >= SCENES.length) {
    return { moved: false, scene: state.scene };
  }
  if (index > state.unlockedMax || index === state.scene) {
    return { moved: false, scene: state.scene };
  }
  state.scene = index;
  return { moved: true, scene: state.scene };
}

export function applySceneUse(state) {
  const idx = state.scene;
  const meta = SCENES[idx];
  if (!meta) return { changed: false, completed: false, uses: 0 };
  if (idx === 5) {
    state.celebrated = true;
    return { changed: true, completed: true, uses: 1 };
  }
  const current = state.uses[idx] || 0;
  if (current >= meta.maxUses) {
    return { changed: false, completed: isSceneComplete(state, idx), uses: current };
  }
  state.uses[idx] = current + 1;
  const completed = isSceneComplete(state, idx);
  if (completed && idx + 1 < SCENES.length) {
    state.unlockedMax = Math.max(state.unlockedMax, idx + 1);
  }
  return { changed: true, completed, uses: state.uses[idx] };
}

export function getCaptionForScene(state, index = state.scene) {
  const meta = SCENES[index];
  if (!meta) return '';
  return isSceneComplete(state, index) ? meta.after : meta.before;
}

export function createCatchState(reduced = false, best = 0) {
  return {
    phase: 'ready',
    score: 0,
    lives: GAME_LIVES,
    target: getCatchTarget(reduced),
    best: Math.max(0, Number(best) || 0),
    catcherX: 55,
    items: [],
  };
}

export function checkItemCatch(item, catcherX) {
  return item.y >= 78 && item.y <= 94 && Math.abs(item.x - catcherX) <= 8.5;
}

export function applyCatchOutcome(game, kind) {
  if (game.phase !== 'playing') return { event: 'none' };
  if (kind === CATCH_BAD) {
    game.lives -= 1;
    if (game.lives <= 0) {
      game.lives = GAME_LIVES;
      game.score = 0;
      game.items = [];
      return { event: 'restart' };
    }
    return { event: 'hit' };
  }
  game.score += 1;
  if (game.score > game.best) game.best = game.score;
  if (game.score >= game.target) {
    game.phase = 'won';
    game.items = [];
    return { event: 'win' };
  }
  return { event: 'catch' };
}

function readBestScore() {
  try {
    return Math.max(0, Number(localStorage.getItem(BEST_KEY)) || 0);
  } catch {
    return 0;
  }
}

function writeBestScore(best) {
  try {
    localStorage.setItem(BEST_KEY, String(best));
  } catch {
    // Storage may be disabled.
  }
}

function preloadAssets() {
  const urls = [
    '/assets/img/runner/idle.webp',
    '/assets/img/runner/run.webp',
    '/assets/img/glitch/white.webp',
  ];
  const load = () => {
    for (const src of urls) new Image().src = src;
  };
  if ('requestIdleCallback' in window) requestIdleCallback(load, { timeout: 1500 });
  else setTimeout(load, 400);
}

function initStoryPage() {
  const stageShell = $('#story-stage');
  const viewport = $('#stage-viewport');
  const strip = $('#story-strip');
  const actor = $('#glitch-actor');
  const hudScene = $('#hud-scene');
  const hudPieces = $('#hud-pieces');
  const piecesCount = $('#pieces-count');
  const pieceIcons = $$('.hud-piece', hudPieces);
  const btnPrev = $('#btn-prev');
  const btnUse = $('#btn-use');
  const btnNext = $('#btn-next');
  const captionEl = $('#caption-text');
  const dotButtons = $$('.scene-dot', $('#scene-dots'));
  const chapterButtons = $$('.chapter-card', $('#chapters'));

  const scene1El = $('.scene-1');
  const crtProp = $('#desk-crt');
  const crtBootText = $('#crt-boot-text');
  const scene2El = $('.scene-2');
  const lanternBtn = $('#wire-lantern');
  const folderButtons = $$('.forest-folder');
  const scene4El = $('.scene-4');
  const bridgeBtn = $('#bridge-gap');
  const gapSign = $('#gap-sign');
  const plankSlots = $$('.plank-slot');

  const gameLivesEl = $('#game-lives');
  const gameScoreEl = $('#game-score');
  const gameBestEl = $('#game-best');
  const gamePauseBtn = $('#game-pause');
  const gameArena = $('#game-arena');
  const gameDropsEl = $('#game-drops');
  const gameCatcherEl = $('#game-catcher');
  const gameBanner = $('#game-banner');
  const gameBannerTitle = $('#game-banner-title');
  const gameStartBtn = $('#game-start');
  const confettiLayer = $('#confetti-layer');

  const btnFullscreen = $('#btn-fullscreen');
  const introEl = $('#story-intro');
  const introIdleEl = $('#intro-idle');
  const introBootEl = $('#intro-boot');
  const introBootLines = introBootEl ? $$('.intro-boot-line', introBootEl) : [];
  const introFloppyBtn = $('#intro-floppy');
  const introSkipBtn = $('#intro-skip');
  const introPlayHereBtn = $('#intro-play-here');
  const introPlayFsBtn = $('#intro-play-fs');

  mountSoundToggle($('#sound-slot'));
  preloadAssets();

  const state = createStoryState();
  const game = createCatchState(reducedMotion(), readBestScore());

  let introPhase = introEl ? 'waiting' : 'done';
  let introTimers = [];
  let fallbackFullscreen = false;
  let lastFullscreenUi = false;

  let walkTimer = 0;
  let stepTimers = [];
  let typeTimer = 0;
  let petTimer = 0;
  let scene1Timers = [];
  let gameRaf = 0;
  let lastFrameTime = 0;
  let spawnTimer = 0;
  let nextItemId = 1;
  let badStreak = 0;
  const keysHeld = { left: false, right: false };

  function clearIntroTimers() {
    for (const t of introTimers) clearTimeout(t);
    introTimers = [];
  }

  function clearWalkTimers() {
    clearTimeout(walkTimer);
    for (const t of stepTimers) clearTimeout(t);
    stepTimers = [];
  }

  function clearScene1Timers() {
    for (const t of scene1Timers) clearTimeout(t);
    scene1Timers = [];
  }

  function showCaption(text, { instant = false, withKeys = false } = {}) {
    clearInterval(typeTimer);
    if (instant || reducedMotion()) {
      captionEl.textContent = text;
      return;
    }
    captionEl.textContent = '';
    let i = 0;
    typeTimer = setInterval(() => {
      i += 1;
      captionEl.textContent = text.slice(0, i);
      if (withKeys && i % 4 === 1) sound.play('key');
      if (i >= text.length) clearInterval(typeTimer);
    }, 24);
  }

  function updatePiecesHud() {
    const collected = state.uses[2];
    const usedOnBridge = isSceneComplete(state, 3);
    piecesCount.textContent = String(collected);
    hudPieces.setAttribute('aria-label', `Address pieces collected: ${collected} of 3`);
    hudPieces.classList.toggle('has-any', collected > 0);
    hudPieces.classList.toggle('is-full', collected >= 3);
    pieceIcons.forEach((img, idx) => {
      img.classList.toggle('is-found', idx < collected);
      img.classList.toggle('is-used', usedOnBridge && idx < collected);
    });
  }

  function updateControls() {
    const playing = state.scene === 4 && game.phase === 'playing';
    viewport.classList.toggle('is-playing', playing);

    if (playing) {
      btnPrev.disabled = false;
      btnPrev.setAttribute('aria-label', 'Move box left');
      btnNext.disabled = false;
      btnNext.classList.remove('is-ready');
      btnNext.setAttribute('aria-label', 'Move box right');
      btnUse.textContent = 'PAUSE (P)';
      btnUse.setAttribute('aria-label', 'Pause mini-game');
      return;
    }

    const prevOk = canRetreat(state);
    const nextOk = canAdvance(state);
    btnPrev.disabled = !prevOk;
    btnPrev.setAttribute('aria-label', 'Walk back');
    btnNext.disabled = !nextOk;
    btnNext.classList.toggle('is-ready', nextOk);
    btnNext.setAttribute('aria-label', nextOk ? 'Walk forward (ready)' : 'Walk forward (finish scene action first)');

    if (state.scene === 4 && game.phase === 'paused') {
      btnUse.textContent = 'RESUME v';
      btnUse.setAttribute('aria-label', 'Resume mini-game');
    } else if (state.scene === 4 && game.phase === 'won') {
      btnUse.textContent = 'PLAY AGAIN v';
      btnUse.setAttribute('aria-label', 'Play mini-game again');
    } else {
      btnUse.textContent = 'USE v';
      btnUse.setAttribute('aria-label', `Use in scene: ${SCENES[state.scene].title}`);
    }
  }

  function updateNavigationUi() {
    if (introPhase !== 'done') {
      hudScene.textContent = '00 / 06 · insert disk';
    } else {
      const meta = SCENES[state.scene];
      hudScene.textContent = `0${state.scene + 1} / 06 · ${meta.title}`;
    }
    const tabIcon = $('#tab-icon');
    if (tabIcon) {
      tabIcon.setAttribute('href', state.scene === 5 ? '/assets/img/tab/happy.svg' : '/assets/img/tab/hood.svg');
    }

    dotButtons.forEach((btn, idx) => {
      const unlocked = idx <= state.unlockedMax;
      const active = idx === state.scene;
      btn.classList.toggle('is-unlocked', unlocked);
      btn.classList.toggle('is-active', active);
      if (active) btn.setAttribute('aria-current', 'step');
      else btn.removeAttribute('aria-current');
      if (unlocked) {
        btn.removeAttribute('aria-disabled');
        btn.setAttribute('aria-label', `Scene ${idx + 1}: ${SCENES[idx].title}`);
      } else {
        btn.setAttribute('aria-disabled', 'true');
        btn.setAttribute('aria-label', `Scene ${idx + 1}: ${SCENES[idx].title} (locked)`);
      }
    });

    chapterButtons.forEach((btn, idx) => {
      const unlocked = idx <= state.unlockedMax;
      const current = idx === state.scene;
      btn.classList.toggle('is-unlocked', unlocked);
      btn.classList.toggle('is-current', current);
      if (unlocked) btn.removeAttribute('aria-disabled');
      else btn.setAttribute('aria-disabled', 'true');
    });
  }

  function settleActorPose(sceneIdx) {
    actor.style.setProperty('--facing', '1');
    actor.dataset.pose = sceneIdx === 5 ? 'white' : 'idle';
  }

  function moveToScene(nextIndex, fromPrevIndex, { instant = false } = {}) {
    if (game.phase === 'playing') pauseGame(true);
    clearWalkTimers();
    clearScene1Timers();
    actor.classList.remove('is-tearing', 'is-pulled-in');
    actor.classList.toggle('is-bridge-crossed', nextIndex === 3 && isSceneComplete(state, 3));

    strip.style.setProperty('--scene', String(nextIndex));
    actor.dataset.scene = String(nextIndex);

    if (instant || reducedMotion()) {
      settleActorPose(nextIndex);
    } else {
      const goingRight = nextIndex >= fromPrevIndex;
      actor.style.setProperty('--facing', goingRight ? '1' : '-1');
      actor.dataset.pose = 'run';
      sound.play('whoosh');
      stepTimers = [140, 380, 620].map((ms) => setTimeout(() => sound.play('step'), ms));
      walkTimer = setTimeout(() => settleActorPose(nextIndex), 900);
    }

    updatePiecesHud();
    updateNavigationUi();
    updateControls();
    const caption = getCaptionForScene(state);
    showCaption(caption, { withKeys: true });
    announce(`Scene ${nextIndex + 1}: ${SCENES[nextIndex].title}. ${caption}`);
  }

  function nudgeUseButton() {
    sound.play('error');
    if (reducedMotion()) return;
    btnUse.classList.remove('is-nudge');
    void btnUse.offsetWidth;
    btnUse.classList.add('is-nudge');
  }

  function getNativeFullscreenEl() {
    return document.fullscreenElement || document.webkitFullscreenElement || null;
  }

  function isFullscreenActive() {
    return fallbackFullscreen || getNativeFullscreenEl() === stageShell;
  }

  function syncFullscreenUi({ notify = false } = {}) {
    const active = isFullscreenActive();
    const changed = active !== lastFullscreenUi;
    lastFullscreenUi = active;

    stageShell.classList.toggle('is-fullscreen', active);
    stageShell.classList.toggle('is-fullscreen-fallback', fallbackFullscreen);
    document.body.classList.toggle('has-story-fullscreen', fallbackFullscreen);

    if (btnFullscreen) {
      btnFullscreen.setAttribute('aria-pressed', String(active));
      btnFullscreen.setAttribute('aria-label', active ? 'Exit full screen (Esc or F)' : 'Enter full screen (F)');
      const label = $('.hud-fs-label', btnFullscreen);
      if (label) label.textContent = active ? 'exit full screen' : 'full screen';
      const path = $('path', btnFullscreen);
      if (path) {
        path.setAttribute(
          'd',
          active
            ? 'M4 2h2v4H2V4h2zm6 0h2v2h2v2h-4zM2 10h4v4H4v-2H2zm8 0h4v2h-2v2h-2z'
            : 'M2 2h4v2H4v2H2zm8 0h4v4h-2V4h-2zM2 10h2v2h2v2H2zm10 0h2v4h-4v-2h2z',
        );
      }
    }

    if (introPlayFsBtn) {
      introPlayFsBtn.hidden = active;
    }
    if (introPlayHereBtn) {
      introPlayHereBtn.textContent = active ? 'play' : 'play here';
    }

    if (notify && changed) {
      announce(active ? 'Entered full screen. Press Escape or F to exit.' : 'Exited full screen.');
    }
  }

  async function enterFullscreen() {
    if (isFullscreenActive()) return true;
    const req = stageShell.requestFullscreen || stageShell.webkitRequestFullscreen;
    const enabled = document.fullscreenEnabled !== false && document.webkitFullscreenEnabled !== false;
    if (typeof req === 'function' && enabled) {
      try {
        const res = req.call(stageShell);
        if (res && typeof res.then === 'function') {
          await res;
        } else {
          await new Promise((resolve) => setTimeout(resolve, 60));
        }
        if (getNativeFullscreenEl() === stageShell) {
          fallbackFullscreen = false;
          syncFullscreenUi({ notify: true });
          return true;
        }
      } catch {
        // Fall back to CSS viewport fullscreen when native Fullscreen API is unavailable.
      }
    }

    fallbackFullscreen = true;
    syncFullscreenUi({ notify: true });
    return true;
  }

  async function exitFullscreen() {
    if (!isFullscreenActive()) return;
    fallbackFullscreen = false;

    if (getNativeFullscreenEl() === stageShell) {
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      if (typeof exit === 'function') {
        try {
          const res = exit.call(document);
          if (res && typeof res.then === 'function') await res;
        } catch {
          // Ignore exit failures.
        }
      }
    }

    syncFullscreenUi({ notify: true });
  }

  function toggleFullscreen() {
    sound.play('click');
    if (isFullscreenActive()) {
      void exitFullscreen();
    } else {
      void enterFullscreen();
    }
  }

  function finishIntro({ skipped = false } = {}) {
    clearIntroTimers();
    if (introPhase === 'done') return;
    introPhase = 'done';
    const introHadFocus = Boolean(introEl && introEl.contains(document.activeElement));

    if (introEl) {
      introEl.hidden = true;
      introEl.classList.remove('is-inserting', 'is-inserted', 'is-booting', 'is-zooming', 'is-fading');
    }
    stageShell.classList.remove('is-intro');

    updatePiecesHud();
    updateNavigationUi();
    updateControls();
    const caption = getCaptionForScene(state, 0);
    showCaption(caption, { instant: skipped || reducedMotion(), withKeys: !skipped });
    announce(`${skipped ? 'Skipped intro. ' : ''}Scene 1: ${SCENES[0].title}. ${caption}`);

    if (introHadFocus || document.activeElement === document.body) {
      stageShell.focus({ preventScroll: true });
    }
  }

  function runIntroSequence() {
    if (introPhase !== 'inserting' || !introEl) return;
    const still = reducedMotion();

    if (still) {
      introPhase = 'booting';
      introEl.classList.add('is-inserted', 'is-booting');
      if (introIdleEl) introIdleEl.hidden = true;
      if (introBootEl) introBootEl.hidden = false;
      for (const line of introBootLines) line.hidden = false;
      sound.play('boot');
      showCaption('GLITCH OS v1.04 ... loading world ... 1 cat found.', { instant: true });
      announce('Booting GLITCH OS v1.04. Loading world. 1 cat found.');

      introTimers.push(
        setTimeout(() => {
          if (introPhase !== 'booting') return;
          introPhase = 'zooming';
          introEl.classList.add('is-fading');
        }, 650),
        setTimeout(() => {
          finishIntro();
        }, 900),
      );
      return;
    }

    introEl.classList.add('is-inserting');
    showCaption('inserting disk a:...', { instant: true });
    announce('Inserting disk into Glitch OS.');

    introTimers.push(
      setTimeout(() => {
        if (introPhase !== 'inserting') return;
        introPhase = 'booting';
        introEl.classList.remove('is-inserting');
        introEl.classList.add('is-inserted', 'is-booting');
        if (introIdleEl) introIdleEl.hidden = true;
        if (introBootEl) introBootEl.hidden = false;
        sound.play('boot');
        if (introBootLines[0]) introBootLines[0].hidden = false;
        showCaption('GLITCH OS v1.04', { instant: true });
      }, 460),
      setTimeout(() => {
        if (introPhase !== 'booting') return;
        sound.play('key');
        if (introBootLines[1]) introBootLines[1].hidden = false;
        showCaption('GLITCH OS v1.04 ... loading world...', { instant: true });
      }, 820),
      setTimeout(() => {
        if (introPhase !== 'booting') return;
        sound.play('heart');
        if (introBootLines[2]) introBootLines[2].hidden = false;
        showCaption('GLITCH OS v1.04 ... loading world ... 1 cat found.', { instant: true });
        announce('GLITCH OS v1.04. Loading world. 1 cat found.');
      }, 1180),
      setTimeout(() => {
        if (introPhase !== 'booting') return;
        introPhase = 'zooming';
        introEl.classList.add('is-zooming');
        sound.play('whoosh');
      }, 1680),
      setTimeout(() => {
        finishIntro();
      }, 2460),
    );
  }

  function startIntroBoot() {
    if (introPhase !== 'waiting') return;
    introPhase = 'inserting';
    sound.play('click');
    if (introPlayHereBtn) introPlayHereBtn.disabled = true;
    if (introPlayFsBtn) introPlayFsBtn.disabled = true;
    if (introFloppyBtn) introFloppyBtn.disabled = true;
    runIntroSequence();
  }

  async function startIntroFullScreen() {
    if (introPhase !== 'waiting') return;
    introPhase = 'inserting';
    sound.play('click');
    if (introPlayHereBtn) introPlayHereBtn.disabled = true;
    if (introPlayFsBtn) introPlayFsBtn.disabled = true;
    if (introFloppyBtn) introFloppyBtn.disabled = true;
    await enterFullscreen();
    runIntroSequence();
  }

  function skipIntro() {
    if (introPhase === 'done') return;
    sound.play('click');
    finishIntro({ skipped: true });
  }

  function handlePrev() {
    if (introPhase !== 'done') return;
    if (state.scene === 4 && game.phase === 'playing') {
      keysHeld.left = true;
      setTimeout(() => { keysHeld.left = false; }, 160);
      return;
    }
    const prev = state.scene;
    const res = retreatScene(state);
    if (!res.moved) return;
    moveToScene(res.scene, prev);
  }

  function handleNext() {
    if (introPhase !== 'done') return;
    if (state.scene === 4 && game.phase === 'playing') {
      keysHeld.right = true;
      setTimeout(() => { keysHeld.right = false; }, 160);
      return;
    }
    if (!canAdvance(state)) {
      nudgeUseButton();
      announce('Finish the action in this scene first.');
      return;
    }
    const prev = state.scene;
    const res = advanceScene(state);
    if (!res.moved) return;
    moveToScene(res.scene, prev);
  }

  function triggerScene1Effect() {
    sound.play('boot');
    scene1El.classList.add('is-on', 'is-flicker');
    crtBootText.textContent = 'GLITCH!';
    const still = reducedMotion();

    scene1Timers.push(
      setTimeout(() => {
        scene1El.classList.remove('is-flicker');
        if (!still) {
          actor.classList.add('is-tearing');
          sound.play('error');
        }
      }, still ? 0 : 280),
      setTimeout(() => {
        actor.classList.remove('is-tearing');
        actor.classList.add('is-pulled-in');
        updateNavigationUi();
        updateControls();
        const caption = getCaptionForScene(state, 0);
        showCaption(caption, { withKeys: true });
        announce(caption);
      }, still ? 10 : 680),
    );
  }

  function triggerScene2Effect() {
    scene2El.classList.add('is-lit');
    sound.play('catch');
    setTimeout(() => sound.play('heart'), 90);
    updateNavigationUi();
    updateControls();
    const caption = getCaptionForScene(state, 1);
    showCaption(caption, { withKeys: true });
    announce(caption);
  }

  function triggerScene3Folder(folderIndex) {
    const folder = folderButtons[folderIndex];
    if (!folder || folder.classList.contains('is-open')) return;
    folder.classList.add('is-open');
    sound.play('piece');

    const still = reducedMotion();
    setTimeout(() => {
      folder.classList.add('is-collected');
      updatePiecesHud();
      updateNavigationUi();
      updateControls();
      if (isSceneComplete(state, 2)) {
        sound.play('heart');
        const caption = getCaptionForScene(state, 2);
        showCaption(caption, { withKeys: true });
        announce(caption);
      } else {
        announce(`Found piece ${state.uses[2]} of 3.`);
      }
    }, still ? 0 : 360);
  }

  function triggerScene4Bridge() {
    const still = reducedMotion();
    updatePiecesHud();
    plankSlots.forEach((slot, idx) => {
      setTimeout(() => {
        slot.classList.add('is-snapped');
        sound.play(idx === 2 ? 'heart' : 'catch');
        if (idx === plankSlots.length - 1) {
          scene4El.classList.add('is-fixed');
          gapSign.textContent = '404 OK';
          actor.classList.add('is-bridge-crossed');
          updateNavigationUi();
          updateControls();
          const caption = getCaptionForScene(state, 3);
          showCaption(caption, { withKeys: true });
          announce(caption);
        }
      }, still ? 0 : idx * 220);
    });
  }

  function launchHeartConfetti() {
    sound.play('win');
    confettiLayer.replaceChildren();
    const count = reducedMotion() ? 6 : 16;
    for (let i = 0; i < count; i += 1) {
      const heart = el('img', {
        class: 'confetti-heart',
        src: '/assets/img/stickers/heart-full.webp',
        alt: '',
        'aria-hidden': 'true',
        decoding: 'async',
      });
      heart.style.left = `${8 + ((i * 83) % 84)}%`;
      if (reducedMotion()) {
        heart.style.top = `${18 + ((i * 19) % 55)}%`;
      } else {
        heart.style.animationDelay = `${(i % 5) * 90}ms`;
        heart.style.setProperty('--drift', `${(i % 2 === 0 ? 1 : -1) * (10 + (i % 4) * 8)}px`);
      }
      confettiLayer.append(heart);
    }
    setTimeout(() => {
      confettiLayer.replaceChildren();
    }, reducedMotion() ? 1000 : 1850);
  }

  /* ---------- Scene 5: Catch mini-game ---------- */

  function renderGameHud() {
    const lifeImgs = $$('.life-heart', gameLivesEl);
    lifeImgs.forEach((img, idx) => {
      img.src = idx < game.lives ? '/assets/img/stickers/heart-full.webp' : '/assets/img/stickers/heart-empty.webp';
    });
    gameLivesEl.setAttribute('aria-label', `${game.lives} lives left`);
    gameScoreEl.textContent = `caught ${game.score}/${game.target}`;
    gameBestEl.textContent = `best ${game.best}`;
    gameCatcherEl.style.left = `${game.catcherX}%`;
  }

  function renderBanner(title, buttonLabel, show = true) {
    gameBanner.hidden = !show;
    gameBannerTitle.textContent = title;
    gameStartBtn.textContent = buttonLabel;
  }

  function spawnPopup(x, y, text, isBad = false) {
    const pop = el('span', {
      class: isBad ? 'game-pop is-bad' : 'game-pop',
      text,
    });
    pop.style.left = `${x}%`;
    pop.style.top = `${y}%`;
    gameDropsEl.append(pop);
    setTimeout(() => pop.remove(), 550);
  }

  function spawnDrop() {
    const makeBad = badStreak < 1 && Math.random() < 0.27;
    const kind = makeBad ? CATCH_BAD : CATCH_GOOD[Math.floor(Math.random() * CATCH_GOOD.length)];
    badStreak = makeBad ? badStreak + 1 : 0;

    const x = 18 + Math.random() * 72;
    const reduced = reducedMotion();
    const speed = reduced ? 19 + Math.random() * 6 : 33 + Math.random() * 13;
    const node = el('div', { class: kind === CATCH_BAD ? 'drop-item is-bad' : 'drop-item' }, [
      el('img', {
        src: `/assets/img/stickers/${kind}.webp`,
        alt: '',
        decoding: 'async',
      }),
    ]);
    node.style.left = `${x}%`;
    node.style.top = '0%';
    gameDropsEl.append(node);

    game.items.push({ id: nextItemId++, kind, x, y: 0, speed, node });
  }

  function stopGameLoop() {
    cancelAnimationFrame(gameRaf);
    gameRaf = 0;
  }

  function clearGameDrops() {
    for (const item of game.items) item.node?.remove();
    game.items = [];
  }

  function finishGameWin() {
    stopGameLoop();
    clearGameDrops();
    state.gameWon = true;
    state.unlockedMax = Math.max(state.unlockedMax, 5);
    writeBestScore(game.best);
    gamePauseBtn.hidden = true;
    renderGameHud();
    renderBanner('yay! glitch is ready to go!', 'play again', true);
    sound.play('win');
    updateNavigationUi();
    updateControls();
    const caption = getCaptionForScene(state, 4);
    showCaption(caption, { withKeys: true });
    announce(`You caught ${game.target}! ${caption}`);
  }

  function gameFrame(now) {
    if (game.phase !== 'playing') return;
    if (!lastFrameTime) lastFrameTime = now;
    const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
    lastFrameTime = now;

    const moveSpeed = 76;
    if (keysHeld.left) game.catcherX = Math.max(16, game.catcherX - moveSpeed * dt);
    if (keysHeld.right) game.catcherX = Math.min(92, game.catcherX + moveSpeed * dt);
    gameCatcherEl.style.left = `${game.catcherX}%`;

    const spawnEvery = reducedMotion() ? 1.1 : 0.72;
    spawnTimer += dt;
    if (spawnTimer >= spawnEvery) {
      spawnTimer = 0;
      spawnDrop();
    }

    for (let i = game.items.length - 1; i >= 0; i -= 1) {
      const item = game.items[i];
      item.y += item.speed * dt;
      item.node.style.top = `${item.y}%`;

      if (checkItemCatch(item, game.catcherX)) {
        item.node.remove();
        game.items.splice(i, 1);
        const outcome = applyCatchOutcome(game, item.kind);
        writeBestScore(game.best);

        if (outcome.event === 'win') {
          finishGameWin();
          return;
        }
        if (outcome.event === 'catch') {
          sound.play(item.kind === 'heart-full' ? 'heart' : 'catch');
          spawnPopup(item.x, 80, '+1');
          renderGameHud();
        } else if (outcome.event === 'hit') {
          sound.play('error');
          spawnPopup(item.x, 80, '-1 ♥', true);
          gameCatcherEl.classList.add('is-hit');
          setTimeout(() => gameCatcherEl.classList.remove('is-hit'), 260);
          renderGameHud();
        } else if (outcome.event === 'restart') {
          sound.play('error');
          clearGameDrops();
          spawnPopup(55, 55, 'try again!', true);
          renderGameHud();
          announce('Out of hearts! Round restarted.');
          break;
        }
      } else if (item.y > 106) {
        item.node.remove();
        game.items.splice(i, 1);
      }
    }

    gameRaf = requestAnimationFrame(gameFrame);
  }

  function startGame() {
    clearGameDrops();
    game.target = getCatchTarget(reducedMotion());
    game.score = 0;
    game.lives = GAME_LIVES;
    game.phase = 'playing';
    spawnTimer = 0.4;
    lastFrameTime = 0;
    renderBanner('', '', false);
    gamePauseBtn.hidden = false;
    renderGameHud();
    updateControls();
    spawnDrop();
    gameRaf = requestAnimationFrame(gameFrame);
    announce(`Game started. Catch ${game.target} good items and avoid chips.`);
  }

  function pauseGame(silent = false) {
    if (game.phase !== 'playing') return;
    game.phase = 'paused';
    stopGameLoop();
    keysHeld.left = false;
    keysHeld.right = false;
    gamePauseBtn.hidden = true;
    renderBanner('paused', 'resume (P)', true);
    updateControls();
    if (!silent) {
      sound.play('click');
      announce('Game paused.');
    }
  }

  function resumeGame() {
    if (game.phase !== 'paused') return;
    game.phase = 'playing';
    lastFrameTime = 0;
    renderBanner('', '', false);
    gamePauseBtn.hidden = false;
    updateControls();
    sound.play('click');
    gameRaf = requestAnimationFrame(gameFrame);
    announce('Game resumed.');
  }

  function handleUse() {
    if (introPhase !== 'done') return;
    if (state.scene === 4) {
      if (game.phase === 'ready' || game.phase === 'won') {
        sound.play('click');
        startGame();
      } else if (game.phase === 'paused') {
        resumeGame();
      } else if (game.phase === 'playing') {
        pauseGame();
      }
      return;
    }

    const res = applySceneUse(state);
    if (state.scene === 5) {
      launchHeartConfetti();
      announce('Glitch celebrates with you!');
      return;
    }

    if (!res.changed) {
      sound.play('click');
      if (canAdvance(state)) announce('Ready to walk forward.');
      return;
    }

    if (state.scene === 0) triggerScene1Effect();
    else if (state.scene === 1) triggerScene2Effect();
    else if (state.scene === 2) triggerScene3Folder(res.uses - 1);
    else if (state.scene === 3) triggerScene4Bridge();
  }

  function petGlitch() {
    if (introPhase !== 'done') return;
    sound.play('purr');
    clearTimeout(petTimer);
    if (!reducedMotion()) {
      actor.classList.remove('is-hop', 'is-pet');
      void actor.offsetWidth;
      actor.classList.add('is-hop', 'is-pet');
    } else {
      actor.classList.add('is-pet');
    }
    petTimer = setTimeout(() => {
      actor.classList.remove('is-hop', 'is-pet');
    }, 900);
    announce('Glitch purrs.');
  }

  function jumpTo(targetIndex, { scroll = false } = {}) {
    if (introPhase !== 'done') {
      if (targetIndex === 0) {
        sound.play('click');
        if (scroll) {
          stageShell.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
        }
        finishIntro({ skipped: true });
      } else if (targetIndex > state.unlockedMax) {
        sound.play('error');
        announce('Finish earlier scenes first to unlock this chapter.');
      }
      return;
    }
    const prev = state.scene;
    const res = jumpToScene(state, targetIndex);
    if (!res.moved) {
      if (targetIndex > state.unlockedMax) {
        sound.play('error');
        announce('Finish earlier scenes first to unlock this chapter.');
      }
      return;
    }
    if (scroll) {
      stageShell.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
    }
    moveToScene(res.scene, prev);
  }

  /* ---------- Event wiring ---------- */

  btnFullscreen?.addEventListener('click', toggleFullscreen);
  introFloppyBtn?.addEventListener('click', startIntroBoot);
  introPlayHereBtn?.addEventListener('click', startIntroBoot);
  introPlayFsBtn?.addEventListener('click', () => {
    void startIntroFullScreen();
  });
  introSkipBtn?.addEventListener('click', skipIntro);

  function handleNativeFullscreenChange() {
    if (getNativeFullscreenEl() !== stageShell && fallbackFullscreen) return;
    fallbackFullscreen = false;
    syncFullscreenUi({ notify: true });
  }
  document.addEventListener('fullscreenchange', handleNativeFullscreenChange);
  document.addEventListener('webkitfullscreenchange', handleNativeFullscreenChange);

  btnPrev.addEventListener('click', handlePrev);
  btnNext.addEventListener('click', handleNext);
  btnUse.addEventListener('click', handleUse);
  actor.addEventListener('click', petGlitch);

  crtProp.addEventListener('click', () => {
    if (state.scene === 0) handleUse();
  });
  lanternBtn.addEventListener('click', () => {
    if (state.scene === 1) handleUse();
  });
  folderButtons.forEach((btn, idx) => {
    btn.addEventListener('click', () => {
      if (state.scene !== 2) return;
      if (idx === state.uses[2]) handleUse();
      else if (idx > state.uses[2]) handleUse();
    });
  });
  bridgeBtn.addEventListener('click', () => {
    if (state.scene === 3) handleUse();
  });

  gameStartBtn.addEventListener('click', () => {
    if (state.scene !== 4) return;
    if (game.phase === 'paused') resumeGame();
    else {
      sound.play('click');
      startGame();
    }
  });
  gamePauseBtn.addEventListener('click', () => pauseGame());

  dotButtons.forEach((btn, idx) => {
    btn.addEventListener('click', () => jumpTo(idx));
  });
  chapterButtons.forEach((btn, idx) => {
    btn.addEventListener('click', () => jumpTo(idx, { scroll: true }));
  });

  // Hold < or > buttons to steer box while playing Scene 5
  const bindHold = (btn, dir) => {
    btn.addEventListener('pointerdown', () => {
      if (state.scene === 4 && game.phase === 'playing') keysHeld[dir] = true;
    });
    const stop = () => { keysHeld[dir] = false; };
    btn.addEventListener('pointerup', stop);
    btn.addEventListener('pointerleave', stop);
    btn.addEventListener('pointercancel', stop);
  };
  bindHold(btnPrev, 'left');
  bindHold(btnNext, 'right');

  // Swipe left/right on stage OR drag catcher in Scene 5
  let swipeStart = null;
  let draggingCatcher = false;

  function moveCatcherToClientX(clientX) {
    const rect = gameArena.getBoundingClientRect();
    if (!rect.width) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    game.catcherX = Math.max(16, Math.min(92, pct));
    gameCatcherEl.style.left = `${game.catcherX}%`;
  }

  viewport.addEventListener('pointerdown', (event) => {
    if (introPhase !== 'done') return;
    if (state.scene === 4 && game.phase === 'playing') {
      if (event.target.closest('button')) return;
      draggingCatcher = true;
      moveCatcherToClientX(event.clientX);
      return;
    }
    if (event.target.closest('button, a')) return;
    swipeStart = { x: event.clientX, y: event.clientY };
  });

  viewport.addEventListener('pointermove', (event) => {
    if (state.scene === 4 && game.phase === 'playing') {
      if (event.pointerType === 'mouse' || draggingCatcher) {
        moveCatcherToClientX(event.clientX);
      }
    }
  });

  window.addEventListener('pointerup', (event) => {
    draggingCatcher = false;
    if (!swipeStart) return;
    const dx = event.clientX - swipeStart.x;
    const dy = event.clientY - swipeStart.y;
    swipeStart = null;
    if (introPhase !== 'done') return;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0) handleNext();
      else handlePrev();
    }
  });

  window.addEventListener('pointercancel', () => {
    draggingCatcher = false;
    swipeStart = null;
  });

  function isStageActive() {
    const active = document.activeElement;
    if (active && stageShell.contains(active)) return true;
    const rect = stageShell.getBoundingClientRect();
    return rect.bottom > 80 && rect.top < window.innerHeight - 80;
  }

  window.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || isTyping(event) || hasModifier(event)) return;

    if (event.key === 'Escape' && isFullscreenActive()) {
      if (fallbackFullscreen) {
        event.preventDefault();
        sound.play('click');
        void exitFullscreen();
      }
      return;
    }

    if (!isStageActive() && !isFullscreenActive()) return;

    const key = event.key.toLowerCase();

    if (key === 'f') {
      event.preventDefault();
      toggleFullscreen();
      return;
    }

    if (introPhase !== 'done') {
      if (event.key === ' ' || event.key === 'Enter') {
        if (event.target instanceof Element && event.target.closest('button, a, input, select, textarea, summary')) {
          return;
        }
        event.preventDefault();
        if (introPhase === 'waiting') startIntroBoot();
      } else if (event.key === 'ArrowDown' || key === 's') {
        if (introPhase === 'waiting') {
          event.preventDefault();
          startIntroBoot();
        }
      }
      return;
    }

    const playing = state.scene === 4 && game.phase === 'playing';

    if (playing) {
      if (event.key === 'ArrowLeft' || key === 'a') {
        event.preventDefault();
        keysHeld.left = true;
      } else if (event.key === 'ArrowRight' || key === 'd') {
        event.preventDefault();
        keysHeld.right = true;
      } else if (event.key === 'Escape' || key === 'p') {
        event.preventDefault();
        pauseGame();
      }
      return;
    }

    if (event.key === 'ArrowLeft' || key === 'a') {
      event.preventDefault();
      handlePrev();
    } else if (event.key === 'ArrowRight' || key === 'd') {
      event.preventDefault();
      handleNext();
    } else if (event.key === 'ArrowDown' || key === 's') {
      event.preventDefault();
      handleUse();
    } else if (event.key === ' ' || event.key === 'Enter') {
      if (event.target instanceof Element && event.target.closest('button, a, input, select, textarea, summary')) {
        return;
      }
      event.preventDefault();
      handleUse();
    } else if ((event.key === 'Escape' || key === 'p') && state.scene === 4 && game.phase === 'paused') {
      event.preventDefault();
      resumeGame();
    }
  });

  window.addEventListener('keyup', (event) => {
    const key = event.key.toLowerCase();
    if (event.key === 'ArrowLeft' || key === 'a') keysHeld.left = false;
    if (event.key === 'ArrowRight' || key === 'd') keysHeld.right = false;
  });

  window.addEventListener('blur', () => {
    keysHeld.left = false;
    keysHeld.right = false;
  });

  // Initial sync (never play sound on load)
  if (btnFullscreen) btnFullscreen.hidden = false;
  syncFullscreenUi();
  renderGameHud();
  renderBanner(`catch ${game.target} toys! dodge chips!`, 'press v to play', true);
  updatePiecesHud();
  updateNavigationUi();
  updateControls();
  showCaption(
    introPhase !== 'done'
      ? 'an old pink computer hums on a dark desk. insert the disk?'
      : getCaptionForScene(state, 0),
    { instant: true },
  );
}

if (typeof document !== 'undefined') {
  initStoryPage();
}
