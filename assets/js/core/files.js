// Directory entries and the little bits of history left on this disk.
export const FILES = {
  index: { name: 'INDEX.HTM', kind: 'file', href: '/', blurb: 'The home directory.' },
  readme: { name: 'README.TXT', kind: 'file', href: '/#about', blurb: 'The story and credits.' },
  manual: { name: 'MANUAL.TXT', kind: 'file', href: '/#play', blurb: 'How to recover a page.' },
  lostfnd: { name: 'LOSTFND', kind: 'file', href: '/#lost', blurb: 'Your lost addresses.' },
  autoexec: { name: 'AUTOEXEC.BAT', kind: 'file', blurb: 'Loads Glitch before anything else.' },
  config: { name: 'CONFIG.SYS', kind: 'file', blurb: 'Nap timer set to sixteen hours.' },
  todo: { name: 'TODO.TXT', kind: 'file', blurb: 'Buy a keyboard cover.' },
  mouse: { name: 'MOUSE.COM', kind: 'toy', blurb: 'A mouse driver. Glitch heard a squeak.' },
  glitch: { name: 'GLITCH.SYS', kind: 'cat', blurb: 'Warm. Purring. In use.' },
};
