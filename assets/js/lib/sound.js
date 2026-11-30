// Chiptune sound effects synthesized with Web Audio API (no audio files).
// Lazy AudioContext creation on the first play() inside a user gesture.

import { el } from './dom.js';

const STORAGE_KEY = 'glitch.sound';
const MAX_GAIN = 0.08;

let ctx = null;
let noiseBuffer = null;
const toggleListeners = new Set();

function readMuted() {
  try {
    if (typeof localStorage === 'undefined') return false;
    return localStorage.getItem(STORAGE_KEY) === 'off';
  } catch {
    return false;
  }
}

function saveMuted(muted) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(STORAGE_KEY, muted ? 'off' : 'on');
  } catch {
    // Storage may be unavailable in restricted contexts.
  }
}

function getContext() {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!ctx) {
    try {
      ctx = new AudioCtx();
    } catch {
      return null;
    }
  }
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

function tone(audio, { type = 'square', from, to = from, start = 0, dur = 0.06, gain = 0.05 }) {
  const t0 = audio.currentTime + start;
  const t1 = t0 + dur;
  const osc = audio.createOscillator();
  const amp = audio.createGain();
  const peak = Math.min(MAX_GAIN, Math.max(0.001, gain));

  osc.type = type;
  osc.frequency.setValueAtTime(from, t0);
  if (to !== from) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t1);
  }

  amp.gain.setValueAtTime(0.0008, t0);
  amp.gain.linearRampToValueAtTime(peak, t0 + Math.min(0.01, dur * 0.25));
  amp.gain.exponentialRampToValueAtTime(0.0008, t1);

  osc.connect(amp);
  amp.connect(audio.destination);
  osc.start(t0);
  osc.stop(t1 + 0.01);
}

function playPurr(audio) {
  const t0 = audio.currentTime;
  const dur = 0.6;
  const osc = audio.createOscillator();
  const lfo = audio.createOscillator();
  const lfoGain = audio.createGain();
  const amp = audio.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(66, t0);

  lfo.type = 'sine';
  lfo.frequency.setValueAtTime(22, t0);
  lfoGain.gain.setValueAtTime(14, t0);

  amp.gain.setValueAtTime(0.001, t0);
  amp.gain.linearRampToValueAtTime(0.06, t0 + 0.09);
  amp.gain.setValueAtTime(0.055, t0 + 0.36);
  amp.gain.exponentialRampToValueAtTime(0.001, t0 + dur);

  lfo.connect(lfoGain);
  lfoGain.connect(osc.frequency);
  osc.connect(amp);
  amp.connect(audio.destination);

  lfo.start(t0);
  osc.start(t0);
  lfo.stop(t0 + dur + 0.02);
  osc.stop(t0 + dur + 0.02);
}

function playWhoosh(audio) {
  const dur = 0.22;
  if (!noiseBuffer || noiseBuffer.sampleRate !== audio.sampleRate) {
    const length = Math.floor(audio.sampleRate * dur);
    noiseBuffer = audio.createBuffer(1, length, audio.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
  }

  const t0 = audio.currentTime;
  const src = audio.createBufferSource();
  src.buffer = noiseBuffer;

  const filter = audio.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.setValueAtTime(2.2, t0);
  filter.frequency.setValueAtTime(320, t0);
  filter.frequency.exponentialRampToValueAtTime(1400, t0 + dur * 0.55);
  filter.frequency.exponentialRampToValueAtTime(480, t0 + dur);

  const amp = audio.createGain();
  amp.gain.setValueAtTime(0.001, t0);
  amp.gain.linearRampToValueAtTime(0.055, t0 + 0.05);
  amp.gain.exponentialRampToValueAtTime(0.001, t0 + dur);

  src.connect(filter);
  filter.connect(amp);
  amp.connect(audio.destination);
  src.start(t0);
  src.stop(t0 + dur + 0.01);
}

const EFFECTS = {
  click(audio) {
    tone(audio, { type: 'square', from: 760, to: 980, dur: 0.04, gain: 0.045 });
  },
  key(audio) {
    tone(audio, { type: 'triangle', from: 540, to: 380, dur: 0.028, gain: 0.04 });
  },
  step(audio) {
    tone(audio, { type: 'triangle', from: 195, to: 125, dur: 0.045, gain: 0.042 });
  },
  purr(audio) {
    playPurr(audio);
  },
  heart(audio) {
    tone(audio, { type: 'triangle', from: 659.25, to: 659.25, start: 0, dur: 0.075, gain: 0.055 });
    tone(audio, { type: 'square', from: 987.77, to: 987.77, start: 0.07, dur: 0.11, gain: 0.045 });
  },
  piece(audio) {
    tone(audio, { type: 'square', from: 523.25, start: 0, dur: 0.065, gain: 0.045 });
    tone(audio, { type: 'square', from: 659.25, start: 0.065, dur: 0.065, gain: 0.048 });
    tone(audio, { type: 'square', from: 783.99, start: 0.13, dur: 0.1, gain: 0.052 });
  },
  error(audio) {
    tone(audio, { type: 'square', from: 165, to: 112, dur: 0.17, gain: 0.055 });
  },
  win(audio) {
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      tone(audio, {
        type: idx === notes.length - 1 ? 'square' : 'triangle',
        from: freq,
        start: idx * 0.085,
        dur: idx === notes.length - 1 ? 0.22 : 0.075,
        gain: 0.055,
      });
    });
  },
  sing(audio) {
    // A sleepy, slightly off-key little tune.
    const tune = [392, 440, 523.25, 493.88, 392, 349.23, 392];
    tune.forEach((freq, idx) => {
      const wobble = idx === 3 ? 1.04 : 1;
      tone(audio, { type: 'triangle', from: freq * wobble, to: freq * 0.98, start: idx * 0.3, dur: 0.26, gain: 0.05 });
    });
  },
  catch(audio) {
    tone(audio, { type: 'triangle', from: 440, to: 880, dur: 0.065, gain: 0.058 });
  },
  whoosh(audio) {
    playWhoosh(audio);
  },
  boot(audio) {
    tone(audio, { type: 'triangle', from: 95, to: 140, start: 0, dur: 0.14, gain: 0.055 });
    tone(audio, { type: 'square', from: 330, to: 660, start: 0.08, dur: 0.12, gain: 0.042 });
    tone(audio, { type: 'square', from: 880, to: 988, start: 0.19, dur: 0.11, gain: 0.045 });
  },
};

function notifyToggleListeners() {
  const muted = readMuted();
  for (const listener of toggleListeners) listener(muted);
}

export const sound = {
  get muted() {
    return readMuted();
  },

  play(name) {
    if (readMuted()) return false;
    // Browsers block audio until the visitor has clicked or pressed a key: stay quiet until then.
    if (typeof navigator !== 'undefined' && navigator.userActivation && !navigator.userActivation.hasBeenActive) return false;
    const fx = EFFECTS[name];
    if (!fx) return false;
    const audio = getContext();
    if (!audio) return false;
    try {
      fx(audio);
      return true;
    } catch {
      return false;
    }
  },

  toggle() {
    const nextMuted = !readMuted();
    saveMuted(nextMuted);
    notifyToggleListeners();
    if (!nextMuted) this.play('click');
    return nextMuted;
  },
};

function makeSpeakerSvg(muted) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('class', 'px-icon');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('shape-rendering', 'crispEdges');
  svg.setAttribute('aria-hidden', 'true');

  const speaker = document.createElementNS(ns, 'path');
  speaker.setAttribute('fill', 'currentColor');
  speaker.setAttribute('d', 'M2 6h3l4-3v10L5 10H2z');
  svg.append(speaker);

  const extra = document.createElementNS(ns, 'path');
  extra.setAttribute('fill', muted ? 'var(--hot, #ff7e9e)' : 'var(--cyan, #6fe8ff)');
  extra.setAttribute(
    'd',
    muted
      ? 'M11 6h1v1h1V6h1v1h-1v2h1v1h-1V9h-1v1h-1V9h1V7h-1z'
      : 'M11 6h1v4h-1zm2-2h1v8h-1z',
  );
  svg.append(extra);
  return svg;
}

/** Renders a small pixel speaker button into `container`. */
export function mountSoundToggle(container) {
  if (!container) return null;

  const iconSlot = el('span', { class: 'sound-icon', 'aria-hidden': 'true' });
  const labelSlot = el('span', { class: 'sound-text' });
  const button = el(
    'button',
    {
      class: 'sound-toggle',
      type: 'button',
      onclick: () => sound.toggle(),
    },
    [iconSlot, labelSlot],
  );

  function sync(muted) {
    const on = !muted;
    button.setAttribute('aria-pressed', String(on));
    button.setAttribute('aria-label', on ? 'SFX on' : 'SFX off');
    button.classList.toggle('is-muted', muted);
    iconSlot.replaceChildren(makeSpeakerSvg(muted));
    labelSlot.textContent = on ? 'SFX ON' : 'SFX OFF';
  }

  sync(sound.muted);
  toggleListeners.add(sync);
  container.replaceChildren(button);
  return button;
}
