// What Glitch says. Lower case, short, and never more helpful than a cat should be.

export const LINES = {
  hello: 'Play with me and I can fix it. Maybe.',
  again: "you're back. I didn't eat this one. probably.",
  keyboard: 'I was sleeping on the keyboard. sorry about the fffff.',
  pet: ['prrrrt.', 'purr purr purr.', 'ok. one more.', 'more.', 'MORE.'],
  lost: "that's yours! I was keeping it warm.",
  lostAgain: 'already found that one.',
  file: 'that one still opens. go on.',
  toy: 'MOUSE!! *pounce*',
  cat: "my bed. don't.",
  bad: 'not me. probably.',
  free: 'nothing there. I checked.',
  full: 'fixed it. told you. (maybe.)',
  rebooted: 'I am fine. that was on purpose.',
  woke: "wasn't asleep. I was defragmenting.",
};

export const pick = (list, n) => list[Math.min(n, list.length - 1)];
