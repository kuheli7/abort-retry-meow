import { $, el, announce } from '../lib/dom.js';
import { Cat } from '../glitch/cat.js';
import { lostList, forgetAll } from '../lib/store.js';
import { chkName } from '../recovery/chkdsk.js';

const figure = $('#cat');
const says = $('#says');
const pet = $('#pet');
const cat = new Cat($('#sprite'));
cat.setMood('whitesleep');
figure.hidden = false;
says.hidden = false;
pet.hidden = false;

let timer;
pet.addEventListener('click', () => {
  clearTimeout(timer);
  cat.setMood('whitedown');
  says.textContent = 'prrrt.';
  timer = setTimeout(() => {
    cat.setMood('whitesleep');
    says.textContent = 'zzz';
  }, 2600);
});

const list = $('#hoard');
const forget = $('#forget');
const formatDate = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

function diskLabel(item) {
  const target = new URL(location.origin);
  // Assigning the pathname keeps even a double-slash address on this disk.
  const href = String(item.href ?? item.path);
  const split = href.indexOf('?');
  target.pathname = split < 0 ? href : href.slice(0, split);
  target.search = split < 0 ? '' : href.slice(split);
  const date = new Date(item.at);
  return el('li', {}, [
    el('span', { text: chkName(item.no) }),
    el('a', { href: target.href, text: item.path }),
    Number.isNaN(date.getTime()) ? null : el('time', { datetime: date.toISOString(), text: formatDate.format(date) }),
  ]);
}

function showLost() {
  const lost = lostList();
  list.replaceChildren(...lost.map(diskLabel));
  list.hidden = !lost.length;
  forget.hidden = !lost.length;
  $('#empty').hidden = Boolean(lost.length);
}

forget.addEventListener('click', () => {
  forgetAll();
  showLost();
  $('#lost-title').focus();
  announce('Addresses and visits forgotten.');
});

showLost();
addEventListener('pageshow', showLost);
addEventListener('storage', showLost);
