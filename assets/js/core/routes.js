// The pages that really exist on this disk (they answer 200), and the words that point at them.

export const ROUTES = [
  {
    path: '/',
    name: 'C:\\',
    title: 'the home directory',
    words: ['home', 'index', 'start', 'main', 'root', 'dir'],
  },
  {
    path: '/#about',
    name: 'README.TXT',
    title: 'what this disk is',
    words: ['readme', 'about', 'info', 'credits', 'contact', 'who', 'map', 'sitemap'],
  },
  {
    path: '/#play',
    name: 'MANUAL.TXT',
    title: "Glitch's owner's manual",
    words: ['manual', 'help', 'docs', 'guide', 'faq', 'play', 'cat', 'glitch', 'kitten'],
  },
  {
    path: '/#keys',
    name: 'KEYS.TXT',
    title: 'recovery shortcuts',
    words: ['keys', 'controls', 'keyboard', 'shortcuts'],
  },
  {
    path: '/#lost',
    name: 'LOSTFND\\',
    title: 'every address you lost here',
    words: ['lostfnd', 'lost', 'found', 'lostandfound', 'history', 'hoard', 'chk', 'recovered'],
  },
  {
    path: '/story/',
    name: 'GLITCH.EXE',
    title: 'the way home, a story in 6 scenes',
    words: ['story', 'game', 'glitchexe', 'adventure', 'wayhome', 'chapters', 'scenes'],
  },
  {
    path: '/pet/',
    name: 'PET.EXE',
    title: 'play with Glitch',
    words: ['pet', 'petexe', 'playroom', 'tricks', 'yarn', 'ball', 'kitty'],
  },
  {
    path: '/mouse/',
    name: 'MOUSE.COM',
    title: 'the mouse is eating the site',
    words: ['mouse', 'mousecom', 'chase', 'mice', 'squeak'],
  },
];

/** Where Retry points when nothing is close: the disk's README. */
export const FALLBACK = ROUTES[1];

export const routeByPath = (path) => ROUTES.find((route) => route.path === path);
