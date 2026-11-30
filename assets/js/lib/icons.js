// Crisp 16x16 inline pixel SVG icons (inherits currentColor, zero extra requests).

const SVG_NS = 'http://www.w3.org/2000/svg';

const ICONS = {
  cat: [
    ['path', { fill: 'currentColor', d: 'M2 1h1v1h1v1h1v1h6V3h1V2h1V1h1v13H2z' }],
    ['path', { fill: 'var(--ink, #0e0308)', d: 'M4 7h1v1H4zm2 0h1v1H6zm-1 1h1v1H5zm-1 1h1v1H4zm2 0h1v1H6zm3-2h1v1H9zm2 0h1v1h-1zm-1 1h1v1h-1zm-1 1h1v1H9zm2 0h1v1h-1zm-4 2h2v1H7z' }],
  ],
  whiteCat: [
    ['path', { fill: 'currentColor', d: 'M2 1h1v1h1v1h1v1h6V3h1V2h1V1h1v10H2z' }],
    ['path', { fill: 'var(--hot, #ff7e9e)', d: 'M3 3h1v2H3zm9 0h1v2h-1zM6 9h4v1H6z' }],
    ['path', { fill: 'var(--ink, #0e0308)', d: 'M4 7h1v1H4zm2 0h1v1H6zm3 0h1v1H9zm2 0h1v1h-1zM2 11h12v3H2z' }],
    ['path', { fill: 'var(--cyan, #6fe8ff)', d: 'M6 12h4v1H6z' }],
  ],
  home: [
    ['path', { fill: 'currentColor', d: 'M7 2h2v1h2v1h2v2h2v2h-2v6H9v-4H7v4H3V8H1V6h2V4h2V3h2z' }],
  ],
  search: [
    ['path', { fill: 'currentColor', d: 'M4 2h5v1h1v1h1v5h-1v1h-1v1H4v-1H3V9H2V4h1V3h1zm1 2v1H4v3h1v1h3V8h1V5H8V4zm5 6h2v1h1v1h1v2h-2v-1h-1v-1h-1z' }],
  ],
  floppy: [
    ['path', { fill: 'currentColor', d: 'M2 2h10l2 2v10H2z' }],
    ['path', { fill: 'var(--ink, #0e0308)', d: 'M4 2h6v4H4zm4 1h1v2H8zM4 8h8v5H4z' }],
  ],
  drive: [
    ['path', { fill: 'currentColor', d: 'M1 4h14v8H1z' }],
    ['path', { fill: 'var(--ink, #0e0308)', d: 'M3 7h10v2H3zm8-2h2v1h-2z' }],
  ],
  folder: [
    ['path', { fill: 'currentColor', d: 'M2 3h5l1 2h6v8H2z' }],
    ['path', { fill: 'var(--ink, #0e0308)', opacity: '0.35', d: 'M3 6h10v1H3z' }],
  ],
  sparkle: [
    ['path', { fill: 'currentColor', d: 'M7 1h2v4h2v2h4v2h-4v2H9v4H7v-4H5V9H1V7h4V5h2z' }],
    ['path', { fill: 'var(--ink, #0e0308)', d: 'M7 7h2v2H7z' }],
  ],
  bad: [
    ['path', { fill: 'currentColor', d: 'M3 3h2v2h2v2h2V5h2V3h2v2h-2v2H9v2h2v2h2v2h-2v-2H9V9H7v2H5v2H3v-2h2V9h2V7H5V5H3z' }],
  ],
  check: [
    ['path', { fill: 'currentColor', d: 'M12 3h2v2h-2v2h-2v2H8v2H6v-2H4V7h2v2h2V7h2V5h2z' }],
  ],
  heart: [
    ['path', { fill: 'currentColor', d: 'M3 3h3v1h1v1h2V4h1V3h3v1h1v4h-1v2h-2v2H9v2H7v-2H5v-2H3V8H2V4h1z' }],
  ],
  mouse: [
    ['path', { fill: 'currentColor', d: 'M7 1h2v2H7zM4 4h8v9H4z' }],
    ['path', { fill: 'var(--ink, #0e0308)', d: 'M7 4h2v3H7zM5 7h6v1H5z' }],
  ],
  arrowRight: [
    ['path', { fill: 'currentColor', d: 'M2 7h8V5h2v2h2v2h-2v2h-2V9H2z' }],
  ],
  arrowUp: [
    ['path', { fill: 'currentColor', d: 'M7 2h2v2h2v2h2v2H9v6H7V8H3V6h2V4h2z' }],
  ],
};

/** Returns an inline 16x16 pixel SVG element for the named icon. */
export function icon(name, className = 'px-icon') {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('shape-rendering', 'crispEdges');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', className);
  for (const [tag, attrs] of ICONS[name] ?? ICONS.folder) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    svg.append(node);
  }
  return svg;
}
