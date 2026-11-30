// The room picture comes alive on wide screens: a short silent loop of the same
// room (lantern flicker, leaves, stars) laid over the still picture. Phones,
// reduced motion and data saver keep the still picture.
export function liveRoom(room) {
  if (!room) return;
  const wide = matchMedia('(min-width: 40.01rem)').matches;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saveData = navigator.connection?.saveData;
  const slow = /(^|-)2g|3g/.test(navigator.connection?.effectiveType || '');
  if (!wide || still || saveData || slow) return;

  // Load the loop only after the page itself has finished, so the escape links come first.
  const start = () => (window.requestIdleCallback || setTimeout)(() => mountVideo(room), { timeout: 2500 });
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start, { once: true });
}

function mountVideo(room) {
  const video = document.createElement('video');
  video.className = 'room-live';
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.setAttribute('aria-hidden', 'true');
  video.setAttribute('preload', 'auto');
  video.poster = '/assets/img/room/wide.webp';
  for (const [src, type] of [['/assets/video/room-live.webm', 'video/webm'], ['/assets/video/room-live.mp4', 'video/mp4']]) {
    const source = document.createElement('source');
    source.src = src;
    source.type = type;
    video.append(source);
  }
  video.addEventListener('playing', () => video.classList.add('is-playing'), { once: true });
  room.prepend(video);
  video.play().catch(() => video.remove());
}
