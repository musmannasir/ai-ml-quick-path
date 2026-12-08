// Internal link audit of dist/ (SEO-02 M5). Run after a build: npm run audit:links [-- --json file] [-- --strict]
// Counts links inside <main> (contextual) and in the whole page, incoming links per page, orphans (no contextual link from any
// other page), broken targets, and the same target linked many times from one page's main text.
import { readdirSync, readFileSync, statSync, existsSync, writeFileSync } from 'node:fs';
import { join, dirname, relative, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const args = process.argv.slice(2);
const pages = [];
(function walk(d) { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) { if (f !== 'assets') walk(p); } else if (f.endsWith('.html') && !f.startsWith('visuals-sheet')) pages.push(relative(DIST, p).replace(/\\/g, '/')); } })(DIST);

const norm = (from, href) => {
  if (/^(https?:|mailto:|#|data:|javascript:)/.test(href)) return null;
  let t = posix.normalize(posix.join(posix.dirname(from), href.split('#')[0].split('?')[0]));
  if (t === '.' || t.endsWith('/')) t = posix.join(t, 'index.html');
  if (!t.endsWith('.html') && !posix.extname(t)) t += '.html';
  return t.endsWith('.html') ? t : null;
};
const hrefs = (html) => [...html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)].map((m) => m[1]);
const stats = { pages: pages.length, allLinks: 0, mainLinks: 0, broken: [], dupes: [], incomingMain: {}, incomingAll: {}, maxMainPerPage: { page: '', n: 0 } };
for (const p of pages) { stats.incomingMain[p] = 0; stats.incomingAll[p] = 0; }
for (const p of pages) {
  const html = readFileSync(join(DIST, p), 'utf8');
  const main = (html.match(/<main\b[\s\S]*?<\/main>/) || [''])[0];
  const all = hrefs(html).map((h) => norm(p, h)).filter(Boolean);
  const inMain = hrefs(main).map((h) => norm(p, h)).filter(Boolean);
  stats.allLinks += all.length; stats.mainLinks += inMain.length;
  if (inMain.length > stats.maxMainPerPage.n) stats.maxMainPerPage = { page: p, n: inMain.length };
  for (const t of all) if (!existsSync(join(DIST, t))) stats.broken.push(`${p} -> ${t}`);
  for (const t of new Set(all)) if (t !== p && t in stats.incomingAll) stats.incomingAll[t]++;
  for (const t of new Set(inMain)) if (t !== p && t in stats.incomingMain) stats.incomingMain[t]++;
  const count = {}; for (const t of inMain) count[t] = (count[t] || 0) + 1;
  for (const [t, n] of Object.entries(count)) if (n > 3 && t !== p) stats.dupes.push(`${p} links ${t} ${n} times in main`);
}
const orphans = pages.filter((p) => p !== 'index.html' && p !== '404.html' && stats.incomingMain[p] === 0);
const cheats = Object.fromEntries(pages.filter((p) => p.startsWith('cheat-')).sort().map((p) => [p, stats.incomingMain[p]]));
const report = { pages: stats.pages, allLinks: stats.allLinks, mainLinks: stats.mainLinks, broken: stats.broken.length, orphans, dupes: stats.dupes, maxMainPerPage: stats.maxMainPerPage, cheatSheetIncomingMain: cheats };
console.log(`Pages ${report.pages}; internal links ${report.allLinks} (in main text ${report.mainLinks}); broken ${report.broken}; orphans ${orphans.length}${orphans.length ? ': ' + orphans.join(', ') : ''}`);
console.log(`Most main-text links on one page: ${report.maxMainPerPage.n} (${report.maxMainPerPage.page}); repeated targets (>3 on one page): ${report.dupes.length}`);
console.log('Pages linking to each cheat sheet from main text: ' + Object.entries(cheats).map(([p, n]) => `${p.replace(/^cheat-|\.html$/g, '')} ${n}`).join(', '));
const j = args.indexOf('--json'); if (j >= 0) writeFileSync(args[j + 1], JSON.stringify(report, null, 2));
if (args.includes('--strict') && (stats.broken.length || orphans.length)) { console.error(stats.broken.slice(0, 20).join('\n')); process.exit(1); }
