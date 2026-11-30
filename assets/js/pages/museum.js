// Error museum: 7 framed HTTP exhibits that behave like their status codes.

import { $, el, reducedMotion } from '../lib/dom.js';
import { sound } from '../lib/sound.js';

export const POKE_LIMIT = 3;
export const POKE_WINDOW_MS = 3500;
export const COOLDOWN_MS = 5000;

export function createMuseumState() {
  return {
    clicks200: 0,
    tries301: 0,
    slot301: 1,
    found404: false,
    pokes429: [],
    cooldownUntil: 0,
    crashed: false,
  };
}

export function record200Click(state) {
  state.clicks200 += 1;
  if (state.clicks200 >= 5) {
    return { count: state.clicks200, fine: true, line: 'ok fine.' };
  }
  const calmLines = [
    'still ok.',
    'everything is still working.',
    'yep. still 200.',
    'nothing broken here.',
  ];
  return {
    count: state.clicks200,
    fine: false,
    line: calmLines[(state.clicks200 - 1) % calmLines.length],
  };
}

export function advance301Move(state) {
  state.tries301 += 1;
  if (state.tries301 === 1) {
    const fromSlot = state.slot301;
    state.slot301 = 7;
    return { moved: true, settled: false, fromSlot, toSlot: 7 };
  }
  if (state.tries301 === 2) {
    const fromSlot = state.slot301;
    state.slot301 = 8;
    return { moved: true, settled: false, fromSlot, toSlot: 8 };
  }
  return { moved: false, settled: true, fromSlot: state.slot301, toSlot: state.slot301 };
}

export function record429Poke(state, nowMs) {
  if (nowMs < state.cooldownUntil) {
    return { limited: true, cooling: true, count: POKE_LIMIT, remainingMs: state.cooldownUntil - nowMs };
  }
  state.pokes429 = state.pokes429.filter((t) => nowMs - t <= POKE_WINDOW_MS);
  state.pokes429.push(nowMs);
  if (state.pokes429.length >= POKE_LIMIT) {
    state.pokes429 = [];
    state.cooldownUntil = nowMs + COOLDOWN_MS;
    return { limited: true, cooling: false, count: POKE_LIMIT, remainingMs: COOLDOWN_MS };
  }
  return { limited: false, cooling: false, count: state.pokes429.length, remainingMs: 0 };
}

function initMuseum() {
  const section = $('#museum');
  if (!section) return;

  const wallEl = $('#museum-wall', section);
  const liveEl = $('#museum-live', section);
  const crashEl = $('#museum-crash', section);
  const restartBtn = $('#museum-restart', section);

  const btn200 = $('#btn-200', section);
  const gag200 = $('#gag-200', section);
  const hearts200 = $('#hearts-200', section);

  const exhibit301 = $('#exhibit-301', section);
  const btn301 = $('#btn-301', section);
  const gag301 = $('#gag-301', section);

  const exhibit404 = $('#exhibit-404', section);
  const art404 = $('#art-404', section);
  const pic404 = $('#pic-404', section);
  const gag404 = $('#gag-404', section);
  const peek404Btn = $('#about-404-peek');

  const btn410 = $('#btn-410', section);
  const gag410 = $('#gag-410', section);
  const tumble410 = $('#tumbleweed-410', section);

  const btn418 = $('#btn-418', section);
  const gag418 = $('#gag-418', section);
  const steam418 = $('#teapot-steam', section);

  const btn429 = $('#btn-429', section);
  const gag429 = $('#gag-429', section);
  const cooldown429 = $('#cooldown-429', section);
  const cooldownFill429 = $('#cooldown-fill-429', section);

  const btn500 = $('#btn-500', section);
  const gag500 = $('#gag-500', section);

  if (!wallEl || !liveEl) return;

  // Reveal JS-dependent controls and the peeking 404 corner in #about
  if (btn418) btn418.hidden = false;
  if (btn429) btn429.hidden = false;
  if (btn500) btn500.hidden = false;
  if (peek404Btn) peek404Btn.hidden = false;

  const state = createMuseumState();
  let tumbleTimer = 0;
  let cooldownInterval = 0;
  let flyTimer = 0;
  let slide301Timer = 0;

  function sayLive(text) {
    liveEl.textContent = text;
  }

  function getSlotEl(index) {
    return $(`.museum-slot[data-slot="${index}"]`, wallEl);
  }

  function spawn200Hearts() {
    if (!hearts200) return;
    hearts200.replaceChildren();
    const still = reducedMotion();
    const spots = [28, 50, 72];
    spots.forEach((leftPct, idx) => {
      const heart = el('img', {
        class: 'burst-heart',
        src: '/assets/img/stickers/heart-full.webp',
        alt: '',
        'aria-hidden': 'true',
        decoding: 'async',
      });
      heart.style.left = `${leftPct}%`;
      if (still) {
        heart.style.bottom = `${10 + idx * 8}px`;
      } else {
        heart.style.animationDelay = `${idx * 100}ms`;
        setTimeout(() => heart.remove(), 1200 + idx * 100);
      }
      hearts200.append(heart);
    });
  }

  function makeMovedStub() {
    return el('div', { class: 'moved-stub' }, [
      el('p', { class: 'moved-note', text: 'moved ->' }),
      el('button', {
        class: 'follow-btn',
        type: 'button',
        'data-own-sound': true,
        text: 'follow ->',
        'aria-label': 'Follow redirect to 301 Moved Permanently',
        onclick: () => {
          sound.play('key');
          btn301?.focus({ preventScroll: false });
          sayLive('followed redirect to 301 exhibit.');
        },
      }),
    ]);
  }

  function reveal404InFrame() {
    if (!exhibit404 || !pic404 || !gag404) return;
    exhibit404.classList.remove('is-missing');
    exhibit404.classList.add('is-found');
    pic404.hidden = false;
    gag404.textContent = 'found. like you will be.';
    sayLive('404 exhibit flew back to its frame: found. like you will be.');
  }

  function clear429Cooldown() {
    clearInterval(cooldownInterval);
    cooldownInterval = 0;
    state.cooldownUntil = 0;
    state.pokes429 = [];
    if (btn429) {
      btn429.removeAttribute('aria-disabled');
      btn429.textContent = 'poke';
    }
    if (cooldown429) cooldown429.hidden = true;
    if (cooldownFill429) cooldownFill429.style.width = '100%';
  }

  /* ---------- Exhibit 200 OK ---------- */
  btn200?.addEventListener('click', () => {
    if (state.crashed) return;
    const res = record200Click(state);
    if (gag200) gag200.textContent = res.line;
    if (res.fine) {
      sound.play('heart');
      spawn200Hearts();
      sayLive('200 ok: ok fine. a few hearts popped out.');
    } else {
      sound.play('click');
      sayLive(`200 ok: ${res.line}`);
    }
  });

  /* ---------- Exhibit 301 Moved Permanently ---------- */
  btn301?.addEventListener('click', () => {
    if (state.crashed || !exhibit301) return;
    const res = advance301Move(state);
    if (res.moved) {
      const fromEl = getSlotEl(res.fromSlot);
      const toEl = getSlotEl(res.toSlot);
      if (fromEl && toEl) {
        sound.play('whoosh');
        fromEl.classList.remove('is-spare');
        toEl.classList.remove('is-spare');
        toEl.classList.add('is-occupied');
        toEl.replaceChildren(exhibit301);
        fromEl.replaceChildren(makeMovedStub());
        if (gag301) {
          gag301.textContent =
            res.toSlot === 7 ? 'moved to another frame!' : 'moved again! one more try...';
        }
        if (!reducedMotion()) {
          clearTimeout(slide301Timer);
          exhibit301.classList.remove('is-sliding-in');
          void exhibit301.offsetWidth;
          exhibit301.classList.add('is-sliding-in');
          slide301Timer = setTimeout(() => exhibit301.classList.remove('is-sliding-in'), 360);
        }
        btn301.focus({ preventScroll: true });
        sayLive('301 moved permanently slid to a new frame. old frame says moved.');
      }
      return;
    }

    sound.play('catch');
    if (gag301) gag301.textContent = 'ok, i live here now.';
    sayLive('301 moved permanently stayed put: ok, i live here now.');
  });

  /* ---------- Exhibit 404 Not Found (peeking corner in #about) ---------- */
  peek404Btn?.addEventListener('click', () => {
    if (state.found404) return;
    state.found404 = true;
    const fromRect = peek404Btn.getBoundingClientRect();
    peek404Btn.hidden = true;
    sound.play('win');

    if (reducedMotion() || !art404) {
      exhibit404?.scrollIntoView({ behavior: 'auto', block: 'center' });
      reveal404InFrame();
      return;
    }

    const flyer = el('div', { class: 'flying-404-poster', 'aria-hidden': 'true' }, [
      el('img', {
        src: '/assets/img/stickers/map-disk.webp',
        alt: '',
        width: '48',
        height: '48',
      }),
      el('span', { text: '404' }),
    ]);
    flyer.style.left = `${Math.round(fromRect.left)}px`;
    flyer.style.top = `${Math.round(fromRect.top)}px`;
    document.body.append(flyer);

    exhibit404?.scrollIntoView({ behavior: 'smooth', block: 'center' });

    requestAnimationFrame(() => {
      const toRect = art404.getBoundingClientRect();
      const dx = Math.round(toRect.left + toRect.width / 2 - (fromRect.left + 58));
      const dy = Math.round(toRect.top + toRect.height / 2 - (fromRect.top + 48));
      flyer.style.transform = `translate(${dx}px, ${dy}px) rotate(-6deg) scale(1.05)`;
    });

    clearTimeout(flyTimer);
    flyTimer = setTimeout(() => {
      flyer.remove();
      reveal404InFrame();
    }, 640);
  });

  /* ---------- Exhibit 410 Gone ---------- */
  btn410?.addEventListener('click', () => {
    if (state.crashed) return;
    sound.play('whoosh');
    if (gag410) gag410.textContent = "it's gone. we are not getting it back.";
    if (tumble410) {
      tumble410.hidden = false;
      tumble410.classList.remove('is-rolling');
      void tumble410.offsetWidth;
      tumble410.classList.add('is-rolling');
      if (!reducedMotion()) {
        clearTimeout(tumbleTimer);
        tumbleTimer = setTimeout(() => {
          tumble410.hidden = true;
          tumble410.classList.remove('is-rolling');
        }, 1480);
      }
    }
    sayLive("410 gone: it's gone. we are not getting it back.");
  });

  /* ---------- Exhibit 418 I'm a teapot ---------- */
  btn418?.addEventListener('click', () => {
    if (state.crashed) return;
    sound.play('error');
    if (gag418) gag418.textContent = "can't brew coffee. i'm a teapot.";
    if (steam418) {
      steam418.hidden = false;
      if (!reducedMotion()) {
        steam418.style.animation = 'none';
        void steam418.offsetWidth;
        steam418.style.animation = '';
      }
    }
    sayLive('418 i am a teapot refused coffee. steam pixels spell no.');
  });

  /* ---------- Exhibit 429 Too Many Requests ---------- */
  btn429?.addEventListener('click', () => {
    if (state.crashed) return;
    const now = performance.now();
    const res = record429Poke(state, now);

    if (res.cooling) {
      sound.play('error');
      const secs = Math.max(1, Math.ceil(res.remainingMs / 1000));
      sayLive(`slow down. wait ${secs} more seconds.`);
      return;
    }

    if (!res.limited) {
      sound.play('key');
      if (gag429) gag429.textContent = `poked (${res.count}/${POKE_LIMIT}). careful...`;
      sayLive(`poked 429 (${res.count} of ${POKE_LIMIT}).`);
      return;
    }

    sound.play('error');
    if (gag429) gag429.textContent = 'slow down.';
    btn429.setAttribute('aria-disabled', 'true');
    if (cooldown429) cooldown429.hidden = false;
    if (cooldownFill429) cooldownFill429.style.width = '100%';
    sayLive('too many requests! slow down. 5 second cooldown started.');

    clearInterval(cooldownInterval);
    const stepMs = reducedMotion() ? 500 : 100;
    cooldownInterval = setInterval(() => {
      const rem = state.cooldownUntil - performance.now();
      if (rem <= 0) {
        clear429Cooldown();
        if (gag429) gag429.textContent = 'ok, ready for one gentle poke.';
        sayLive('429 cooldown finished. ready again.');
        return;
      }
      const pct = Math.max(0, Math.min(100, (rem / COOLDOWN_MS) * 100));
      if (cooldownFill429) cooldownFill429.style.width = `${pct.toFixed(1)}%`;
      btn429.textContent = `wait ${Math.ceil(rem / 1000)}s`;
    }, stepMs);
  });

  /* ---------- Exhibit 500 Internal Server Error ---------- */
  btn500?.addEventListener('click', () => {
    if (state.crashed) return;
    state.crashed = true;
    sound.play('error');
    wallEl.classList.add('is-crashed');
    if (crashEl) crashEl.hidden = false;
    restartBtn?.focus({ preventScroll: true });
    sayLive('500 internal server error! the museum had an internal error.');
  });

  restartBtn?.addEventListener('click', () => {
    state.crashed = false;
    sound.play('boot');
    wallEl.classList.remove('is-crashed');
    if (crashEl) crashEl.hidden = true;
    clear429Cooldown();
    if (gag429) gag429.textContent = 'one gentle poke at a time.';
    if (gag500) gag500.textContent = 'back online. please do not touch.';
    btn500?.focus({ preventScroll: true });
    sayLive('museum restarted. all exhibits are back in place.');
  });
}

if (typeof document !== 'undefined') {
  initMuseum();
}
