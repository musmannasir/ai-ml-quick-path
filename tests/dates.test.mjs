// Unit tests for page dates (SEO-02 M4). Run: npm run test:dates (no build needed).
import { readdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PAGE_DATES, SITE_LAUNCH, pageModified } from '../src/data/page-dates.mjs';
import { CASES } from '../src/data/cases.mjs';
import { PROJECTS } from '../src/data/projects.mjs';
import { CHEATSHEETS } from '../src/data/cheatsheets.mjs';
import { TUTORIALS } from '../src/data/tutorials.mjs';
import { SIM_PAGES } from '../src/data/sim-pages.mjs';
import { CALCULATORS } from '../src/data/calculators.mjs';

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
  if (l.updated && !isDate(l.updated)) problems.push(`lesson ${id}: updated is not a date`);
}
for (const [p, d] of Object.entries(PAGE_DATES)) {
  if (!d.evidence) problems.push(`${p}: a date needs its evidence`);
  // A page written before it went live (it has `created`) may be published after its last content change: written on
  // `created`/`modified`, live on `published` (REL-01B.1). Its publication must not precede its creation.
  if (d.published && (d.published < SITE_LAUNCH || (d.created ? d.published < d.created : d.published > d.modified))) problems.push(`${p}: published must be ${d.created ? 'on or after created' : 'between the launch and modified'}`);
  // Pending publication: no publication date may be given or invented until the page is live.
  if (d.pending && d.published) problems.push(`${p}: pending pages must not have a published date`);
  if (d.created && (!isDate(d.created) || d.created > d.modified)) problems.push(`${p}: created must be a date on or before modified`);
}
// 2. No fallback: a page with no source of its own gets no date.
for (const p of ['index.html', 'lessons.html']) if (before[p]) problems.push(`${p}: got a date with no evidence (${before[p]})`);
// 2b. Review and change dates stay separate: a later review leaves lastmod alone; no updated: means no lastmod.
const L = { reviewed: '2026-12-03', updated: '2026-12-01' };
if (pageModified('lessons/x.html', L) !== '2026-12-01') problems.push('a review date later than updated changed lastmod');
if (pageModified('lessons/x.html', { reviewed: '2026-12-03', updated: '' }) !== '') problems.push('reviewed was used as a lastmod fallback');
// 2c. New cases, capstones and cheat sheets get no date until one is added by hand; no stale entries.
for (const p of ['cases/new-case.html', 'projects/c99-new.html', 'cheat-new-topic.html', 'tutorials/new-tutorial.html', 'calculators/new-calculator.html', 'simulations/new-simulation.html']) if (pageModified(p)) problems.push(`${p}: a new page inherited a date`);
const known = new Set([...CASES.map((c) => `cases/${c.id}.html`), ...PROJECTS.map((p) => `projects/${p.id}.html`), ...CHEATSHEETS.map((c) => `cheat-${c.id}.html`), ...TUTORIALS.map((t) => `tutorials/${t.id}.html`), ...CALCULATORS.map((c) => `calculators/${c.id}.html`), ...SIM_PAGES.map((p) => `simulations/${p.id}.html`), 'animations.html', 'author.html', 'editorial.html']);
for (const id of Object.keys(lessons)) known.add(`lessons/${id}.html`);
for (const p of Object.keys(PAGE_DATES)) if (!known.has(p)) problems.push(`${p}: dated page does not exist`);
// A lesson listed here (only to hold a pending publication) must agree with its own `updated:` front matter.
for (const [p, d] of Object.entries(PAGE_DATES)) { const m = p.match(/^lessons\/(.+)\.html$/); if (m && d.modified !== lessons[m[1]].updated) problems.push(`${p}: modified ${d.modified} differs from the lesson's updated ${lessons[m[1]].updated}`); }
// 2d. The verified set is preserved (74 lessons + 52 listed pages = 126; the lesson app-mcp was added in DEV-AI-01.1 and the tutorial mcp-server-csharp in DEV-AI-01.2 and mcp-server-python in DEV-AI-01.3; the ML.NET tutorial was added in SEO-04A, two tutorials in SEO-04B, two in SEO-04C, two calculators in SEO-05A, two in SEO-05B, one in SEO-05C, five simulation pages in SEO-07A). Change this number only with new evidence.
const dated = Object.values(all(lessons)).filter(Boolean).length;
if (dated !== 126) problems.push(`expected 126 dated pages, found ${dated}`);
// 3. Changing one lesson changes only that lesson's date.
const id = Object.keys(lessons)[0];
const after = all({ ...lessons, [id]: { ...lessons[id], updated: today } });
const changed = Object.keys(after).filter((p) => after[p] !== before[p]);
if (changed.join() !== `lessons/${id}.html` && lessons[id].updated !== today) problems.push(`changing ${id} changed: ${changed.join(', ')}`);

// Release gate: pages written but not yet live have no publication date. RELEASE=1 (the final release check) fails until
// each one gets the real day it went live.
const pending = Object.keys(PAGE_DATES).filter((p) => PAGE_DATES[p].pending);
if (process.env.RELEASE === '1' && pending.length) problems.push(`release gate: set the real publication date of ${pending.join(', ')}`);
if (problems.length) { console.error('Date checks failed:\n- ' + problems.join('\n- ')); process.exit(1); }
console.log(`Date checks passed: ${Object.values(before).filter(Boolean).length} dated pages checked, no fallback dates, one lesson change moves one date.${pending.length ? ` Pending publication (release gate): ${pending.length} page${pending.length > 1 ? 's' : ''}.` : ''}`);
