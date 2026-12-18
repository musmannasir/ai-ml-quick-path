// Layout audit of every built page (UI-FIX 2026-12-17): npm run test:layout
// Opens every page in dist/ at each width and fails on:
//   - page-level horizontal scrolling (the document is wider than the window);
//   - a side panel or course sidebar that scrolls sideways;
//   - metadata, dates, badges and status pills that are narrower than their longest word (words broken inside);
//   - a lesson facts list whose value column is too narrow to read (under 120px);
//   - the old "Created and maintained by" row inside a side panel.
// Code blocks, tables in .table-wrap and other elements that scroll on purpose are not counted.
// Browser zoom: 125%, 150% and 200% of a 1440px window give the same CSS layout width as 1152, 960 and 720px windows,
// so ZOOM_WIDTHS covers zoom on representative pages.
// Representative pages are also checked in dark theme, focus mode and with the course sidebar hidden.
// Usage: node tests/layout-audit.mjs [--widths=1920,390] [--pages=lessons/app-mcp.html,...]  (PW_CHANNEL=msedge for Edge)
import { createRequire } from 'node:module';
import { readdirSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = process.env.AUDIT_DIST || join(ROOT, 'dist');
const arg = (k) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=')[1];
const WIDTHS = (arg('widths') || '1920,1440,1366,1024,768,390,360').split(',').map(Number);
const ZOOM_WIDTHS = [1152, 960, 720];
const ZOOM_PAGES = ['index.html', 'lessons/app-mcp.html', 'lessons/app-rag.html', 'tutorials/causal-inference-ab-testing.html', 'calculators/llm-vram-calculator.html', 'simulations/attention.html', 'cases/klarna.html', 'glossary.html', 'tutorials/mcp-server-python.html'];
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? (f === 'assets' ? [] : walk(p)) : f.endsWith('.html') ? [p] : []; });
const pages = arg('pages') ? arg('pages').split(',') : walk(DIST).map((f) => f.slice(DIST.length + 1).replace(/\\/g, '/')).filter((p) => p !== 'visuals-sheet.html').sort();

const browser = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {});
const problems = [];
let loads = 0;
// state: '' (default), or 'dark', 'focus', 'sidebar-hidden' (set on <html> the way app.js does).
async function audit(width, list, state = '') {
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: state === 'dark' ? 'dark' : 'light' });
  const page = await ctx.newPage();
  for (const rel of list) {
    await page.goto(pathToFileURL(join(DIST, rel)).href);
    if (state) await page.evaluate((s) => { const h = document.documentElement; if (s === 'dark') h.setAttribute('data-theme', 'dark'); if (s === 'focus') h.setAttribute('data-focus', 'on'); if (s === 'sidebar-hidden') h.setAttribute('data-sidebar', 'hidden'); }, state);
    loads++;
    const found = await page.evaluate(() => {
      const out = [];
      const de = document.documentElement;
      if (de.scrollWidth > de.clientWidth + 1) {
        const wide = [...document.querySelectorAll('body *')].filter((e) => { const r = e.getBoundingClientRect(); return r.right > de.clientWidth + 1 && r.width > 0 && getComputedStyle(e).position !== 'fixed'; })
          .filter((e) => !e.closest('.table-wrap, pre, .sim-svg, svg')).slice(0, 3).map((e) => e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : ''));
        out.push(`page scrolls sideways (${de.scrollWidth} > ${de.clientWidth}) ${wide.join(', ')}`);
      }
      for (const sel of ['.lesson-rail', '.sidebar']) {
        const el = document.querySelector(sel);
        if (el && el.offsetParent !== null && el.scrollWidth > el.clientWidth + 1) out.push(`${sel} scrolls sideways (${el.scrollWidth} > ${el.clientWidth})`);
      }
      // Narrower than the longest word: measure a hidden clone at min-content width.
      const probe = document.createElement('div'); probe.setAttribute('aria-hidden', 'true');
      probe.style.position = 'absolute'; probe.style.visibility = 'hidden'; probe.style.left = '-9999px'; document.body.appendChild(probe);
      for (const el of document.querySelectorAll('.facts dt, .facts dd, .pill, .badge, .meta-row .meta, time, .page-dates')) {
        if (el.offsetParent === null || el.closest('details:not([open])')) continue;
        const c = el.cloneNode(true); c.style.width = 'min-content'; c.style.display = 'inline-block'; c.style.whiteSpace = getComputedStyle(el).whiteSpace;
        c.style.overflowWrap = 'normal'; c.style.wordBreak = 'normal'; c.style.font = getComputedStyle(el).font; c.style.padding = getComputedStyle(el).padding;
        probe.appendChild(c);
        const need = c.getBoundingClientRect().width, have = el.getBoundingClientRect().width;
        if (have + 1 < need && have > 0) out.push(`words broken in ${el.tagName.toLowerCase()}.${(el.className || '').toString().split(' ')[0]} "${el.textContent.trim().slice(0, 40)}" (${Math.round(have)}px < ${Math.round(need)}px)`);
        probe.removeChild(c);
      }
      probe.remove();
      const facts = document.querySelector('.lesson-rail .facts');
      if (facts && facts.offsetParent !== null) {
        const dd = facts.querySelector('dd');
        if (dd && dd.getBoundingClientRect().width < 120) out.push(`lesson facts value column only ${Math.round(dd.getBoundingClientRect().width)}px wide`);
      }
      for (const box of document.querySelectorAll('.lesson-rail, aside')) if (/Created and maintained by/.test(box.textContent)) out.push('"Created and maintained by" appears in a side panel');
      return out;
    });
    for (const f of found) problems.push(`${width}px${state ? ' ' + state : ''} ${rel}: ${f}`);
  }
  await ctx.close();
}
for (const w of WIDTHS) await audit(w, pages);
const STATES = ['dark', 'focus', 'sidebar-hidden'];
if (!arg('pages') && !arg('widths')) {
  for (const w of ZOOM_WIDTHS) await audit(w, ZOOM_PAGES);
  for (const s of STATES) for (const w of [1440, 390]) await audit(w, ZOOM_PAGES, s);
}
await browser.close();
const report = { states: arg('pages') || arg('widths') ? [] : STATES, date: new Date().toISOString().slice(0, 10), widths: WIDTHS, zoomWidths: arg('pages') || arg('widths') ? [] : ZOOM_WIDTHS, pages: pages.length, loads, problems };
mkdirSync(join(ROOT, 'qa'), { recursive: true });
writeFileSync(join(ROOT, 'qa', 'layout-audit.json'), JSON.stringify(report, null, 1));
for (const p of problems.slice(0, 60)) console.log('FAIL ', p);
if (problems.length > 60) console.log(`... and ${problems.length - 60} more (qa/layout-audit.json)`);
console.log(`Layout audit: ${pages.length} pages at ${WIDTHS.join(', ')}px${report.zoomWidths.length ? ` plus ${ZOOM_PAGES.length} pages at zoom widths ${ZOOM_WIDTHS.join(', ')}px and in ${STATES.join(', ')} at 1440 and 390px` : ''}; ${loads} page loads; ${problems.length} problems.`);
if (problems.length) process.exitCode = 1;
