// LOSTFND: every address that led to the 404 screen on this device, oldest first.

import { $, el, announce } from '../lib/dom.js';
import { lostList, forgetAll } from '../lib/store.js';
import { chkName } from '../recovery/chkdsk.js';

const list = $('#hoard');
const empty = $('#empty');
const forget = $('#forget');

const two = (n) => String(n).padStart(2, '0');

/** DOS-style date and time, for example 11-29-26  5:17p */
function dosDate(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const hours = date.getHours() % 12 || 12;
  const half = date.getHours() < 12 ? 'a' : 'p';
  return `${two(date.getMonth() + 1)}-${two(date.getDate())}-${two(date.getFullYear() % 100)}  ${hours}:${two(date.getMinutes())}${half}`;
}

/** Only ever links inside this site, even if the stored address starts with //. */
const sameSite = (path) => `/${String(path).replace(/^[/\\]+/, '')}`;

function render() {
  const lost = lostList().slice().reverse();
  list.replaceChildren(
    ...lost.map((item, i) =>
      el('li', {}, [
        el('span', { text: chkName(i) }),
        el('a', { href: sameSite(item.path) }, el('code', { text: item.path })),
        el('span', { class: 'when', text: dosDate(item.at) }),
      ]),
    ),
  );
  list.hidden = lost.length === 0;
  forget.hidden = lost.length === 0;
  empty.hidden = lost.length > 0;
}

forget.addEventListener('click', () => {
  forgetAll();
  render();
  announce('Forgotten. LOSTFND is empty.');
  $('#main').focus();
});

render();
