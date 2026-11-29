// Glitch on screen: one strip of frames per mood, a turn of the head toward you, and a crash.
// The pictures live in /assets/img/glitch/ and the frame timing lives in glitch.css.

// mood -> strip, or strip:frame for a single pose.
const MOODS = {
  neutral: 'idle',
  happy: 'caught',
  excited: 'pounce',
  confused: 'look:2',
  sulk: 'look:3',
  sleep: 'sleep',
  keyboard: 'keyboard',
  error: 'corrupted',
  hoodoff: 'hoodoff',
  whitedown: 'whitedown',
  whitesleep: 'whitesleep',
};

const FACING = { left: 0, right: 1 };
const STRIPS = ['idle', 'caught', 'look', 'pounce', 'sleep', 'keyboard', 'corrupted'];

/** Fetches every strip once the page is quiet, so a mood change never shows a blank cat. */
export function preloadStrips() {
  const load = () => {
    for (const name of STRIPS) new Image().src = `/assets/img/glitch/${name}.webp`;
  };
  if ('requestIdleCallback' in window) requestIdleCallback(load, { timeout: 2000 });
  else setTimeout(load, 600);
}

export class Cat {
  constructor(sprite) {
    this.sprite = sprite;
    this.mood = 'neutral';
    this.facing = null;
    this.moodTimer = 0;
    this.tearTimer = 0;
    sprite.setAttribute('aria-hidden', 'true');
    this.render();
  }

  /** Puts a strip on screen. Setting the same strip again replays it from the first frame. */
  show(anim, frame) {
    const { sprite } = this;
    if (sprite.dataset.anim === anim) {
      sprite.dataset.anim = '';
      void sprite.offsetWidth;
    }
    sprite.dataset.anim = anim;
    if (frame === undefined) sprite.style.removeProperty('--f');
    else sprite.style.setProperty('--f', frame);
  }

  render() {
    const [anim, frame] = (MOODS[this.mood] ?? MOODS.neutral).split(':');
    if (anim === 'idle' && this.facing) return this.show('look', FACING[this.facing]);
    this.show(anim, frame);
  }

  /** Changes mood; with `ms`, goes back to neutral afterwards. */
  setMood(mood, ms = 0) {
    clearTimeout(this.moodTimer);
    this.mood = mood;
    this.facing = null;
    this.render();
    if (ms) this.moodTimer = setTimeout(() => this.setMood('neutral'), ms);
  }

  /** Plays the hood-off sequence and settles into the white cat pose. */
  takeHoodOff(still = false) {
    clearTimeout(this.moodTimer);
    if (still) {
      this.setMood('whitedown');
      return;
    }
    this.setMood('hoodoff');
    this.moodTimer = setTimeout(() => {
      this.setMood('whitedown');
    }, 1150);
  }

  /** Turns toward a point on screen while sitting still. */
  lookAt(x) {
    if (this.mood !== 'neutral' || this.tearTimer) return;
    const box = this.sprite.getBoundingClientRect();
    const middle = box.left + box.width / 2;
    const facing = x < middle - box.width * 0.4 ? 'left' : x > middle + box.width * 0.4 ? 'right' : null;
    if (facing === this.facing) return;
    this.facing = facing;
    this.render();
  }

  lookAtElement(element) {
    const box = element.getBoundingClientRect();
    this.lookAt(box.left + box.width / 2);
  }

  /** Shows the corrupted picture torn into bands, then calls `done`. */
  tear(ms, done, still = false) {
    clearTimeout(this.tearTimer);
    clearTimeout(this.moodTimer);
    this.mood = 'error';
    this.show('corrupted');
    this.sprite.classList.add('tearing');
    this.sprite.classList.toggle('still', still);
    this.tearTimer = setTimeout(() => {
      this.tearTimer = 0;
      this.sprite.classList.remove('tearing', 'still');
      done?.();
    }, ms);
  }
}
