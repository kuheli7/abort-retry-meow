// Draws Glitch into an <svg> and gives it moods, eyes that follow you, and a crash.

import { SIZE, bodyGrid, EYES, EYE_ORIGIN, PALETTE } from './sprites.js';

const BODY = bodyGrid();

function stamp(grid, pattern, [left, top]) {
  pattern.forEach((row, y) => {
    [...row].forEach((key, x) => {
      if (key !== '.') grid[top + y][left + x] = key;
    });
  });
}

/** Turns the grid into one <rect> per horizontal run of the same colour. */
function toRects(grid, shifts) {
  let out = '';
  let dust = 0;
  grid.forEach((row, y) => {
    const shift = shifts ? shifts[y] : 0;
    for (let x = 0; x < row.length; ) {
      const key = row[x];
      let end = x + 1;
      if (key === '.') {
        x = end;
        continue;
      }
      if (key !== 'z') while (end < row.length && row[end] === key) end++;
      const extra = key === 'z' ? ` class="dust" style="animation-delay:${(-0.41 * dust++).toFixed(2)}s"` : '';
      out += `<rect x="${x + shift}" y="${y}" width="${end - x}" height="1" fill="${PALETTE[key]}"${extra}/>`;
      x = end;
    }
  });
  return out;
}

export class Cat {
  constructor(svg) {
    this.svg = svg;
    this.mood = 'neutral';
    this.dx = 0;
    this.dy = 0;
    this.moodTimer = 0;
    this.tearTimer = 0;
    svg.setAttribute('viewBox', `-2 -2 ${SIZE + 4} ${SIZE + 4}`);
    svg.setAttribute('shape-rendering', 'crispEdges');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    this.draw();
  }

  grid() {
    const grid = BODY.map((row) => [...row]);
    const eyes = EYES[this.mood] ?? EYES.neutral;
    const [lx, ly] = EYE_ORIGIN.left;
    const [rx, ry] = EYE_ORIGIN.right;
    stamp(grid, eyes.left, [lx + this.dx, ly + this.dy]);
    stamp(grid, eyes.right, [rx + this.dx, ry + this.dy]);
    return grid;
  }

  draw(shifts = null) {
    this.svg.innerHTML = toRects(this.grid(), shifts);
  }

  /** Changes mood; with `ms`, goes back to neutral afterwards. */
  setMood(mood, ms = 0) {
    clearTimeout(this.moodTimer);
    this.mood = mood;
    this.draw();
    if (ms) this.moodTimer = setTimeout(() => this.setMood('neutral'), ms);
  }

  /** Moves the eyes one cell toward a point on screen. */
  lookAt(x, y) {
    if (this.mood === 'sleep' || this.tearTimer) return;
    const box = this.svg.getBoundingClientRect();
    const cx = box.left + box.width / 2;
    const cy = box.top + box.height * 0.32;
    const dx = x < cx - 40 ? -1 : x > cx + 40 ? 1 : 0;
    const dy = y < cy - 60 ? -1 : 0;
    if (dx === this.dx && dy === this.dy) return;
    this.dx = dx;
    this.dy = dy;
    this.draw();
  }

  lookAtElement(element) {
    const box = element.getBoundingClientRect();
    this.lookAt(box.left + box.width / 2, box.top + box.height / 2);
  }

  /** Tears the picture into shifted rows, like a monitor losing sync. Calls `done` after. */
  tear(ms, done, still = false) {
    clearInterval(this.tearTimer);
    if (still) {
      this.draw(BODY.map((_, y) => (y % 5 === 2 ? 2 : y % 7 === 4 ? -2 : 0)));
      this.tearTimer = setTimeout(() => this.untear(done), ms);
      return;
    }
    const started = performance.now();
    this.tearTimer = setInterval(() => {
      if (performance.now() - started > ms) return this.untear(done);
      this.draw(BODY.map(() => (Math.random() < 0.22 ? Math.round(Math.random() * 6 - 3) : 0)));
    }, 70);
  }

  untear(done) {
    clearInterval(this.tearTimer);
    clearTimeout(this.tearTimer);
    this.tearTimer = 0;
    this.draw();
    done?.();
  }
}
