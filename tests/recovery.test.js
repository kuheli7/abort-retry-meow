import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { guessRoute } from '../assets/js/core/guess.js';
import { ROUTES } from '../assets/js/core/routes.js';
import { buildDisk } from '../assets/js/core/disk.js';
import { countVisit, rememberLost, lostList, forgetAll } from '../assets/js/lib/store.js';

test('old directory names and typos lead to anchors present on the home page', () => {
  const home = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  for (const [miss, target] of Object.entries({
    '/manual/': '/#play', '/manaul': '/#play', '/readme/': '/#about', '/lostfnd/': '/#lost', '/keys': '/#keys',
  })) assert.equal(guessRoute(miss).route.path, target);
  for (const route of ROUTES.filter(route => route.path.includes('#'))) {
    assert.ok(home.includes(`id="${route.path.split('#')[1]}"`));
  }
});

test('typos of the folder pages lead to folders that exist', () => {
  for (const [miss, target] of Object.entries({
    '/stroy': '/story/', '/glitchexe': '/story/', '/pte': '/pet/', '/petexe': '/pet/', '/moouse': '/mouse/', '/mice': '/mouse/',
  })) assert.equal(guessRoute(miss).route.path, target);
  for (const route of ROUTES.filter(route => route.path.endsWith('/') && route.path.length > 1)) {
    readFileSync(new URL(`..${route.path}index.html`, import.meta.url), 'utf8');
  }
});

test('each disk has a mouse and enough pieces to rebuild its address', () => {
  for (const address of ['/a', '/deep/lost/page', '/hello%20there']) {
    const cells = buildDisk(address);
    assert.deepEqual(cells, buildDisk(address));
    assert.equal(cells.length, 80);
    assert.equal(cells.filter(c => c.kind === 'toy').length, 1);
    const pieces = cells.filter(c => c.kind === 'lost').sort((a, b) => a.chain - b.chain);
    assert.equal(pieces.length, 3);
    assert.equal(pieces.map(c => c.text).join(''), address);
  }
});

test('lost labels survive revisits, older storage and the twelve-file limit', (t) => {
  const data = new Map([['disk404', JSON.stringify({ visits: 2, lost: [{ path: '/old' }] })]]);
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  });
  // Substitute an isolated browser storage object without touching the user's disk.
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get: () => ({
    getItem: key => data.get(key), setItem: (key, value) => data.set(key, value), removeItem: key => data.delete(key),
  }) });
  assert.equal(countVisit(), 3);
  const first = rememberLost('/old');
  assert.equal(first.no, 0);
  const encoded = rememberLost('/a b', '/a%20b');
  assert.equal(encoded.href, '/a%20b');
  assert.equal(rememberLost('/old').no, first.no);
  for (let i = 0; i < 12; i++) rememberLost('/extra-' + i);
  assert.equal(lostList().length, 12);
  assert.equal(new Set(lostList().map(item => item.no)).size, 12);
  assert.equal(lostList()[0].no, 13);
  forgetAll();
  assert.deepEqual(lostList(), []);
  assert.equal(countVisit(), 1);
});
