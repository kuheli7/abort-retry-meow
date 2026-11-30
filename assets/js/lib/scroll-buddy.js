// When the sleeping Glitch on the monitor scrolls out of sight, they hop down and walk along the
// bottom of the screen with you: walking while you scroll, sitting when you stop. Still one cat:
// the walker only shows while the monitor Glitch is off screen. Off under reduced motion.

import { reducedMotion } from './dom.js';

export function scrollBuddy(homeCat) {
  if (!homeCat || reducedMotion() || !('IntersectionObserver' in window)) return;

  const buddy = document.createElement('div');
  buddy.className = 'scroll-buddy';
  buddy.setAttribute('aria-hidden', 'true');
  buddy.append(Object.assign(document.createElement('span'), { className: 'buddy-sprite' }));
  document.body.append(buddy);

  let away = false;
  let lastY = scrollY;
  let stopTimer = 0;

  const place = () => {
    const room = document.documentElement.scrollHeight - innerHeight;
    const progress = room > 0 ? Math.min(1, scrollY / room) : 0;
    const span = innerWidth - buddy.offsetWidth - 28;
    buddy.style.setProperty('--x', `${Math.round(8 + progress * span)}px`);
  };

  new IntersectionObserver(([entry]) => {
    away = !entry.isIntersecting;
    buddy.classList.toggle('is-out', away);
    place();
  }).observe(homeCat);

  addEventListener(
    'scroll',
    () => {
      const y = scrollY;
      if (y !== lastY) buddy.style.setProperty('--face', y > lastY ? '1' : '-1');
      lastY = y;
      if (!away) return;
      place();
      buddy.classList.add('is-walking');
      clearTimeout(stopTimer);
      stopTimer = setTimeout(() => buddy.classList.remove('is-walking'), 280);
    },
    { passive: true },
  );
  addEventListener('resize', place, { passive: true });
}
