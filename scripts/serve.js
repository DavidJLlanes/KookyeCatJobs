// Servidor estático mínimo para ver dist/ en local: npm run build && npm run serve
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fromRoot } from '../src/core/config/paths.js';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};
const root = fromRoot(process.env.JOBS_DIST_DIR ?? 'dist');
const port = Number(process.env.PORT ?? 8080);

createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost');
  const safe = normalize(decodeURIComponent(pathname)).replace(/^(\.\.[/\\])+/, '');
  const file = join(root, safe.endsWith('/') ? `${safe}index.html` : safe);
  try {
    res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' });
    res.end(await readFile(file));
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('No encontrado');
  }
}).listen(port, () => console.log(`Sirviendo ${root} en http://localhost:${port}/`));
