// Unit tests for page dates (SEO-02 M4). Run: npm run test:dates (no build needed).
import { readdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PAGE_DATES, SITE_LAUNCH, pageModified } from '../src/data/page-dates.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const problems = [];
const today = new Date().toISOString().slice(0, 10);
const isDate = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && new Date(d + 'T00:00:00Z').toISOString().slice(0, 10) === d;

// Lessons, read straight from their front matter.
const lessons = {};
for (const dir of readdirSync(join(ROOT, 'src/content/lessons'))) for (const f of readdirSync(join(ROOT, 'src/content/lessons', dir)).filter((x) => x.endsWith('.md'))) {
  const t = readFileSync(join(ROOT, 'src/content/lessons', dir, f), 'utf8');
  const get = (k) => (t.match(new RegExp(`^${k}: *(\\S+)`, 'm')) || [])[1] || '';
  lessons[f.replace(/\.md$/, '')] = { reviewed: get('reviewed'), updated: get('updated') };
}
const all = (ls) => ({ ...Object.fromEntries(Object.entries(ls).map(([id, l]) => [`lessons/${id}.html`, pageModified(`lessons/${id}.html`, l)])),
  ...Object.fromEntries(Object.keys(PAGE_DATES).map((p) => [p, pageModified(p)])), 'index.html': pageModified('index.html'), 'lessons.html': pageModified('lessons.html') });

// 1. Valid ISO dates, none in the future, published never after modified and never before the site went live.
const before = all(lessons);
for (const [p, d] of Object.entries(before)) if (d && (!isDate(d) || d > today)) problems.push(`${p}: bad or future date ${d}`);
for (const [id, l] of Object.entries(lessons)) {
  if (!isDate(l.reviewed)) problems.push(`lesson ${id}: reviewed is not a date`);
  if (l.updated && (!isDate(l.updated) || l.updated < l.reviewed)) problems.push(`lesson ${id}: updated must be a date not earlier than reviewed`);
}
for (const [p, d] of Object.entries(PAGE_DATES)) {
  if (!d.evidence) problems.push(`${p}: a date needs its evidence`);
  if (d.published && (d.published < SITE_LAUNCH || d.published > d.modified)) problems.push(`${p}: published must be between the launch and modified`);
}
// 2. No fallback: a page with no source of its own gets no date.
for (const p of ['index.html', 'lessons.html']) if (before[p]) problems.push(`${p}: got a date with no evidence (${before[p]})`);
// 3. Changing one lesson changes only that lesson's date.
const id = Object.keys(lessons)[0];
const after = all({ ...lessons, [id]: { ...lessons[id], updated: today } });
const changed = Object.keys(after).filter((p) => after[p] !== before[p]);
if (changed.join() !== `lessons/${id}.html` && lessons[id].updated !== today) problems.push(`changing ${id} changed: ${changed.join(', ')}`);

if (problems.length) { console.error('Date checks failed:\n- ' + problems.join('\n- ')); process.exit(1); }
console.log(`Date checks passed: ${Object.values(before).filter(Boolean).length} dated pages checked, no fallback dates, one lesson change moves one date.`);
