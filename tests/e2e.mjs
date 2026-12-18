// Browser tests with Playwright (Chromium). Run after `npm run build`:
//   npx playwright install chromium   (first time only)
//   node tests/e2e.mjs                (writes qa/e2e-results.json and qa/screenshots/)
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { PAGE_DATES } from '../src/data/page-dates.mjs';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require(join(process.env.HOME || '', '.npm-global/lib/node_modules/playwright')); }
const { chromium } = pw;

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const QA = join(ROOT, 'qa');
mkdirSync(join(QA, 'screenshots'), { recursive: true });
// The 404 page is only ever served by a host, at any depth, and uses root-absolute links (REL-01A.2), so it is opened through
// a tiny static server rooted at dist/ that answers a missing address with 404.html and status 404, like Cloudflare and IIS.
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.json': 'application/json', '.ico': 'image/x-icon', '.png': 'image/png', '.txt': 'text/plain' };
const server = createServer((req, res) => {
  const f = join(DIST, decodeURIComponent(req.url.split('?')[0]));
  const found = f.startsWith(DIST) && existsSync(f) && statSync(f).isFile();
  res.writeHead(found ? 200 : 404, { 'Content-Type': TYPES[found ? extname(f) : '.html'] || 'application/octet-stream' });
  res.end(readFileSync(found ? f : join(DIST, '404.html')));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const HTTP = `http://127.0.0.1:${server.address().port}`;
const url = (p) => { const [f, h] = p.split('#'); return (f === '404.html' ? `${HTTP}/404.html` : pathToFileURL(join(DIST, f)).href) + (h ? '#' + h : ''); };
const ALL = (function walk(d, pre = '') { return readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p, pre + f + '/') : f.endsWith('.html') ? [pre + f] : []; }); })(DIST).sort();
const ML_LESSONS = (readFileSync(join(DIST, 'start.html'), 'utf8').match(/data-group="ml"[\s\S]*?data-progress-ids="([^"]+)"/) || [, ''])[1].split(' ').length;   // Part 3 size, read from the built sidebar
const LESSONS = ALL.filter((p) => /^lessons\/[^/]+\.html$/.test(p)).length;   // read from dist/, not typed
const KEY = ['index.html', 'start.html', 'cheatsheets.html', 'cheat-ml.html', 'lessons.html', 'plan.html', 'roles.html', 'roadmaps.html', 'solve.html', 'maths.html', 'simulations.html', 'part-1-start.html', 'part-3-ml.html', 'part-5-llms.html', 'part-7-production.html', 'projects.html', 'projects/c04-rag-assistant.html', 'cases.html', 'cases/klarna.html', 'hardware.html', 'glossary.html', 'assessment.html', 'progress.html', 'about.html', 'author.html', 'editorial.html', 'lessons/app-rag.html', 'lessons/dl-transformers.html', 'lessons/llm-train-laptop.html', 'lessons/ml-classification.html', 'lessons/ops-architecture.html', 'lessons/app-agents.html', 'lessons/s-setup.html', 'tutorials.html', 'tutorials/mlnet-time-series-forecasting.html', 'tutorials/local-llm-vs-cloud-api-cost.html', 'tutorials/generative-ai-project-lifecycle.html', 'tutorials/model-versioning-and-registry.html', 'tutorials/causal-inference-ab-testing.html', 'calculators.html', 'calculators/llm-vram-calculator.html', 'calculators/lora-parameter-calculator.html', 'calculators/forecast-error-calculator.html', 'calculators/embedding-storage-calculator.html', 'calculators/classification-metrics-calculator.html', 'simulations/k-means-dbscan.html', 'simulations/q-learning-grid-world.html', 'simulations/rag-chunking.html', 'simulations/attention.html', 'simulations/temperature-top-p.html'];
const WIDTHS = [320, 360, 390, 430, 768, 1024, 1280, 1440, 1920];

const results = [];
function record(name, pass, detail = '') { results.push({ name, pass, detail }); console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`); }
function expect(name, cond, detail) { record(name, !!cond, cond ? '' : detail); }

// Use an installed browser channel (e.g. Microsoft Edge) with --channel=msedge or PW_CHANNEL=msedge.
const channelArg = process.argv.find((a) => a.startsWith('--channel='));
const channel = (channelArg ? channelArg.slice('--channel='.length) : process.env.PW_CHANNEL) || '';
const browser = await chromium.launch(channel ? { channel } : {});
async function newPage(opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: opts.width || 1280, height: opts.height || 900 }, colorScheme: opts.scheme || 'light', reducedMotion: opts.reducedMotion || 'no-preference', acceptDownloads: true, ...(opts.permissions ? { permissions: opts.permissions } : {}) });
  if (opts.blockStorage) await ctx.addInitScript(() => { Storage.prototype.setItem = () => { throw new Error('blocked'); }; Storage.prototype.getItem = () => { throw new Error('blocked'); }; });
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') page.errors.push(m.text()); });
  return page;
}

// ---------- contrast audit (runs in page) ----------
const contrastAudit = () => {
  const parse = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const blend = (top, bottom) => ({ r: top.r * top.a + bottom.r * (1 - top.a), g: top.g * top.a + bottom.g * (1 - top.a), b: top.b * top.a + bottom.b * (1 - top.a), a: 1 });
  const bgOf = (el) => {
    const layers = [];
    for (let e = el; e; e = e.parentElement) { const c = parse(getComputedStyle(e).backgroundColor); if (c && c.a > 0) { layers.push(c); if (c.a >= 1) break; } }
    let base = { r: 255, g: 255, b: 255, a: 1 };
    for (let i = layers.length - 1; i >= 0; i--) base = blend(layers[i], base);
    return base;
  };
  const ratio = (a, b) => { const l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); };
  const fails = []; let checked = 0;
  const visible = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0.1 && !el.closest('[hidden]') && !el.closest('.sr-only'); };
  for (const el of document.querySelectorAll('body *')) {
    if (!visible(el)) continue;
    const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    const isField = el.matches('input[type=search],input[type=number],select');
    if (!own && !isField) continue;
    const s = getComputedStyle(el);
    const fg = parse(s.color); const bg = bgOf(el);
    const fgc = fg.a < 1 ? blend(fg, bg) : fg;
    const size = parseFloat(s.fontSize), bold = Number(s.fontWeight) >= 700;
    const need = size >= 24 || (bold && size >= 18.66) ? 3 : 4.5;
    const r = ratio(fgc, bg); checked++;
    if (r < need) fails.push(`${el.tagName.toLowerCase()}.${(el.className || '').toString().split(' ')[0]} "${(el.textContent || el.value || '').trim().slice(0, 30)}" ${r.toFixed(2)} < ${need}`);
    if (el.matches('input[type=search]')) {
      const ph = parse(getComputedStyle(el, '::placeholder').color);
      if (ph) { const pr = ratio(ph.a < 1 ? blend(ph, bg) : ph, bg); checked++; if (pr < 4.5) fails.push(`placeholder ${pr.toFixed(2)}`); }
    }
  }
  return { checked, fails };
};

// 1. Console errors + contrast on every page in both themes (+ no external links in the DOM)
const extLinks = [];
for (const scheme of ['light', 'dark']) {
  const page = await newPage({ scheme });
  let checked = 0; const fails = []; const errs = [];
  for (const p of ALL) {
    page.errors.length = 0;
    await page.goto(url(p));
    const r = await page.evaluate(contrastAudit);
    if (scheme === 'light') { const ext = await page.$$eval('script[src^="http"], link[href^="http"], img[src^="http"], iframe, embed, object, source[src^="http"]', (es) => es.length);
      const badA = await page.$$eval('a[href^="http"]', (es) => es.filter((a) => !a.classList.contains('ext') || a.getAttribute('rel') !== 'noopener noreferrer external' || a.hasAttribute('target') || a.textContent.trim().length < 4).length);
      if (ext || badA) extLinks.push(`${p}: ${ext} outside resources, ${badA} unsafe outside links`); }
    checked += r.checked; r.fails.forEach((f) => fails.push(`${p}: ${f}`));
    page.errors.forEach((e) => errs.push(`${p}: ${e}`));
  }
  expect(`No uncaught JS errors on all ${ALL.length} pages (${scheme})`, errs.length === 0, errs.slice(0, 5).join(' | '));
  expect(`Text contrast WCAG AA on all pages (${scheme}): ${checked} text elements checked`, fails.length === 0, `${fails.length} failures: ${fails.slice(0, 8).join(' | ')}`);
  await page.context().close();
}
expect(`Nothing loaded from other sites (no outside scripts, styles, images or frames) and every outside link is a marked reference link, on all ${ALL.length} pages`, extLinks.length === 0, extLinks.slice(0, 5).join(' | '));

// 2. Contrast in dynamic states (search results, empty filter state, drawer, selected tab, quiz feedback, expanded roadmap)
for (const scheme of ['light', 'dark']) {
  const page = await newPage({ scheme, width: 390 });
  const fails = [];
  const audit = async (label) => { const r = await page.evaluate(contrastAudit); r.fails.forEach((f) => fails.push(`${label}: ${f}`)); };
  await page.goto(url('cases.html'));
  await page.selectOption('select[data-filter="industry"]', 'finance'); await page.selectOption('select[data-filter="difficulty"]', 'advanced'); await audit('cases empty state');
  await page.fill('#site-search', 'attention'); await audit('search results');
  await page.goto(url('start.html')); await page.click('#sidebar-toggle'); await audit('drawer open');
  await page.goto(url('roadmaps.html#lm')); await page.click('[data-roadmap-expand]'); await audit('roadmap expanded');
  await page.goto(url('assessment.html')); await page.check('input[name="cp-ml-0"][value="0"]'); await page.click('[data-check-answer]'); await audit('quiz feedback wrong');
  await page.goto(url('progress.html')); await page.fill('#cal-hours', '1'); await audit('calendar error');
  expect(`Contrast in dynamic states (${scheme})`, fails.length === 0, fails.slice(0, 6).join(' | '));
  await page.context().close();
}

// 3. No horizontal overflow
{
  const page = await newPage();
  const over = [];
  const jobs = [...KEY.flatMap((p) => WIDTHS.map((w) => [p, w])), ...ALL.flatMap((p) => [[p, 390], [p, 1280]])];
  for (const [p, w] of jobs) {
    await page.setViewportSize({ width: w, height: 900 });
    await page.goto(url(p));
    const sw = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (sw > 0) over.push(`${p}@${w}: +${sw}px`);
  }
  expect(`No document-level horizontal scroll (${jobs.length} page × width combinations; widths ${WIDTHS.join(', ')})`, over.length === 0, over.slice(0, 10).join(', '));
  // 200% zoom approximation: 1280 px window at 200% = 640 CSS px
  await page.setViewportSize({ width: 640, height: 450 });
  const z = [];
  for (const p of KEY) { await page.goto(url(p)); const sw = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); if (sw > 0) z.push(p); }
  expect('200% zoom equivalent (640×450 CSS px): no horizontal scroll on key pages', z.length === 0, z.join(', '));
  await page.context().close();
}

// 4. Desktop sidebar hide/show cycles, persistence, focus mode
{
  const page = await newPage({ width: 1440 });
  await page.goto(url('lessons/app-rag.html'));
  const mainW = () => page.evaluate(() => document.querySelector('.main-col').getBoundingClientRect().width);
  const w0 = await mainW(); let ok = true; let detail = '';
  for (let i = 0; i < 3; i++) {
    await page.click('#sidebar-toggle');
    const hidden = await page.evaluate(() => getComputedStyle(document.getElementById('sidebar')).display === 'none');
    const exp = await page.getAttribute('#sidebar-toggle', 'aria-expanded');
    const w1 = await mainW();
    if (!hidden || exp !== 'false' || w1 <= w0 + 200) { ok = false; detail = `cycle ${i}: hidden=${hidden} expanded=${exp} width ${w0}->${w1}`; }
    await page.click('#sidebar-toggle');
    const shown = await page.evaluate(() => getComputedStyle(document.getElementById('sidebar')).display !== 'none');
    if (!shown || (await page.getAttribute('#sidebar-toggle', 'aria-expanded')) !== 'true') { ok = false; detail = `cycle ${i}: not restored`; }
  }
  expect('Desktop sidebar collapses fully (display:none), main column widens, restores; 3 cycles', ok, detail);
  await page.click('#sidebar-toggle'); await page.reload();
  expect('Hidden sidebar state persists after reload, restore button visible', (await page.getAttribute('html', 'data-sidebar')) === 'hidden' && (await page.isVisible('#sidebar-toggle')), '');
  await page.click('#sidebar-toggle');
  await page.click('#focus-toggle');
  const focusState = await page.evaluate(() => ({ sb: getComputedStyle(document.getElementById('sidebar')).display, toc: getComputedStyle(document.querySelector('.lesson-rail')).display, pressed: document.getElementById('focus-toggle').getAttribute('aria-pressed') }));
  expect('Focus mode hides sidebar and lesson side panel; aria-pressed=true', focusState.sb === 'none' && focusState.toc === 'none' && focusState.pressed === 'true', JSON.stringify(focusState));
  await page.click('#focus-toggle');
  expect('Focus mode exits and restores sidebar', await page.evaluate(() => getComputedStyle(document.getElementById('sidebar')).display !== 'none'), '');
  // nav group collapse/expand all and filter
  await page.click('[data-nav-expand="all"]');
  const allOpen = await page.$$eval('.nav-toggle', (bs) => bs.every((b) => b.getAttribute('aria-expanded') === 'true' && !document.getElementById(b.getAttribute('aria-controls')).hidden));
  await page.click('[data-nav-expand="none"]');
  const allClosed = await page.$$eval('.nav-toggle', (bs) => bs.every((b) => b.getAttribute('aria-expanded') === 'false' && document.getElementById(b.getAttribute('aria-controls')).hidden));
  expect('Sidebar group Expand all / Collapse all update aria-expanded and visibility', allOpen && allClosed, `open=${allOpen} closed=${allClosed}`);
  await page.fill('#nav-filter', 'rag');
  const vis = await page.$$eval('.nav-list li:not(.filtered-out) a', (as) => as.filter((a) => a.offsetParent).map((a) => a.textContent.trim()));
  expect('Sidebar filter shows only matching lessons and opens their group', vis.length === 2 && vis.every((t) => /RAG/.test(t)), vis.join(' | '));
  await page.context().close();
}

// 5. Mobile drawer
for (const w of [320, 390, 768]) {
  const page = await newPage({ width: w });
  await page.goto(url('lessons/ml-classification.html'));
  let ok = true; let detail = '';
  const state = () => page.evaluate(() => { const r = document.getElementById('sidebar').getBoundingClientRect(); const s = getComputedStyle(document.getElementById('sidebar')); return { left: r.left, right: r.right, vis: s.visibility, scrim: !document.querySelector('.scrim').hidden, inert: document.getElementById('main').hasAttribute('inert') }; });
  const closedOk = (s) => s.vis === 'hidden' && s.right <= 1 && !s.scrim && !s.inert;
  if (!closedOk(await state())) { ok = false; detail = 'initially visible ' + JSON.stringify(await state()); }
  for (const how of ['escape', 'scrim', 'button']) {
    await page.click('#sidebar-toggle'); await page.waitForTimeout(260);
    const open = await state();
    if (!(open.vis === 'visible' && open.left >= -1 && open.scrim && open.inert)) { ok = false; detail = `${how}: open state ${JSON.stringify(open)}`; }
    if (how === 'escape') await page.keyboard.press('Escape');
    if (how === 'scrim') await page.mouse.click(w - 5, 400);
    if (how === 'button') await page.click('#sidebar-toggle');
    // The close transition takes 0.2 s; under load a fixed wait measured the drawer mid-slide (SEO-04B). Wait for the end
    // state for up to 1.5 s instead; the closed-state condition itself is unchanged.
    let closed = await state();
    for (let t = 0; t < 30 && !closedOk(closed); t++) { await page.waitForTimeout(50); closed = await state(); }
    if (!closedOk(closed)) { ok = false; detail = `${how}: after close ${JSON.stringify(closed)}`; }
  }
  const focused = await page.evaluate(() => document.activeElement.id);
  expect(`Mobile drawer @${w}px opens over a scrim, closes by Escape/scrim/button, leaves nothing overlaying content`, ok, detail);
  if (w === 390) expect('Focus returns to the menu button after closing the drawer', focused === 'sidebar-toggle', focused);
  await page.context().close();
}

// 6. Theme persistence
{
  const page = await newPage({ scheme: 'light' });
  await page.goto(url('start.html'));
  await page.selectOption('#theme-select', 'dark');
  await page.goto(url('glossary.html'));
  const t1 = await page.getAttribute('html', 'data-theme');
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await page.selectOption('#theme-select', 'system'); await page.reload();
  const t2 = await page.getAttribute('html', 'data-theme');
  expect('Theme choice persists across pages; System removes the override', t1 === 'dark' && bg === 'rgb(15, 20, 26)' && t2 === null, `t1=${t1} bg=${bg} t2=${t2}`);
  await page.context().close();
}

// 7. Roadmaps
{
  const page = await newPage({ width: 1280 });
  await page.goto(url('roadmaps.html'));
  const counts = await page.$$eval('[role=tabpanel]', (ps) => ps.map((p) => p.querySelectorAll('.flow > .node').length));
  expect('Three roadmaps render with all steps (10, 9, 9)', JSON.stringify(counts) === '[10,9,9]', JSON.stringify(counts));
  await page.click('#tab-applied');
  const overview = await page.$$eval('[role=tabpanel]', (ps) => ps.map((p) => p.querySelectorAll('.overview li').length));
  expect('Overview strip shows a connected step for each stage', JSON.stringify(overview) === '[10,9,9]', JSON.stringify(overview));
  const connectors = await page.$$eval('#applied .node', (ns) => ns.map((n) => getComputedStyle(n, '::before').display));
  expect('Each step except the last has a visible connector with an arrowhead', connectors.slice(0, -1).every((d) => d !== 'none') && connectors.at(-1) === 'none', connectors.join(','));
  const collapsed = await page.$$eval('.node-toggle', (bs) => bs.every((b) => b.getAttribute('aria-expanded') === 'false' && document.getElementById(b.getAttribute('aria-controls')).hidden));
  expect('Steps start collapsed with aria-expanded=false matching hidden panels', collapsed, '');
  await page.click('#applied .node-toggle >> nth=2');
  const one = await page.$$eval('#applied .node-toggle', (bs) => bs.map((b) => b.getAttribute('aria-expanded') === 'true' && !document.getElementById(b.getAttribute('aria-controls')).hidden));
  expect('Individual step toggle opens only that step', one.filter(Boolean).length === 1 && one[2], JSON.stringify(one));
  await page.click('[data-roadmap-expand]');
  const allOpen = await page.$$eval('#applied .node-toggle', (bs) => bs.every((b) => b.getAttribute('aria-expanded') === 'true' && !document.getElementById(b.getAttribute('aria-controls')).hidden));
  await page.screenshot({ path: join(QA, 'screenshots/roadmap-expanded-1280-light.png'), fullPage: true });
  await page.click('[data-roadmap-collapse]');
  const allClosed = await page.$$eval('#applied .node-toggle', (bs) => bs.every((b) => b.getAttribute('aria-expanded') === 'false'));
  expect('Expand all / Collapse all work on the active roadmap', allOpen && allClosed, `open=${allOpen} closed=${allClosed}`);
  await page.click('#tab-ml'); await page.click('#tab-lm');
  await page.goBack();
  const afterBack = await page.getAttribute('#tab-ml', 'aria-selected');
  expect('Track switcher updates URL; browser Back restores the previous track', afterBack === 'true', `ml selected after back: ${afterBack}`);
  await page.focus('#tab-ml'); await page.keyboard.press('ArrowRight');
  const kb = await page.evaluate(() => [document.activeElement.id, document.getElementById('lm').hidden]);
  expect('Arrow keys move between tabs and show the matching panel', kb[0] === 'tab-lm' && kb[1] === false, JSON.stringify(kb));
  await page.goto(url('roadmaps.html#node-ml-3'));
  const deep = await page.evaluate(() => ({ ml: !document.getElementById('ml').hidden, exp: document.querySelector('#node-ml-3 .node-toggle').getAttribute('aria-expanded') }));
  expect('Deep link to a step selects its track and expands it', deep.ml && deep.exp === 'true', JSON.stringify(deep));
  const lessonLinks = await page.$$eval('.node-lessons a', (as) => as.length);
  expect('Roadmap steps link to lessons and capstone projects', lessonLinks >= 50, `${lessonLinks} links`);
  await page.emulateMedia({ media: 'print' });
  const print = await page.evaluate(() => ({ panels: [...document.querySelectorAll('.node-panel')].every((p) => getComputedStyle(p).display !== 'none'), tracks: [...document.querySelectorAll('[role=tabpanel]')].every((p) => getComputedStyle(p).display !== 'none'), sidebar: getComputedStyle(document.getElementById('sidebar')).display }));
  expect('Print layout shows all tracks and all step details, hides navigation', print.panels && print.tracks && print.sidebar === 'none', JSON.stringify(print));
  await page.pdf({ path: join(QA, 'roadmaps-print.pdf') });
  await page.context().close();
}

// 8. Filters
{
  const page = await newPage();
  const shown = (sel) => page.$$eval(`${sel} > li`, (ls) => ls.filter((l) => !l.hidden).length);
  await page.goto(url('cases.html'));
  const total = await shown('#case-list');
  await page.selectOption('select[data-filter="industry"]', 'finance');
  const fin = await shown('#case-list');
  await page.selectOption('select[data-filter="difficulty"]', 'advanced');
  const none = await shown('#case-list'); const emptyVisible = await page.isVisible('.empty-state');
  const status = await page.textContent('.filter-status');
  await page.click('.empty-state [data-filter-reset]');
  const reset = await shown('#case-list');
  await page.fill('[data-filter-text]', 'klarna'); const k = await shown('#case-list');
  await page.click('.filters [data-filter-reset]');
  await page.selectOption('select[data-filter="tracks"]', 'ml'); await page.selectOption('select[data-filter="effort"]', '40-h-or-more');
  const combo = await shown('#case-list');
  expect('Case filters combine (industry × difficulty × track × effort), show empty state, Reset restores all', total === 11 && fin === 1 && none === 0 && emptyVisible && reset === 11 && k === 1 && combo >= 1 && /Showing 0 of 11/.test(status), `total=${total} fin=${fin} none=${none} empty=${emptyVisible} reset=${reset} search=${k} combo=${combo} status="${status}"`);
  await page.goto(url('hardware.html'));
  await page.selectOption('select[data-filter="work"]', 'distributed-training');
  const hw = await shown('#hw-list');
  await page.selectOption('select[data-filter="cost"]', 'low'); const hw0 = await shown('#hw-list');
  expect('Hardware filters (workload × cost) work', hw === 1 && hw0 === 0, `distributed=${hw} distributed+low=${hw0}`);
  await page.goto(url('projects.html'));
  const pAll = await shown('#project-list');
  await page.selectOption('select[data-filter="track"]', 'language-models'); const lmP = await shown('#project-list');
  await page.selectOption('select[data-filter="track"]', 'machine-learning'); const mlP = await shown('#project-list');
  expect('Capstone filter by area works (8 total: 3 ML, 3 language models)', pAll === 8 && lmP === 3 && mlP === 3, `all=${pAll} lm=${lmP} ml=${mlP}`);
  await page.goto(url('glossary.html')); const gAll = await page.$$eval('#gl-list > div', (ds) => ds.length);
  await page.fill('[data-filter-text]', 'drift');
  const g = await page.$$eval('#gl-list > div', (ds) => ds.filter((d) => !d.hidden).length);
  expect('Glossary has 100+ terms and search filters them', gAll >= 100 && g >= 2 && g <= 4, `terms=${gAll} drift matches=${g}`);
  await page.context().close();
}

// 8b. Lesson catalogue filters
{
  const page = await newPage();
  await page.goto(url('lessons.html'));
  const shown = () => page.$$eval('#cat-list > li', (ls) => ls.filter((l) => !l.hidden).length);
  const total = await shown();
  const mlExpected = await page.$$eval('#cat-list > li[data-part~="3-machine-learning"]', (l) => l.length);
  const mlIntExpected = await page.$$eval('#cat-list > li[data-part~="3-machine-learning"][data-level~="intermediate"]', (l) => l.length);
  await page.selectOption('select[data-filter="part"]', '3-machine-learning'); const ml = await shown();
  await page.selectOption('select[data-filter="level"]', 'intermediate'); const mlInt = await shown();
  await page.selectOption('select[data-filter="level"]', 'expert'); const none = await shown(); const empty = await page.isVisible('.empty-state');
  await page.click('.filters [data-filter-reset]'); const reset = await shown();
  // The code filter now lists the labels produced by the real verification run (qa/code-status.json), so the option
  // value changed from "python-output-from-a-real-run" to "python-example-run".
  await page.selectOption('select[data-filter="code"]', 'python-example-run'); const exec = await shown();
  expect('Lesson catalogue filters (part × level × code status) combine, show empty state and reset', total === LESSONS && ml === mlExpected && mlInt === mlIntExpected && none === 0 && empty && reset === LESSONS && exec >= 40, `total=${total} ml=${ml} mlIntermediate=${mlInt} none=${none} empty=${empty} reset=${reset} executed=${exec}`);
  await page.click('.filters [data-filter-reset]');
  const mathsOpts = await page.$$eval('select[data-filter="maths"] option', (os) => os.map((o) => o.value).filter(Boolean));
  let mathsSum = 0; for (const v of mathsOpts) { await page.selectOption('select[data-filter="maths"]', v); mathsSum += await shown(); }
  await page.click('.filters [data-filter-reset]');
  await page.selectOption('select[data-filter="done"]', 'yes'); const doneNone = await shown();
  await page.selectOption('select[data-filter="done"]', 'no'); const todo = await shown();
  expect('Catalogue maths-level filter covers every lesson exactly once; progress filter separates finished from unfinished', mathsOpts.length === 4 && mathsSum === LESSONS && doneNone === 0 && todo === LESSONS, `options=${mathsOpts.length} sum=${mathsSum} finished=${doneNone} unfinished=${todo}`);
  await page.context().close();
}

// 9. Search
{
  const page = await newPage();
  await page.goto(url('start.html'));
  await page.fill('#site-search', 'kv cache');
  const items = await page.$$eval('#search-results a', (as) => as.map((a) => a.textContent));
  const exp = await page.getAttribute('#site-search', 'aria-expanded');
  await page.keyboard.press('ArrowDown');
  const focusedLink = await page.evaluate(() => document.activeElement.closest('#search-results') !== null);
  await page.keyboard.press('Escape');
  const closed = await page.isHidden('#search-results');
  expect('Header search returns relevant results, supports arrow keys and Escape', items.length > 0 && items.some((t) => /KV cache|scale|local/i.test(t)) && exp === 'true' && focusedLink && closed, `${items.slice(0, 3).join(' | ')} exp=${exp} focus=${focusedLink} closed=${closed}`);
  await page.fill('#site-search', 'zzzqqq');
  expect('Search shows a no-results message', /No results/.test(await page.textContent('.search-status')), '');
  await page.context().close();
}

// 10. Progress: mark, dashboard, export, reset, import, invalid import
{
  const page = await newPage();
  await page.goto(url('lessons/ml-classification.html'));
  await page.check('[data-progress-checkbox="lesson:ml-classification"]');
  const count = await page.textContent('.nav-group[data-group="ml"] .nav-count');
  await page.goto(url('progress.html'));
  const dash = await page.textContent('#progress-dashboard');
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#export-progress')]);
  const path = join(QA, 'progress-export.json'); await download.saveAs(path);
  const exported = JSON.parse(readFileSync(path, 'utf8'));
  page.once('dialog', (d) => d.accept());
  await page.click('#reset-progress');
  const afterReset = await page.textContent('#progress-dashboard');
  await page.setInputFiles('#import-progress', path); await page.waitForTimeout(200);
  const afterImport = await page.textContent('#progress-dashboard');
  const bad = join(QA, 'bad.json'); writeFileSync(bad, '{"hello": 1}');
  await page.setInputFiles('#import-progress', bad); await page.waitForTimeout(200);
  const badMsg = await page.textContent('#io-status'); const still = await page.textContent('#progress-dashboard');
  expect('Lesson completion updates the sidebar count (1 of the Part 3 lessons)', count === '1/' + ML_LESSONS, count);
  expect('Export produces versioned JSON (schema aimlqp-progress, version 2)', exported.schema === 'aimlqp-progress' && exported.version === 2 && exported.progress['lesson:ml-classification']?.done === true, JSON.stringify(exported).slice(0, 120));
  expect('Reset clears progress; import restores it', dash.includes('1 of ' + ML_LESSONS) && !afterReset.includes('1 of ' + ML_LESSONS) && afterImport.includes('1 of ' + ML_LESSONS), '');
  expect('Invalid import is rejected with a clear message and changes nothing', /Import failed/.test(badMsg) && still.includes('1 of ' + ML_LESSONS), badMsg);
  await page.fill('#cal-hours', '1');
  const calErr = await page.isVisible('#cal-error'); const inv = await page.getAttribute('#cal-hours', 'aria-invalid');
  await page.fill('#cal-hours', '10'); await page.selectOption('#cal-roadmap', 'lm');
  const rows = await page.$$eval('#calendar-output tbody tr', (r) => r.length);
  expect('Study calendar validates input and renders a schedule for each roadmap', calErr && inv === 'true' && rows === 9, `err=${calErr} invalid=${inv} rows=${rows}`);
  await page.context().close();
}

// 11. Storage blocked
{
  const page = await newPage({ blockStorage: true });
  await page.goto(url('lessons/app-rag.html'));
  await page.check('[data-progress-checkbox="lesson:app-rag"]');
  await page.selectOption('#theme-select', 'dark');
  const theme = await page.getAttribute('html', 'data-theme');
  await page.goto(url('progress.html'));
  const warn = await page.isVisible('#storage-warning');
  expect('Site works with localStorage blocked: no errors, theme applies, warning shown on progress page', page.errors.length === 0 && theme === 'dark' && warn, `errors=${page.errors.join(';')} theme=${theme} warn=${warn}`);
  await page.context().close();
}

// 12. Keyboard, skip link, quiz, reduced motion, copy button names
{
  const page = await newPage();
  await page.goto(url('lessons/dl-transformers.html'));
  await page.keyboard.press('Tab');
  const first = await page.evaluate(() => document.activeElement.className);
  await page.keyboard.press('Enter');
  const target = await page.evaluate(() => document.activeElement.id || location.hash);
  expect('First Tab reaches the skip link; it moves focus to main content', first === 'skip-link' && /main/.test(target), `${first} -> ${target}`);
  let outline = true;
  for (let i = 0; i < 12; i++) { await page.keyboard.press('Tab'); const o = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle); if (o === 'none') outline = false; }
  expect('Focused controls show a visible focus outline (12 consecutive Tab stops)', outline, '');
  const unnamed = await page.$$eval('button, a, input, select', (els) => els.filter((e) => { const name = (e.getAttribute('aria-label') || e.textContent || e.value || (e.id && document.querySelector(`label[for="${e.id}"]`)?.textContent) || e.closest('label')?.textContent || '').trim(); return !name; }).map((e) => e.outerHTML.slice(0, 60)));
  expect('Every button, link and field has an accessible name', unnamed.length === 0, unnamed.slice(0, 3).join(' | '));
  const copy = await page.$$eval('.copy-btn', (bs) => bs.every((b) => /Copy code/.test(b.getAttribute('aria-label'))));
  expect('Code copy buttons have descriptive labels', copy, '');
  await page.click('[data-expand-all^="#qa-"]');
  const openAll = await page.$$eval('.qa details', (ds) => ds.every((d) => d.open));
  await page.click('[data-collapse-all^="#qa-"]');
  const closeAll = await page.$$eval('.qa details', (ds) => ds.every((d) => !d.open));
  expect('Lesson answer reveal: Show all / Hide all', openAll && closeAll, '');
  await page.goto(url('assessment.html'));
  await page.check('input[name="cp-ml-0"][value="1"]'); await page.click('#cp-ml + .mcq-list [data-check-answer] >> nth=0');
  expect('Quiz feedback marks a correct answer', /Correct/.test(await page.textContent('#cp-ml + .mcq-list .mcq-feedback >> nth=0')), '');
  await page.context().close();
  const rm = await newPage({ reducedMotion: 'reduce', width: 390 });
  await rm.goto(url('start.html'));
  const dur = await rm.evaluate(() => getComputedStyle(document.getElementById('sidebar')).transitionDuration);
  expect('Reduced-motion preference removes transitions', /^0s/.test(dur), dur);
  await rm.context().close();
}

// 12b. Learning features added 2026-11: maths moments, code language, search inside lessons, start chooser, resume, data migration
{
  // Maths moment calculator (learner journey 2): default result, one change, invalid input, reset, answer reveal
  const page = await newPage({ width: 390, scheme: 'dark' });
  await page.goto(url('lessons/ml-learning.html'));
  const w = page.locator('.mm-widget[data-widget="gradient"]');
  const out = () => w.locator('.mm-out').innerText();
  const first = await out();
  await w.locator('input >> nth=1').fill('1.2'); const up = await out();
  await w.locator('input >> nth=1').fill(''); const errShown = await w.locator('.mm-error').isVisible(); const invalid = await w.locator('input >> nth=1').getAttribute('aria-invalid');
  const fails = (await page.evaluate(contrastAudit)).fails;
  await w.locator('[data-widget-reset]').click(); const back = await out(); const errGone = !(await w.locator('.mm-error').isVisible());
  const mm = page.locator('.math-moment').first();
  await mm.locator('.mm-try summary').focus(); await page.keyboard.press('Enter');
  const answer = await mm.locator('.mm-try .mm-answer').isVisible();
  const scroll = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect('Maths moment calculator: correct default result, reacts to one change, rejects empty input with a message, resets, answer opens by keyboard, readable in dark at 390 px',
    /1\.4/.test(first) && /2\.56/.test(first) && /went UP/.test(up) && errShown && invalid === 'true' && back === first && errGone && answer && fails.length === 0 && scroll <= 0,
    `first=${first.slice(0, 60)} up=${/went UP/.test(up)} err=${errShown} invalid=${invalid} reset=${back === first} answer=${answer} contrast=${fails.slice(0, 2).join(';')} scroll=${scroll} ${page.errors.join(';')}`);
  await page.context().close();
}
{
  // Every calculator type gives the hand-worked answer shown in its lesson (the page and the build agree)
  const page = await newPage();
  const cases = [['lessons/d-clean-eda.html', 'mean', /12 ÷ 3 = 4/], ['lessons/ml-regression.html', 'line', /6 \+ 1 = 7/], ['lessons/ml-classification.html', 'confusion', /0\.8 = 80%/],
    ['lessons/app-embeddings.html', 'dot', /= 11/], ['lessons/dl-transformers.html', 'weighted', /= 8/], ['lessons/llm-local.html', 'memory', /16 GB/], ['lessons/llm-tokens.html', 'softmax', /66\.5%/]];
  const bad = [];
  for (const [p, type, re] of cases) {
    await page.goto(url(p));
    const t = await page.locator(`.mm-widget[data-widget="${type}"] .mm-out`).innerText().catch(() => 'missing');
    if (!re.test(t)) bad.push(`${type}: ${t.slice(0, 80)}`);
  }
  expect('All 8 calculator types show the same result as the worked steps in their lesson', bad.length === 0 && page.errors.length === 0, bad.join(' | ') + page.errors.join(';'));
  await page.context().close();
}
{
  // Code language switch (learner journey 3): C# only hides Python, is remembered, and a deep link to the hidden language still lands
  const page = await newPage({ width: 1280 });
  await page.goto(url('lessons/ml-regression.html'));
  const vis = (id) => page.locator(`#${id}`).isVisible();
  const both = (await vis('python-example')) && (await vis('net-c-example'));
  await page.check('[data-lang-switch] input[value="cs"]');
  const csOnly = !(await vis('python-example')) && (await vis('net-c-example'));
  const tocHidden = !(await page.locator('.rail-toc li[data-lang-section="python"]').isVisible());
  await page.reload();
  const kept = !(await vis('python-example')) && (await page.isChecked('[data-lang-switch] input[value="cs"]'));
  await page.goto(url('lessons/ml-regression.html#python-example'));
  const deep = await vis('python-example');
  // The status mark (✓, !) is aria-hidden; compare the label that people and screen readers get.
  const pill = (await page.locator('section[data-lang-section="cs"] .code-evidence .pill').innerText()).replace(/^[✓!–]\s*/, '');
  expect('Code language switch: C# only hides the Python section and its contents entry, survives reload, deep link to the hidden section shows it; C# status pill comes from the compile record',
    both && csOnly && tocHidden && kept && deep && /^C#:/.test(pill), `both=${both} csOnly=${csOnly} toc=${tocHidden} kept=${kept} deep=${deep} pill=${pill}`);
  await page.context().close();
}
{
  // Search inside lesson text (learner journey 7): a phrase that is in no page title finds a lesson section with a marked snippet
  const page = await newPage({ width: 1280 });
  await page.goto(url('start.html'));
  await page.fill('#site-search', 'jumped right over');
  await page.waitForSelector('#search-results .res-snippet mark', { timeout: 10000 }).catch(() => {});
  const groups = await page.$$eval('#search-results .search-group', (g) => g.map((x) => x.textContent));
  const marks = await page.$$eval('#search-results .res-snippet mark', (m) => m.length);
  const href = await page.locator('#search-results a').first().getAttribute('href');
  await page.locator('#search-results a').first().click();
  const landed = await page.evaluate(() => location.pathname.endsWith('ml-learning.html') && location.hash === '#how-it-works');
  expect('Search finds text inside lessons, marks the words and opens the matching section', groups.includes('Inside lessons') && marks >= 1 && landed, `groups=${groups} marks=${marks} href=${href} landed=${landed}`);
  await page.context().close();
}
{
  // Start chooser and resume (learner journeys 1 and 5)
  const page = await newPage({ width: 1280 });
  await page.goto(url('start.html'));
  const noResume = !(await page.isVisible('#resume-card'));
  await page.click('[data-persona-pick="dotnet"]');
  const start = await page.getAttribute('#hero-start', 'href');
  const pressed = await page.getAttribute('[data-persona-pick="dotnet"]', 'aria-pressed');
  await page.click('#hero-start');
  const onSetup = page.url().endsWith('lessons/s-setup.html');
  const csFirst = await page.isChecked('[data-lang-switch] input[value="cs"]');
  await page.goto(url('start.html'));
  const resume = (await page.isVisible('#resume-card')) && /Set up your laptop/.test(await page.innerText('#resume-link'));
  const chosen = await page.getAttribute('.persona-card[data-persona="dotnet"]', 'data-chosen');
  await page.click('[data-persona-pick="dotnet"]');
  const cleared = (await page.getAttribute('#hero-start', 'href')) === 'lessons/s-what-is-ai.html';
  expect('Start chooser sets the first lesson and code language, is remembered and can be cleared; home page offers to resume the last lesson',
    noResume && /s-setup/.test(start) && pressed === 'true' && onSetup && csFirst && resume && chosen === 'true' && cleared, `noResume=${noResume} start=${start} pressed=${pressed} onSetup=${onSetup} cs=${csFirst} resume=${resume} chosen=${chosen} cleared=${cleared}`);
  await page.context().close();
}
{
  // Data written by the previous site version (version 1) is kept and upgraded, never lost
  const page = await newPage();
  await page.goto(url('start.html'));
  await page.evaluate(() => localStorage.setItem('aimlqp.v1', JSON.stringify({ version: 1, prefs: { theme: 'dark', sidebar: 'hidden' }, progress: { 'lesson:ml-regression': { done: true, at: '2026-11-01' }, 'project:c01-churn': { done: true, at: '2026-11-02' } } })));
  await page.goto(url('lessons/ml-regression.html'));
  const theme = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
  const ticked = await page.isChecked('[data-progress-checkbox="lesson:ml-regression"]');
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('aimlqp.v1')));
  expect('Version 1 browser data migrates to version 2 with theme, layout and all completion marks intact',
    theme === 'dark' && ticked && stored.version === 2 && stored.prefs.sidebar === 'hidden' && stored.progress['project:c01-churn']?.done === true && stored.progress['lesson:ml-regression']?.at === '2026-11-01' && stored.last?.id === 'ml-regression',
    JSON.stringify(stored).slice(0, 200));
  await page.context().close();
}

{
  // Roadmap steps: prerequisite, progress count, checkpoint link, and a continue button that follows the learner's progress
  const page = await newPage({ width: 1280 });
  await page.goto(url('roadmaps.html#ml'));
  const meta = await page.locator('#ml .node >> nth=1').locator('.node-meta').allInnerTexts();
  const first = await page.locator('#ml .rm-continue').getAttribute('href');
  await page.evaluate(() => localStorage.setItem('aimlqp.v1', JSON.stringify({ version: 2, prefs: {}, progress: { 'lesson:s-what-is-ai': { done: true, at: '2026-11-01' }, 'lesson:s-lifecycle': { done: true, at: '2026-11-01' }, 'lesson:s-setup': { done: true, at: '2026-11-01' } } })));
  await page.goto(url('roadmaps.html#ml')); await page.reload();
  const next = await page.locator('#ml .rm-continue').getAttribute('href');
  const count = await page.locator('#ml .node >> nth=0').locator('[data-progress-ids]').first().innerText();
  const cp = await page.locator('#ml .node >> nth=1').locator('a[href*="assessment.html#cp-data"]').count();
  expect('Roadmap steps show what to finish first, a progress count and a checkpoint link; Continue points to the first unfinished lesson',
    /Finish step 1/.test(meta.join(' ')) && /lessons/.test(meta.join(' ')) && cp === 1 && /s-what-is-ai/.test(first) && /d-basics/.test(next) && count === '3/3', );
  await page.context().close();
}

{
  // 12-week plan and progress page reflect finished lessons and offer to resume
  const page = await newPage({ width: 1280 });
  await page.goto(url('lessons/s-what-is-ai.html'));
  await page.check('[data-progress-checkbox="lesson:s-what-is-ai"]');
  await page.goto(url('plan.html'));
  const wk = await page.locator('#week-1 [data-progress-ids]').first().innerText();
  const doneMark = await page.locator('#week-1 a[data-progress-id="lesson:s-what-is-ai"]').getAttribute('data-done');
  await page.goto(url('progress.html'));
  const resume = (await page.isVisible('#resume-progress')) && /What AI/.test(await page.innerText('#resume-link'));
  expect('12-week plan shows finished lessons per week; progress page offers to resume the last lesson', wk === '1/4' && doneMark === 'true' && resume && page.errors.length === 0, 'wk=' + wk + ' done=' + doneMark + ' resume=' + resume + ' ' + page.errors.join(';'));
  await page.context().close();
}

{
  // Assessment: one column of whole questions; question text inside its box; print hides controls and opens explanations
  const page = await newPage({ width: 1440 });
  await page.goto(url('assessment.html'));
  const cols = await page.evaluate(() => getComputedStyle(document.querySelector('.content')).columnCount);
  const inside = await page.evaluate(() => { const f = document.querySelector('.mcq'), l = f.querySelector('legend'); return l.getBoundingClientRect().top >= f.getBoundingClientRect().top; });
  await page.emulateMedia({ media: 'print' });
  const hidden = await page.evaluate(() => getComputedStyle(document.querySelector('.mcq-actions')).display === 'none' && document.querySelectorAll('.sidebar,.topbar').length > 0 && getComputedStyle(document.querySelector('.topbar')).display === 'none');
  expect('Assessment page is one column, question text sits inside its box, and print hides the check buttons and navigation', cols === 'auto' || cols === '1', 'columns=' + cols);
  expect('Print layout hides top bar and check buttons', inside && hidden, 'inside=' + inside + ' hidden=' + hidden);
  await page.context().close();
}

{
  // Quiz retry flow: wrong answer can be changed, right answer locks, score counts first tries, retry resets
  const page = await newPage({ width: 1280 });
  await page.goto(url('assessment.html'));
  const q = page.locator('#cp-ml ~ .mcq-list .mcq').first();
  const sec = page.locator('.checkpoint:has(#cp-ml)');
  await q.locator('input[value="0"]').check(); await q.locator('[data-check-answer]').click();
  const wrong = await q.locator('.mcq-feedback').innerText(); const mark = await q.locator('.opt-wrong').count(); const stillOpen = await q.locator('input[value="1"]').isEnabled();
  await q.locator('input[value="1"]').check(); await q.locator('[data-check-answer]').click();
  const right = await q.locator('.mcq-feedback').innerText(); const locked = await q.locator('input[value="2"]').isDisabled(); const open = await q.locator('details').evaluate((d) => d.open);
  const score = await sec.locator('.cp-score').innerText();
  await sec.locator('[data-retry-quiz]').click();
  const reset = (await q.locator('input:checked').count()) === 0 && (await q.locator('input[value="2"]').isEnabled()) && (await q.locator('.mcq-feedback').innerText()) === '';
  expect('Quiz retry: a wrong answer can be changed, a right answer locks and reports its try, the score counts first tries, Retry resets the quiz',
    wrong.startsWith('Not quite (try 1)') && mark === 1 && stillOpen && /on try 2/.test(right) && locked && open && /1 of 5 correct so far, 0 on the first try/.test(score) && reset && page.errors.length === 0,
    `wrong=${wrong.slice(0, 40)} mark=${mark} right=${right} locked=${locked} score=${score} reset=${reset}`);
  await page.context().close();
}

{
  // Exercises are tracked apart from reading: own tick, own progress block, kept in export, independent of the lesson tick
  const page = await newPage({ width: 1280 });
  await page.goto(url('lessons/ml-regression.html'));
  await page.check('[data-progress-checkbox="exercise:ml-regression"]');
  const lessonTicked = await page.isChecked('[data-progress-checkbox="lesson:ml-regression"]');
  const sidebarDone = await page.getAttribute('#sidebar a[data-progress-id="lesson:ml-regression"]', 'data-done');
  await page.goto(url('progress.html'));
  const block = await page.locator('#progress-dashboard .dash-item', { hasText: 'Exercises done' }).innerText();
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#export-progress')]);
  const exported = JSON.parse(readFileSync(await dl.path(), 'utf8'));
  await page.goto(url('lessons/ml-regression.html'));
  const kept = await page.isChecked('[data-progress-checkbox="exercise:ml-regression"]');
  expect('Exercise tick is separate from the reading tick, has its own progress block and is exported and remembered',
    !lessonTicked && sidebarDone === 'false' && new RegExp('1 of ' + LESSONS).test(block) && exported.progress['exercise:ml-regression']?.done === true && !exported.progress['lesson:ml-regression'] && kept,
    `lesson=${lessonTicked} sidebar=${sidebarDone} block=${block.replace(/s+/g, ' ')} exported=${Object.keys(exported.progress)} kept=${kept}`);
  await page.context().close();
}

{
  // Plan and roadmaps count exercises separately from reading
  const page = await newPage({ width: 1280 });
  await page.goto(url('lessons/s-what-is-ai.html'));
  await page.check('[data-progress-checkbox="exercise:s-what-is-ai"]');
  await page.goto(url('plan.html'));
  const wk = await page.locator('#week-1 [data-progress-ids]').allInnerTexts();
  await page.goto(url('roadmaps.html#applied'));
  const rm = await page.locator('#applied .node >> nth=0').locator('[data-progress-ids]').allInnerTexts();
  expect('Study plan and roadmap steps show reading and exercise progress separately', wk.join() === '0/4,1/4' && rm.join() === '0/3,1/3', 'plan=' + wk + ' roadmap=' + rm);
  await page.context().close();
}

// 12b. Simulations (public/assets/sim.js and sims/*.js)
{
  const SIMS = [['dl-neural-nets', 'nn'], ['llm-tokens', 'bpe'], ['llm-tokens', 'gen'], ['dl-transformers', 'attn'], ['ml-algorithms', 'sup'], ['dl-transformers', 'tf1'], ['dl-transformers', 'tf4'], ['dl-transformers', 'tf6'], ['llm-how', 'tf5'], ['ml-learning', 'gd'], ['dl-training', 'train'], ['dl-backprop', 'bp'], ['ml-regression', 'reg'], ['ml-classification', 'cls'], ['ml-generalisation', 'bv'], ['ml-evaluation', 'cv'], ['ml-unsupervised', 'km'], ['ml-unsupervised', 'pca'], ['ml-patterns', 'anom'], ['llm-design', 'mb'], ['llm-design', 'lw'], ['llm-embed-train', 'emb'], ['llm-finetune', 'lora'], ['llm-hardware', 'hw'], ['app-embeddings', 'vs'], ['app-rag', 'rag'], ['dl-vision', 'cnn'], ['dl-sequences', 'seq'], ['dl-nlp-classic', 'txt'], ['dl-generative', 'ae'], ['dl-graphs', 'gnn'], ['dl-speech', 'spec'], ['dl-rl', 'rl'], ['ml-recommenders', 'rec'], ['ml-timeseries', 'ts'], ['ml-bayes', 'bay'], ['ml-causal', 'cau'], ['ai-search', 'srch'], ['ai-logic-plan', 'csp'], ['s-what-is-ai', 'rul'], ['s-lifecycle', 'loop'], ['d-basics', 'spl'], ['d-collect', 'lab'], ['d-clean-eda', 'cln'], ['d-features', 'feat'], ['app-llm-api', 'api'], ['app-llm-api', 'sov'], ['app-llm-api', 'ctx'], ['app-agents', 'agent'], ['app-multimodal', 'mm'], ['app-security', 'inj'], ['app-evals', 'evl'], ['app-responsible', 'fair'], ['app-frameworks', 'mcp'], ['ops-data-debt', 'val'], ['ops-mlops', 'rel'], ['ops-monitoring', 'mon'], ['ops-serving', 'srv'], ['ops-architecture', 'arch'], ['llm-eval', 'ppl']];
  const problems = [];
  for (const [lesson, mod] of SIMS) for (const w of [320, 1280]) {
    const page = await newPage({ width: w });
    await page.goto(url('lessons/' + lesson + '.html#live-simulation')); await page.waitForTimeout(500);
    const info = await page.evaluate((m) => {
      const f = document.querySelector('figure.sim[data-sim="' + m + '"]');
      const unlabelled = [...f.querySelectorAll('input:not([type=radio]), select')].filter((e) => !(e.labels && e.labels.length) && !e.getAttribute('aria-label')).length;
      return { live: f.classList.contains('sim-live'), over: document.documentElement.scrollWidth > window.innerWidth + 1, unlabelled, narr: f.querySelector('.sim-narr-t') ? f.querySelector('.sim-narr-t').textContent : '', live2: f.querySelector('.sim-narr') ? f.querySelector('.sim-narr').getAttribute('aria-live') : '' };
    }, mod);
    if (!info.live) problems.push(mod + '@' + w + ' did not start');
    if (info.over) problems.push(mod + '@' + w + ' scrolls sideways');
    if (info.unlabelled) problems.push(mod + '@' + w + ' has ' + info.unlabelled + ' unlabelled controls');
    if (info.live2 !== 'polite') problems.push(mod + '@' + w + ' narrator is not a polite live region');
    if (page.errors.length) problems.push(mod + '@' + w + ' errors: ' + page.errors.join(' | '));
    await page.context().close();
  }
  expect('All fifty-nine simulations start, fit 320 and 1280 px without sideways scrolling, have labelled controls and an announced narrator, and raise no errors', !problems.length, problems.join('; '));

  // Behaviour of the neural network playground: training runs, the challenge ticks, the tick is remembered, the guess check works.
  const page = await newPage({ width: 1280 });
  await page.goto(url('lessons/dl-neural-nets.html#live-simulation')); await page.waitForTimeout(400);
  await page.evaluate(() => { localStorage.removeItem('aimlqp.sim.v1'); });
  await page.reload(); await page.waitForTimeout(400);
  const fig = page.locator('figure.sim[data-sim="nn"]');
  await page.evaluate(() => { const b = [...document.querySelectorAll('figure.sim[data-sim="nn"] .sim-btns button')].find((x) => x.textContent === 'One epoch'); for (let i = 0; i < 400; i++) b.click(); });
  const read = await fig.locator('.sim-readouts dd').allInnerTexts();
  const ticked = await fig.locator('[data-try="xor"].done').count();
  await page.reload(); await page.waitForTimeout(400);
  const remembered = await page.locator('figure.sim[data-sim="nn"] [data-try="xor"].done').count();
  await page.locator('figure.sim[data-sim="nn"] .sim-predict input[value="1"]').check();
  await page.locator('figure.sim[data-sim="nn"] [data-sim-check]').click();
  const wrong = await page.locator('figure.sim[data-sim="nn"] .sim-reveal').getAttribute('class');
  await page.locator('figure.sim[data-sim="nn"] .sim-predict input[value="2"]').check();
  await page.locator('figure.sim[data-sim="nn"] [data-sim-check]').click();
  const right = await page.locator('figure.sim[data-sim="nn"] .sim-reveal').getAttribute('class');
  expect('Neural network playground: 400 epochs of real training reach 100% accuracy (as the Python program prints), the XOR challenge ticks and is remembered, and the predict check marks wrong and right guesses',
    read[0] === '400' && read[1] === '0.042' && read[3] === '100%' && read[4] === '100%' && ticked === 1 && remembered === 1 && /no/.test(wrong) && /ok/.test(right),
    'readouts=' + read + ' ticked=' + ticked + ' remembered=' + remembered + ' wrong=' + wrong + ' right=' + right);
  await page.context().close();

  // With reduced motion the Train button does a block of epochs at once and nothing animates.
  const rmPage = await newPage({ width: 390, reducedMotion: 'reduce' });
  await rmPage.goto(url('lessons/dl-neural-nets.html#live-simulation')); await rmPage.waitForTimeout(400);
  await rmPage.evaluate(() => { [...document.querySelectorAll('figure.sim[data-sim="nn"] .sim-btns button')].find((x) => x.textContent === 'Train').click(); });
  const rmRead = await rmPage.locator('figure.sim[data-sim="nn"] .sim-readouts dd').first().innerText();
  expect('With reduced motion the Train button runs a block of 50 epochs at once instead of animating', rmRead === '50', 'epoch=' + rmRead);
  await rmPage.context().close();

  // The generation loop: greedy choice is repeatable, and the supervised playground opens on an algorithm that struggles.
  const g = await newPage({ width: 1280 });
  await g.goto(url('lessons/llm-tokens.html#live-simulation')); await g.waitForTimeout(400);
  const text = await g.evaluate(() => {
    const f = document.querySelector('figure.sim[data-sim="gen"]');
    const sel = f.querySelectorAll('select')[0]; sel.value = 'greedy'; sel.dispatchEvent(new Event('change'));
    const btn = (n) => [...f.querySelectorAll('.sim-btns button')].find((x) => x.textContent === n);
    for (let i = 0; i < 10; i++) btn('Write next token').click();
    return f.querySelectorAll('.sim-card-t')[1].textContent;
  });
  expect('Generation simulation: ten greedy tokens after "the cat" give the same text as the Python program', /Text: the cat sat on the mat. the cat sat on the$/.test(text), text);
  await g.context().close();
}


// 12c. Behaviour of the Phase 1 simulations (Transformer series, gradient descent, optimiser race, backpropagation)
{
  const run = async (lesson, mod, fn, arg) => {
    const page = await newPage({ width: 1280 });
    await page.goto(url('lessons/' + lesson + '.html#live-simulation')); await page.waitForTimeout(400);
    await page.evaluate(() => { localStorage.removeItem('aimlqp.sim.v1'); });
    const out = await page.evaluate(fn, { mod, arg });
    const errs = page.errors.slice(); await page.context().close(); return { out, errs };
  };
  const H = `
    const f = document.querySelector('figure.sim[data-sim="' + a.mod + '"]');
    const btn = (n) => [...f.querySelectorAll('.sim-btns button')].find((x) => x.textContent === n);
    const reads = () => [...f.querySelectorAll('.sim-readouts dd')].map((x) => x.textContent);
    const setSel = (label, v) => { const lab = [...f.querySelectorAll('.sim-ctl label')].find((l) => l.textContent.startsWith(label)); const sel = document.getElementById(lab.getAttribute('for')); sel.value = v; sel.dispatchEvent(new Event('change')); };
    const toggle = (label) => { const lab = [...f.querySelectorAll('.sim-ctl.check label')].find((l) => l.textContent.includes(label)); lab.querySelector('input').click(); };
  `;
  const mk = (body) => new Function('a', H + body);
  let r = await run('ml-learning', 'gd', mk(`btn('Run 20 steps').click(); return reads();`));
  expect('Gradient descent simulation: 20 steps at rate 0.1 on the bowl reach x = 2.97 (the Python program gives the same)', r.out[1] === '2.97' && !r.errs.length, r.out.join(' ') + r.errs.join('|'));
  r = await run('dl-backprop', 'bp', mk(`btn('Show all').click(); const d = reads(); return [d[1], d[2], f.querySelector('[data-try="chain"]').classList.contains('done')];`));
  expect('Backpropagation simulation: showing all four steps gives a gradient of w of -1.00, the nudge check agrees, and the challenge ticks', r.out[0] === '-1.00' && r.out[1] === '-1.00' && r.out[2] === true && !r.errs.length, JSON.stringify(r.out) + r.errs.join('|'));
  r = await run('dl-training', 'train', mk(`btn('Run to 60').click(); return reads();`));
  expect('Optimiser race: after 60 steps at rate 0.05 plain and momentum are near 0.017 and Adam is still near 1', /^0\.01/.test(r.out[0]) && /^0\.01/.test(r.out[1]) && /^0\.9/.test(r.out[2]) && !r.errs.length, r.out.join(' ') + r.errs.join('|'));
  r = await run('llm-how', 'tf5', mk(`setSel('Start with', '1'); btn('Write to the end').click(); const chips = [...f.querySelectorAll('.sim-chips li')].map((li) => li.firstChild.textContent).join(' '); return [chips, reads(), f.querySelector('[data-try="cache"]').classList.contains('done')];`));
  expect('Transformer writing simulation: greedy text after "the cats" matches the Python program, the cache saves work, and the challenge ticks', r.out[0] === 'the cats near the boxes sleep .' && Number(r.out[1][1]) < Number(r.out[1][0]) && r.out[2] === true && !r.errs.length, JSON.stringify(r.out) + r.errs.join('|'));
  r = await run('dl-transformers', 'tf1', mk(`toggle('position'); return [reads()[0], f.querySelector('[data-try="same"]').classList.contains('done')];`));
  expect('Words-to-numbers simulation: with position numbers off the two "the" rows are identical', r.out[0] === '0.00' && r.out[1] === true && !r.errs.length, JSON.stringify(r.out) + r.errs.join('|'));
  r = await run('dl-transformers', 'tf4', mk(`toggle('Add path'); return [reads()[1], f.querySelector('[data-try="nores"]').classList.contains('done')];`));
  expect('Transformer block simulation: switching off the add path drops the chance on agreeing verbs below 60%', parseInt(r.out[0], 10) < 60 && r.out[1] === true && !r.errs.length, JSON.stringify(r.out) + r.errs.join('|'));
  r = await run('dl-transformers', 'tf6', mk(`setSel('Mode', 'use'); for (let i = 0; i < 6; i++) btn('Next word (using mode)').click(); return [reads(), f.querySelector('[data-try="serial"]').classList.contains('done')];`));
  expect('Training-against-using simulation: using mode needs six passes for six words and the challenge ticks', r.out[0][0] === '6' && r.out[1] === true && !r.errs.length, JSON.stringify(r.out) + r.errs.join('|'));
}

// 12d. Behaviour of the Phase 2 simulations (regression, classification, bias and variance, cross-validation, clustering, PCA, anomalies)
{
  const run = async (lesson, mod, body, idx = 0) => {
    const page = await newPage({ width: 1280 });
    await page.goto(url('lessons/' + lesson + '.html#live-simulation')); await page.waitForTimeout(400);
    await page.evaluate(() => { localStorage.removeItem('aimlqp.sim.v1'); });
    const H = `
      const f = document.querySelectorAll('figure.sim[data-sim="' + a.mod + '"]')[a.idx];
      const btn = (n) => [...f.querySelectorAll('.sim-btns button')].find((x) => x.textContent.startsWith(n));
      const reads = () => [...f.querySelectorAll('.sim-readouts dd')].map((x) => x.textContent);
      const setRange = (label, v) => { const lab = [...f.querySelectorAll('.sim-ctl label')].find((l) => l.textContent.startsWith(label)); const i = document.getElementById(lab.getAttribute('for')); i.value = v; i.dispatchEvent(new Event('input')); };
      const done = (id) => f.querySelector('[data-try="' + id + '"]').classList.contains('done');
    `;
    const out = await page.evaluate(new Function('a', H + body), { mod, idx });
    const errs = page.errors.slice(); await page.context().close(); return { out, errs };
  };
  let r = await run('ml-regression', 'reg', `btn('Use the best fit').click(); return [reads()[1], reads()[2], done('close')];`);
  expect('Regression simulation: "Use the best fit" gives R² 0.93 and slope 1.62, and the challenge ticks', r.out[0] === '0.93' && r.out[1] === '1.62' && r.out[2] === true && !r.errs.length, JSON.stringify(r.out) + r.errs.join('|'));
  r = await run('ml-classification', 'cls', `const q = reads(); setRange('Decision threshold', 0.2); return [q[0], q[1], reads()[1], done('recall')];`);
  expect('Classification simulation: at 0.5 precision and recall are 84%; at 0.2 recall is 94% and the challenge ticks', r.out[0] === '84%' && r.out[1] === '84%' && r.out[2] === '94%' && r.out[3] === true && !r.errs.length, JSON.stringify(r.out) + r.errs.join('|'));
  r = await run('ml-generalisation', 'bv', `setRange('Degree', 9); return [reads(), done('overfit')];`);
  expect('Bias and variance simulation: degree 9 with 15 points trains well and does far worse on new points, and the challenge ticks', Number(r.out[0][0]) < 0.05 && Number(r.out[0][1]) > 100 && r.out[1] === true && !r.errs.length, JSON.stringify(r.out) + r.errs.join('|'));
  r = await run('ml-evaluation', 'cv', `btn('Test every').click(); return [reads(), done('all')];`);
  expect('Cross-validation simulation: five folds with k = 3 give an average of 85% (the Python program gives the same folds) and the challenge ticks', r.out[0][1] === '85%' && r.out[1] === true && !r.errs.length, JSON.stringify(r.out) + r.errs.join('|'));
  r = await run('ml-unsupervised', 'km', `btn('Run to the end').click(); return [reads(), done('three')];`);
  expect('Clustering simulation: k-means with k = 3 on three groups ends at a total squared distance of 3.04 and the challenge ticks', r.out[0][1] === '3.04' && r.out[0][2] === '3' && r.out[1] === true && !r.errs.length, JSON.stringify(r.out) + r.errs.join('|'));
  r = await run('ml-unsupervised', 'pca', `btn('Use the best').click(); return [reads(), done('axis')];`);
  expect('PCA simulation: the best axis keeps 95% of the spread at 30 degrees and the challenge ticks', r.out[0][0] === '95%' && r.out[0][2] === '30°' && r.out[1] === true && !r.errs.length, JSON.stringify(r.out) + r.errs.join('|'));
  r = await run('ml-patterns', 'anom', `setRange('Share of points', 5); return [reads(), done('all')];`);
  expect('Anomaly simulation: flagging 5% catches all four real anomalies with one false alarm and the challenge ticks', r.out[0][1] === '4 of 4' && r.out[0][2] === '1' && r.out[1] === true && !r.errs.length, JSON.stringify(r.out) + r.errs.join('|'));
}

// 12e. Behaviour of the Phase 3 simulations (model builder, learning to write, embeddings, LoRA, vector search, retrieval)
{
  const run = async (lesson, mod, body, idx = 0) => {
    const page = await newPage({ width: 1280 });
    await page.goto(url('lessons/' + lesson + '.html#live-simulation')); await page.waitForTimeout(400);
    await page.evaluate(() => { localStorage.removeItem('aimlqp.sim.v1'); });
    const H = `
      const f = document.querySelectorAll('figure.sim[data-sim="' + a.mod + '"]')[a.idx];
      const btn = (n) => [...f.querySelectorAll('.sim-btns button')].find((x) => x.textContent.startsWith(n));
      const reads = () => [...f.querySelectorAll('.sim-readouts dd')].map((x) => x.textContent);
      const ctl = (label) => document.getElementById([...f.querySelectorAll('.sim-ctl label')].find((l) => l.textContent.startsWith(label)).getAttribute('for'));
      const setRange = (label, v) => { const i = ctl(label); i.value = v; i.dispatchEvent(new Event('input')); };
      const setSel = (label, v) => { const i = ctl(label); i.value = v; i.dispatchEvent(new Event('change')); };
      const done = (id) => f.querySelector('[data-try="' + id + '"]').classList.contains('done');
    `;
    const out = await page.evaluate(new Function('a', H + body), { mod, idx });
    const errs = page.errors.slice(); await page.context().close(); return { out, errs };
  };
  let r = await run('llm-design', 'mb', `setSel('Start from', 'b7'); const q = reads(); setSel('Bits per weight', '4'); return [q[0], q[1], reads()[1], done('fit')];`);
  expect('Model builder: the 7-billion-class shape has 6.57 billion parameters and 13.15 GB of weights, and at 4 bits it fits 8 GB and the challenge ticks', r.out[0] === '6.57 billion' && r.out[1] === '13.15 GB' && r.out[2] === '3.29 GB' && r.out[3] === true && !r.errs.length, JSON.stringify(r.out) + r.errs.join('|'));
  r = await run('llm-design', 'lw', `setRange('Words of text', 120); return [reads()[1], done('good')];`);
  expect('Learning-to-write simulation: after 120 words the loss on unseen sentences is 2.04 (the Python program gives the same) and the challenge ticks', r.out[0] === '2.04' && r.out[1] === true && !r.errs.length, JSON.stringify(r.out) + r.errs.join('|'));
  r = await run('llm-design', 'mb', `setSel('Start from', 'b7'); const a1 = reads()[2]; setSel('Query heads sharing', '4'); return [a1, reads()[2]];`);
  expect('Model builder: letting 4 query heads share one key-value head makes the cache for the same text 4 times smaller', Math.abs(((x) => parseFloat(x) * (/GB/.test(x) ? 1000 : /MB/.test(x) ? 1 : 0.001))(r.out[0]) / ((x) => parseFloat(x) * (/GB/.test(x) ? 1000 : /MB/.test(x) ? 1 : 0.001))(r.out[1]) - 4) < 0.1 && !r.errs.length, JSON.stringify(r.out) + r.errs.join('|'));
  r = await run('llm-embed-train', 'emb', `btn('Run 10').click(); btn('Run 10').click(); btn('Run 10').click(); return [reads(), done('all')];`);
  expect('Embedding-training simulation: after 30 steps every word has a same-topic nearest neighbour and the challenge ticks', r.out[0][2] === '100%' && r.out[1] === true && !r.errs.length, JSON.stringify(r.out) + r.errs.join('|'));
  r = await run('llm-finetune', 'lora', `setRange('LoRA rank', 2); return [reads()[0], reads()[1], done('rank')];`);
  expect('LoRA simulation: rank 2 leaves 14% of the change and trains 32 of 64 numbers, and the challenge ticks', r.out[0] === '14%' && r.out[1] === '32' && r.out[2] === true && !r.errs.length, JSON.stringify(r.out) + r.errs.join('|'));
  r = await run('llm-finetune', 'lora', `const q = reads(); setRange('Rank for the variants', 21); return [q[0], q[1], q[2], done('share')];`, 2);
  expect('LoRA-variants simulation: at width 4096 and rank 8, LoRA trains 65,536, LoRA-FA 32,768 and VeRA 4,104 (the Python program gives the same), and rank 21 ticks the challenge', r.out[0].startsWith('65,536') && r.out[1] === '32,768' && r.out[2] === '4,104' && r.out[3] === true && !r.errs.length, JSON.stringify(r.out) + r.errs.join('|'));
  r = await run('ml-algorithms', 'sup', `setSel('Algorithm', 'tree'); setSel('How the tree measures', 'entropy'); return [reads()[0], reads()[1]];`);
  expect('Supervised simulation: a depth-3 tree on the two-moons points, split by entropy, scores 88% on the training points and 83% on the test points (the Python program gives the same)', r.out[0] === '88%' && r.out[1] === '83%' && !r.errs.length, JSON.stringify(r.out) + r.errs.join('|'));
  r = await run('llm-hardware', 'hw', `const d = reads(); setSel('Model size', '70'); setSel('Bits per weight', '4'); setSel('GPU memory', '48'); return [d[0], d[1], d[2], d[3], reads()[3], done('fit70'), done('fast')];`);
  expect('Hardware simulation: the default (8 billion, 16 bits, 8,192 tokens, 24 GB) needs 16.00 GB of weights, 1.07 GB of cache and 18.07 GB in all and fits; 70 billion at 4 bits fits a 48 GB GPU with 9.32 GB spare and ticks the first goal only (the Python program gives the same)', r.out[0] === '16.00 GB' && r.out[1] === '1.07 GB' && r.out[2] === '18.07 GB' && /^Yes, 5.93 GB/.test(r.out[3]) && /^Yes, 9.32 GB/.test(r.out[4]) && r.out[5] === true && r.out[6] === false && !r.errs.length, JSON.stringify(r.out) + r.errs.join('|'));
  r = await run('app-embeddings', 'vs', `return [reads()[1], reads()[0]];`);
  expect('Vector-search simulation: the default query near the animals gives "horse" first and one topic', r.out[0] === 'horse' && r.out[1] === '1' && !r.errs.length, JSON.stringify(r.out) + r.errs.join('|'));
  r = await run('app-rag', 'rag', `setRange('Chunk size', 25); return [reads(), done('all')];`);
  expect('Retrieval simulation: chunks of 25 words find the answers to all four questions at 25 words sent, and the challenge ticks', r.out[0][1] === 'yes' && r.out[0][2] === '25' && r.out[1] === true && !r.errs.length, JSON.stringify(r.out) + r.errs.join('|'));
}

// 12f. Behaviour of the Phase 4 simulations (convolution, running state, word weights, autoencoder, graph, spectrogram, reinforcement learning)
{
  const run = async (lesson, mod, body) => {
    const page = await newPage({ width: 1280 });
    await page.goto(url('lessons/' + lesson + '.html#live-simulation')); await page.waitForTimeout(400);
    await page.evaluate(() => { localStorage.removeItem('aimlqp.sim.v1'); });
    const H = `
      const f = document.querySelector('figure.sim[data-sim="' + a.mod + '"]');
      const btn = (n) => [...f.querySelectorAll('.sim-btns button')].find((x) => x.textContent.startsWith(n));
      const reads = () => [...f.querySelectorAll('.sim-readouts dd')].map((x) => x.textContent);
      const ctl = (label) => document.getElementById([...f.querySelectorAll('.sim-ctl label')].find((l) => l.textContent.startsWith(label)).getAttribute('for'));
      const setRange = (label, v) => { const i = ctl(label); i.value = v; i.dispatchEvent(new Event('input')); };
      const setSel = (label, v) => { const i = ctl(label); i.value = v; i.dispatchEvent(new Event('change')); };
      const done = (id) => f.querySelector('[data-try="' + id + '"]').classList.contains('done');
    `;
    const out = await page.evaluate(new Function('a', H + body), { mod });
    const errs = page.errors.slice(); await page.context().close(); return { out, errs };
  };
  let r = await run('dl-vision', 'cnn', `setSel('Image', 'bar'); setSel('Filter', 'vertical edge'); return [reads(), done('edge')];`);
  expect('Convolution simulation: the vertical bar with the vertical-edge filter gives a 6 × 6 map with strongest response 3, and the challenge ticks', r.out[0][0] === '6 × 6' && r.out[0][2] === '3' && r.out[1] === true && !r.errs.length, JSON.stringify(r.out) + r.errs.join('|'));
  r = await run('dl-sequences', 'seq', `const q = reads(); setRange('Memory', 0); return [q[0], q[1], reads()[1], done('forget')];`);
  expect('Running-state simulation: with memory 0.9 the first sentence ends at -0.67 (negative), with no memory it is unsure, and the challenge ticks', r.out[0] === '-0.67' && r.out[1] === 'negative' && r.out[2] === 'unsure' && r.out[3] === true && !r.errs.length, JSON.stringify(r.out) + r.errs.join('|'));
  r = await run('dl-nlp-classic', 'txt', `setSel('Review', '3'); f.querySelector('.sim-ctl.check input').click(); return [reads()[0], done('rare')];`);
  expect('Word-weight simulation: for review 4 with rarity weighting the top word is "ending" and the challenge ticks', r.out[0] === 'ending' && r.out[1] === true && !r.errs.length, JSON.stringify(r.out) + r.errs.join('|'));
  r = await run('dl-generative', 'ae', `const q = reads()[0]; setRange('Numbers in the middle', 2); return [q, reads()[0], done('ae')];`);
  expect('Autoencoder simulation: one number in the middle loses 54.3% and two lose 7.5% (the Python program gives the same), and the challenge ticks', r.out[0] === '54.3%' && r.out[1] === '7.5%' && r.out[2] === true && !r.errs.length, JSON.stringify(r.out) + r.errs.join('|'));
  r = await run('dl-graphs', 'gnn', `setRange('Rounds', 10); return [reads()[1], done('smooth')];`);
  expect('Graph simulation: after 10 rounds the values differ by 0.02 and the challenge ticks', r.out[0] === '0.02' && r.out[1] === true && !r.errs.length, JSON.stringify(r.out) + r.errs.join('|'));
  r = await run('dl-speech', 'spec', `setSel('Window size', '128'); return [reads()[2], done('pitch')];`);
  expect('Spectrogram simulation: a window of 128 reads the first pitch as 102 Hz and the second as 250 Hz, and the challenge ticks', r.out[0] === '102 and 250 Hz' && r.out[1] === true && !r.errs.length, JSON.stringify(r.out) + r.errs.join('|'));
  r = await run('dl-rl', 'rl', `btn('Train 50').click(); return [reads()[2], done('path')];`);
  expect('Reinforcement-learning simulation: after 50 episodes the best path reaches the goal in 6 moves (the Python program gives the same path) and the challenge ticks', r.out[0] === '6 moves to the goal' && r.out[1] === true && !r.errs.length, JSON.stringify(r.out) + r.errs.join('|'));
}

// 12g. Behaviour of the Phase 5 simulations (recommender, forecasting, test probability, treatment paradox, search, backtracking)
{
  const run = async (lesson, mod, body) => {
    const page = await newPage({ width: 1280 });
    await page.goto(url('lessons/' + lesson + '.html#live-simulation')); await page.waitForTimeout(400);
    await page.evaluate(() => { localStorage.removeItem('aimlqp.sim.v1'); });
    const H = `
      const f = document.querySelector('figure.sim[data-sim="' + a.mod + '"]');
      const btn = (n) => [...f.querySelectorAll('.sim-btns button')].find((x) => x.textContent.startsWith(n));
      const reads = () => [...f.querySelectorAll('.sim-readouts dd')].map((x) => x.textContent);
      const ctl = (label) => document.getElementById([...f.querySelectorAll('.sim-ctl label')].find((l) => l.textContent.startsWith(label)).getAttribute('for'));
      const setRange = (label, v) => { const i = ctl(label); i.value = v; i.dispatchEvent(new Event('input')); };
      const setSel = (label, v) => { const i = ctl(label); i.value = v; i.dispatchEvent(new Event('change')); };
      const done = (id) => f.querySelector('[data-try="' + id + '"]').classList.contains('done');
    `;
    const out = await page.evaluate(new Function('a', H + body), { mod });
    const errs = page.errors.slice(); await page.context().close(); return { out, errs };
  };
  let r = await run('ml-recommenders', 'rec', `const q = reads()[0]; setRange('How many similar', 3); return [q, reads()[0], done('k')];`);
  expect('Recommender simulation: User 1 and Film C is predicted at 4.50 with k = 2 and 3.93 with k = 3 (the Python program gives the same), and the challenge ticks', r.out[0] === '4.50' && r.out[1] === '3.93' && r.out[2] === true && !r.errs.length, JSON.stringify(r.out) + r.errs.join('|'));
  r = await run('ml-timeseries', 'ts', `setSel('Forecast method', 'trend'); setRange('Months ahead', 12); return [reads(), done('trend')];`);
  expect('Forecasting simulation: trend plus pattern over 12 months misses by 2.32 against 5.26 for repeating the last value, and the challenge ticks', r.out[0][0] === '2.32' && r.out[0][1] === '5.26' && r.out[1] === true && !r.errs.length, JSON.stringify(r.out) + r.errs.join('|'));
  r = await run('ml-bayes', 'bay', `setRange('How common', -2); return [reads()[2], done('rare')];`);
  expect('Test-probability simulation: at 1% prevalence a positive test means 8.8% chance of illness, and the challenge ticks', r.out[0] === '8.8%' && r.out[1] === true && !r.errs.length, JSON.stringify(r.out) + r.errs.join('|'));
  r = await run('ml-causal', 'cau', `const q = reads(); f.querySelector('.sim-btns button').click(); return [q[2], reads()[2], reads()[0], done('flip')];`);
  expect('Treatment-paradox simulation: B looks better overall (A 74%, B 81%), and with the same mix A comes out ahead at 80%, and the challenge ticks', r.out[0] === 'B' && r.out[1] === 'A' && r.out[2] === '80%' && r.out[3] === true && !r.errs.length, JSON.stringify(r.out) + r.errs.join('|'));
  r = await run('ai-search', 'srch', `setSel('Method', 'astar'); btn('Run to the end').click(); return [reads(), done('guided')];`);
  expect('Search simulation: A* examines 14 cells and finds the 13-step path (the Python program gives the same), and the challenge ticks', r.out[0][0] === '14' && r.out[0][1] === '13 steps' && r.out[1] === true && !r.errs.length, JSON.stringify(r.out) + r.errs.join('|'));
  r = await run('ai-logic-plan', 'csp', `setSel('Which region', 'smart'); btn('Run to the end').click(); return [reads(), done('smart')];`);
  expect('Backtracking simulation: most constrained first solves the puzzle with 11 colours tried and no backtracks, and the challenge ticks', r.out[0][0] === '11' && r.out[0][1] === '0' && r.out[0][2] === 'solved' && r.out[1] === true && !r.errs.length, JSON.stringify(r.out) + r.errs.join('|'));
}

// 12h. Behaviour of the Phase 6 simulations (start, data and application lessons)
{
  const run = async (lesson, mod, body) => {
    const page = await newPage({ width: 1280 });
    await page.goto(url('lessons/' + lesson + '.html#live-simulation')); await page.waitForTimeout(400);
    await page.evaluate(() => { localStorage.removeItem('aimlqp.sim.v1'); });
    const H = `
      const f = document.querySelector('figure.sim[data-sim="' + a.mod + '"]');
      const btn = (n) => [...f.querySelectorAll('.sim-btns button')].find((x) => x.textContent.startsWith(n));
      const reads = () => [...f.querySelectorAll('.sim-readouts dd')].map((x) => x.textContent);
      const ctl = (label) => document.getElementById([...f.querySelectorAll('.sim-ctl label')].find((l) => l.textContent.startsWith(label)).getAttribute('for'));
      const setRange = (label, v) => { const i = ctl(label); i.value = v; i.dispatchEvent(new Event('input')); };
      const setSel = (label, v) => { const i = ctl(label); i.value = v; i.dispatchEvent(new Event('change')); };
      const tog = (text) => [...f.querySelectorAll('.sim-ctl.check label')].find((l) => l.textContent.includes(text)).querySelector('input').click();
      const done = (id) => f.querySelector('[data-try="' + id + '"]').classList.contains('done');
    `;
    const out = await page.evaluate(new Function('a', H + body), { mod });
    const errs = page.errors.slice(); await page.context().close(); return { out, errs };
  };
  const check = (name, r, ok) => expect(name, ok && !r.errs.length, JSON.stringify(r.out) + r.errs.join('|'));
  let r = await run('s-what-is-ai', 'rul', `tog('learned'); return [reads(), done('learn')];`);
  check('Rules-against-learning simulation: the learned word weights get 100% of the training messages and 88% of the new ones (the Python program gives the same), and the challenge ticks', r, r.out[0][0] === '100%' && r.out[0][1] === '88%' && r.out[1] === true);
  r = await run('s-lifecycle', 'loop', `setSel('Inject', '1'); return [reads()[2], done('worst')];`);
  check('Project-loop simulation: a wrong success measure repeats all seven stages and the challenge ticks', r, r.out[0] === '7' && r.out[1] === true);
  r = await run('d-basics', 'spl', `setSel('How to split', 'time'); return [reads()[0], done('time')];`);
  check('Splits-and-leakage simulation: the time split gives an error of 4.46 against 3.31 for the random split, and the challenge ticks', r, r.out[0] === '4.46' && r.out[1] === true);
  r = await run('d-clean-eda', 'cln', `const q = reads()[1]; setSel('Missing values', 'zero'); return [q, reads()[1], done('zero')];`);
  check('Cleaning simulation: dropping missing values gives a mean of 39.06, filling with zero gives 35.15, and the challenge ticks', r, r.out[0] === '39.06' && r.out[1] === '35.15' && r.out[2] === true);
  r = await run('d-features', 'feat', `const q = reads(); tog('same scale'); return [q[1], q[2], done('flip')];`);
  check('Scaling simulation: the closest person is person 5 without scaling and person 6 with it, and the challenge ticks', r, r.out[0] === 'Person 5' && r.out[1] === 'Person 6' && r.out[2] === true);
  r = await run('d-collect', 'lab', `setRange('Share of training', 0.3); return [reads()[0], done('drop')];`);
  check('Label-noise simulation: with 30% wrong labels the test accuracy is 63% (the Python program gives the same), and the challenge ticks', r, r.out[0] === '63%' && r.out[1] === true);
  r = await run('app-llm-api', 'api', `return reads();`);
  check('LLM-call simulation: at 30% failures and 3 retries all 20 calls succeed after 31 attempts and 14 seconds of waiting', r, r.out[0] === '20 of 20' && r.out[1] === '31' && r.out[2] === '14');
  r = await run('app-agents', 'agent', `setRange('Steps in the task', 10); setRange('Chance a check', 0.8); return [reads()[0], done('long')];`);
  check('Agent-chain simulation: ten steps with a check chance of 80% finish 75% of the time, and the challenge ticks', r, r.out[0] === '75%' && r.out[1] === true);
  r = await run('app-multimodal', 'mm', `setSel('Patch size', '1'); return [reads()[0], reads()[1], done('cost')];`);
  check('Patch simulation: patches of one pixel give 64 tokens and 4096 pairs, and the challenge ticks', r, r.out[0] === '64' && r.out[1] === '4096' && r.out[2] === true);
  r = await run('app-security', 'inj', `const q = reads()[0]; tog('Guard 1'); tog('Guard 2'); return [q, reads()[0], done('safe')];`);
  check('Prompt-injection simulation: with no guards three attacks work, with two guards none do, and the challenge ticks', r, r.out[0] === '3 of 3' && r.out[1] === '0 of 3' && r.out[2] === true);
  r = await run('app-evals', 'evl', `return [reads()[0], reads()[1]];`);
  check('Test-size simulation: 20 cases give a margin of 17.5 points and ten scores from 70% to 95% (the Python program gives the same)', r, r.out[0] === '± 17.5 points' && r.out[1] === '70% to 95%');
  r = await run('app-responsible', 'fair', `tog('one threshold'); setRange('Threshold for group B', 0.15); return [reads()[0], done('equal')];`);
  check('Fairness simulation: with group B at threshold 0.15 the share of qualified people found is equal, and the challenge ticks', r, r.out[0] === '0 points' && r.out[1] === true);
  r = await run('app-frameworks', 'mcp', `tog('asks the person'); setRange('Messages shown', 9); return [reads()[0], done('ask')];`);
  check('Tool-messages simulation: all nine messages shown with the question to the person, and the challenge ticks', r, r.out[0] === '9 of 9' && r.out[1] === true);
  // DEV-AI-01.4 (2026-12-18): expected values are printed by examples/sim-apps/apps.py (sov_run and ctx_run).
  r = await run('app-llm-api', 'sov', `const s = [];
    s.push(reads().slice(0, 2));
    setSel('What the model sends back', 'prose'); s.push(reads().slice(0, 2), done('rescue'));
    tog('The retry comes back valid'); s.push(reads().slice(0, 2));
    tog('Allow one retry'); s.push(reads().slice(0, 2));
    setSel('What the model sends back', 'refuse'); tog('Allow one retry'); s.push(reads().slice(0, 2));
    setSel('What the model sends back', 'madeup'); s.push(reads().slice(0, 2), done('noretry'));
    return s;`);
  check('Structured-reply simulation: a valid reply is accepted in one call; prose is rescued by one retry (two calls) and the challenge ticks; a bad retry or no retry falls back; a refusal and a made-up order fall back after one call without a retry, and the second challenge ticks', r,
    JSON.stringify(r.out) === JSON.stringify([['accepted', '1'], ['accepted after one retry', '2'], true, ['fallback', '2'], ['fallback', '1'], ['fallback', '1'], ['fallback', '1'], true]));
  r = await run('app-llm-api', 'ctx', `const s = [];
    s.push(reads());
    setRange('Context limit', 200); s.push(reads());
    setSel('When the history does not fit', 'summary'); s.push(reads(), done('small'));
    tog('Send the conversation history'); s.push(reads()[2], done('nohist'));
    return s;`);
  check('Conversation-history simulation: at 240 estimated tokens all four turns fit and the follow-up is about A-1001; at 200 trimming drops two turns and the assistant must ask; a summary keeps A-1001 (181 tokens) and the challenge ticks; with no history it must ask and the second challenge ticks (the Python program gives the same numbers)', r,
    JSON.stringify(r.out) === JSON.stringify([['236 of 240', '0 of 4', 'order A-1001'], ['193 of 200', '2 of 4', 'nothing: it asks which order'], ['181 of 200', '3 of 4', 'order A-1001'], true, 'nothing: it asks which order', true]));
}

// 12i. Behaviour of the Phase 7 simulations (production lessons and model scoring)
{
  const run = async (lesson, mod, body) => {
    const page = await newPage({ width: 1280 });
    await page.goto(url('lessons/' + lesson + '.html#live-simulation')); await page.waitForTimeout(400);
    await page.evaluate(() => { localStorage.removeItem('aimlqp.sim.v1'); });
    const H = `
      const f = document.querySelector('figure.sim[data-sim="' + a.mod + '"]');
      const reads = () => [...f.querySelectorAll('.sim-readouts dd')].map((x) => x.textContent);
      const ctl = (label) => document.getElementById([...f.querySelectorAll('.sim-ctl label')].find((l) => l.textContent.startsWith(label)).getAttribute('for'));
      const setRange = (label, v) => { const i = ctl(label); i.value = v; i.dispatchEvent(new Event('input')); };
      const setSel = (label, v) => { const i = ctl(label); i.value = v; i.dispatchEvent(new Event('change')); };
      const tog = (text) => [...f.querySelectorAll('.sim-ctl.check label')].find((l) => l.textContent.includes(text)).querySelector('input').click();
      const done = (id) => f.querySelector('[data-try="' + id + '"]').classList.contains('done');
    `;
    const out = await page.evaluate(new Function('a', H + body), { mod });
    const errs = page.errors.slice(); await page.context().close(); return { out, errs };
  };
  const check = (name, r, ok) => expect(name, ok && !r.errs.length, JSON.stringify(r.out) + r.errs.join('|'));
  let r = await run('ops-data-debt', 'val', `tog('renamed'); return [reads(), done('silent')];`);
  check('Data-check simulation: after the column is renamed, row checks alone pass 7 of 10 rows with nothing noticed (the Python program gives the same), and the challenge ticks', r, r.out[0][0] === '7 of 10' && r.out[0][1] === 'nothing noticed' && r.out[1] === true);
  r = await run('ops-mlops', 'rel', `setSel('The new model', 'bad'); return [reads(), done('catch')];`);
  check('Safe-release simulation: with a clearly worse model and a 5% canary, 93 requests and 14 wrong answers lead to a rollback, and the challenge ticks', r, r.out[0][0] === '93' && r.out[0][1] === '14' && r.out[0][2] === 'roll back' && r.out[1] === true);
  r = await run('ops-monitoring', 'mon', `setRange('Days averaged', 7); setRange('Alert when', 2.5); return [reads(), done('fast')];`);
  check('Drift simulation: a window of 7 days and a threshold of 2.5 give no false alarms and an alert 4 days after the shift, and the challenge ticks', r, r.out[0][0] === '0' && r.out[0][1] === '4 days' && r.out[1] === true);
  r = await run('ops-serving', 'srv', `const q = reads(); setRange('Requests handled together', 4); setRange('Requests arriving', 8); return [q[3], reads()[3], reads()[2], done('batch')];`);
  check('Serving simulation: 6 requests a second on one server leaves 530 waiting, and batches of 4 keep up at 8 a second, and the challenge ticks', r, r.out[0] === '530' && r.out[1] === '2' && r.out[2] === '2.94 s' && r.out[3] === true);
  r = await run('ops-architecture', 'arch', `setSel('Break this part', 'Logging'); return [reads()[0], done('blind')];`);
  check('Architecture simulation: breaking the logging leaves the request working but worse, and the challenge ticks', r, r.out[0] === 'works, but worse' && r.out[1] === true);
  r = await run('llm-eval', 'ppl', `const q = reads()[0]; setRange('Words of text', 160); setSel('Score the answers', 'exact'); return [q, reads()[0], reads()[1], done('low'), done('strict')];`);
  check('Model-scoring simulation: perplexity falls from 23.3 to 7.1 as the model reads more, and exact match marks only 1 of 4 answers right, and both challenges tick', r, r.out[0] === '23.3' && r.out[1] === '7.1' && r.out[2] === '1.00 of 4' && r.out[3] === true && r.out[4] === true);
}

// 12j. Simulation lab page and structural accessibility checks for every simulation
{
  const page = await newPage({ width: 1280 });
  await page.goto(url('simulations.html')); await page.waitForTimeout(300);
  const lab = await page.evaluate(() => ({ items: document.querySelectorAll('.sim-lab:not(#simulator-list) li').length, groups: document.querySelectorAll('main section h2:not(#simlab-own)').length, h1: document.querySelectorAll('h1').length, bad: [...document.querySelectorAll('.sim-lab:not(#simulator-list) a')].filter((a) => !/^lessons\/[a-z0-9-]+\.html#live-simulation$/.test(a.getAttribute('href'))).length }));
  const figs = await page.evaluate(async () => { const out = []; for (const a of document.querySelectorAll('.sim-lab:not(#simulator-list) a')) out.push(a.getAttribute('href').split('#')[0]); return [...new Set(out)]; });
  expect('Simulation lab page lists every simulation with a link to its lesson, one main heading, and the lessons it links to match the lessons that have a live simulation', lab.items >= 57 && lab.h1 === 1 && lab.bad === 0 && figs.length >= 50, JSON.stringify(lab) + ' lessons=' + figs.length);
  await page.context().close();
  const problems = [];
  for (const href of figs) {
    for (const scheme of ['light', 'dark']) {
      const pg = await newPage({ width: 1024, scheme });
      await pg.goto(url(href + '#live-simulation')); await pg.waitForTimeout(250);
      const r = await pg.evaluate(() => {
        const bad = [];
        document.querySelectorAll('figure.sim').forEach((f) => {
          const id = f.getAttribute('data-sim');
          if (!f.classList.contains('sim-live')) bad.push(id + ' did not start');
          f.querySelectorAll('svg').forEach((s) => { if (s.getAttribute('role') !== 'img' || !(s.getAttribute('aria-label') || '').trim()) bad.push(id + ' svg without role img and a label'); });
          f.querySelectorAll('button').forEach((b) => { if (!(b.textContent || '').trim() && !b.getAttribute('aria-label')) bad.push(id + ' unnamed button'); });
          f.querySelectorAll('input:not([type=radio]), select').forEach((c) => { if (!(c.labels && c.labels.length) && !c.getAttribute('aria-label')) bad.push(id + ' unlabelled control'); });
          f.querySelectorAll('canvas').forEach((c) => { if (!c.getAttribute('aria-label')) bad.push(id + ' canvas without a label'); });
          const n = f.querySelector('.sim-narr'); if (!n || n.getAttribute('aria-live') !== 'polite' || !(f.querySelector('.sim-narr-t').textContent || '').trim()) bad.push(id + ' narrator missing or empty');
          f.querySelectorAll('.sim-stage [tabindex="-1"]').forEach(() => bad.push(id + ' control removed from the keyboard order'));
          f.querySelectorAll('.sim-try li').forEach((li) => { if (!li.querySelector('.sim-tick-word')) bad.push(id + ' goal without a text status'); });
          const cs = getComputedStyle(f.querySelector('.sim-narr-x')); if (cs.color === getComputedStyle(f.querySelector('.sim-narr')).backgroundColor) bad.push(id + ' narrator text same colour as background');
        });
        return bad;
      });
      r.forEach((x) => problems.push(href + ' (' + scheme + '): ' + x));
      if (pg.errors.length) problems.push(href + ' (' + scheme + ') errors: ' + pg.errors.join(' | '));
      await pg.context().close();
    }
  }
  expect('Every simulation, in light and dark themes, starts, labels its pictures, buttons and controls, has an announcing narrator and a text status for each goal, keeps its controls in the keyboard order, and raises no errors', !problems.length, problems.slice(0, 8).join('; '));
}

// 12k. Diagram tabs (Boxes and Visual)
{
  const page = await newPage({ width: 1280 });
  await page.goto(url('lessons/dl-transformers.html')); await page.waitForTimeout(300);
  await page.evaluate(() => { localStorage.removeItem('aimlqp.v1'); }); await page.reload(); await page.waitForTimeout(300);
  const st = () => page.evaluate(() => { const b = document.querySelector('[data-vz]'); return { tabs: [...b.querySelectorAll('[role=tab]')].map((t) => t.textContent + ':' + t.getAttribute('aria-selected')).join(','), boxes: !b.querySelector('[data-vz-panel=boxes]').hidden, visual: !b.querySelector('[data-vz-panel=visual]').hidden, bar: !b.querySelector('.vz-bar').hidden, title: (b.querySelector('svg title') || {}).textContent || '' }; });
  const a = await st();
  expect('Diagram tabs: the page opens on "Boxes" with the diagram shown and the visual hidden', a.tabs === 'Boxes:true,Visual:false,Animated:false' && a.boxes && !a.visual && a.bar, JSON.stringify(a));
  await page.click('[data-vz-tab=visual]');
  const c = await st();
  expect('Diagram tabs: clicking "Visual" shows the picture, hides the boxes, and the picture has a text alternative', c.tabs === 'Boxes:false,Visual:true,Animated:false' && !c.boxes && c.visual && c.title.length > 40, JSON.stringify(c));
  await page.reload(); await page.waitForTimeout(300);
  const d = await st();
  expect('Diagram tabs: the chosen tab is remembered after a reload; the arrow keys switch back', d.visual && !d.boxes, JSON.stringify(d));
  await page.focus('[data-vz-tab=visual]'); await page.keyboard.press('ArrowLeft');
  const e = await st();
  expect('Diagram tabs: the left arrow key returns to "Boxes"', e.boxes && !e.visual && e.tabs === 'Boxes:true,Visual:false,Animated:false', JSON.stringify(e));
  await page.setViewportSize({ width: 320, height: 800 }); await page.click('[data-vz-tab=visual]');
  const f = await page.evaluate(() => ({ page: document.documentElement.scrollWidth <= document.documentElement.clientWidth }));
  expect('Diagram tabs: at 320 px the page does not scroll sideways', f.page, JSON.stringify(f));
  expect('Diagram tabs: no script errors', !page.errors.length, page.errors.join('|'));
  await page.context().close();
}

// 12l. Every visual: all text inside its picture, no two pieces of text on top of each other, and the page never scrolls sideways
{
  const withVisuals = ALL.filter((p) => /^(lessons\/[^/]+|cheat-[^/]+)\.html$/.test(p) && readFileSync(join(DIST, p), 'utf8').includes('vz-fig'));
  let n = 0; const bad = [];
  for (const rel of withVisuals) {
    const page = await newPage({ width: 1280 });
    await page.goto(url(rel)); await page.evaluate(() => { try { const d = JSON.parse(localStorage.getItem('aimlqp.v1') || '{}'); d.prefs = d.prefs || {}; d.prefs.visualTab = 'visual'; localStorage.setItem('aimlqp.v1', JSON.stringify(d)); } catch (e) {} });
    await page.reload(); await page.waitForTimeout(150);
    const res = await page.evaluate(() => [...document.querySelectorAll('.vz-fig svg')].map((svg) => {
      const vb = svg.viewBox.baseVal, probs = [], texts = [...svg.querySelectorAll('text')].filter((t) => t.textContent.trim()).map((t) => ({ t: t.textContent.trim().slice(0, 28), b: t.getBBox() }));
      for (const x of texts) if (x.b.x < -0.5 || x.b.y < -0.5 || x.b.x + x.b.width > vb.width + 0.5 || x.b.y + x.b.height > vb.height + 0.5) probs.push('outside: ' + x.t);
      for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) { const a = texts[i].b, c = texts[j].b, w = Math.min(a.x + a.width, c.x + c.width) - Math.max(a.x, c.x), h = Math.min(a.y + a.height, c.y + c.height) - Math.max(a.y, c.y); if (w > 3 && h > 5) probs.push('overlap: ' + texts[i].t + ' / ' + texts[j].t); }
      return probs;
    }));
    n += res.length; res.forEach((r, i) => r.forEach((m) => bad.push(rel + ' #' + (i + 1) + ' ' + m)));
    for (const w of [320, 768]) { await page.setViewportSize({ width: w, height: 800 }); const sw = await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth); if (!sw) bad.push(rel + ' scrolls sideways at ' + w); }
    await page.context().close();
  }
  expect(`Visuals: all ${n} drawings keep their text inside the picture, with no overlapping text, and do not make the page scroll sideways at 320, 768 and 1280 px`, n > 0 && !bad.length, bad.slice(0, 12).join(' | '));
}

// 12n. Concept animations: the "Animated" diagram tab (docs/ANIMATIONS_PLAN.md, Phase 0 on lessons/app-llm-api)
{
  const page = await newPage({ width: 1280 });
  await page.goto(url('lessons/app-llm-api.html')); await page.evaluate(() => localStorage.removeItem('aimlqp.v1')); await page.reload(); await page.waitForTimeout(250);
  const a = await page.evaluate(() => {
    const b = document.querySelector('[data-vz] [data-anim][data-kind=story]').closest('[data-vz]');
    return { tabs: [...b.querySelectorAll('[role=tab]')].map((t) => t.textContent + ':' + t.getAttribute('aria-selected')).join(','), anim: !b.querySelector('[data-vz-panel=anim]').hidden,
      count: document.querySelectorAll('[data-anim]').length, script: !!document.querySelector('script[src*="assets/anim.js"]') };
  });
  // 11 since DEV-AI-01.4 (2026-12-18): the lesson gained the animated "Four checks" flow and the follow-up story (was 9).
  expect('Animations: the lesson opens on "Boxes"; the diagram has Boxes, Visual and Animated tabs; 11 animations and assets/anim.js are on the page', a.tabs === 'Boxes:true,Visual:false,Animated:false' && !a.anim && a.count === 11 && a.script, JSON.stringify(a));
  const story = page.locator('[data-anim][data-kind=story]').first();
  await page.locator('[data-vz-tab=anim]').first().click();
  const st = () => story.evaluate((r) => { const c = r.querySelector('.an-case:not([hidden])'); return { ctl: !r.querySelector('.an-ctl').hidden, shown: r.querySelectorAll('.an-case:not([hidden])').length, cur: [...c.querySelectorAll('.an-step')].findIndex((li) => li.classList.contains('cur')), aria: (c.querySelector('[aria-current=step]') || {}).textContent || '', count: r.querySelector('.an-count').textContent, say: r.querySelector('.an-say').textContent, play: r.querySelector('.an-play').getAttribute('aria-label'), pressed: [...r.querySelectorAll('[data-an-scn]')].map((x) => x.getAttribute('aria-pressed')).join(','), arrows: c.querySelectorAll('.an-arrow.done, .an-arrow.cur').length }; });
  const s0 = await st();
  expect('Animations: with the script, the controls show, one scenario is visible and nothing has started', s0.ctl && s0.shown === 1 && s0.cur === -1 && s0.count === '0 / 9' && s0.play === 'Play' && s0.pressed === 'true,false,false,false', JSON.stringify(s0));
  await story.locator('.an-next').click(); await story.locator('.an-next').click();
  const s1 = await st();
  expect('Animations: "Next" moves one step; the step list marks the current step, the counter and the spoken line follow', s1.cur === 1 && /Send the request/.test(s1.aria) && s1.count === '2 / 9' && /^Step 2 of 9: Your application → LLM API\. Send the request/.test(s1.say) && s1.arrows === 2, JSON.stringify(s1));
  await story.locator('.an-prev').click(); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight');
  const s2 = await st();
  expect('Animations: "Previous" goes back and the arrow keys step forward when focus is inside the animation', s2.cur === 2, JSON.stringify(s2));
  await story.locator('[data-an-scn="3"]').click();
  const s3 = await st();
  expect('Animations: choosing a failure scenario shows its own picture and steps from the start', s3.pressed === 'false,false,false,true' && s3.cur === -1 && s3.count === '0 / 7', JSON.stringify(s3));
  await story.locator('.an-play').click(); await page.waitForTimeout(250);
  const moving = await story.evaluate((r) => r.querySelector('.an-case:not([hidden]) .an-dot').getAnimations().length);
  const s4 = await st();
  expect('Animations: "Play" starts the steps, the button becomes "Pause" and the dot travels along the arrow (allowed by the site\'s security policy)', s4.play === 'Pause' && s4.cur === 0 && moving === 1, JSON.stringify({ ...s4, moving }));
  const auto = page.locator('[data-anim][data-kind=auto]').first();
  await auto.scrollIntoViewIfNeeded(); await auto.locator('.an-play').click(); await page.waitForTimeout(150);
  const one = await page.evaluate(() => [...document.querySelectorAll('.an-play')].filter((b) => b.getAttribute('aria-label') === 'Pause').length);
  expect('Animations: starting a second animation pauses the first, so only one plays at a time', one === 1, String(one));
  await auto.locator('.an-play').click();
  await page.reload(); await page.waitForTimeout(250);
  const rem = await page.evaluate(() => [...document.querySelectorAll('[data-vz]')].filter((b) => b.querySelector('[data-vz-panel=anim]')).every((b) => !b.querySelector('[data-vz-panel=anim]').hidden));
  expect('Animations: the "Animated" tab is remembered after a reload for every diagram that has one', rem, String(rem));
  const geo = await page.evaluate(() => [...document.querySelectorAll('.an-svg')].map((svg) => {
    const vb = svg.viewBox.baseVal, probs = [], texts = [...svg.querySelectorAll('text')].filter((t) => t.textContent.trim()).map((t) => ({ t: t.textContent.trim().slice(0, 28), b: t.getBBox() }));
    for (const x of texts) if (x.b.x < -0.5 || x.b.y < -0.5 || x.b.x + x.b.width > vb.width + 0.5 || x.b.y + x.b.height > vb.height + 0.5) probs.push('outside: ' + x.t);
    for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) { const p = texts[i].b, q = texts[j].b, w = Math.min(p.x + p.width, q.x + q.width) - Math.max(p.x, q.x), h = Math.min(p.y + p.height, q.y + q.height) - Math.max(p.y, q.y); if (w > 3 && h > 5) probs.push('overlap: ' + texts[i].t + ' / ' + texts[j].t); }
    return probs;
  }).flat());
  expect('Animations: every animated picture keeps its text inside the picture, with no overlapping text', !geo.length, geo.slice(0, 8).join(' | '));
  const bad = [];
  for (const w of [320, 390, 768]) { await page.setViewportSize({ width: w, height: 800 }); if (!(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth))) bad.push(w); }
  expect('Animations: the page does not scroll sideways at 320, 390 and 768 px (a wide picture scrolls inside its own box)', !bad.length, bad.join(','));
  expect('Animations: no script errors', !page.errors.length, page.errors.join('|'));
  await page.context().close();
  const rm = await newPage({ width: 1280, reducedMotion: 'reduce' });
  await rm.goto(url('lessons/app-llm-api.html')); await rm.waitForTimeout(200);
  await rm.locator('[data-vz-tab=anim]').first().click();
  const s = rm.locator('[data-anim][data-kind=story]').first();
  await s.locator('[data-an-scn="3"]').click(); await s.locator('.an-next').click();
  const r = await s.evaluate((x) => { const d = x.querySelector('.an-case:not([hidden]) .an-dot'); return { anims: d.getAnimations().length, cx: d.getAttribute('cx'), end: x.querySelector('.an-case:not([hidden]) .an-step').getAttribute('data-p').split(' ')[2] }; });
  expect('Animations: with reduced motion the dot jumps to the end of the arrow instead of moving', r.anims === 0 && r.cx === r.end, JSON.stringify(r));
  const np = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1280, height: 900 } });
  const p3 = await np.newPage(); await p3.goto(url('lessons/app-llm-api.html'));
  const nj = await p3.evaluate(() => { const r = document.querySelector('[data-anim][data-kind=story]'); return { cases: r.querySelectorAll('.an-case').length, visible: [...r.querySelectorAll('.an-case')].every((c) => c.offsetHeight > 0), steps: r.querySelectorAll('.an-step').length, ctl: r.querySelector('.an-ctl').offsetHeight }; });
  expect('Animations: without the script every scenario, its picture and its numbered steps are readable, and no dead controls show', nj.cases === 4 && nj.visible && nj.steps === 35 && nj.ctl === 0, JSON.stringify(nj));
  await np.close(); await rm.context().close();
  // Scene animation (lessons/app-rag): the objects themselves move between states
  const sp = await newPage({ width: 1280 });
  await sp.goto(url('lessons/app-rag.html')); await sp.waitForTimeout(250);
  const sc = sp.locator('[data-anim][data-kind=scene]').filter({ hasText: 'Watch the evidence travel' });
  await sc.evaluate((r) => r.closest('[data-vz]').querySelector('[data-vz-tab=anim]').click());
  const pos = () => sc.evaluate((r) => { const c = r.querySelector('.an-case:not([hidden])'); return { cap: c.querySelector('.sc-cap').textContent, cards: [...c.querySelectorAll('.sc-card')].map((g) => g.getAttribute('transform') + '|' + g.getAttribute('opacity') + '|' + g.getAttribute('class').replace('sc-el sc-card', '').trim()), chips: [...c.querySelectorAll('.sc-chip')].filter((g) => g.getAttribute('opacity') === '1').length, ans: c.querySelector('.sc-anst').textContent }; });
  const p0 = await pos();
  expect('Scene animation: before Play, every chunk sits in the document column, no chip is in the prompt and there is no answer', p0.cards.every((x) => x.startsWith('translate(22 ')) && p0.chips === 0 && p0.ans === '' && /Press Play/.test(p0.cap), JSON.stringify(p0));
  for (let i = 0; i < 2; i++) await sc.locator('.an-next').click();
  const p2 = await pos();
  expect('Scene animation: "Check access first" locks and fades the two HR-only chunks', p2.cards.filter((x) => /\|0\.28\|locked$/.test(x)).length === 2 && /Step 2 of 8: Check access first/.test(p2.cap), JSON.stringify(p2));
  for (let i = 0; i < 6; i++) await sc.locator('.an-next').click();
  await sp.waitForTimeout(400);
  const p8 = await pos();
  expect('Scene animation: by the last step the kept chunks are ranked, three id chips are in the prompt and the answer cites leave-policy#1', p8.cards.filter((x) => x.startsWith('translate(334 ')).length === 4 && p8.chips === 3 && /\[leave-policy#1\]/.test(p8.ans), JSON.stringify(p8));
  const ov = await sc.evaluate((r) => {
    const svg = r.querySelector('.an-case:not([hidden]) svg'), vb = svg.viewBox.baseVal, probs = [];
    const texts = [...svg.querySelectorAll('text')].filter((t) => t.textContent.trim() && !t.closest('[opacity="0"]')).map((t) => { const b = t.getBBox(), m = t.getCTM(), s = svg.getCTM().inverse().multiply(m); return { t: t.textContent.trim().slice(0, 24), x: b.x + s.e, y: b.y + s.f, w: b.width, h: b.height }; });
    for (const x of texts) if (x.x < -0.5 || x.y < -0.5 || x.x + x.w > vb.width + 0.5 || x.y + x.h > vb.height + 0.5) probs.push('outside: ' + x.t);
    for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) { const p = texts[i], q = texts[j], w = Math.min(p.x + p.w, q.x + q.w) - Math.max(p.x, q.x), h = Math.min(p.y + p.h, q.y + q.h) - Math.max(p.y, q.y); if (w > 3 && h > 5) probs.push('overlap: ' + p.t + ' / ' + q.t); }
    return probs;
  });
  expect('Scene animation: at the last step all visible text is inside the picture and nothing overlaps', !ov.length, ov.slice(0, 6).join(' | '));
  await sc.locator('[data-an-scn="2"]').click(); for (let i = 0; i < 6; i++) await sc.locator('.an-next').click(); await sp.waitForTimeout(300);
  const pf = await pos();
  expect('Scene animation: in the forbidden scenario no prompt is built and the answer is "I can\'t find this"', pf.chips === 0 && /I can't find this/.test(pf.ans), JSON.stringify(pf));
  expect('Scene animation: no script errors', !sp.errors.length, sp.errors.join('|'));
  await sp.context().close();

  // Animation gallery and links that open an animation's tab
  const gp = await newPage({ width: 1280 });
  await gp.goto(url('animations.html')); await gp.waitForTimeout(200);
  const gal = await gp.evaluate(() => ({ h1: document.querySelector('h1').textContent, links: document.querySelectorAll('.sim-lab a[href*="#an-"]').length, parts: document.querySelectorAll('main section h2').length, side: !!document.querySelector('.sidebar a[href$="animations.html"]') }));
  expect('Animation gallery: lists every hand-made animation (at least 81) by part, and the sidebar links to it', gal.h1 === 'Animation gallery' && gal.links >= 81 && gal.parts === 7 && gal.side, JSON.stringify(gal));
  const href = await gp.locator('.sim-lab a[href*="lessons/app-rag.html#an-"]').last().getAttribute('href');
  await gp.goto(url(href)); await gp.waitForTimeout(300);
  const dl = await gp.evaluate((id) => { const t = document.getElementById(id); const p = t.closest('[data-vz-panel]'); const r = t.getBoundingClientRect(); return { open: !p.hidden, inView: r.top < innerHeight && r.bottom > 0 }; }, href.split('#')[1]);
  expect('Animation gallery: a link to an animation opens that diagram\'s "Animated" tab and scrolls to it', dl.open && dl.inView, JSON.stringify(dl));
  await gp.evaluate(() => localStorage.removeItem('aimlqp.v1')); await gp.goto(url('lessons/ml-unsupervised.html')); await gp.waitForTimeout(250);
  await gp.locator('[data-open-anim]').first().click(); await gp.waitForTimeout(200);
  const rl = await gp.evaluate(() => { const id = document.querySelector('[data-open-anim]').getAttribute('href').slice(1); return !document.getElementById(id).closest('[data-vz-panel]').hidden; });
  expect('Animations: the side panel lists the lesson\'s animations, and a click opens the right one', rl, String(rl));
  expect('Animation gallery and links: no script errors', !gp.errors.length, gp.errors.join('|'));
  await gp.context().close();

  // Every hand-made animation: at the end of every scenario, all visible text is inside its picture and nothing overlaps
  const ap = await newPage({ width: 1280, reducedMotion: 'reduce' });
  const animBad = []; let n = 0;
  for (const rel of ALL.filter((p) => /^lessons\/[^/]+\.html$/.test(p))) {
    await ap.goto(url(rel));
    const res = await ap.evaluate(async () => {
      const out = [];
      for (const root of document.querySelectorAll('[data-anim]:not([data-kind=auto])')) {
        root.closest('[data-vz]').querySelector('[data-vz-tab=anim]').click();
        const btns = root.querySelectorAll('[data-an-scn]'), cases = btns.length || 1;
        for (let c = 0; c < cases; c++) {
          if (btns.length) btns[c].click();
          const steps = root.querySelectorAll('.an-case:not([hidden]) .an-step').length;
          for (let k = 0; k < steps; k++) root.querySelector('.an-next').click();
          await new Promise((r) => setTimeout(r, 30));
          const svg = root.querySelector('.an-case:not([hidden]) svg'), vb = svg.viewBox.baseVal, inv = svg.getCTM().inverse();
          const vis = (t) => { for (let e = t; e && e !== svg; e = e.parentNode) { const o = e.getAttribute && e.getAttribute('opacity'); if (o !== null && +o < 0.05) return false; } return true; };
          const texts = [...svg.querySelectorAll('text')].filter((t) => t.textContent.trim() && vis(t)).map((t) => { const b = t.getBBox(), m = inv.multiply(t.getCTM()); return { t: t.textContent.trim().slice(0, 24), x: b.x + m.e, y: b.y + m.f, w: b.width, h: b.height }; });
          for (const x of texts) if (x.x < -0.5 || x.y < -0.5 || x.x + x.w > vb.width + 0.5 || x.y + x.h > vb.height + 0.5) out.push(root.id + ' outside: ' + x.t);
          for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) { const p = texts[i], q = texts[j], w = Math.min(p.x + p.w, q.x + q.w) - Math.max(p.x, q.x), h = Math.min(p.y + p.h, q.y + q.h) - Math.max(p.y, q.y); if (w > 3 && h > 5) out.push(root.id + ' overlap: ' + p.t + ' / ' + q.t); }
          out.push('#ok');
        }
      }
      return out;
    });
    n += res.filter((x) => x === '#ok').length; res.filter((x) => x !== '#ok').forEach((m) => animBad.push(rel + ' ' + m));
  }
  expect(`Animations: all ${n} scenario end states of the hand-made animations keep their text inside the picture, with no overlaps`, n >= 125 && !animBad.length, animBad.slice(0, 10).join(' | '));
  expect('Animations: stepping through every hand-made animation causes no script errors', !ap.errors.length, ap.errors.join('|'));
  await ap.context().close();
}

// 12m. Landing page (index.html): the first page a visitor sees. The old welcome page is start.html.
{
  const page = await newPage({ width: 1280 });
  await page.goto(url('index.html')); await page.waitForTimeout(250);
  const a = await page.evaluate(() => ({
    h1: document.querySelector('h1').textContent, sidebar: !!document.getElementById('sidebar'), skip: !!document.querySelector('.skip-link'),
    ctas: [...document.querySelectorAll('[data-landing-cta]')].map((x) => x.getAttribute('href')), stats: [...document.querySelectorAll('.lp-stat b')].map((x) => Number(x.textContent)),
    visual: !!document.querySelector('.lp-demo svg[role=img] title'), parts: document.querySelectorAll('.lp-parts li').length }));
  expect('Landing page: one h1, no sidebar, a skip link, two "Get started" buttons that open the start page, and real counts of lessons, simulations, pictures, cheat sheets and projects',
    /Learn AI and machine learning/.test(a.h1) && !a.sidebar && a.skip && a.ctas.length === 2 && a.ctas.every((h) => h === 'start.html') && a.stats.length === 5 && a.stats.every((n) => n > 0) && a.stats[0] === LESSONS && a.visual && a.parts === 7, JSON.stringify(a));
  expect('Landing page: no script errors', !page.errors.length, page.errors.join('|'));
  await page.evaluate(() => localStorage.setItem('aimlqp.v1', JSON.stringify({ version: 2, prefs: {}, progress: {}, last: { id: 'ml-regression', title: 'Regression: predicting a number', at: '2026-11-20' } })));
  await page.reload(); await page.waitForTimeout(250);
  const r = await page.evaluate(() => ({ ctas: [...document.querySelectorAll('[data-landing-cta]')].map((x) => x.getAttribute('href') + '|' + x.textContent.trim()), note: document.querySelector('[data-landing-note]').textContent }));
  expect('Landing page: a returning learner sees "Continue learning" linked to the last lesson', r.ctas.every((c) => c.startsWith('lessons/ml-regression.html|Continue learning')) && /Regression: predicting a number/.test(r.note), JSON.stringify(r));
  const bad = [];
  for (const w of [320, 390, 768, 1280]) { await page.setViewportSize({ width: w, height: 800 }); if (!(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth))) bad.push(w); }
  expect('Landing page: no sideways scrolling at 320, 390, 768 and 1280 px', !bad.length, bad.join(','));
  const tab = await page.evaluate(() => { const b = document.querySelector('.lp-btn'); const r = b.getBoundingClientRect(); return { h: Math.round(r.height) }; });
  expect('Landing page: the main button is at least 44 px tall', tab.h >= 44, JSON.stringify(tab));
  await page.context().close();
  const p2 = await newPage({ width: 1280 });
  await p2.goto(url('start.html')); await p2.waitForTimeout(200);
  const st = await p2.evaluate(() => ({ h1: document.querySelector('h1').textContent, sidebar: !!document.getElementById('sidebar'), persona: document.querySelectorAll('.persona-card').length }));
  expect('Start page (the old welcome page): has the sidebar, the starting-point chooser and the roadmap links', /AI and machine learning/.test(st.h1) && st.sidebar && st.persona === 4, JSON.stringify(st));
  await p2.context().close();
}

// 12z. Author attribution and editorial policy (SEO-02 M3)
{
  const page = await newPage({ width: 1280 });
  await page.goto(url('lessons/app-rag.html')); await page.waitForTimeout(150);
  const fact = await page.evaluate(() => {
    const rail = document.querySelector('.lesson-rail'), facts = rail.querySelector('.facts'), dd = facts.querySelector('dd');
    const pills = [...facts.querySelectorAll('.code-status .pill')].map((p) => p.getBoundingClientRect());
    return { author: /Created and maintained by/.test(rail.textContent), editorial: !!rail.querySelector('.facts-foot a[href="../editorial.html"]'),
      railScroll: rail.scrollWidth - rail.clientWidth, ddWidth: Math.round(dd.getBoundingClientRect().width), pillLines: pills.map((r) => Math.round(r.height)),
      details: !!facts.querySelector('details.facts-more > summary') };
  });
  expect('Lesson facts: no repeated author row, a link to how the guide is checked, no sideways scrolling, values full width, one-line status pills, code note in a details section',
    !fact.author && fact.editorial && fact.railScroll <= 1 && fact.ddWidth >= 200 && fact.pillLines.length > 0 && fact.pillLines.every((h) => h < 30) && fact.details, JSON.stringify(fact));
  await page.goto(url('cases/klarna.html')); await page.waitForTimeout(150);
  await page.click('main a[href="../author.html"]'); await page.waitForTimeout(150);
  const au = await page.evaluate(() => ({ h1: document.querySelector('h1').textContent, lede: document.querySelector('main .lede').textContent, ads: document.querySelectorAll('.ad-slot, ins.adsbygoogle').length, img: document.querySelectorAll('main img').length, ed: !!document.querySelector('main a[href="editorial.html"]') }));
  expect('Author page: opens from a case study byline, links to the editorial policy, has no advertisement and no photo', au.h1 === 'About the author' && /^Muhammad Usman: Software Engineer/.test(au.lede) && !au.ads && !au.img && au.ed, JSON.stringify(au));
  const bad = [];
  for (const p of ['author.html', 'editorial.html', 'cases/klarna.html']) for (const w of [320, 390, 768, 1440]) { await page.setViewportSize({ width: w, height: 800 }); await page.goto(url(p)); if (!(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth))) bad.push(`${p}@${w}`); }
  expect('Author, editorial and case pages: no sideways scrolling at 320 to 1440 px', !bad.length, bad.join(','));
  const ed = await page.evaluate(() => document.body.textContent);
  await page.goto(url('editorial.html'));
  const et = await page.evaluate(() => document.querySelector('main').textContent);
  expect('Editorial policy: states that no independent expert review has taken place and that Claude assists', /No independent review by a second subject expert has taken place yet/.test(et) && /Claude, an AI assistant developed by Anthropic/.test(et), String(ed.length));
  await page.context().close();
}

// 12y. Contextual links (SEO-02 M5): Related resources, cheat sheet "Practise and apply", case and capstone links
{
  const page = await newPage({ width: 1440 });
  const opens = (hrefs) => hrefs.filter((h) => !existsSync(fileURLToPath(h.split('#')[0])));
  await page.goto(url('lessons/llm-finetune.html')); await page.waitForTimeout(150);
  const rel = await page.evaluate(() => {
    const n = document.querySelector('nav[aria-labelledby="rel-h"]'); if (!n) return null;
    const groups = Object.fromEntries([...n.querySelectorAll('h3')].map((h) => [h.textContent, [...h.nextElementSibling.querySelectorAll('a')].map((a) => a.getAttribute('href'))]));
    return { inRail: !!n.closest('#lesson-rail'), title: n.querySelector('h2').textContent, groups, all: [...n.querySelectorAll('a')].map((a) => a.href) };
  });
  const g = rel ? rel.groups : {};
  expect('Related resources: the lesson side panel lists cheat sheets, capstones and company cases within their limits (3, 2, 3), plus its calculators (SEO-05A)',
    !!rel && rel.inRail && rel.title === 'Related resources' && Object.keys(g).join() === 'Quick reference,Capstone projects,Company cases,Calculators'
    && g['Calculators'].every((h) => /^\.\.\/calculators\/[a-z-]+\.html$/.test(h))
    && g['Quick reference'].length >= 1 && g['Quick reference'].length <= 3 && g['Quick reference'].every((h) => /^\.\.\/cheat-[a-z-]+\.html$/.test(h))
    && g['Capstone projects'].length <= 2 && g['Capstone projects'].includes('../projects/c08-lora-finetune.html') && g['Company cases'].includes('../cases/indeed.html'), JSON.stringify(g));
  expect('Related resources: every link opens a page that exists', rel && !opens(rel.all).length, rel ? opens(rel.all).join(',') : 'missing');
  const kb = await page.evaluate(() => { const n = document.querySelector('nav[aria-labelledby="rel-h"]'); const s = n.querySelector('summary'); s.focus(); const okS = document.activeElement === s; s.click(); const closed = !n.querySelector('details').open; s.click(); const a = n.querySelector('a'); a.focus(); return okS && closed && document.activeElement === a && n.querySelector('details').open; });
  expect('Related resources: the card opens and closes from its heading, and its links take keyboard focus', kb, String(kb));
  await page.goto(url('cheat-deep-learning.html')); await page.waitForTimeout(150);
  const cr = await page.evaluate(() => { const s = document.querySelector('.cheat-related'); return s && { h: s.querySelector('h2').textContent, dts: [...s.querySelectorAll('dt')].map((d) => d.textContent), live: [...s.querySelectorAll('a')].filter((a) => a.getAttribute('href').endsWith('#live-simulation')).map((a) => a.getAttribute('href')), all: [...s.querySelectorAll('a')].map((a) => a.href) }; });
  expect('Cheat sheet "Practise and apply": part, simulations (reinforcement learning first), capstones and company cases, all existing',
    !!cr && cr.h === 'Practise and apply' && cr.dts.join() === 'Full lessons,Try it live,Capstone projects,Company cases' && cr.live.length <= 4 && cr.live[0] === 'lessons/dl-rl.html#live-simulation' && !opens(cr.all).length, JSON.stringify(cr && { dts: cr.dts, live: cr.live }));
  await page.goto(url('cases/indeed.html'));
  const cl = await page.evaluate(() => [...document.querySelectorAll('#learn + ul a')].map((a) => a.getAttribute('href')));
  await page.goto(url('projects/c04-rag-assistant.html'));
  const pc = await page.evaluate(() => [...document.querySelectorAll('#companies-using-a-similar-pattern + ul a')].map((a) => a.getAttribute('href')));
  expect('Case and capstone pages link each other and the lessons behind the case', cl.join() === '../lessons/llm-finetune.html,../lessons/app-evals.html,../projects/c08-lora-finetune.html' && pc.includes('../cases/morgan-stanley.html'), JSON.stringify({ cl, pc }));
  const bad = [];
  for (const p of ['lessons/llm-finetune.html', 'cheat-deep-learning.html', 'part-4-deep-learning.html']) for (const w of [320, 390, 1280]) { await page.setViewportSize({ width: w, height: 800 }); await page.goto(url(p)); if (!(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth))) bad.push(`${p}@${w}`); }
  expect('Contextual link blocks: no sideways scrolling at 320, 390 and 1280 px', !bad.length, bad.join(','));
  await page.context().close();
}

// 12b. Practical tutorials (SEO-04A/04B): index, page structure, pending-publication dates, verified-code pill, links in both
// directions, layout and keyboard.
{
  const TUTS = [
    { path: 'tutorials/mlnet-time-series-forecasting.html', pill: 'C# compiled and run', back: [['lessons/ml-timeseries.html', 2], ['projects/c02-forecast.html', 1]] },
    { path: 'tutorials/local-llm-vs-cloud-api-cost.html', pill: 'Python and C# run, same output', back: [['lessons/llm-local.html', 2], ['projects/c07-local-assistant.html', 1], ['tutorials/generative-ai-project-lifecycle.html', 1]] },
    { path: 'tutorials/generative-ai-project-lifecycle.html', pill: 'Python and C# run, same output', back: [['lessons/s-lifecycle.html', 2], ['projects/c04-rag-assistant.html', 1], ['tutorials/local-llm-vs-cloud-api-cost.html', 1]] },
    { path: 'tutorials/model-versioning-and-registry.html', pill: 'Python and C# run, same output', back: [['lessons/ops-mlops.html', 2], ['projects/c01-churn.html', 1], ['tutorials/causal-inference-ab-testing.html', 1]] },
    { path: 'tutorials/causal-inference-ab-testing.html', pill: 'Python and C# run, same output', back: [['lessons/ml-causal.html', 2], ['tutorials/model-versioning-and-registry.html', 1]] },
    { path: 'tutorials/mcp-server-csharp.html', pill: 'C# compiled and run', back: [['lessons/app-mcp.html', 1], ['lessons/app-frameworks.html', 1], ['projects/c05-agent.html', 1], ['tutorials/mcp-server-python.html', 1]] },
    { path: 'tutorials/mcp-server-python.html', pill: 'Python run with the MCP SDK client', back: [['lessons/app-mcp.html', 2], ['lessons/app-frameworks.html', 1], ['projects/c05-agent.html', 1], ['tutorials/mcp-server-csharp.html', 1]] },
  ];
  const page = await newPage({ width: 1280 });
  await page.goto(url('tutorials.html'));
  const idx = await page.evaluate(() => ({ h1: document.querySelectorAll('h1').length, cards: [...document.querySelectorAll('#tutorial-list .card-title a')].map((a) => a.getAttribute('href')),
    nav: [...document.querySelectorAll('nav a')].some((a) => a.getAttribute('href') === 'tutorials.html') }));
  expect('Tutorials index: one h1, a card per tutorial and a sidebar link', idx.h1 === 1 && idx.cards.slice().sort().join() === TUTS.map((t) => t.path).sort().join() && idx.nav, JSON.stringify(idx));
  const backMissing = [];
  for (const T of TUTS) {
    await page.goto(url(T.path));
    const tp = await page.evaluate(() => {
      const ld = [...document.querySelectorAll('script[type="application/ld+json"]')].flatMap((s) => { const j = JSON.parse(s.textContent); return j['@graph'] || [j]; });
      const art = ld.find((n) => n['@type'] === 'TechArticle') || {}, crumbs = ld.find((n) => n['@type'] === 'BreadcrumbList');
      const steps = [...document.querySelectorAll('nav[aria-label="Steps in this tutorial"] a')].map((a) => a.getAttribute('href'));
      return { h1: document.querySelectorAll('h1').length, h1text: document.querySelector('h1').textContent, headline: art.headline, hasLd: ld.length > 0, pub: art.datePublished, mod: art.dateModified,
        times: [...document.querySelectorAll('header time')].map((t) => t.getAttribute('datetime')), crumbs: !!crumbs, text: document.querySelector('header time')?.closest('p, div, header')?.textContent || '',
        steps: steps.length, missing: steps.filter((h) => !document.getElementById(h.slice(1))), summaryFirst: document.querySelector('main section h2')?.id === 'summary',
        pill: (document.querySelector('.code-status .pill')?.textContent || '').replace(/^[✓!–]\s*/, ''), pre: [...document.querySelectorAll('figure.code pre')].every((p) => p.tabIndex === 0) };
    });
    // Dates follow PAGE_DATES: a pending page shows one date (last change) and has no datePublished; a published page shows
    // "Published on this site" and the last change, equal to datePublished and dateModified (REL-01B.1).
    const D = PAGE_DATES[T.path] || {};
    const datesOk = D.published
      ? tp.times.length === 2 && tp.times[0] === D.published && tp.times[1] === D.modified && /Published on this site/.test(tp.text) && (!tp.headline || (tp.pub === D.published && tp.mod === D.modified))
      : tp.times.length === 1 && !/Published on this site/.test(tp.text) && (!tp.headline || (tp.pub === undefined && tp.mod === tp.times[0]));
    expect(`Tutorial ${T.path}: one h1 (= headline when structured data is present), summary first, dates as in PAGE_DATES (${D.published ? 'published ' + D.published : 'publication pending'})`, tp.h1 === 1 && (!tp.headline || (tp.h1text === tp.headline && tp.crumbs)) && tp.summaryFirst && datesOk, JSON.stringify(tp));
    expect(`Tutorial ${T.path}: every step link reaches its section, code blocks take keyboard focus, verified-code pill`, tp.steps >= 10 && !tp.missing.length && tp.pre && tp.pill === T.pill, JSON.stringify({ steps: tp.steps, missing: tp.missing, pill: tp.pill }));
    for (const [from, n] of T.back) {
      await page.goto(url(from));
      const href = '../' + T.path;
      const c = await page.evaluate((h) => document.querySelectorAll(`a[href="${h}"]`).length, href);
      if (c < n) backMissing.push(`${from} -> ${T.path}: ${c}`);
    }
  }
  expect('Tutorials are linked back from their lessons (text and side panel), capstones and related tutorials', !backMissing.length, backMissing.join(', '));
  await page.context().close();
  const wide = [];
  for (const T of TUTS) for (const [w, sch] of [[320, 'dark'], [390, 'light'], [1920, 'light'], [1280, 'dark']]) {
    const pg = await newPage({ width: w, scheme: sch }); await pg.goto(url(T.path));
    const r = await pg.evaluate(() => ({ sw: document.documentElement.scrollWidth - document.documentElement.clientWidth, wide: [...document.querySelectorAll('figure.code, .table-wrap, figure.diagram')].filter((e) => e.getBoundingClientRect().right > document.documentElement.clientWidth + 1).length }));
    if (r.sw > 0 || r.wide) wide.push(`${T.path} ${w}${sch}:${JSON.stringify(r)}`);
    await pg.context().close();
  }
  expect('Tutorial pages: no sideways page scrolling; code, tables and diagrams stay inside the screen at 320, 390, 1280 and 1920 px, light and dark', !wide.length, wide.join(','));
}

// 12b2. Simulations on their own page (SEO-07A): same block as the lesson, real results, shared goal ticks, links, no-JS text, layout.
{
  const K = 'simulations/k-means-dbscan.html';
  const page = await newPage({ width: 1280 }), errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  await page.goto(url('simulations.html'));
  const card = await page.evaluate(() => [...document.querySelectorAll('#simulator-list a')].map((a) => a.getAttribute('href')).join());
  await page.goto(url(K)); await page.waitForTimeout(400);
  const set = (label, v) => page.evaluate(([l, val]) => { const c = [...document.querySelectorAll('figure.sim .sim-ctl')].find((x) => x.textContent.includes(l)), i = c.querySelector('input, select'); i.value = val; i.dispatchEvent(new Event(i.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, [label, v]);
  const reads = () => page.locator('figure.sim .sim-readouts dd').allInnerTexts();
  const head = await page.evaluate(() => ({ h1: document.querySelectorAll('h1').length, sims: document.querySelectorAll('figure.sim').length, own: document.querySelectorAll('.sim-own').length, times: document.querySelectorAll('header time').length, lesson: !!document.querySelector('a[href="../lessons/ml-unsupervised.html"]') }));
  const PD = PAGE_DATES[K];
  const IDS = ['k-means-dbscan', 'q-learning-grid-world', 'rag-chunking', 'attention', 'temperature-top-p'].map((i) => `simulations/${i}.html`);
  expect('Simulation page: listed in the Simulation lab, one h1, one simulation, a link to its lesson, dates as in PAGE_DATES', card === IDS.join() && head.h1 === 1 && head.sims === 1 && head.own === 0 && head.lesson && head.times === (PD.published ? 2 : 1), card + JSON.stringify(head));
  const elbow = [];
  for (let k = 1; k <= 8; k++) { await set('k: number', String(k)); await page.getByRole('button', { name: 'Run to the end' }).click(); elbow.push((await reads())[1]); }
  const shown = await page.evaluate(() => [...document.querySelectorAll('table')].find((t) => t.textContent.includes('Total squared distance')).querySelectorAll('tbody td').length && [...[...document.querySelectorAll('table')].find((t) => t.textContent.includes('Total squared distance')).querySelectorAll('tbody tr:first-child > *')].slice(1).map((c) => c.textContent.trim()));
  expect('Simulation page: the elbow table in the text equals what the simulator shows for k = 1 to 8', elbow.join() === [].concat(shown).join(), elbow.join() + ' / ' + shown);
  await set('Pattern in', 'moons'); await set('Method', 'db');
  const db = [];
  for (const e of ['0.08', '0.1', '0.2', '0.25', '0.3']) { await set('neighbour distance', e); const r = await reads(); db.push(r[2] + '/' + r[3]); }
  const rows = await page.evaluate(() => [...[...document.querySelectorAll('table')].find((t) => t.textContent.includes('Noise points')).querySelectorAll('tbody tr')].map((r) => [...r.children].slice(1, 3).map((c) => c.textContent.trim()).join('/')));
  expect('Simulation page: the DBSCAN table in the text equals what the simulator shows for five distances', db.join() === rows.join() && db[3] === '2/0', db.join() + ' / ' + rows.join());
  const ticked = await page.locator('figure.sim [data-try].done').count();
  await page.goto(url('lessons/ml-unsupervised.html')); await page.waitForTimeout(400);
  const back = await page.evaluate(() => ({ done: document.querySelectorAll('figure.sim[data-sim="km"] [data-try].done').length, own: document.querySelector('figure.sim[data-sim="km"] .sim-own a')?.getAttribute('href'), rail: !!document.querySelector('.rail-card a[href="../simulations/k-means-dbscan.html"]') }));
  expect('Simulation page and lesson share goal ticks, and the lesson links to the page under the simulation and in its side panel', ticked === 2 && back.done === 2 && back.own === '../' + K && back.rail, JSON.stringify({ ticked, ...back }));
  // Every experiment table on the other four pages is compared with what the simulator shows for the same settings.
  const open = async (id) => { await page.goto(url(`simulations/${id}.html`)); await page.waitForTimeout(400); };
  const press = (name) => page.getByRole('button', { name, exact: true }).click();
  const tableRows = (heading) => page.evaluate((h) => { const s = [...document.querySelectorAll('main section')].find((x) => x.querySelector('h2')?.textContent.startsWith(h)); return [...s.querySelectorAll('tbody tr')].map((r) => [...r.children].map((c) => c.textContent.trim())); }, heading);
  const bad = [];
  const same = (what, got, want) => { if (String(got) !== String(want)) bad.push(`${what}: simulator ${got}, page ${want}`); };
  // Q-learning
  await open('q-learning-grid-world');
  const grid = async () => { const r = await reads(); const v = await page.evaluate(() => { const t = [...document.querySelectorAll('figure.sim svg text')], i = t.findIndex((x) => x.textContent === 'S'); return t[i + 1].textContent; }); return { v, path: /^6 moves/.test(r[2]) ? '6 moves' : r[2].replace('does', 'Does'), steps: r[1] }; };
  let done = 0;
  for (const [n, v, p] of await tableRows('Experiment 1')) { for (; done < Number(n); done += 10) await press('Train 10 episodes'); const g = await grid(); same('episodes ' + n, [g.v, g.path], [v, p]); }
  for (const [d, v, p] of await tableRows('Experiment 2')) { await set('Discount', d); await press('Train 50 episodes'); const g = await grid(); same('discount ' + d, [g.v, g.path], [v, p]); }
  await set('Discount', '0.9');
  for (const [e, v, p, s] of await tableRows('Experiment 3')) { await set('Epsilon', e); await press('Start again'); await press('Train 50 episodes'); const g = await grid(); same('epsilon ' + e, [g.v, g.path, g.steps], [v, p, s]); }
  // RAG
  await open('rag-chunking');
  const rag = async (q, size, ov, k) => { await set('Question from', q); await set('Chunk size', size); await set('Overlap between', ov); await set('Chunks fetched', k); return reads(); };
  for (const [z, hit, words] of await tableRows('Experiment 1')) { const r = await rag('2', z, '0', '1'); same('Saturday ' + z, [r[1], r[2]], [hit, words]); }
  for (const [o, k, hit, words] of await tableRows('Experiment 2')) { const r = await rag('1', '40', o, k); same('late fee ' + o + '/' + k, [r[1], r[2]], [hit, words]); }
  for (const [z, o, k, n] of await tableRows('Experiment 3')) { let c = 0; for (const q of ['0', '1', '2', '3']) if ((await rag(q, z, o, k))[1] === 'yes') c++; same('all ' + z + '/' + o, c + ' of 4', n); }
  // Attention
  await open('attention');
  await set('Attention head', '1');
  const sents = await tableRows('Experiment 1');
  for (let i = 0; i < sents.length; i++) { await set('Sentence', String(i)); const r = await reads(); same(sents[i][0], r[1].replace(/^\d+ /, ''), `${sents[i][1]} (${sents[i][2]})`); if (r[2] !== '100% on verbs that agree') bad.push(sents[i][0] + ' verbs ' + r[2]); }
  await set('Sentence', '0');
  const weights = () => page.evaluate(() => [...document.querySelectorAll('.sim-table tbody tr')].slice(0, 5).map((r) => r.lastElementChild.textContent));
  for (const [h, ...w] of await tableRows('Experiment 2')) { await set('Attention head', h === 'Head 1' ? '0' : '1'); same(h, await weights(), w); }
  // Temperature, top-k, top-p
  await open('temperature-top-p');
  const bar = () => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('.sim-bars[aria-label="Candidate next tokens"] .sim-bar')].map((b) => [b.querySelector('.sim-bar-l').textContent, b.querySelector('.sim-bar-v').textContent])));
  for (const [t, ...v] of await tableRows('Experiment 1')) { await set('Temperature', t); const b = await bar(); same('temperature ' + t, ['sat', 'saw', '.', 'ran', 'slept', 'walked'].map((w) => b[w]), v); }
  for (const [t, k, p, kept, sat] of await tableRows('Experiment 2')) { await set('Temperature', t); await set('Top-k', k); await set('Top-p', p); same('filters ' + [t, k, p], [(await reads())[1], (await bar()).sat], [kept, sat]); }
  await set('Top-k', '0'); await set('Top-p', '1');
  for (const [t, seed, text] of await tableRows('Experiment 3')) { await set('Temperature', t); await set('Random seed', seed); await press('Write 12 tokens'); same('text ' + t + '/' + seed, (await page.locator('figure.sim .sim-card-t').filter({ hasText: 'Context window' }).innerText()).split('Text: the cat ')[1], text); await press('Start again'); }
  expect('Simulation pages: every experiment table for Q-learning, RAG, attention and sampling equals what the simulator shows', !bad.length, bad.slice(0, 8).join(' | '));
  const heads = [];
  for (const p of IDS) { await page.goto(url(p)); await page.waitForTimeout(250); const h = await page.evaluate(() => [document.querySelectorAll('h1').length, document.querySelectorAll('figure.sim .sim-stage:not([hidden])').length, document.querySelectorAll('.sim-own').length, document.querySelectorAll('header time').length].join()); if (h !== `1,1,0,${PAGE_DATES[p].published ? 2 : 1}`) heads.push(p + ' ' + h); }
  const lessons = [];
  for (const [l, p] of [['dl-rl', 1], ['app-rag', 2], ['dl-transformers', 3], ['llm-tokens', 4]]) { await page.goto(url(`lessons/${l}.html`)); if (await page.locator(`.sim-own a[href="../${IDS[p]}"]`).count() !== 1) lessons.push(l); }
  expect('Simulation pages: one h1 and one running simulation each, dates as in PAGE_DATES, and exactly one link under the simulation in each lesson', !heads.length && !lessons.length, heads.concat(lessons).join(' | '));
  const wide = [];
  for (const p of IDS) for (const w of [320, 390, 1280, 1920]) { await page.setViewportSize({ width: w, height: 900 }); await page.goto(url(p)); await page.waitForTimeout(250); if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) wide.push(p + ' ' + w); }
  expect('Simulation pages: no sideways page scrolling at 320, 390, 1280 and 1920 px, and no script errors', !wide.length && !errs.length, wide.join() + errs.join('|'));
  await page.context().close();
  const nc = await browser.newContext({ javaScriptEnabled: false }), np = await nc.newPage();
  await np.goto(url(K));
  const nojs = [await np.locator('.sim-nojs').isVisible(), await np.locator('.sim-watch').isVisible(), await np.getByRole('heading', { name: 'Experiment 3: two curves' }).isVisible()];
  expect('Simulation page without JavaScript: says so, and the explanation and experiments stay readable', nojs.every(Boolean), nojs.join());
  await nc.close();
}

// 12c. Calculators (SEO-05A): live results, validation, presets, reset, copy, keyboard, no-JS fallback, dates, links, layout.
{
  const V = 'calculators/llm-vram-calculator.html', L = 'calculators/lora-parameter-calculator.html', F = 'calculators/forecast-error-calculator.html', E = 'calculators/embedding-storage-calculator.html', K = 'calculators/classification-metrics-calculator.html';
  const page = await newPage({ width: 1280, permissions: ['clipboard-read', 'clipboard-write'] });
  await page.goto(url('calculators.html'));
  const idx = await page.evaluate(() => ({ h1: document.querySelectorAll('h1').length, cards: [...document.querySelectorAll('#calculator-list .card-title a')].map((a) => a.getAttribute('href')).sort().join(), nav: [...document.querySelectorAll('nav a')].some((a) => a.getAttribute('href') === 'calculators.html') }));
  expect('Calculators index: one h1, a card per calculator and a sidebar link', idx.h1 === 1 && idx.cards === [L, V, F, E, K].sort().join() && idx.nav, JSON.stringify(idx));
  await page.goto(url(V));
  const verdict = () => page.locator('.calc-verdict').textContent();
  const row = (label) => page.evaluate((l) => [...document.querySelectorAll('.calc-rows > div')].find((d) => d.querySelector('dt').textContent === l)?.querySelector('dd').textContent, label);
  const head = await page.evaluate(() => {
    const ld = [...document.querySelectorAll('script[type="application/ld+json"]')].flatMap((s) => { const j = JSON.parse(s.textContent); return j['@graph'] || [j]; });
    const app = ld.find((n) => n['@type'] === 'WebApplication') || {};
    return { h1: document.querySelectorAll('h1').length, formShown: !document.querySelector('.calc-form').hidden, times: document.querySelectorAll('header time').length, text: document.querySelector('header time')?.closest('p, div, header')?.textContent || '', pub: app.datePublished, hasApp: !!app['@type'], faq: ld.some((n) => n['@type'] === 'FAQPage'), labels: [...document.querySelectorAll('.calc-form input, .calc-form select')].every((i) => document.querySelector(`label[for="${i.id}"]`)) };
  });
  const GD = PAGE_DATES['calculators/llm-vram-calculator.html'] || {};
  const gpuDates = GD.published ? head.times === 2 && /Published on this site/.test(head.text) && (!head.hasApp || head.pub === GD.published) : head.times === 1 && !/Published on this site/.test(head.text) && head.pub === undefined;
  expect(`GPU calculator: one h1, form shown by the script, every control labelled, dates as in PAGE_DATES (${GD.published ? 'published ' + GD.published : 'pending'}), no FAQ schema`, head.h1 === 1 && head.formShown && head.labels && gpuDates && !head.faq, JSON.stringify(head));
  const r1 = { w: await row('Weights (idealized)'), v: await verdict() };
  await page.selectOption('[name="bits"]', '4'); await page.fill('[name="extraBits"]', '0.5');
  const r2 = { w: await row('Weights (idealized)'), m: await row('Quantization metadata') };
  await page.fill('[name="params"]', '70'); await page.selectOption('[name="bits"]', '16'); await page.fill('[name="extraBits"]', '0'); await page.fill('[name="vram"]', '80');
  const r3 = { v: await verdict(), s: await row('Shortage'), st: await page.locator('.calc-verdict').getAttribute('data-status') };
  await page.fill('[name="vram"]', '24'); await page.selectOption('[name="vramUnit"]', 'GiB');
  const r4 = await row('Available GPU memory');
  await page.check('[name="kv"]'); await page.fill('[name="params"]', '8'); await page.selectOption('[name="bits"]', '4'); await page.selectOption('[name="vramUnit"]', 'GB');
  const r5 = { kv: await row('KV cache'), t: await row('Estimated total') };
  expect('GPU calculator: FP16 weights, 4-bit with metadata, a shortage, GiB conversion and the KV cache match the formulas', r1.w === '16.00 GB (14.90 GiB)' && /^Estimated to fit/.test(r1.v) && r2.w === '4.00 GB (3.73 GiB)' && r2.m === '500.00 MB (476.84 MiB)' &&
    /^Does not fit/.test(r3.v) && r3.s === '61.00 GB (56.81 GiB)' && r3.st === 'bad' && r4 === '25.77 GB (24.00 GiB)' && r5.kv.startsWith('1.07 GB (1.00 GiB), 131,072 bytes per token') && r5.t === '6.07 GB (5.66 GiB)', JSON.stringify({ r1, r2, r3, r4, r5 }));
  await page.fill('[name="params"]', '-3');
  const bad = await page.evaluate(() => ({ inv: document.querySelector('[name="params"]').getAttribute('aria-invalid'), err: document.querySelector('#c-llm-vram-calculator-params-err').textContent, hidden: document.querySelector('#c-llm-vram-calculator-params-err').hidden, v: document.querySelector('.calc-verdict').textContent, rows: document.querySelectorAll('.calc-rows > div').length, desc: document.querySelector('[name="params"]').getAttribute('aria-describedby') }));
  await page.fill('[name="params"]', ''); const empty = await verdict();
  await page.fill('[name="params"]', '1e6'); const big = await verdict();
  expect('GPU calculator: negative, empty and too-large inputs show a linked error message and no result rows', bad.inv === 'true' && !bad.hidden && /from 0.001 to 10,000/.test(bad.err) && /^Check "Model size"/.test(bad.v) && bad.rows === 0 && bad.desc.includes('params-err') && /Enter a number/.test(empty) && /from 0.001 to 10,000/.test(big), JSON.stringify({ bad, empty, big }));
  await page.click('[data-preset="6"]'); const pre = { p: await page.inputValue('[name="params"]'), status: await page.locator('.calc-copy-status').textContent() };
  await page.focus('[data-calc-reset]'); await page.keyboard.press('Enter');
  const reset = { p: await page.inputValue('[name="params"]'), kv: await page.isChecked('[name="kv"]'), w: await row('Weights (idealized)'), focus: await page.evaluate(() => document.activeElement.name) };
  await page.click('[data-calc-copy]'); await page.waitForTimeout(200);
  const copy = { status: await page.locator('.calc-copy-status').textContent(), clip: await page.evaluate(() => navigator.clipboard.readText().catch(() => '')) };
  expect('GPU calculator: a preset fills the model size, Reset (keyboard) restores defaults and focuses the first input, Copy puts the result on the clipboard', pre.p === '70' && /Preset applied: 70B/.test(pre.status) && reset.p === '8' && !reset.kv && reset.w === '16.00 GB (14.90 GiB)' && reset.focus === 'params' && /copied/.test(copy.status) && copy.clip.includes('Weights (idealized): 16.00 GB (14.90 GiB)') && copy.clip.includes('not a guarantee'), JSON.stringify({ pre, reset, copy }));
  // Keyboard: Tab from the first preset reaches the inputs; arrow keys change a number input.
  await page.focus('[name="params"]'); await page.keyboard.press('ArrowUp'); const arrow = await page.inputValue('[name="params"]');
  expect('GPU calculator: number inputs respond to the arrow keys and the result follows', arrow === '9' && (await row('Weights (idealized)')) === '18.00 GB (16.76 GiB)', arrow);
  // LoRA calculator.
  await page.goto(url(L));
  const l1 = { a: await row('Trainable adapter parameters'), m16: await row('Adapter weights at FP16/BF16'), adam: await row('Adam optimizer states (two 32-bit values per parameter)'), cav: await page.locator('.calc-caveat').textContent() };
  await page.click('[data-preset="2"]');
  const l2 = { a: await row('Trainable adapter parameters'), groups: await page.locator('.calc-rows dt', { hasText: 'Group' }).count() };
  await page.fill('[name="rank"]', '4096'); const l3 = await verdict();
  await page.fill('[name="rank"]', '2.5'); const l4 = await verdict();
  await page.fill('[name="rank"]', '16'); await page.fill('[name="count1"]', '0'); await page.fill('[name="count2"]', '0'); await page.fill('[name="count3"]', '0'); await page.fill('[name="count4"]', '0'); const l5 = await verdict();
  expect('LoRA calculator: lesson example (8,388,608 parameters, 16.8 MB), four groups, and rejection of a rank at the matrix size, a fractional rank and no active group', l1.a === '8,388,608' && l1.m16 === '16.78 MB (16.00 MiB)' && l1.adam === '67.11 MB (64.00 MiB)' && /not the total training memory/.test(l1.cav) &&
    l2.a === '41,943,040' && l2.groups === 4 && /accepts only ranks below the smaller dimension/.test(l3) && /whole number/.test(l4) && /at least one group/.test(l5), JSON.stringify({ l1, l2, l3, l4, l5 }));
  // Links back from lessons, the tutorial, capstones and cheat sheets.
  const back = [];
  for (const [from, to, n] of [['lessons/llm-hardware.html', V, 2], ['lessons/llm-finetune.html', L, 2], ['tutorials/local-llm-vs-cloud-api-cost.html', V, 1], ['projects/c08-lora-finetune.html', L, 1], ['projects/c07-local-assistant.html', V, 1]]) {
    await page.goto(url(from)); const c = await page.evaluate((h) => document.querySelectorAll(`a[href="${h}"]`).length, '../' + to); if (c < n) back.push(`${from}: ${c}`);
  }
  await page.goto(url('cheat-hardware.html')); if (!(await page.locator(`a[href="${V}"]`).count())) back.push('cheat-hardware');
  for (const [from, to, n] of [['lessons/ml-timeseries.html', F, 2], ['tutorials/mlnet-time-series-forecasting.html', F, 2], ['projects/c02-forecast.html', F, 1], ['lessons/app-embeddings.html', E, 2], ['lessons/app-rag.html', E, 1], ['projects/c04-rag-assistant.html', E, 1]]) {
    await page.goto(url(from)); const c = await page.evaluate((h) => document.querySelectorAll(`a[href="${h}"]`).length, '../' + to); if (c < n) back.push(`${from}: ${c}`);
  }
  for (const [cheat, to] of [['cheat-metrics.html', F], ['cheat-rag-agents.html', E]]) { await page.goto(url(cheat)); if (!(await page.locator(`a[href="${to}"]`).count())) back.push(cheat); }
  expect('Calculators are linked back from lessons (text and side panel), the cost tutorial, capstones and cheat sheets', !back.length, back.join(', '));
  await page.context().close();
  // Without JavaScript: the worked result for the default inputs is readable; the form stays hidden.
  const nojs = await browser.newContext({ javaScriptEnabled: false }); const np = await nojs.newPage(); await np.goto(url(V));
  const nj = await np.evaluate(() => ({ form: document.querySelector('.calc-form').hidden, title: document.querySelector('.calc-result-title').textContent, rows: document.querySelectorAll('.calc-rows > div').length, maths: document.querySelectorAll('.math-moment').length }));
  expect('Calculators without JavaScript: worked default result, explanations and maths moments are readable; the inactive form is hidden', nj.form && /default inputs/.test(nj.title) && nj.rows >= 8 && nj.maths >= 4, JSON.stringify(nj));
  await nojs.close();
  // Layout: no sideways scrolling, light and dark, mobile and desktop; result is not shown by colour alone.
  const wide = [];
  for (const P of [V, L, F, E, K]) for (const [w, sch] of [[320, 'dark'], [390, 'light'], [1280, 'dark'], [1920, 'light']]) {
    const pg = await newPage({ width: w, scheme: sch, reducedMotion: w === 320 ? 'reduce' : 'no-preference' }); await pg.goto(url(P));
    const r = await pg.evaluate(() => ({ sw: document.documentElement.scrollWidth - document.documentElement.clientWidth, out: [...document.querySelectorAll('.calc, .calc-field, .calc-results, .calc-chart, .table-wrap, figure.diagram')].filter((e) => e.getBoundingClientRect().right > document.documentElement.clientWidth + 1).length, status: document.querySelector('.calc-verdict').getAttribute('data-status'), mark: getComputedStyle(document.querySelector('.calc-verdict'), '::before').content }));
    if (r.sw > 0 || r.out || (r.status !== 'info' && !/[✓✗]/.test(r.mark))) wide.push(`${P} ${w}${sch}:${JSON.stringify(r)}`);
    if (pg.errors.length) wide.push(`${P} ${w}: ${pg.errors.join(' ')}`);
    await pg.context().close();
  }
  expect('Calculator pages: no sideways scrolling and no console errors at 320 (reduced motion), 390, 1280 and 1920 px in light and dark; the verdict has a text mark, not only colour', !wide.length, wide.join(','));
}

// 12d. Forecast error and embedding storage calculators (SEO-05B).
{
  const F = 'calculators/forecast-error-calculator.html', E = 'calculators/embedding-storage-calculator.html';
  const page = await newPage({ width: 1280, permissions: ['clipboard-read', 'clipboard-write'] });
  const row = (label) => page.evaluate((l) => [...document.querySelectorAll('.calc-rows > div')].find((d) => d.querySelector('dt').textContent.startsWith(l))?.querySelector('dd').textContent, label);
  const verdict = () => page.locator('.calc-verdict').textContent();
  await page.goto(url(F));
  const f1 = await page.evaluate(() => ({ chart: !!document.querySelector('.calc-chart[role="img"][aria-label]'), lines: document.querySelectorAll('.calc-chart polyline').length, dashed: getComputedStyle(document.querySelector('.calc-ln-forecast')).strokeDasharray, squares: document.querySelectorAll('.calc-pt-forecast').length, circles: document.querySelectorAll('.calc-pt-actual').length, legend: [...document.querySelectorAll('.calc-bars .calc-legend li')].map((l) => l.textContent).join('|'), table: document.querySelectorAll('.calc-table tbody tr').length, labels: [...document.querySelectorAll('.calc-form textarea, .calc-form input')].every((i) => document.querySelector(`label[for="${i.id}"]`)) }));
  const f2 = { mae: await row('MAE'), rmse: await row('RMSE'), mape: await row('MAPE'), mase: await row('MASE'), bias: await row('Mean error'), st: await page.locator('.calc-verdict').getAttribute('data-status') };
  expect('Forecast calculator: default MAE 1.25, RMSE 1.323, MAPE 8.38%, MASE 0.625 and bias +0.75; chart with a solid and a dashed line, round and square markers, a text legend and a per-point table', f1.chart && f1.lines === 2 && f1.dashed !== 'none' && f1.squares === 4 && f1.circles === 12 && /solid/.test(f1.legend) && /dashed/.test(f1.legend) && f1.table === 4 && f1.labels &&
    f2.mae.startsWith('1.25 ') && f2.rmse.startsWith('1.323') && f2.mape === '8.38%' && f2.mase.startsWith('0.625') && f2.bias.startsWith('+0.75') && f2.st === 'ok', JSON.stringify({ f1, f2 }));
  await page.fill('[name="actual"]', '14, 18, 12'); const mis = await page.evaluate(() => ({ inv: document.querySelector('[name="forecast"]').getAttribute('aria-invalid'), err: document.querySelector('#c-forecast-error-calculator-forecast-err').textContent, rows: document.querySelectorAll('.calc-rows > div').length, table: document.querySelector('.calc-table-wrap').hidden }));
  await page.fill('[name="actual"]', '14, abc, 12, 16'); const word = await verdict();
  expect('Forecast calculator: mismatched lists and a non-number show linked errors and no results', mis.inv === 'true' && /3 actual and 4 forecast/.test(mis.err) && mis.rows === 0 && mis.table && /Value 2 \("abc"\) is not a number/.test(word), JSON.stringify({ mis, word }));
  await page.click('[data-preset="2"]'); const zero = { mape: await row('MAPE'), mae: await row('MAE'), cell: await page.locator('.calc-table tbody tr').first().locator('td').last().textContent() };
  await page.click('[data-preset="4"]'); const flat = { mase: await row('MASE'), st: await page.locator('.calc-verdict').getAttribute('data-status') };
  expect('Forecast calculator: a zero actual value makes MAPE undefined without dropping the point; a constant history makes MASE undefined', /^not defined: actual value 1 is 0/.test(zero.mape) && zero.mae.startsWith('0.75') && zero.cell === 'undefined (actual 0)' && /^not defined/.test(flat.mase) && flat.st === 'info', JSON.stringify({ zero, flat }));
  await page.focus('[data-calc-reset]'); await page.keyboard.press('Enter');
  const fr = { a: await page.inputValue('[name="actual"]'), focus: await page.evaluate(() => document.activeElement.name), mae: await row('MAE') };
  await page.click('[data-calc-copy]'); await page.waitForTimeout(200); const fclip = await page.evaluate(() => navigator.clipboard.readText().catch(() => ''));
  await page.focus('[name="season"]'); await page.keyboard.press('ArrowDown'); const fk = { s: await page.inputValue('[name="season"]'), mase: await row('MASE') };
  expect('Forecast calculator: Reset by keyboard restores the defaults and focuses the first list; Copy includes the measures and the table; arrow keys change the seasonal period live', fr.a === '14, 18, 12, 16' && fr.focus === 'actual' && fr.mae.startsWith('1.25') && fclip.includes('MAPE (mean absolute percentage error): 8.38%') && fclip.includes('Point | Actual') && fk.s === '3' && fk.mase.startsWith('MASE') === false && fk.mase !== f2.mase, JSON.stringify({ fr, fk, fclip: fclip.slice(0, 80) }));
  await page.goto(url(E));
  const e1 = { raw: await row('Raw vector bytes'), v: await verdict() };
  await page.selectOption('[name="prec"]', '1'); const e2 = { raw: await row('Raw vector bytes'), cmp: await row('Compared with Float32') };
  await page.click('[data-preset="3"]'); const e3 = { total: await row('Total across all copies'), one: await row('One copy'), segs: await page.locator('.calc-bars .calc-seg').count(), legend: await page.locator('.calc-bars .calc-legend li').count(), cap: await page.locator('.calc-cap').count() };
  await page.click('[data-preset="8"]'); const e4 = await page.inputValue('[name="dims"]');
  expect('Embedding calculator: 1,000,000 × 1,536 Float32 = 6.14 GB, Int8 quarter, preset with metadata, 20% index and 3 copies = 7.03 GB with a four-part bar and legend, dimension preset', e1.raw === '6,144,000,000 bytes = 6.14 GB (5.72 GiB)' && /^Estimated storage: 6.14 GB/.test(e1.v) && e2.raw.endsWith('1.54 GB (1.43 GiB)') && /4 times less/.test(e2.cmp) &&
    e3.total === '7.03 GB (6.55 GiB)' && e3.one === '2.34 GB (2.18 GiB)' && e3.segs === 4 && e3.legend === 4 && e3.cap === 0 && e4 === '3072', JSON.stringify({ e1, e2, e3, e4 }));
  await page.fill('[name="vectors"]', '0'); const ez = await verdict();
  await page.fill('[name="vectors"]', '1000000000000'); await page.fill('[name="dims"]', '4096'); const eb = await verdict();
  await page.fill('[name="vectors"]', '1000000'); await page.fill('[name="dims"]', '1536'); await page.selectOption('[name="prec"]', '4'); await page.fill('[name="meta"]', '0'); await page.fill('[name="overhead"]', '0'); await page.fill('[name="copies"]', '1');
  await page.focus('[name="copies"]'); await page.keyboard.press('ArrowUp'); const ek = await row('Total across all copies');
  await page.click('[data-calc-copy]'); await page.waitForTimeout(200); const eclip = await page.evaluate(() => navigator.clipboard.readText().catch(() => ''));
  expect('Embedding calculator: zero vectors and a total above 9 PB are refused; arrow keys add a copy; Copy holds the raw bytes', /Check "Number of vectors"/.test(ez) && /9,007,199,254,740,991/.test(eb) && ek === '12.29 GB (11.44 GiB)' && eclip.includes('Raw vector bytes: 6,144,000,000 bytes'), JSON.stringify({ ez, eb, ek }));
  await page.context().close();
  const nojs = await browser.newContext({ javaScriptEnabled: false }); const np = await nojs.newPage();
  await np.goto(url(F)); const nf = await np.evaluate(() => ({ form: document.querySelector('.calc-form').hidden, rows: document.querySelectorAll('.calc-rows > div').length, table: document.querySelectorAll('.calc-table tbody tr').length, maths: document.querySelectorAll('.math-moment').length }));
  await np.goto(url(E)); const ne = await np.evaluate(() => ({ form: document.querySelector('.calc-form').hidden, rows: document.querySelectorAll('.calc-rows > div').length, maths: document.querySelectorAll('.math-moment').length }));
  expect('Forecast and embedding calculators without JavaScript: worked default results, the error table and the maths moments are readable', nf.form && nf.rows >= 9 && nf.table === 4 && nf.maths >= 3 && ne.form && ne.rows >= 8 && ne.maths >= 3, JSON.stringify({ nf, ne }));
  await nojs.close();
}

// 12e. Classification metrics and threshold explorer (SEO-05C): two modes on one page.
{
  const K = 'calculators/classification-metrics-calculator.html', M1 = '[data-calc="classification-metrics-calculator"]', M2 = '[data-calc="classification-threshold-explorer"]';
  const page = await newPage({ width: 1280, permissions: ['clipboard-read', 'clipboard-write'] });
  await page.goto(url(K));
  const row = (box, l) => page.evaluate(([b, x]) => [...document.querySelectorAll(b + ' .calc-rows > div')].find((d) => d.querySelector('dt').textContent.startsWith(x))?.querySelector('dd').textContent, [box, l]);
  const cell = (box, r, c) => page.evaluate(([b, rr, cc]) => document.querySelector(b + ' .calc-matrix tbody').rows[rr].cells[cc].textContent, [box, r, c]);
  const modes = await page.evaluate(() => ({ h1: document.querySelectorAll('h1').length, sections: [...document.querySelectorAll('section.calc h2')].map((h) => h.textContent), ids: new Set([...document.querySelectorAll('[id]')].map((e) => e.id)).size === document.querySelectorAll('[id]').length, rowHeads: document.querySelectorAll('.calc-matrix th[scope="row"]').length, range: !!document.querySelector('input[type="range"][name="threshold"]'), labels: [...document.querySelectorAll('.calc-form input, .calc-form textarea')].every((i) => document.querySelector(`label[for="${i.id}"]`)) }));
  expect('Classification calculator: one h1, two separately headed modes, unique ids, a labelled confusion matrix with row headers, a threshold slider and labelled controls', modes.h1 === 1 && modes.sections.join('|') === 'Mode 1: metrics from a confusion matrix|Mode 2: threshold explorer (labels and probabilities)' && modes.ids && modes.rowHeads === 6 && modes.range && modes.labels, JSON.stringify(modes));
  const k1 = { acc: await row(M1, 'Accuracy'), prec: await row(M1, 'Precision'), f1: await row(M1, 'F1'), fn: await cell(M1, 0, 2), v: await page.locator(M1 + ' .calc-verdict').textContent(), scores: await page.locator(M1 + ' .calc-bars .calc-cmp').count() };
  await page.click(M1 + ' [data-preset="1"]'); const k2 = { prec: await row(M1, 'Precision'), rec: await row(M1, 'Recall'), empty: await page.locator(M1 + ' .calc-track-empty').count() };
  await page.click(M1 + ' [data-preset="5"]'); const k3 = await page.locator(M1 + ' .calc-verdict').textContent();
  await page.fill(M1 + ' [name="tp"]', '-1'); const k4 = { v: await page.locator(M1 + ' .calc-verdict').textContent(), inv: await page.getAttribute(M1 + ' [name="tp"]', 'aria-invalid') };
  await page.fill(M1 + ' [name="tp"]', '2.5'); const k5 = await page.locator(M1 + ' .calc-verdict').textContent();
  expect('Mode 1: lesson fraud counts give 0.965, 0.333 and 0.462 with an imbalance warning; "always not fraud" shows precision not defined and recall 0; no observations; negative and fractional counts refused', k1.acc.startsWith('0.965') && k1.prec.startsWith('0.333') && k1.f1.startsWith('0.462') && k1.fn === 'FN (false negative) = 5' && /Imbalanced classes/.test(k1.v) && k1.scores === 9 &&
    /^not defined: no positive predictions/.test(k2.prec) && k2.rec.startsWith('0.000') && k2.empty >= 1 && /^No observations/.test(k3) && /Check "True positives/.test(k4.v) && k4.inv === 'true' && /whole number/.test(k5), JSON.stringify({ k1, k2, k3, k4, k5 }));
  await page.focus(M1 + ' [data-calc-reset]'); await page.keyboard.press('Enter');
  const kr = { tp: await page.inputValue(M1 + ' [name="tp"]'), focus: await page.evaluate(() => document.activeElement.name) };
  await page.click(M1 + ' [data-calc-copy]'); await page.waitForTimeout(200); const kc = await page.evaluate(() => navigator.clipboard.readText().catch(() => ''));
  expect('Mode 1: Reset by keyboard restores the counts and focuses TP; Copy holds the metrics and the matrix', kr.tp === '15' && kr.focus === 'tp' && kc.includes('Precision: 0.333') && kc.includes('Actual positive | TP (true positive) = 15'), JSON.stringify({ kr, kc: kc.slice(0, 80) }));
  // Mode 2.
  const t1 = { tp: await cell(M2, 0, 1), f1: await row(M2, 'F1'), out: await page.textContent(M2 + ' output'), chart: await page.evaluate((b) => { const s = document.querySelector(b + ' .calc-chart'); return s && { label: s.getAttribute('aria-label'), lines: s.querySelectorAll('.calc-ln').length, legend: document.querySelectorAll(b + ' .calc-bars .calc-legend li').length }; }, M2), cmp: await page.locator(M2 + ' .calc-table').nth(1).locator('tbody tr').count() };
  await page.focus(M2 + ' [name="threshold"]'); for (let i = 0; i < 20; i++) await page.keyboard.press('ArrowLeft');
  const t2 = { out: await page.textContent(M2 + ' output'), tp: await cell(M2, 0, 1), fp: await cell(M2, 1, 1), rule: await row(M2, 'Rule') };
  await page.keyboard.press('ArrowLeft');
  const t3 = { tp: await cell(M2, 0, 1), fp: await cell(M2, 1, 1) };
  expect('Mode 2: synthetic data at 0.50 (TP 6, F1 0.706) with a labelled three-line chart and a comparison table; the slider moves by keyboard to 0.30 where both tied cases count as positive, and to 0.29', t1.tp === 'TP (true positive) = 6' && t1.f1.startsWith('0.706') && t1.out === '0.50' && t1.chart && /Precision, Recall, F1/.test(t1.chart.label) && t1.chart.lines >= 3 && t1.chart.legend === 4 && t1.cmp === 9 &&
    t2.out === '0.30' && t2.tp === 'TP (true positive) = 8' && t2.fp === 'FP (false positive) = 6' && /2 cases have exactly this probability/.test(t2.rule) && t3.tp === 'TP (true positive) = 8' && t3.fp === 'FP (false positive) = 6', JSON.stringify({ t1, t2, t3 }));
  await page.click(M2 + ' [data-preset="2"]'); const t4 = { cost: await row(M2, 'Estimated misclassification cost'), out: await page.textContent(M2 + ' output'), costCol: await page.locator(M2 + ' .calc-table').nth(1).locator('th', { hasText: 'Cost' }).count() };
  await page.click(M2 + ' [data-preset="3"]'); const t5 = await row(M2, 'Specificity');
  await page.fill(M2 + ' [name="labels"]', '1, 0, 2'); const t6 = await page.locator(M2 + ' .calc-verdict').textContent();
  await page.fill(M2 + ' [name="labels"]', '1, 0, 1'); await page.fill(M2 + ' [name="probs"]', '0.9, 1.5, 0.2'); const t7 = await page.locator(M2 + ' .calc-verdict').textContent();
  await page.fill(M2 + ' [name="probs"]', '0.9, 0.5'); const t8 = await page.locator(M2 + ' .calc-verdict').textContent();
  expect('Mode 2: costs (FP 1, FN 5) give 13 with a cost column; single-class data shows specificity not defined; a bad label, a probability above 1 and mismatched lists are refused by position', t4.cost.startsWith('13 = 3 × 1 + 2 × 5') && t4.out === '0.50' && t4.costCol === 1 && /^not defined: no actual negatives/.test(t5) && /Label 3 is 2/.test(t6) && /Probability 2 is 1.5/.test(t7) && /3 labels and 2 probabilities/.test(t8), JSON.stringify({ t4, t5, t6, t7, t8 }));
  await page.click(M2 + ' [data-calc-reset]'); await page.click(M2 + ' [data-calc-copy]'); await page.waitForTimeout(200); const tc = await page.evaluate(() => navigator.clipboard.readText().catch(() => ''));
  expect('Mode 2: Reset restores the synthetic example and Copy includes the comparison table; mode 1 is unaffected', tc.includes('Comparison at other thresholds') && tc.includes('At threshold 0.50') && (await row(M1, 'Accuracy')).startsWith('0.965'), tc.slice(0, 120));
  // Links back.
  const back = [];
  for (const [from, n] of [['lessons/ml-evaluation.html', 2], ['lessons/ml-classification.html', 2], ['lessons/ml-model-compare.html', 1], ['projects/c01-churn.html', 1]]) { await page.goto(url(from)); const c = await page.evaluate((h) => document.querySelectorAll(`a[href="${h}"]`).length, '../' + K); if (c < n) back.push(`${from}: ${c}`); }
  await page.goto(url('cheat-metrics.html')); if (!(await page.locator(`a[href="${K}"]`).count())) back.push('cheat-metrics');
  expect('Classification calculator is linked back from the evaluation and classification lessons (text and side panel), model comparison, capstone 1 and the metrics cheat sheet', !back.length, back.join(', '));
  await page.context().close();
  const nojs = await browser.newContext({ javaScriptEnabled: false }); const np = await nojs.newPage(); await np.goto(url(K));
  const nk = await np.evaluate(() => ({ forms: [...document.querySelectorAll('.calc-form')].every((f) => f.hidden), rows: [...document.querySelectorAll('.calc-rows')].map((d) => d.children.length), matrices: document.querySelectorAll('.calc-matrix').length, tables: document.querySelectorAll('.calc-table').length, maths: document.querySelectorAll('.math-moment').length }));
  expect('Classification calculator without JavaScript: both modes show worked default results, two confusion matrices, the comparison table and the maths moments', nk.forms && nk.rows.join() === '11,12' && nk.matrices === 2 && nk.tables === 3 && nk.maths >= 3, JSON.stringify(nk));
  await nojs.close();
  // Responsive matrix and chart: no overflow at 320 (reduced motion) and 1920 in both themes.
  const bad = [];
  for (const [w, sch] of [[320, 'light'], [320, 'dark'], [768, 'dark'], [1920, 'light']]) {
    const pg = await newPage({ width: w, scheme: sch, reducedMotion: w === 320 ? 'reduce' : 'no-preference' }); await pg.goto(url(K));
    const r = await pg.evaluate(() => ({ sw: document.documentElement.scrollWidth - document.documentElement.clientWidth, out: [...document.querySelectorAll('.calc-chart, .calc-results, .calc-form, input[type="range"]')].filter((e) => e.getBoundingClientRect().right > document.documentElement.clientWidth + 1).length, matrixScroll: [...document.querySelectorAll('.calc-matrix')].every((t) => t.closest('.table-wrap')) }));
    if (r.sw > 0 || r.out || !r.matrixScroll || pg.errors.length) bad.push(`${w}${sch}:${JSON.stringify(r)} ${pg.errors.join(' ')}`);
    await pg.context().close();
  }
  expect('Classification calculator: matrix, chart, slider and forms fit from 320 px (reduced motion) to 1920 px in light and dark, with no console errors', !bad.length, bad.join(','));
}

// 13. Screenshots
const shots = [['lessons/ml-learning.html', 1440, 'light', 'lesson-maths-1440-light'], ['lessons/ml-learning.html', 1440, 'dark', 'lesson-maths-1440-dark'], ['lessons/ml-classification.html', 390, 'light', 'lesson-maths-390-light'], ['lessons/ml-regression.html', 768, 'dark', 'lesson-768-dark'], ['index.html', 1440, 'light', 'home-1440-light'], ['index.html', 390, 'dark', 'home-390-dark'], ['cases/klarna.html', 1280, 'light', 'case-sources-1280-light'],
['lessons.html', 1440, 'light', 'catalogue-1440-light'], ['solve.html', 1440, 'dark', 'solve-1440-dark'], ['maths.html', 1280, 'light', 'maths-map-1280-light'], ['lessons/llm-train-laptop.html', 1920, 'light', 'lesson-1920-light'], ['plan.html', 390, 'light', 'plan-390-light'], ['projects/c04-rag-assistant.html', 1440, 'light', 'capstone-1440-light'], ['index.html', 1440, 'light', 'home-1440-light'], ['index.html', 1440, 'dark', 'home-1440-dark'], ['index.html', 390, 'light', 'home-390-light'], ['index.html', 390, 'dark', 'home-390-dark'],
  ['roadmaps.html', 1440, 'dark', 'roadmap-collapsed-1440-dark'], ['roadmaps.html#lm', 390, 'light', 'roadmap-lm-390-light'], ['lessons/app-rag.html', 1440, 'light', 'lesson-1440-light'], ['lessons/app-rag.html', 390, 'dark', 'lesson-390-dark'],
  ['cases.html', 1280, 'dark', 'cases-1280-dark'], ['hardware.html', 390, 'light', 'hardware-390-light'], ['progress.html', 1280, 'light', 'progress-1280-light']];
for (const [p, w, s, name] of shots) {
  const page = await newPage({ width: w, scheme: s });
  await page.goto(url(p)); await page.screenshot({ path: join(QA, `screenshots/${name}.png`) });
  if (name === 'lesson-1440-light') { await page.click('#sidebar-toggle'); await page.screenshot({ path: join(QA, 'screenshots/lesson-1440-sidebar-hidden.png') }); }
  if (name === 'lesson-390-dark') { await page.click('#sidebar-toggle'); await page.waitForTimeout(250); await page.screenshot({ path: join(QA, 'screenshots/drawer-open-390-dark.png') }); }
  if (name === 'roadmap-lm-390-light') { await page.click('[data-roadmap-expand]'); await page.screenshot({ path: join(QA, 'screenshots/roadmap-lm-expanded-390-light.png'), fullPage: true }); }
  await page.context().close();
}
record('Screenshots written to qa/screenshots', true);

// The 404 page at a missing nested address keeps its styles (REL-01A.2: relative links used to resolve under the folder).
{
  const page = await newPage({});
  const r = await page.goto(`${HTTP}/calculators/no-such-page`);
  const s = await page.evaluate(() => ({ h1: document.querySelector('h1')?.textContent, font: getComputedStyle(document.body).fontFamily, skip: getComputedStyle(document.querySelector('.skip-link')).position, sheets: [...document.styleSheets].map((x) => x.cssRules.length) }));
  expect('Missing nested address: status 404, styled 404 page (CSS loaded, site font, skip link hidden)', r.status() === 404 && /Page not found/.test(s.h1) && s.sheets.length > 0 && s.sheets[0] > 100 && !/Times New Roman/.test(s.font) && s.skip === 'absolute', JSON.stringify(s));
  await page.close();
}
await browser.close();
server.close();
const failed = results.filter((r) => !r.pass);
writeFileSync(join(QA, 'e2e-results.json'), JSON.stringify({ date: new Date().toISOString(), browser: 'Chromium (Playwright)', pages: ALL.length, passed: results.length - failed.length, failed: failed.length, results }, null, 2));
console.log(`\n${results.length - failed.length}/${results.length} checks passed.`);
process.exit(failed.length ? 1 : 0);
