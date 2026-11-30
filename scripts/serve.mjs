// Minimal static server for local preview: node scripts/serve.mjs [port]
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSheet } from './visual-sheet.mjs';
const DIST = fileURLToPath(new URL('../dist/', import.meta.url));
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.ico': 'image/x-icon', '.txt': 'text/plain', '.xml': 'application/xml' };
// Send the same security headers as production hosts (from dist/_headers).
// Only the first block (for every address) is used; the caching rules after it are for the real host.
const headerLines = existsSync(join(DIST, '_headers')) ? readFileSync(join(DIST, '_headers'), 'utf8').split('\n').slice(1) : [];
const HEADERS = Object.fromEntries(headerLines.slice(0, headerLines.findIndex((l) => !l.startsWith('  '))).map((l) => l.trim().split(/: (.*)/s).slice(0, 2)));
const port = Number(process.argv[2] || process.env.PORT || 8080);
createServer((req, res) => {
  let p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([/\\])+/, '');
  if (p.includes('..')) { res.writeHead(400); return res.end(); }
  // Local review page: every visual on one screen (built on each request, no security headers because it uses inline script). Not part of the site.
  if (p === 'visuals-sheet.html') { res.writeHead(200, { 'Content-Type': TYPES['.html'] }); return res.end(buildSheet().html); }
  let file = join(DIST, p || 'index.html');
  // Clean addresses, as the live host serves them: /lessons gives lessons.html even though a lessons/ folder exists too.
  const asPage = file.replace(/[/\\]+$/, '') + '.html';
  if (p && !extname(p) && existsSync(asPage)) file = asPage;
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!existsSync(file)) { res.writeHead(404, { 'Content-Type': TYPES['.html'] }); return res.end(readFileSync(join(DIST, '404.html'))); }
  res.writeHead(200, { ...HEADERS, 'Content-Type': TYPES[extname(file)] || 'application/octet-stream' });
  res.end(readFileSync(file));
}).listen(port, () => console.log(`Serving dist/ at http://localhost:${port}`));
