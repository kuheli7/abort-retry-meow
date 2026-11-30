// Glitch on screen: hooded WebP strips for error mode, plus inline pixel-art SVG
// for hood-down Glitch (recovered / sleeping on Home) and the hood-off sequence.

const SVG_NS = 'http://www.w3.org/2000/svg';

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

function svgNode(tag, attrs = {}, children = []) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  for (const child of children) node.append(child);
  return node;
}

/** Builds the inline pixel-art SVG layers for Glitch's hood-down & hood-off forms. */
function buildWhiteCatSvg() {
  const p = (d, fill, extra = {}) => svgNode('path', { d, fill, ...extra });

  // Sitting hood-down white cat with black hoodie bunched at collar and pink </> tag.
  const sitGroup = svgNode('g', { class: 'g-sit' }, [
    // Neon pink outer outline
    p(
      'M18 4h3v2h2v3h2v3h14V9h2V6h2V4h3v2h1v10h1v2h1v8h-1v3h-1v2h-2v2h1v2h2v3h3v1h2v4h-1v3h-2v2H19v-2h-1v-4h-1v-8h1v-3h-2v-3h-1v-8h1v-2h1V6h1z',
      '#ff7eb6',
    ),
    // Dark outline inside pink aura
    p(
      'M19 5h2v2h2v3h2v3h14v-3h2V7h2V5h2v11h1v3h1v6h-1v3h-1v3h-1v2h1v3h2v2h4v3h-1v3h-2v2H20v-2h-1v-5h-1v-7h1v-2h-2v-3h-1v-6h1v-3h1z',
      '#14091f',
    ),
    // White head + ears + body + paws + curled tail
    p(
      'M20 6h1v2h2v3h2v3h14v-3h2V8h2V6h1v10h1v3h1v6h-1v3h-1v2H18v-2h-1v-6h1v-3h1V6z',
      '#fff6fb',
    ),
    // Subtle lavender shading along chin/sides
    p('M18 26h28v3H18zM20 14h24v1H20z', '#ead7ff'),
    // Pink inner ears
    p('M20 8h2v2h2v3h-4zM40 10h2V8h2v5h-4z', '#ff7eb6'),
    p('M21 9h1v3h-1zM42 9h1v3h-1z', '#ffb8d9'),
    // Happy curved eyes (^ ^), rosy cheeks, pink nose, cute :3 mouth & whiskers
    p('M22 21h3v1h-3zm-1 1h1v1h-1zm4 0h1v1h-1zM39 21h3v1h-3zm-1 1h1v1h-1zm4 0h1v1h-1z', '#14091f'),
    p('M19 24h3v2h-3zM42 24h3v2h-3z', '#ff9ed0'),
    p('M31 23h2v2h-2z', '#ff7eb6'),
    p('M29 25h1v1h-1zm1 1h2v1h-2zm2-1h1v1h1v1h-2z', '#14091f'),
    p('M13 21h3v1h-3zm1 3h2v1h-2zM48 21h3v1h-3zm0 3h2v1h-2z', '#c9a8ff'),
    // White torso, paws, and curled tail
    p('M21 38h22v12H21z', '#fff6fb'),
    p('M21 40h22v2H21zM29 43h6v7h-6z', '#ead7ff'),
    p('M22 48h6v3h-6zM36 48h6v3h-6z', '#ffffff'),
    p('M24 49h1v2h-1zm14 0h1v2h-1z', '#c9a8ff'),
    p('M43 44h5v3h-5zm4-4h4v5h-4zm2-3h3v4h-3z', '#fff6fb'),
    p('M48 37h2v1h-2zm2 3h1v3h-1z', '#ffb8d9'),
    // Bunched black hoodie around neck
    p('M18 30h28v8H18zm-1 2h30v4H17z', '#14091f'),
    p('M19 31h26v6H19z', '#221633'),
    p('M21 32h6v2h-6zm16 0h6v2h-6zm-14 3h18v1H23z', '#34244a'),
    p('M18 30h28v1H18zm0 7h28v1H18z', '#ff7eb6'),
    // Pink collar tag with </>
    p('M27 33h10v7H27z', '#ff7eb6'),
    p('M28 34h8v5h-8z', '#14091f'),
    p('M29 36h1v1h-1zm1-1h1v1h-1zm0 2h1v1h-1zM32 35h1v1h-1zm-1 2h1v1h-1zM34 35h1v1h-1zm1 1h1v1h-1zm-1 1h1v1h-1z', '#6fe8ff'),
    // Floating celebration sparkles
    p('M9 11h1v3H9zm-1 1h3v1H8zM54 9h1v3h-1zm-1 1h3v1h-3z', '#6fe8ff', { class: 'g-sparkle' }),
    p('M53 20h1v3h-1zm-1 1h3v1h-3zM10 24h1v2h-1z', '#ffb8d9', { class: 'g-sparkle' }),
  ]);

  // Animated hood-off cap overlay (slides down & away during data-anim="hoodoff").
  const hoodCap = svgNode('g', { class: 'g-hood-cap' }, [
    p(
      'M17 4h4v2h2v3h2v3h14V9h2V6h2V4h4v2h1v11h1v8h-1v4H16v-4h-1v-8h1V6h1z',
      '#14091f',
      { stroke: '#ff7eb6', 'stroke-width': '1' },
    ),
    p('M20 7h2v2h2v3h-4zM40 9h2V7h2v5h-4z', '#ff7eb6'),
    // Hooded X eyes fading out
    p('M21 18h1v1h-1zm4 0h1v1h-1zm-3 1h3v1h-3zm0 1h3v1h-3zm-1 1h1v1h-1zm4 0h1v1h-1z', '#fff6fb'),
    p('M38 18h1v1h-1zm4 0h1v1h-1zm-3 1h3v1h-3zm0 1h3v1h-3zm-1 1h1v1h-1zm4 0h1v1h-1z', '#ff4f9e'),
    // Two little white paws pushing the hood back
    p('M15 26h4v4h-4zM45 26h4v4h-4z', '#fff6fb'),
  ]);

  // Curled-up sleeping white cat (hood down, bunched black collar + </> peek, zZz).
  const sleepGroup = svgNode('g', { class: 'g-sleep' }, [
    // Pink aura + dark pixel outline (smoothly rounded curled back and tail)
    p(
      'M16 19h3v2h2v2h10v-2h2v-2h3v2h1v6h5v1h4v2h3v3h2v3h1v8h-2v4H14v-3h-2v-7h1v-7h1v-5h1v-6h1z',
      '#ff7eb6',
    ),
    p(
      'M17 20h2v2h2v2h10v-2h2v-2h2v7h6v1h4v2h3v3h2v3h1v6h-2v4H15v-3h-2v-6h1v-7h1v-4h1v-5h1z',
      '#14091f',
    ),
    // Curled white body & smoothly rounded back + fluffy tail
    p('M16 28h24v19H16zm24 2h5v17h-5zm5 3h3v13h-3zm3 4h3v8h-3z', '#fff6fb'),
    p('M41 37h8v8h-8zm4-3h4v4h-4z', '#ead7ff'),
    p('M43 38h6v5h-6z', '#fff6fb'),
    // Bunched black hoodie collar tucked around shoulders + pink </> tag
    p('M18 39h24v6H18z', '#180e24'),
    p('M20 40h20v3H20z', '#2e2042'),
    p('M18 39h24v1H18z', '#ff7eb6'),
    p('M22 42h8v5h-8z', '#ff7eb6'),
    p('M23 43h6v3h-6z', '#14091f'),
    p('M24 44h1v1h-1zm2 0h1v1h-1zm2 0h1v1h-1z', '#6fe8ff'),
    // Sleeping white head & ears
    p('M17 21h2v2h2v2h10v-2h2v-2h2v10h1v7H15v-7h1V21z', '#fff6fb'),
    p('M18 23h2v4h-2zM32 23h2v4h-2z', '#ff7eb6'),
    // Closed peaceful eyes (u u), rosy cheeks, tiny pink nose & front paw
    p('M19 32h1v1h-1zm1 1h2v1h-2zm2-1h1v1h-1zM28 32h1v1h-1zm1 1h2v1h-2zm2-1h1v1h-1z', '#14091f'),
    p('M17 34h3v2h-3zM31 34h3v2h-3z', '#ff9ed0'),
    p('M25 34h2v1h-2z', '#ff7eb6'),
    p('M17 45h8v4h-8zM33 45h7v4h-7z', '#ffffff'),
    // Floating pixel z Z
    p('M42 14h4v1h-4zm2 1h1v1h-1zm-1 1h1v1h-1zm-1 1h4v1h-4z', '#c9a8ff', { class: 'g-zzz g-zzz-1' }),
    p('M49 7h6v1h-6zm4 1h1v1h-1zm-2 1h2v1h-2zm-1 1h1v1h-1zm-1 1h6v1h-6z', '#ffb8d9', { class: 'g-zzz g-zzz-2' }),
  ]);

  return svgNode(
    'svg',
    {
      class: 'glitch-svg',
      viewBox: '0 0 64 56',
      'shape-rendering': 'crispEdges',
      'aria-hidden': 'true',
    },
    [sitGroup, hoodCap, sleepGroup],
  );
}

/** Fetches every hooded strip once the page is quiet, so mood changes stay snappy. */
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
    if (!sprite.querySelector('.glitch-svg')) sprite.append(buildWhiteCatSvg());
    this.render();
  }

  /** Puts a strip or SVG state on screen. Replaying the same strip restarts its animation. */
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
    }, 1900);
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
