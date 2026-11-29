import { el, reducedMotion } from '../lib/dom.js';

const images = new Map();
function loadStrip(pose) {
  if (!images.has(pose)) {
    const image = new Image();
    image.src = `/assets/img/runner/${pose}.webp`;
    images.set(pose, image.decode().catch(() => images.delete(pose)));
  }
  return images.get(pose);
}

function centerOf(element) {
  const box = element.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
}

function place(element, point, centered = false) {
  element.style.transform = `translate3d(${point.x}px, ${point.y}px, 0)${centered ? ' translate(-50%, -50%)' : ''}`;
}

/** Runs one mouse driver. Its launch button doubles as the recall button. */
export function runMouse(event, hero, { onCatch, onReturn }) {
  const launch = event.currentTarget;
  const label = launch.textContent;
  const listeners = new AbortController();
  const { signal } = listeners;
  const sprite = el('span', { class: 'mouse-runner', 'data-pose': 'idle', 'aria-hidden': 'true' });
  const mouse = el('span', { class: 'mouse-target', 'aria-hidden': 'true' });
  const position = centerOf(hero);
  position.x = Math.max(24, Math.min(innerWidth - 24, position.x));
  position.y = Math.max(24, Math.min(innerHeight - 24, position.y));
  let target = event.detail ? { x: event.clientX, y: event.clientY } : centerOf(launch);
  let focused = event.detail ? null : launch;
  let locked = false;
  let caught = false;
  let frame = 0;
  let timer = 0;

  launch.textContent = 'Recall Glitch (Esc)';
  function recall() {
    if (signal.aborted) return;
    listeners.abort();
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    mouse.remove();
    sprite.remove();
    hero.classList.remove('mouse-away');
    launch.textContent = label;
    onReturn(caught);
  }

  function aim(point) {
    if (locked || caught) return;
    target = {
      x: Math.max(12, Math.min(innerWidth - 12, point.x)),
      y: Math.max(20, Math.min(innerHeight - 15, point.y)),
    };
    place(mouse, target);
  }

  const aimPointer = (e) => {
    focused = null;
    aim({ x: e.clientX, y: e.clientY });
  };
  const aimFocus = () => {
    if (focused?.isConnected) aim(centerOf(focused));
  };
  window.addEventListener('pointermove', aimPointer, { signal, passive: true });
  window.addEventListener('pointerdown', aimPointer, { signal, passive: true });
  document.addEventListener('focusin', (e) => {
    focused = e.target;
    aimFocus();
  }, { signal });
  window.addEventListener('scroll', aimFocus, { signal, passive: true });
  window.addEventListener('resize', () => focused ? aimFocus() : aim(target), { signal });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      recall();
    }
  }, { signal });
  window.addEventListener('click', (e) => {
    if (e.target === launch) {
      // This click recalls the cat. Keep the same click from launching them again.
      e.stopPropagation();
      e.preventDefault();
    } else if (e.pointerType === 'touch' && !caught) {
      aimPointer(e);
      return;
    }
    recall();
  }, { capture: true, signal });
  window.addEventListener('pagehide', recall, { signal });

  function catchMouse(still) {
    caught = true;
    mouse.remove();
    place(sprite, target, true);
    sprite.dataset.pose = still ? 'caught' : 'pounce';
    launch.textContent = 'Caught! Recall Glitch';
    onCatch();
    timer = setTimeout(() => {
      sprite.dataset.pose = 'caught';
      timer = setTimeout(recall, 1200);
    }, still ? 0 : 400);
  }

  const poses = reducedMotion() ? ['caught'] : ['idle', 'run', 'runup', 'rundown', 'pounce', 'caught'];
  Promise.all(poses.map(loadStrip)).then(() => {
    if (signal.aborted) return;
    hero.classList.add('mouse-away');
    aim(target);
    place(sprite, position, true);
    document.body.append(mouse, sprite);
    if (reducedMotion()) return catchMouse(true);

    const start = performance.now();
    let last = start;
    function step(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (reducedMotion()) return catchMouse(true);
      // After four seconds the mouse freezes so even a restless pointer is catchable.
      if (now - start > 4000) locked = true;
      if (now - start >= 180) {
        const dx = target.x - position.x;
        const dy = target.y - position.y;
        const distance = Math.hypot(dx, dy);
        const stride = dt * Math.max(360, Math.hypot(innerWidth, innerHeight) * 0.5);
        if (distance <= Math.max(stride, 10)) return catchMouse(false);
        const sideways = Math.abs(dx) >= Math.abs(dy);
        sprite.dataset.pose = sideways ? 'run' : dy < 0 ? 'runup' : 'rundown';
        sprite.style.setProperty('--facing', sideways && dx < 0 ? '-1' : '1');
        position.x += dx / distance * stride;
        position.y += dy / distance * stride;
        place(sprite, position, true);
      }
      frame = requestAnimationFrame(step);
    }
    frame = requestAnimationFrame(step);
  });
}
