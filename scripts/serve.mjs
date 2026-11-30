// A tiny static server that mirrors Vercel static hosting for this site:
// folders serve index.html, "/dir" redirects to "/dir/", and anything missing
// gets 404.html with a real 404 status. No dependencies.
//
//   node scripts/serve.mjs [port]

import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const PORT = Number(process.argv[2] ?? process.env.PORT ?? 8404);

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.webm': 'video/webm',
  '.mp4': 'video/mp4',
  '.txt': 'text/plain; charset=utf-8',
};

const isFile = async (path) => (await stat(path).catch(() => null))?.isFile() ?? false;

/** Maps a URL path to { file } or { redirect }, or null when nothing is there. */
async function locate(urlPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch {
    return null;
  }
  if (decoded.split('/').some((part) => part.startsWith('.'))) return null; // no dotfiles, no ..
  const target = resolve(ROOT, `.${decoded}`);
  if (target !== ROOT && !target.startsWith(ROOT + sep)) return null;

  const info = await stat(target).catch(() => null);
  if (info?.isFile()) return { file: target };
  if (info?.isDirectory() && (await isFile(join(target, 'index.html')))) {
    return urlPath.endsWith('/') ? { file: join(target, 'index.html') } : { redirect: `${urlPath}/` };
  }
  if (!extname(target) && (await isFile(`${target}.html`))) return { file: `${target}.html` };
  return null;
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url, 'http://localhost');
  const found = await locate(url.pathname);

  if (found?.redirect) {
    response.writeHead(301, { Location: found.redirect + url.search });
    return response.end();
  }

  const file = found?.file ?? join(ROOT, '404.html');
  const body = await readFile(file);
  response.writeHead(found ? 200 : 404, {
    'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream',
    'Cache-Control': 'no-store',
  });
  response.end(request.method === 'HEAD' ? undefined : body);
  console.log(`${found ? 200 : 404} ${url.pathname}`);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Disk 404 is running at http://127.0.0.1:${PORT}/`);
  console.log(`Try a missing page: http://127.0.0.1:${PORT}/deep/lost/page`);
});
