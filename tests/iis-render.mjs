// Rendering check of a running deployment (REL-01A.2): node tests/iis-render.mjs [base] (default http://localhost:8091).
// A 200 status is not enough: for each address it checks the final status, that every stylesheet and script loaded with
// the right Content-Type, and the computed styles (site font, sidebar layout, calculator form) in Edge. It opens clean
// addresses (/lessons/x), .html addresses and a missing nested address, whose 404 page must be styled too.
import { chromium } from 'playwright';

const BASE = (process.argv[2] || 'http://localhost:8091').replace(/\/$/, '');
const PAGES = ['', 'lessons/dl-transformers', 'lessons/ml-evaluation.html', 'cases/klarna', 'projects/c04-rag-assistant', 'tutorials', 'tutorials.html', 'calculators', 'calculators/',
  ...['mlnet-time-series-forecasting', 'local-llm-vs-cloud-api-cost', 'generative-ai-project-lifecycle', 'model-versioning-and-registry', 'causal-inference-ab-testing'].map((t) => `tutorials/${t}`),
  ...['llm-vram-calculator', 'lora-parameter-calculator', 'forecast-error-calculator', 'embedding-storage-calculator', 'classification-metrics-calculator'].map((c) => `calculators/${c}`),
  'calculators/llm-vram-calculator.html', 'simulations', ...['k-means-dbscan', 'q-learning-grid-world', 'rag-chunking', 'attention', 'temperature-top-p'].map((s) => `simulations/${s}`)];
const problems = []; let checks = 0;
const ok = (name, cond, detail = '') => { checks++; if (!cond) problems.push(`${name}${detail ? ': ' + detail : ''}`); };

const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'msedge' });
async function visit(path, expectStatus, viewport = { width: 1280, height: 800 }) {
  const page = await browser.newPage({ viewport });
  const assets = [];
  page.on('response', (r) => { const t = r.request().resourceType(); if (t === 'stylesheet' || t === 'script') assets.push([r.url(), r.status(), r.headers()['content-type'] || '']); });
  const resp = await page.goto(`${BASE}/${path}`, { waitUntil: 'load' });
  const info = await page.evaluate(() => {
    const cs = (sel, prop) => { const e = document.querySelector(sel); return e ? getComputedStyle(e)[prop] : null; };
    return { h1: document.querySelector('h1')?.textContent || '', font: getComputedStyle(document.body).fontFamily, sheets: [...document.styleSheets].map((s) => { try { return s.cssRules.length; } catch { return -1; } }),
      skipPos: cs('.skip-link', 'position'), sidebarPos: cs('#sidebar', 'position'), sidebarW: document.querySelector('#sidebar')?.getBoundingClientRect().width || 0,
      calcDisplay: cs('form.calc-form, .calc form, .calc', 'display'), calcResult: document.querySelector('[id^="calc-res-h-"]') ? 1 : 0, overflow: document.documentElement.scrollWidth > innerWidth };
  });
  const label = `${path || '/'} @${viewport.width}`;
  ok(`${label} status`, resp.status() === expectStatus, `got ${resp.status()}, expected ${expectStatus}`);
  ok(`${label} stylesheet loaded`, assets.some(([u, s, t]) => /app\.css/.test(u) && s === 200 && /^text\/css/.test(t)) && info.sheets.length > 0 && info.sheets.every((n) => n > 100), JSON.stringify(info.sheets));
  for (const [u, s, t] of assets) ok(`${label} asset ${u.replace(BASE, '')}`, s === 200 && (/\.css/.test(u) ? /^text\/css/.test(t) : /javascript/.test(t)), `${s} ${t}`);
  ok(`${label} site font, not the browser default`, !/Times New Roman/.test(info.font) && !/^serif$/.test(info.font), info.font);
  ok(`${label} skip link hidden off-screen`, info.skipPos === 'absolute' || info.skipPos === 'fixed', info.skipPos);
  ok(`${label} no sideways scroll`, !info.overflow);
  await page.close();
  return info;
}
for (const p of PAGES) {
  const i = await visit(p, 200);
  if (p && p !== 'tutorials' && p !== 'calculators' && p !== 'calculators/' && p !== 'tutorials.html') ok(`${p} sidebar laid out as a column`, i.sidebarPos === 'sticky' || i.sidebarPos === 'fixed' || (i.sidebarW > 150 && i.sidebarW < 500), `${i.sidebarPos} ${i.sidebarW}`);
  if (/^calculators\/./.test(p)) ok(`${p} calculator rendered`, i.calcResult === 1 && /calculator/i.test(i.h1), i.h1);
}
await visit('calculators/lora-parameter-calculator', 200, { width: 390, height: 844 });
const nf = await visit('lessons/no-such-page-rel01a2', 404);
ok('missing nested address shows the styled 404 page', /Page not found/.test(nf.h1), nf.h1);
await browser.close();
if (problems.length) { console.error(`Rendering check failed (${problems.length} of ${checks}) on ${BASE}:\n- ` + problems.join('\n- ')); process.exit(1); }
console.log(`Rendering check passed on ${BASE}: ${checks} checks on ${PAGES.length + 2} addresses (clean, .html and a missing nested address).`);
