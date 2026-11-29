// Shows what is inside one cluster: a hex dump for the look, and a plain sentence for meaning.

import { el } from '../lib/dom.js';
import { bytesOf, hexdump } from '../core/hexdump.js';
import { FILES } from '../core/files.js';
import { CHAINS, clusterName } from '../core/disk.js';

function partOf(text, part, count) {
  const size = Math.ceil(text.length / count);
  return text.slice(part * size, (part + 1) * size);
}

/** Works out the title, bytes, sentence and optional link for one cell. */
export function readCell(cell) {
  const at = `CLUSTER ${clusterName(cell.index)}`;
  if (cell.kind === 'lost') {
    const piece = `Piece ${cell.chain + 1} of ${CHAINS}`;
    return {
      title: `${at} · LOST CHAIN ${cell.chain + 1}`,
      bytes: bytesOf(cell.text),
      sentence: cell.text
        ? `${piece} of the address you typed: “${cell.text}”. Glitch was lying on it.`
        : `${piece}. It is empty: your address was short enough to fit in the other pieces.`,
    };
  }
  if (cell.kind === 'free') {
    return { title: `${at} · FREE`, bytes: new Uint8Array(16), sentence: 'Free space. Nothing has been written here yet.' };
  }
  if (cell.kind === 'bad') {
    return {
      title: `${at} · BAD SECTOR`,
      bytes: bytesOf(cell.text),
      sentence: 'A bad sector, full of cat hair and keyboard mashing. Glitch says this was already here.',
    };
  }
  const file = FILES[cell.id];
  const part = cell.count > 1 ? ` (part ${cell.part + 1} of ${cell.count})` : '';
  return {
    title: `${at} · ${file.name}${part}`,
    bytes: bytesOf(partOf(file.text, cell.part, cell.count)),
    sentence: file.blurb,
    link: file.href ? { href: file.href, name: file.name } : null,
  };
}

export class Inspector {
  constructor(root) {
    this.root = root;
  }

  show(cell) {
    const { title, bytes, sentence, link } = readCell(cell);
    const parts = [
      el('h3', { text: title }),
      el('pre', { class: 'hex', 'aria-hidden': 'true', text: hexdump(bytes) }),
      el('p', { text: sentence }),
    ];
    if (link) parts.push(el('a', { class: 'opt open', href: link.href, text: `Open ${link.name}` }));
    this.root.replaceChildren(...parts);
  }
}
