// The lost box: a cozy sorting corner below Lost & found on the home page.
// Visitor lost addresses appear first as pink floppies, followed by six stray desk bits.

import { $, $$, el, reducedMotion, isTyping, hasModifier } from '../lib/dom.js';
import { lostList } from '../lib/store.js';
import { guessRoute, displayPath } from '../core/guess.js';
import { sound } from '../lib/sound.js';

export const CUBBIES = [
  { id: 'home', label: 'home', path: '/', hint: 'home' },
  { id: 'story', label: 'story', path: '/story/', hint: 'the story' },
  { id: 'manual', label: 'manual', path: '/#play', hint: 'the manual' },
  { id: 'bin', label: 'recycle bin', path: null, hint: 'the recycle bin' },
];

const CUBBY_BY_ID = Object.fromEntries(CUBBIES.map((cubby) => [cubby.id, cubby]));

export const DEFAULT_ITEMS = [
  {
    id: 'default:any-key',
    label: 'the any key',
    sticker: 'key',
    cubby: 'manual',
    doneLine: 'back where it belongs.',
  },
  {
    id: 'default:semicolon',
    label: 'a missing ;',
    sticker: 'chip',
    cubby: 'bin',
    doneLine: 'swept into the bin. syntax forgiven.',
  },
  {
    id: 'default:manual-404',
    label: 'page 404 of the manual',
    sticker: 'manual',
    cubby: 'manual',
    doneLine: 'tucked back into the manual.',
  },
  {
    id: 'default:sock',
    label: 'one sock',
    sticker: 'yarn',
    cubby: 'bin',
    doneLine: 'binned. the other one is in another dimension.',
  },
  {
    id: 'default:way-home',
    label: 'the way home',
    sticker: 'map-disk',
    cubby: 'story',
    doneLine: 'back where it belongs.',
  },
  {
    id: 'default:last-tab',
    label: 'your last open tab',
    sticker: 'folder',
    cubby: 'home',
    doneLine: 'back where it belongs.',
  },
];

/** Matches a lost address to one of the shelf cubbies, defaulting to Home (`/`). */
export function cubbyForAddress(address) {
  const guessed = guessRoute(String(address || '/'));
  const matched = CUBBIES.find((cubby) => cubby.path && cubby.path === guessed.route?.path);
  return matched ? matched.id : 'home';
}

/** Builds the sorted item list: visitor's lost addresses first, then funny default bits. */
export function buildLostBoxItems(entries = []) {
  const visitorItems = [];
  const seenIds = new Set();

  for (let i = 0; i < entries.length; i += 1) {
    const entry = entries[i];
    if (!entry || typeof entry.path !== 'string' || !entry.path.trim()) continue;
    const cubby = cubbyForAddress(entry.path);
    const routePath = CUBBY_BY_ID[cubby]?.path || '/';
    const label = displayPath(entry.path, 32);
    let id = `lost:${entry.no ?? i}:${entry.href ?? entry.path}`;
    if (seenIds.has(id)) id = `${id}:${i}`;
    seenIds.add(id);

    visitorItems.push({
      id,
      rawPath: entry.path,
      label,
      sticker: 'floppy-pink',
      cubby,
      routePath,
      visitor: true,
      doneLine: 'back where it belongs.',
    });
  }

  return [...visitorItems, ...DEFAULT_ITEMS.map((item) => ({ ...item, visitor: false }))];
}

/** Gentle hint line when an item is tried in the wrong cubby. */
export function wrongCubbyHint(expectedCubbyId, repeat = false) {
  const cubby = CUBBY_BY_ID[expectedCubbyId];
  const target = cubby ? cubby.hint : 'somewhere else';
  return repeat ? `not there. maybe ${target}?` : `hm. maybe ${target}?`;
}

function initLostBox() {
  const root = $('#lostbox');
  const app = $('#lostbox-app');
  if (!root || !app) return;

  const itemsEl = $('#lostbox-items', app);
  const emptyEl = $('#lostbox-empty', app);
  const resetBtn = $('#lostbox-reset', app);
  const lineEl = $('#lostbox-line', app);
  const bubbleEl = $('.lostbox-bubble', app);
  const cubbyEls = $$('.cubby', app);
  const cubbyBtns = $$('.cubby-btn', app);
  const forgetBtn = $('#forget');

  if (!itemsEl || !emptyEl || !resetBtn || !lineEl || !bubbleEl || !cubbyEls.length) return;

  let items = buildLostBoxItems(lostList());
  const sortedIds = new Set();
  let selectedId = null;
  let dragState = null;
  let suppressClickId = null;
  const hopTimers = new WeakMap();

  app.hidden = false;

  function setLine(text, mode = 'normal') {
    lineEl.classList.toggle('is-idle', mode === 'idle');
    lineEl.classList.toggle('is-hint', mode === 'hint');
    lineEl.classList.toggle('is-done', mode === 'done');
    bubbleEl.classList.toggle('is-done', mode === 'done');
    lineEl.textContent = text;
  }

  function findItemButton(itemId) {
    return $$('.lostbox-item', itemsEl).find((btn) => btn.dataset.itemId === itemId) || null;
  }

  function syncHeldUi() {
    app.classList.toggle('has-held', Boolean(selectedId));
    for (const btn of $$('.lostbox-item', itemsEl)) {
      const picked = btn.dataset.itemId === selectedId;
      btn.setAttribute('aria-pressed', String(picked));
      btn.classList.toggle('is-picked', picked);
    }
  }

  function updateEmptyState() {
    const hasUnsorted = items.some((item) => !sortedIds.has(item.id));
    itemsEl.hidden = !hasUnsorted;
    emptyEl.hidden = hasUnsorted;
    return !hasUnsorted;
  }

  function createItemButton(item) {
    const btn = el(
      'button',
      {
        class: item.visitor ? 'lostbox-item is-visitor' : 'lostbox-item',
        type: 'button',
        'data-item-id': item.id,
        'data-own-sound': true,
        'aria-pressed': 'false',
        'aria-label': item.visitor ? `pick up lost address ${item.rawPath}` : `pick up ${item.label}`,
        title: item.visitor && item.rawPath !== item.label ? item.rawPath : null,
      },
      [
        el('img', {
          class: 'lostbox-item-pic',
          src: `/assets/img/stickers/${item.sticker}.webp`,
          alt: '',
          'aria-hidden': 'true',
          width: '42',
          height: '42',
          decoding: 'async',
        }),
        el('span', { class: 'lostbox-item-label', text: item.label }),
      ],
    );

    btn.addEventListener('animationend', () => {
      clearTimeout(hopTimers.get(btn));
      btn.classList.remove('is-hopping-back');
    });

    return btn;
  }

  function renderBoxItems() {
    const unsorted = items.filter((item) => !sortedIds.has(item.id));
    itemsEl.replaceChildren(...unsorted.map(createItemButton));
    syncHeldUi();
    updateEmptyState();
  }

  function triggerHopBack(btn) {
    if (!btn || reducedMotion()) return;
    clearTimeout(hopTimers.get(btn));
    btn.classList.remove('is-hopping-back');
    void btn.offsetWidth;
    btn.classList.add('is-hopping-back');
    const timer = setTimeout(() => btn.classList.remove('is-hopping-back'), 380);
    hopTimers.set(btn, timer);
  }

  function createCubbyChip(item) {
    return el(
      'li',
      {
        class: item.visitor ? 'cubby-chip is-visitor' : 'cubby-chip',
        'data-item-id': item.id,
      },
      [
        el('img', {
          class: 'cubby-chip-pic',
          src: `/assets/img/stickers/${item.sticker}.webp`,
          alt: '',
          'aria-hidden': 'true',
          width: '22',
          height: '22',
          decoding: 'async',
        }),
        el('span', {
          class: 'cubby-chip-label',
          text: item.label,
          title: item.visitor && item.rawPath !== item.label ? item.rawPath : null,
        }),
        item.visitor
          ? el('a', {
              class: 'cubby-go',
              href: item.routePath,
              text: 'go there ->',
              'aria-label': `go to ${item.routePath} for ${item.rawPath}`,
            })
          : null,
      ],
    );
  }

  function slideChipIn(chip, fromRect) {
    if (!chip || !fromRect || reducedMotion() || !fromRect.width) return;
    const toRect = chip.getBoundingClientRect();
    if (!toRect.width) return;

    const rawDx = (fromRect.left + fromRect.width / 2) - (toRect.left + toRect.width / 2);
    const minDx = Math.min(0, 8 - toRect.left);
    const maxDx = Math.max(0, document.documentElement.clientWidth - toRect.right - 8);
    const dx = Math.max(minDx, Math.min(maxDx, Math.max(-180, Math.min(180, Math.round(rawDx)))));
    const dy = Math.max(-140, Math.min(140, Math.round(fromRect.top - toRect.top)));
    chip.style.setProperty('--slide-x', `${dx}px`);
    chip.style.setProperty('--slide-y', `${dy}px`);
    chip.classList.add('is-sliding');

    const finish = () => chip.classList.remove('is-sliding');
    chip.addEventListener('animationend', finish, { once: true });
    setTimeout(finish, 320);
  }

  function togglePick(itemId) {
    const item = items.find((entry) => entry.id === itemId && !sortedIds.has(entry.id));
    if (!item) return;

    if (selectedId === itemId) {
      selectedId = null;
      sound.play('key');
      syncHeldUi();
      setLine(`put "${item.label}" back in the box.`, 'idle');
      return;
    }

    selectedId = itemId;
    sound.play('key');
    syncHeldUi();
    setLine(`picked up "${item.label}". pick a cubby.`, 'normal');
  }

  function placeInCubby(itemId, cubbyId, sourceRect = null) {
    const item = items.find((entry) => entry.id === itemId && !sortedIds.has(entry.id));
    if (!item) {
      sound.play('key');
      setLine('pick something from the box first.', 'idle');
      return;
    }

    const cubbyEl = cubbyEls.find((node) => node.dataset.cubby === cubbyId);
    const pileEl = cubbyEl ? $('.cubby-pile', cubbyEl) : null;
    if (!cubbyEl || !pileEl) return;

    const itemBtn = findItemButton(item.id);

    if (item.cubby !== cubbyId) {
      selectedId = null;
      syncHeldUi();
      sound.play('step');
      triggerHopBack(itemBtn);
      const firstHint = wrongCubbyHint(item.cubby, false);
      const hint = lineEl.textContent === firstHint ? wrongCubbyHint(item.cubby, true) : firstHint;
      setLine(hint, 'hint');
      return;
    }

    const fromRect = sourceRect || itemBtn?.getBoundingClientRect() || null;
    sortedIds.add(item.id);
    if (selectedId === item.id) selectedId = null;
    itemBtn?.remove();
    syncHeldUi();

    const chip = createCubbyChip(item);
    pileEl.append(chip);
    slideChipIn(chip, fromRect);

    const isEmpty = updateEmptyState();
    if (isEmpty) {
      sound.play('win');
      setLine('box empty. glitch is proud of you.', 'done');
    } else {
      sound.play('catch');
      setLine(item.doneLine || 'back where it belongs.', 'normal');
    }
  }

  function resetBox() {
    sound.play('whoosh');
    sortedIds.clear();
    selectedId = null;
    items = buildLostBoxItems(lostList());
    for (const cubbyEl of cubbyEls) {
      $('.cubby-pile', cubbyEl)?.replaceChildren();
    }
    renderBoxItems();
    setLine('everything is back in the box. take your time.', 'idle');
    $('.lostbox-item', itemsEl)?.focus();
  }

  function syncVisitorAddresses() {
    const wasEmpty = items.every((item) => sortedIds.has(item.id));
    const nextItems = buildLostBoxItems(lostList());
    const currentVisitorIds = items.filter((item) => item.visitor).map((item) => item.id);
    const nextVisitorIds = nextItems.filter((item) => item.visitor).map((item) => item.id);

    const unchanged =
      currentVisitorIds.length === nextVisitorIds.length &&
      currentVisitorIds.every((id, idx) => id === nextVisitorIds[idx]);
    if (unchanged) return;

    const nextIds = new Set(nextItems.map((item) => item.id));
    for (const id of [...sortedIds]) {
      if (!nextIds.has(id)) {
        sortedIds.delete(id);
        for (const cubbyEl of cubbyEls) {
          for (const chip of $$('.cubby-chip', cubbyEl)) {
            if (chip.dataset.itemId === id) chip.remove();
          }
        }
      }
    }

    if (selectedId && !nextIds.has(selectedId)) selectedId = null;
    items = nextItems;
    renderBoxItems();

    const nowEmpty = items.every((item) => sortedIds.has(item.id));
    if (!wasEmpty && nowEmpty) {
      setLine('box empty. glitch is proud of you.', 'done');
    } else if (wasEmpty && !nowEmpty) {
      setLine('pick something from the box, then pick a cubby.', 'idle');
    }
  }

  function cubbyAtPoint(x, y) {
    const hit = document.elementFromPoint(x, y);
    return hit instanceof Element ? hit.closest('.cubby') : null;
  }

  function clearDragVisuals(state) {
    if (!state) return;
    state.ghost?.remove();
    state.btn?.classList.remove('is-dragging');
    for (const cubbyEl of cubbyEls) cubbyEl.classList.remove('is-drop-target');
  }

  function makeGhost(item) {
    return el('div', { class: 'lostbox-ghost', 'aria-hidden': 'true' }, [
      el('img', {
        src: `/assets/img/stickers/${item.sticker}.webp`,
        alt: '',
        width: '28',
        height: '28',
      }),
      el('span', { text: item.label }),
    ]);
  }

  itemsEl.addEventListener('click', (event) => {
    const btn = event.target instanceof Element ? event.target.closest('.lostbox-item') : null;
    if (!btn) return;
    if (suppressClickId === btn.dataset.itemId) {
      suppressClickId = null;
      return;
    }
    togglePick(btn.dataset.itemId);
  });

  itemsEl.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'touch' || event.button !== 0) return;
    const btn = event.target instanceof Element ? event.target.closest('.lostbox-item') : null;
    if (!btn) return;
    dragState = {
      itemId: btn.dataset.itemId,
      btn,
      startX: event.clientX,
      startY: event.clientY,
      active: false,
      ghost: null,
    };
  });

  window.addEventListener('pointermove', (event) => {
    if (!dragState) return;

    if (!dragState.active) {
      const dist = Math.hypot(event.clientX - dragState.startX, event.clientY - dragState.startY);
      if (dist < 8) return;

      const item = items.find((entry) => entry.id === dragState.itemId && !sortedIds.has(entry.id));
      if (!item) {
        dragState = null;
        return;
      }

      dragState.active = true;
      if (selectedId !== item.id) {
        selectedId = item.id;
        sound.play('key');
        syncHeldUi();
        setLine(`dragging "${item.label}". drop on a cubby.`, 'normal');
      }
      dragState.btn.classList.add('is-dragging');
      dragState.ghost = makeGhost(item);
      document.body.append(dragState.ghost);
    }

    if (dragState.ghost) {
      dragState.ghost.style.left = `${event.clientX}px`;
      dragState.ghost.style.top = `${event.clientY}px`;
    }

    const over = cubbyAtPoint(event.clientX, event.clientY);
    for (const cubbyEl of cubbyEls) {
      cubbyEl.classList.toggle('is-drop-target', cubbyEl === over);
    }
  });

  window.addEventListener('pointerup', (event) => {
    if (!dragState) return;
    const current = dragState;
    dragState = null;
    if (!current.active) return;

    clearDragVisuals(current);

    suppressClickId = current.itemId;
    setTimeout(() => {
      if (suppressClickId === current.itemId) suppressClickId = null;
    }, 60);

    const dropCubby = cubbyAtPoint(event.clientX, event.clientY);
    if (dropCubby) {
      placeInCubby(current.itemId, dropCubby.dataset.cubby, {
        left: event.clientX - 24,
        top: event.clientY - 24,
        width: 48,
        height: 48,
      });
    } else {
      selectedId = null;
      syncHeldUi();
      setLine('put back in the box.', 'idle');
    }
  });

  const cancelDrag = () => {
    if (!dragState) return;
    clearDragVisuals(dragState);
    dragState = null;
  };
  window.addEventListener('pointercancel', cancelDrag);
  window.addEventListener('blur', cancelDrag);

  for (const btn of cubbyBtns) {
    btn.addEventListener('click', () => {
      placeInCubby(selectedId, btn.dataset.cubby);
    });
  }

  resetBtn.addEventListener('click', resetBox);

  app.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || isTyping(event) || hasModifier(event)) return;
    if (event.key === 'Escape' && selectedId) {
      event.preventDefault();
      const item = items.find((entry) => entry.id === selectedId);
      selectedId = null;
      syncHeldUi();
      sound.play('key');
      setLine(item ? `put "${item.label}" back in the box.` : 'put back in the box.', 'idle');
    }
  });

  if (forgetBtn) {
    forgetBtn.addEventListener('click', () => queueMicrotask(syncVisitorAddresses));
  }
  addEventListener('pageshow', syncVisitorAddresses);
  addEventListener('storage', syncVisitorAddresses);

  renderBoxItems();
  setLine('pick something from the box, then pick a cubby.', 'idle');
}

if (typeof document !== 'undefined') {
  initLostBox();
}
