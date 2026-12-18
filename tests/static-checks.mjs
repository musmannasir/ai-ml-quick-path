// Static checks on dist/: internal links and anchors resolve, one h1 per page, no heading
// level skips, lang attribute, unique ids, no placeholder text, images/scripts exist, and the outside-link policy
// (owner decision 2026-11-13, replaces "zero external links"):
//   - NOTHING is loaded from another site: no outside script, image, font, frame, stylesheet or data (src/link/iframe).
//   - An outside address may appear only as an ordinary <a href> to a source registered in src/data/sources.mjs,
//     with https, class="ext" and rel="noopener noreferrer external", and with descriptive link text.
//   - No web address is printed as visible text. Local addresses such as http://localhost:11434 inside code
//     samples are allowed because they point at the learner's own machine.
// Run: node tests/static-checks.mjs   (after npm run build)
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SOURCES } from '../src/data/sources.mjs';

const ADSENSE = !!(process.env.ADSENSE_CLIENT || '').trim();
const SITE_URL = (process.env.SITE_URL || '').replace(/\/$/, '');
const CLEAN_URLS = process.env.CLEAN_URLS === 'on' || !!process.env.WORKERS_CI || !!process.env.CF_PAGES;
const DIST = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const files = (function walk(d) { return readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : p.endsWith('.html') ? [p] : []; }); })(DIST);
const ids = new Map();
for (const f of files) ids.set(f, new Set([...readFileSync(f, 'utf8').matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])));

const problems = [];
if (!files.length) { console.error('No HTML files found in dist/ - run npm run build first.'); process.exit(1); }
let links = 0, outside = 0; const external = new Set(), usedSources = new Set();
const REGISTERED = new Map(Object.entries(SOURCES).map(([id, s]) => [s.url, id]));
for (const [id, s] of Object.entries(SOURCES)) { if (!/^https:\/\//.test(s.url)) problems.push(`sources.mjs: ${id} must use https`); if (!s.title || !s.publisher) problems.push(`sources.mjs: ${id} needs a title and a publisher`); }
for (const f of files) {
  const html = readFileSync(f, 'utf8');
  const rel = f.slice(DIST.length + 1);
  if (!/<html lang="en"/.test(html)) problems.push(`${rel}: missing lang`);
  if (SITE_URL) {   // the canonical tag must name the address the host really serves (no .html where the host uses clean addresses)
    const relUrl = rel.split('\\').join('/'), want = `${SITE_URL}/${relUrl === 'index.html' ? '' : CLEAN_URLS ? relUrl.replace(/\.html$/, '') : relUrl}`;
    const got = (html.match(/<link rel="canonical" href="([^"]+)"/) || [])[1];
    // The 404 page has no canonical and must say noindex (REL-01A); every other page names its own address.
    if (rel === '404.html') { if (got || !/<meta name="robots" content="noindex">/.test(html)) problems.push(`${rel}: must have noindex and no canonical`); }
    else if (got !== want) problems.push(`${rel}: canonical is ${got || 'missing'}, expected ${want}`);
    if (rel !== '404.html' && /<meta name="robots"[^>]*noindex/.test(html)) problems.push(`${rel}: noindex on an indexable page`);
  }
  if ((html.match(/<h1[\s>]/g) || []).length !== 1) problems.push(`${rel}: expected exactly one h1`);
  if (/<figure class="sim"/.test(html)) {
    // Simulations (src/lib/sim.mjs): static markup must be complete, with no inline style, and the engine and module files must exist.
    for (const s of html.match(/<figure class="sim"[\s\S]*?<\/figure>/g) || []) {
      if (/\sstyle=/.test(s)) problems.push(rel + ': a simulation has an inline style attribute');
      if (!/class="sim-leaves"/.test(s)) problems.push(rel + ': a simulation has no "What this leaves out" note');
      if (!/class="sim-watch"/.test(s)) problems.push(rel + ': a simulation has no "What to watch" list');
    }
    if (!/<script src="[^"]*assets\/sim\.js(\?v=[0-9a-f]+)?" defer>/.test(html)) problems.push(rel + ': has a simulation but does not load assets/sim.js');
    for (const m of html.matchAll(/<script src="([^"]*assets\/sims\/[^"?]+)(?:\?v=[0-9a-f]+)?" defer>/g)) if (!existsSync(normalize(join(dirname(f), m[1])))) problems.push(rel + ': missing simulation file ' + m[1]);
  }
  if (/^lessons[\\/]/.test(rel)) { const nd = (html.match(/<figure class="diagram /g) || []).length; if (nd < 3) problems.push(`${rel}: needs at least 3 diagrams, has ${nd}`); }
  // Maths at the point of need: every lesson that asks for any maths has at least one worked maths moment,
  // each with hand steps and a tie-back to AI; a lesson marked "No maths" must not carry one.
  if (/^lessons[\\/]/.test(rel)) {
    const mm = (html.match(/<aside class="math-moment"/g) || []).length;
    const none = /<span class="meta-k">Maths<\/span> No maths/.test(html);
    if (!none && mm < 1) problems.push(`${rel}: needs at least one maths moment (or front matter "maths: none")`);
    if (none && mm > 0) problems.push(`${rel}: is marked "maths: none" but contains a maths moment`);
    if (mm !== (html.match(/<ol class="mm-steps">/g) || []).length || mm !== (html.match(/<p class="mm-why">/g) || []).length) problems.push(`${rel}: every maths moment needs steps and a "why"`);
  }
  // Company cases: a dated source check and linked sources. Capstones: a starter that was really run, with its limits stated.
  if (/^cases[\\/]/.test(rel)) {
    if (!/<h2 id="checked">Source check/.test(html)) problems.push(`${rel}: needs a "Source check" section`);
    if ((html.match(/<a class="ext"/g) || []).length < 2) problems.push(`${rel}: needs at least two linked sources`);
  }
  if (/^projects[\\/]/.test(rel) && (!/Starter code you can run today/.test(html) || !/What the starter does not give you/.test(html))) problems.push(`${rel}: needs a starter section with its limits`);
  if ((html.match(/<figure class="diagram /g) || []).length !== (html.match(/<figure class="diagram [^>]*aria-labelledby="dg-[0-9]+"><figcaption id="dg-[0-9]+"/g) || []).length) problems.push(`${rel}: every diagram needs a caption`);
  let last = 0;
  for (const m of html.replace(/<nav id="sidebar"[\s\S]*?<\/nav>/, '').matchAll(/<h([1-6])[\s>]/g)) {
    const lvl = Number(m[1]);
    if (last && lvl > last + 1) { problems.push(`${rel}: heading jumps h${last} -> h${lvl}`); break; }
    last = lvl;
  }
  const all = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  const dup = all.filter((x, i) => all.indexOf(x) !== i);
  if (dup.length) problems.push(`${rel}: duplicate ids ${[...new Set(dup)].join(', ')}`);
  // The 404 page is served at any depth (/lessons/typo): every asset and link must start at the site root (REL-01A.2).
  if (rel === '404.html') { const rel404 = [...html.matchAll(/\s(?:src|href)="([^"#]+)"/g)].map((m) => m[1]).filter((u) => !/^(\/|https?:|mailto:|data:)/.test(u)); if (rel404.length) problems.push(`404.html: relative links break at nested addresses: ${rel404.slice(0, 5).join(', ')}`); }
  const srcs = [...html.matchAll(/<script\b[^>]*\ssrc="([^"?]+)/g)].map((m) => m[1]);
  const twice = srcs.filter((x, i) => srcs.indexOf(x) !== i);
  if (twice.length) problems.push(`${rel}: script loaded more than once ${[...new Set(twice)].join(', ')}`);
  // Structured-data dates must be visible on the page too (REL-01A).
  const times = new Set([...html.matchAll(/<time datetime="([^"]+)"/g)].map((m) => m[1].slice(0, 10)));
  for (const m of html.matchAll(/"date(Modified|Published)":"([^"]+)"/g)) if (!times.has(m[2].slice(0, 10))) problems.push(`${rel}: date${m[1]} ${m[2]} is not shown as a visible <time>`);
  const text = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ');
  if (/<p>#{1,6} /.test(html)) problems.push(`${rel}: a heading mark (#) is printed as text`);
  if (/\b(TODO|TBD|lorem ipsum|coming soon|placeholder lesson)\b/i.test(text)) problems.push(`${rel}: placeholder text`);
  if (/\{escape\(|\$\{/.test(text)) problems.push(`${rel}: unrendered template text`);
  for (const m of text.matchAll(/\bhttps?:\/\/[^\s"'<)]+/g)) {
    if (!/^https?:\/\/(localhost|127\.0\.0\.1)([:/]|$)/.test(m[0])) problems.push(`${rel}: external web address in text ${m[0]}`);
  }
  // Outside reference links: registered source, safe rel, descriptive text.
  for (const m of html.matchAll(/<a\s([^>]*?)href="(https?:[^"]+)"([^>]*)>([\s\S]*?)<\/a>/g)) {
    const attrs = m[1] + m[3], url = m[2].replace(/&amp;/g, '&'), text = m[4].replace(/<[^>]+>/g, '').trim();
    if (SITE_URL && (url === SITE_URL || url.startsWith(SITE_URL + '/'))) continue;
    const id = REGISTERED.get(url);
    if (!id) { external.add(url); continue; }
    outside++; usedSources.add(id);
    if (!/class="ext"/.test(attrs)) problems.push(`${rel}: outside link to ${id} needs class="ext"`);
    if (!/rel="noopener noreferrer external"/.test(attrs)) problems.push(`${rel}: outside link to ${id} needs rel="noopener noreferrer external"`);
    if (/target=/.test(attrs)) problems.push(`${rel}: outside link to ${id} must not force a new window`);
    if (text.length < 4 || /^https?:|^(here|link|click here|this)$/i.test(text)) problems.push(`${rel}: outside link to ${id} needs descriptive text, found "${text}"`);
  }
  if (/<iframe|<embed|<object/i.test(html)) problems.push(`${rel}: frames and embeds are not allowed`);
  for (const m of html.matchAll(/<(\w+)\s[^>]*?\s?(?:href|src)="([^"]+)"/g)) {
    const tag = m[1].toLowerCase(), url = m[2];
    if (/^https?:/.test(url)) {
      if (tag === 'a') continue; // checked above
      // Owner decision 2026-11-05: the AdSense build (ADSENSE_CLIENT set) may load exactly the Google ad loader.
      if (ADSENSE && /^https:\/\/pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js\?client=ca-pub-[0-9]+$/.test(url)) continue;
      // Canonical / og:url tags point at the site's own address when SITE_URL is set; that is not an outside link.
      if (SITE_URL && (url === SITE_URL || url.startsWith(SITE_URL + '/'))) continue;
      external.add(url); continue;
    }
    if (/^(mailto:|data:)/.test(url)) continue;
    links++;
    const [address, hash] = url.split('#'), path = address.split('?')[0];
    let target = path ? normalize(join(dirname(f), path)) : f;
    if (CLEAN_URLS && path) {   // clean addresses: no link goes through a redirect, and each one still names a real file
      if (path.endsWith('.html')) problems.push(`${rel}: link keeps .html in a clean-address build: ${url}`);
      else if (path.endsWith('/')) target = join(target, 'index.html');
      else if (existsSync(target + '.html')) target += '.html';
    }
    if (!existsSync(target) || statSync(target).isDirectory()) { problems.push(`${rel}: broken link ${url}`); continue; }
    if (hash && target.endsWith('.html') && !ids.get(target)?.has(decodeURIComponent(hash)) && !['applied', 'ml', 'lm'].includes(hash))
      problems.push(`${rel}: missing anchor ${url}`);
  }
}
// ---- SEO and AI-search files (only with SITE_URL, because they need full addresses) ----
if (SITE_URL) {
  for (const f of files) {
    const html = readFileSync(f, 'utf8'), rel = f.slice(DIST.length + 1).split('\\').join('/');
    for (const b of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
      let j; try { j = JSON.parse(b[1]); } catch { problems.push(`${rel}: JSON-LD does not parse`); continue; }
      if (j['@context'] !== 'https://schema.org' || !Array.isArray(j['@graph'])) problems.push(`${rel}: JSON-LD needs @context schema.org and an @graph`);
    }
    if (rel.startsWith('lessons/') && !html.includes('"@type":"LearningResource"')) problems.push(`${rel}: lesson has no LearningResource data`);
    if (!new RegExp('<meta property="og:image" content="' + SITE_URL.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '/assets/og-image\\.png">').test(html)) problems.push(`${rel}: missing og:image`);
    if (!html.includes('<meta name="twitter:card" content="summary_large_image">')) problems.push(`${rel}: missing twitter:card`);
    const t = (html.match(/<title>([^<]*)<\/title>/) || [])[1] || '';
    if (t.replace(/&amp;/g, '&').length > 70) problems.push(`${rel}: title is ${t.length} characters (search results cut it): ${t}`);
  }
  if (!existsSync(join(DIST, 'assets/og-image.png'))) problems.push('assets/og-image.png is missing');
  const sm = readFileSync(join(DIST, 'sitemap.xml'), 'utf8'), dates = [...sm.matchAll(/<lastmod>([^<]*)<\/lastmod>/g)].map((m) => m[1]);
  if (dates.some((d) => !/^\d{4}-\d{2}-\d{2}$/.test(d))) problems.push('sitemap.xml has a lastmod that is not a date');
  if (new Set(dates).size < 2) problems.push('sitemap.xml: every lastmod is the same date');
  const llms = existsSync(join(DIST, 'llms.txt')) ? readFileSync(join(DIST, 'llms.txt'), 'utf8') : '';
  if (!llms.startsWith('# ')) problems.push('llms.txt is missing or does not start with a title');
  const lessonLinks = (llms.match(/\(https:\/\/[^)]*\/lessons\/[^)]+\)/g) || []).length;
  if (lessonLinks < 70) problems.push(`llms.txt lists only ${lessonLinks} lessons`);
}
// ---- Diagram tabs (Boxes / Visual) ----
{
  const vz = [];
  for (const f of files) {
    const html = readFileSync(f, 'utf8'), rel = f.slice(DIST.length + 1).split(String.fromCharCode(92)).join('/');
    const boxes = html.split('<div class="vz" data-vz>').slice(1);
    for (const b of boxes) {
      vz.push(rel);
      const nt = (b.match(/role="tab"/g) || []).length, np = (b.match(/role="tabpanel"/g) || []).length;
      if (!/role="tablist"/.test(b) || nt < 2 || nt > 3 || np !== nt) problems.push(`${rel}: a diagram tab group needs a tab list and two or three tabs, each with its panel`);
      if (!/<figure class="diagram /.test(b)) problems.push(`${rel}: the Boxes tab has no diagram`);
      if (/data-vz-panel="visual"/.test(b) && !/<svg[^>]*role="img"[^>]*aria-labelledby="[^"]+"[^>]*>\s*<title id="[^"]+">[^<]{20,}<\/title>/.test(b)) problems.push(`${rel}: a visual needs an accessible title of at least 20 characters`);
      if (/data-vz-panel="anim"/.test(b)) {
        if (!/<div class="an" data-anim /.test(b)) problems.push(`${rel}: an Animated tab has no animation`);
        if (!/<ol class="an-steps"><li /.test(b)) problems.push(`${rel}: an animation has no numbered step list (its text alternative)`);
        if (!/<svg class="an-svg[^"]*"[^>]*role="img"[^>]*><title id="[^"]+">[^<]{20,}<\/title>/.test(b)) problems.push(`${rel}: an animated picture needs an accessible title of at least 20 characters`);
        if (!/<script src="[^"]*assets\/anim\.js(\?v=[0-9a-f]+)?" defer>/.test(html)) problems.push(`${rel}: has an animation but does not load assets/anim.js`);
      }
      if (/\sstyle=/.test(b)) problems.push(`${rel}: a diagram tab group has an inline style attribute`);
    }
  }
  if (!vz.length) problems.push('no diagram tab group found (the pilot visual in dl-transformers is missing)');
}
// ---- Cheat sheets ----
{
  const sheets = files.filter((f) => /cheat-[^/\\]+\.html$/.test(f));
  if (sheets.length < 12) problems.push('expected at least 12 cheat sheet pages, found ' + sheets.length);
  for (const f of sheets) {
    const html = readFileSync(f, 'utf8'), rel = f.slice(DIST.length + 1);
    const panels = (html.match(/class="cheat-panel/g) || []).length;
    if (panels < 5) problems.push(rel + ': a cheat sheet needs at least 5 panels, found ' + panels);
    if (!(CLEAN_URLS ? /<a href="lessons\/[^".#]+">/ : /<a href="lessons\/[^"]+\.html">/).test(html)) problems.push(rel + ': a cheat sheet panel must link to its lessons');
    for (const m of html.matchAll(/<svg[^>]*class="vz-svg"[^>]*>/g)) if (!/role="img"/.test(m[0]) || !/aria-labelledby=/.test(m[0])) problems.push(rel + ': a drawing in a cheat sheet has no text alternative');
  }
}
// ---- One title and one description per page (search results need them to differ) ----
{
  const seen = { title: new Map(), description: new Map() };
  for (const f of files) {
    const html = readFileSync(f, 'utf8'), rel = f.slice(DIST.length + 1).replace(/\\/g, '/');
    if (rel === '404.html' || rel === 'visuals-sheet.html') continue;
    const got = { title: (html.match(/<title>([^<]*)<\/title>/) || [])[1], description: (html.match(/<meta name="description" content="([^"]*)"/) || [])[1] };
    for (const k of ['title', 'description']) {
      if (!got[k]) { problems.push(`${rel}: no ${k}`); continue; }
      if (seen[k].has(got[k])) problems.push(`${rel}: same ${k} as ${seen[k].get(got[k])}`); else seen[k].set(got[k], rel);
    }
  }
}
// ---- Search results show about 60 characters of a title and 160 of a description (src/data/seo.mjs) ----
{
  const plain = (t) => t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
  for (const f of files) {
    const html = readFileSync(f, 'utf8'), rel = f.slice(DIST.length + 1).replace(/\\/g, '/');
    if (rel === 'visuals-sheet.html') continue;
    const t = plain((html.match(/<title>([^<]*)<\/title>/) || [])[1] || ''), d = plain((html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '');
    if (t.length > 60) problems.push(`${rel}: title has ${t.length} characters (at most 60): ${t}`);
    if (d.length < 50 || d.length > 160) problems.push(`${rel}: description has ${d.length} characters (50 to 160): ${d}`);
  }
  const home = readFileSync(join(DIST, 'index.html'), 'utf8');
  const featured = (home.match(/<ul class="lp-feat">[\s\S]*?<\/ul>/) || [''])[0].match(/<a href="lessons\/[^"]+">/g) || [];
  if (featured.length !== 6) problems.push(`index.html: expected 6 featured lesson links, found ${featured.length}`);
}
// ---- Structured data, llms.txt and HSTS (only with SITE_URL) ----
if (SITE_URL) {
  const read = (p) => readFileSync(join(DIST, p), 'utf8');
  const graph = (p) => { const m = read(p).match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/); return m ? JSON.parse(m[1])['@graph'] : []; };
  const node = (p, type) => graph(p).find((n) => n['@type'] === type);
  const org = node('index.html', 'Organization');
  if (!org || !org['@id'] || !org.logo || !org.knowsAbout) problems.push('index.html: needs the full Organization block (@id, logo, knowsAbout)');
  else if (!existsSync(join(DIST, org.logo.slice(SITE_URL.length + 1)))) problems.push('index.html: the Organization logo file is missing');
  for (const f of files) {
    const rel = f.slice(DIST.length + 1).replace(/\\/g, '/');
    if (rel.startsWith('lessons/')) { const l = node(rel, 'LearningResource'); if (l && (!l.teaches || !l.image || l.publisher?.['@id'] !== org?.['@id'])) problems.push(`${rel}: lesson data needs teaches, image and the publisher @id`); }
    if (rel.startsWith('cases/') && !node(rel, 'Article')) problems.push(`${rel}: case has no Article data`);
    if (rel.startsWith('projects/') && !node(rel, 'LearningResource')) problems.push(`${rel}: capstone has no LearningResource data`);
    if (/^part-[0-9]/.test(rel)) { const l = node(rel, 'ItemList'); if (!l || l.numberOfItems !== l.itemListElement.length || !l.numberOfItems) problems.push(`${rel}: part page needs an ItemList of its lessons`); }
  }
  const terms = node('glossary.html', 'DefinedTermSet')?.hasDefinedTerm || [], shown = (read('glossary.html').match(/<div class="gl-item /g) || []).length;
  if (!shown || terms.length !== shown) problems.push(`glossary.html: ${terms.length} terms in the data, ${shown} on the page`);
  const llms = read('llms.txt');
  for (const dir of ['cases', 'projects']) for (const f of files) {
    const rel = f.slice(DIST.length + 1).replace(/\\/g, '/');
    if (rel.startsWith(dir + '/') && !llms.includes(`(${SITE_URL}/${CLEAN_URLS ? rel.replace(/\.html$/, '') : rel})`)) problems.push(`llms.txt does not list ${rel}`);
  }
  const sheetCount = files.filter((f) => /cheat-[^/\\]+\.html$/.test(f)).length;
  if (!llms.includes(`one for each of the 7 parts and ${sheetCount - 7} by topic`)) problems.push('llms.txt: the cheat sheet count does not match the cheat sheet pages');
}
if (/Strict-Transport-Security: max-age=[0-9]+/.test(readFileSync(join(DIST, '_headers'), 'utf8')) !== SITE_URL.startsWith('https://')) problems.push('_headers: Strict-Transport-Security must be sent by an https site build and by no other');
// ---- Content Security Policy: Cloudflare Web Analytics is the only outside script origin, and only in the Cloudflare build ----
{
  const cfBuild = !!process.env.WORKERS_CI || !!process.env.CF_PAGES;
  const headersText = readFileSync(join(DIST, '_headers'), 'utf8');
  const csp = (headersText.match(/Content-Security-Policy(?:-Report-Only)?: (.+)/) || [])[1] || '';
  const dir = Object.fromEntries(csp.split(';').map((d) => d.trim().split(/\s+/)).filter((d) => d[0]).map(([k, ...v]) => [k, v]));
  const script = dir['script-src'] || [];
  const allowedScript = cfBuild ? ['https://static.cloudflareinsights.com'] : [];
  const outsideScript = script.filter((s) => !/^'(self|sha256-[A-Za-z0-9+/=]+)'$/.test(s));
  if (!csp) problems.push('_headers: Content-Security-Policy is missing');
  if (outsideScript.join(' ') !== allowedScript.join(' ')) problems.push(`_headers: script-src may add only ${allowedScript.join(' ') || 'no outside origin'} in this build, found: ${outsideScript.join(' ') || 'none'}`);
  for (const [k, v] of Object.entries(dir)) {
    if (v.some((s) => /unsafe-inline|unsafe-eval|^\*$|^https?:$|\*\./.test(s))) problems.push(`_headers: ${k} must not use unsafe-inline, unsafe-eval or wildcards`);
    if (k !== 'script-src' && k !== 'img-src' && v.some((s) => /^https?:\/\//.test(s))) problems.push(`_headers: ${k} must not allow an outside origin`);
  }
  for (const [k, v] of [['default-src', "'self'"], ['connect-src', "'self'"], ['object-src', "'none'"], ['frame-ancestors', "'none'"], ['base-uri', "'self'"], ['form-action', "'self'"]]) if ((dir[k] || []).join(' ') !== v) problems.push(`_headers: ${k} must be ${v}`);
  // The beacon is added by Cloudflare at the edge, never by the build.
  for (const f of files) if (/cloudflareinsights/.test(readFileSync(f, 'utf8'))) problems.push(`${f.slice(DIST.length + 1)}: the analytics script must not be written into pages; Cloudflare adds it`);
}
// ---- Author and editorial policy (SEO-02 M3): one Person, the same @id everywhere, credited on lessons, capstones and cases ----
{
  const rels = files.map((f) => f.slice(DIST.length + 1).replace(/\\/g, '/'));
  for (const p of ['author.html', 'editorial.html']) if (!rels.includes(p)) problems.push(`${p} is missing`);
  const ids = new Set(), names = new Set();
  for (const f of files) {
    const rel = f.slice(DIST.length + 1).replace(/\\/g, '/'), html = readFileSync(f, 'utf8');
    // Cases and capstones carry the byline in their page header. Lessons link to the editorial policy from the facts panel,
    // and no side panel repeats the author (owner decision 2026-12-17).
    const credited = /^(cases|projects)\/[^/]+\.html$/.test(rel), lessonPage = /^lessons\/[^/]+\.html$/.test(rel);
    if (credited && !/href="\.\.\/author(\.html)?"/.test(html)) problems.push(`${rel}: no "Created and maintained by" link to author.html`);
    if ((credited || lessonPage) && !/href="\.\.\/editorial(\.html)?"/.test(html)) problems.push(`${rel}: no link to editorial.html`);
    const rail = (html.match(/<aside class="lesson-rail"[\s\S]*?<\/aside>/) || [''])[0];
    if (/Created and maintained by/.test(rail)) problems.push(`${rel}: the side panel repeats "Created and maintained by"`);
    if (/no named author/.test(html)) problems.push(`${rel}: still says there is no named author`);
    for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
      const walk = (o) => { if (!o || typeof o !== 'object') return; if (o['@type'] === 'Person') { ids.add(o['@id']); names.add(o.name); } Object.values(o).forEach(walk); };
      const graph = JSON.parse(m[1])['@graph'] || [];
      walk(graph);
      if (SITE_URL && (credited || lessonPage) && !graph.some((n) => n.author && n.author['@type'] === 'Person')) problems.push(`${rel}: structured data has no author`);
      if (SITE_URL && rel === 'author.html' && !graph.some((n) => n['@type'] === 'ProfilePage' && n.mainEntity?.['@type'] === 'Person')) problems.push('author.html: no ProfilePage with the Person');
    }
  }
  if (SITE_URL && (ids.size !== 1 || names.size !== 1)) problems.push(`structured data: expected one Person @id and name, found ${[...ids].join(', ')} / ${[...names].join(', ')}`);
  if (SITE_URL) for (const p of ['author', 'editorial']) {
    const loc = `${SITE_URL}/${CLEAN_URLS ? p : p + '.html'}`;
    if (!readFileSync(join(DIST, 'sitemap.xml'), 'utf8').includes(`<loc>${loc}</loc>`)) problems.push(`sitemap.xml does not list ${loc}`);
    if (!readFileSync(join(DIST, 'llms.txt'), 'utf8').includes(`(${loc})`)) problems.push(`llms.txt does not list ${loc}`);
  }
}
// ---- Page dates (SEO-02 M4): sitemap lastmod comes only from src/data/page-dates.mjs and lesson front matter ----
if (SITE_URL) {
  const { pageModified } = await import('../src/data/page-dates.mjs');
  const today = new Date().toISOString().slice(0, 10);
  const lessonFm = {};
  for (const dir of readdirSync(join(DIST, '..', 'src/content/lessons'))) for (const f of readdirSync(join(DIST, '..', 'src/content/lessons', dir)).filter((x) => x.endsWith('.md'))) {
    const t = readFileSync(join(DIST, '..', 'src/content/lessons', dir, f), 'utf8'); const get = (k) => (t.match(new RegExp(`^${k}: *(\\S+)`, 'm')) || [])[1] || '';
    lessonFm[f.replace(/\.md$/, '')] = { reviewed: get('reviewed'), updated: get('updated') };
  }
  const sm = readFileSync(join(DIST, 'sitemap.xml'), 'utf8');
  for (const m of sm.matchAll(/<url><loc>([^<]+)<\/loc>(?:<lastmod>([^<]+)<\/lastmod>)?<\/url>/g)) {
    const rel = (m[1].slice(SITE_URL.length + 1) || 'index') .replace(/\.html$/, '') + '.html';
    const lid = (rel.match(/^lessons\/(.+)\.html$/) || [])[1];
    const expected = pageModified(rel, lid ? lessonFm[lid] : null), got = m[2] || '';
    if (got !== expected) problems.push(`sitemap.xml: ${rel} lastmod "${got}", expected "${expected}" (no fallback dates)`);
    if (got && (!/^\d{4}-\d{2}-\d{2}$/.test(got) || got > today)) problems.push(`sitemap.xml: ${rel} has an invalid or future lastmod ${got}`);
    if (got && existsSync(join(DIST, rel))) {
      const html = readFileSync(join(DIST, rel), 'utf8');
      const ld = (html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/) || [])[1];
      const node = ld ? (JSON.parse(ld)['@graph'] || []).find((n) => n.dateModified) : null;
      if ((lid || rel.startsWith('cases/')) && (!node || node.dateModified !== got)) problems.push(`${rel}: structured data dateModified must equal the sitemap lastmod ${got}`);
      if (node && node.datePublished) {
        const shown = [...html.matchAll(/<time datetime="([^"]+)">/g)].map((t) => t[1]);
        if (shown[0] !== node.datePublished || shown[1] !== node.dateModified) problems.push(`${rel}: visible dates ${shown.join(', ')} differ from structured data`);
      }
    }
  }
}
// ---- Contextual links (SEO-02 M5): every lesson, case and cheat sheet carries its block, within the limits ----
{
  const count = (card, label) => { const i = card.indexOf(`<h3 class="rail-sub">${label}</h3>`); if (i < 0) return 0; const ul = card.slice(i, card.indexOf('</ul>', i)); return (ul.match(/<a /g) || []).length; };
  for (const f of readdirSync(join(DIST, 'lessons')).filter((x) => x.endsWith('.html'))) {
    const html = readFileSync(join(DIST, 'lessons', f), 'utf8');
    const start = html.indexOf('<nav class="rail-card" aria-labelledby="rel-h">');
    if (start < 0) { problems.push(`lessons/${f}: no "Related resources" card`); continue; }
    const card = html.slice(start, html.indexOf('</nav>', start));
    const c = count(card, 'Quick reference'), p = count(card, 'Capstone projects'), k = count(card, 'Company cases');
    if (c < 1 || c > 3 || p > 2 || k > 3) problems.push(`lessons/${f}: Related resources has ${c} cheat sheets, ${p} capstones, ${k} cases (limits 1-3, 0-2, 0-3)`);
    if (!/href="\.\.\/cheat-[a-z-]+(\.html)?"/.test(card)) problems.push(`lessons/${f}: Related resources does not link a cheat sheet`);
  }
  for (const f of readdirSync(join(DIST, 'cases')).filter((x) => x.endsWith('.html'))) if (!/<h2 id="learn">Learn the concepts behind it<\/h2><ul><li><a href="\.\.\/lessons\//.test(readFileSync(join(DIST, 'cases', f), 'utf8'))) problems.push(`cases/${f}: no "Learn the concepts behind it" lesson links`);
  for (const f of readdirSync(DIST).filter((x) => /^cheat-.+\.html$/.test(x))) if (!readFileSync(join(DIST, f), 'utf8').includes('<section class="cheat-related"')) problems.push(`${f}: no "Practise and apply" block`);
}
// ---- Caching, site icon and hosting statement ----
{
  const hosted = SITE_URL.startsWith('https://'), cloudflare = !!process.env.WORKERS_CI || !!process.env.CF_PAGES;
  const fingerprint = (file) => createHash('sha256').update(readFileSync(join(DIST, file))).digest('hex').slice(0, 10);
  const headers = readFileSync(join(DIST, '_headers'), 'utf8');
  const cached = [...headers.matchAll(/^(\/assets\/\S+)\n  Cache-Control: public, max-age=31536000, immutable$/gm)].map((m) => m[1]);
  if (!hosted && /Cache-Control/.test(headers)) problems.push('_headers: long caching belongs to a hosted build only');
  if (cached.some((rule) => !/(\.js|\.css|\/sims\/\*)$/.test(rule))) problems.push('_headers: only style sheets and scripts may be cached for a year (their addresses carry a fingerprint)');
  let references = 0;
  for (const f of files) {
    const html = readFileSync(f, 'utf8'), rel = f.slice(DIST.length + 1).replace(/\\/g, '/');
    for (const m of html.matchAll(/<(?:script|link)\b[^<>]*?\s(?:src|href)="(?:\.\.\/)*(assets\/[^"?]+\.(?:js|css))(\?v=([0-9a-f]+))?"/g)) {
      references++;
      const [, file, query, version] = m;
      if (!hosted && query) problems.push(`${rel}: ${file} has a fingerprint in a local build`);
      if (hosted && version !== fingerprint(file)) problems.push(`${rel}: ${file} needs the fingerprint of its content`);
      if (hosted && !cached.some((rule) => rule === `/${file}` || (rule.endsWith('/*') && `/${file}`.startsWith(rule.slice(0, -1))))) problems.push(`_headers: no caching rule for ${file}`);
    }
    if (hosted && /search-index\.js/.test(html) && !html.includes(`data-text-version="${fingerprint('assets/search-text.js')}"`)) problems.push(`${rel}: the search text fingerprint is missing or old`);
  }
  if (!references) problems.push('no style sheet or script reference was found to check');
  const icon = existsSync(join(DIST, 'favicon.ico')) ? readFileSync(join(DIST, 'favicon.ico')) : null;
  if (!icon || icon.readUInt16LE(2) !== 1 || icon.readUInt16LE(4) < 1) problems.push('favicon.ico is missing or is not an icon file');
  if (readFileSync(join(DIST, 'privacy.html'), 'utf8').includes('delivered by Cloudflare') !== cloudflare) problems.push('privacy.html: must name Cloudflare in a Cloudflare build and in no other');
}
// ---- Advertising build only: what AdSense requires, and claims that must not become false ----
if (process.env.ADSENSE_CLIENT) {
  const privacy = readFileSync(join(DIST, 'privacy.html'), 'utf8');
  for (const need of ['https://www.google.com/settings/ads', 'https://www.aboutads.info/choices/', 'Third-party vendors, including Google, use cookies', 'enables it and its partners to serve ads'])
    if (!privacy.includes(need)) problems.push('privacy.html (advertising build): missing "' + need + '"');
  for (const f of files) {
    const html = readFileSync(f, 'utf8'), rel = f.slice(DIST.length + 1).replace(/\\/g, '/');
    if (/no tracking|No advertising|sets no cookies/i.test(html)) problems.push(`${rel}: claims no tracking, no advertising or no cookies in an advertising build`);
    if (html.includes('ad-slot-footer') && !/^(glossary\.html|hardware\.html|cases\/|projects\/)/.test(rel)) problems.push(`${rel}: footer ad slot on a navigation or utility page`);
  }
}
for (const u of external) problems.push(`outside address not registered in src/data/sources.mjs: ${u}`);
console.log(`Checked ${files.length} pages, ${links} internal links, ${outside} outside reference links to ${usedSources.size} registered sources, ${external.size} unregistered outside addresses or outside resources (must be 0).`);
// ---- Marketing documentation stays repository documentation (2026-12-17): nothing from docs/ is served ----
{
  const all = (function walk(d) { return readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; }); })(DIST);
  for (const f of all) {
    const rel = f.slice(DIST.length + 1).replace(/\\/g, '/');
    if (/^docs\/|marketing|MARKETING_RELEASES/i.test(rel)) problems.push(`${rel}: marketing or docs file in the public build`);
  }
}
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log('Static checks passed.');
