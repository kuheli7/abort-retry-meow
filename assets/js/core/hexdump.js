// Formats bytes the way a 1987 disk editor would: offset, hex pairs, printable text.

const encoder = new TextEncoder();

export const bytesOf = (text) => encoder.encode(text);

export function hexdump(bytes, { width = 8, max = 64 } = {}) {
  const lines = [];
  const end = Math.min(bytes.length, max);
  for (let offset = 0; offset < end; offset += width) {
    const row = [...bytes.slice(offset, Math.min(offset + width, end))];
    const hex = row.map((b) => b.toString(16).toUpperCase().padStart(2, '0')).join(' ');
    const text = row.map((b) => (b >= 0x20 && b < 0x7f ? String.fromCharCode(b) : '.')).join('');
    lines.push(`${offset.toString(16).toUpperCase().padStart(4, '0')}  ${hex.padEnd(width * 3 - 1)}  ${text}`);
  }
  if (bytes.length > max) lines.push('....  (the rest is fur)');
  return lines.join('\n');
}
