// What is written on the disk. Every file here is a real page or a bit of the machine's history.

export const FILES = {
  index: {
    name: 'INDEX.HTM',
    kind: 'file',
    href: '/',
    blurb: 'The home directory. It still opens.',
    text: '<TITLE>C:\\</TITLE> The working directory. Everything listed here still opens.',
  },
  readme: {
    name: 'README.TXT',
    kind: 'file',
    href: '/readme/',
    blurb: 'What this disk is and how it was made. It still opens.',
    text: 'README.TXT  What this disk is, who keeps it, and how to get home.',
  },
  manual: {
    name: 'MANUAL.TXT',
    kind: 'file',
    href: '/manual/',
    blurb: "Glitch's owner's manual, with every key this screen understands. It still opens.",
    text: "GLITCH OWNER'S MANUAL  1. Pet gently.  2. Do not leave disks on the keyboard.",
  },
  lostfnd: {
    name: 'LOSTFND',
    kind: 'file',
    href: '/lostfnd/',
    blurb: 'Lost and found: every address you lost on this disk, kept on your device. It still opens.',
    text: 'FILE0000.CHK  FILE0001.CHK  FILE0002.CHK  everything you lost, in one drawer.',
  },
  autoexec: {
    name: 'AUTOEXEC.BAT',
    kind: 'file',
    blurb: 'The start-up script. It loads Glitch before anything else.',
    text: '@ECHO OFF\r\nPROMPT $P$G\r\nPATH C:\\DOS;C:\\CAT\r\nLH C:\\CAT\\GLITCH.SYS /PURR',
  },
  config: {
    name: 'CONFIG.SYS',
    kind: 'file',
    blurb: 'System settings. Someone set naps to sixteen hours.',
    text: 'FILES=20\r\nBUFFERS=15\r\nDEVICE=C:\\CAT\\NAP.SYS /HOURS:16',
  },
  todo: {
    name: 'TODO.TXT',
    kind: 'file',
    blurb: 'A to-do list. Item three is still open.',
    text: '1. back up disk 404\r\n2. buy a keyboard cover\r\n3. ask Glitch where the page went',
  },
  mouse: {
    name: 'MOUSE.COM',
    kind: 'toy',
    blurb: 'A mouse driver. Glitch is convinced it is a mouse.',
    text: 'MOUSE DRIVER 6.2  squeak  squeak  squeak',
  },
  glitch: {
    name: 'GLITCH.SYS',
    kind: 'cat',
    blurb: "Glitch's own file. It is warm. It is purring.",
    text: 'GLITCH.SYS  resident. purring. do not disturb.  prrrrrrrrrrrrt',
  },
};

/** What a bad sector holds when a cat has been sleeping on the keyboard. */
export const FUR = [
  'ffffffffffffffffffffffffffffffff',
  'asdfghjkl;;;;;;;;;;;;;;;;;;;;;;;',
  'purrpurrpurrpurrpurrpurrpurrpurr',
  'zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz',
  '========[ paw ]========[ paw ]==',
];
