import { esc } from './markdown.mjs';
import { MODULES, REVIEWED } from '../data/curriculum.mjs';
import { AUTHOR } from '../data/author.mjs';

export const INLINE_SCRIPT = `(function(){try{var d=JSON.parse(localStorage.getItem('aimlqp.v1')||'{}'),p=d.prefs||{},h=document.documentElement;if(p.theme==='light'||p.theme==='dark')h.setAttribute('data-theme',p.theme);if(p.sidebar==='hidden')h.setAttribute('data-sidebar','hidden');if(p.focus==='on')h.setAttribute('data-focus','on');if(p.rail==='hidden')h.setAttribute('data-rail','hidden');if(p.lang==='python'||p.lang==='cs')h.setAttribute('data-lang',p.lang);}catch(e){}document.documentElement.classList.add('js');})();`;

export const SITE = {
  name: 'AI & ML Quick Path: From Concepts to Industry',
  short: 'AI & ML Quick Path',
  url: (process.env.SITE_URL || '').replace(/\/$/, ''),
  // Hosts such as Cloudflare serve page.html at /page and redirect page.html to /page. On those hosts the canonical tag and the
  // sitemap should name the address that loads without a redirect. Set automatically on Cloudflare builds, or by CLEAN_URLS=on.
  cleanUrls: process.env.CLEAN_URLS === 'on' || !!process.env.WORKERS_CI || !!process.env.CF_PAGES,
  cloudflare: !!process.env.WORKERS_CI || !!process.env.CF_PAGES,   // the privacy page names the host only where it is true
  description: 'A free, plain-language guide to AI and machine learning concepts and how industry builds them, with small worked maths, Python and .NET examples, from first steps to advanced systems.',
};

// The address a page is public at: no file name for the home page, and no .html where the host serves clean addresses.
export const publicPath = (path) => (path === 'index.html' ? '' : SITE.cleanUrls ? path.replace(/\.html$/, '') : path);

// On a host with clean addresses, links inside the site name the clean address too, so that neither a click nor a search
// crawler goes through a redirect. Other builds keep .html, so the site also works from a local file.
export function cleanHref(url) {
  if (!SITE.cleanUrls || /^([a-z][a-z0-9+.-]*:|\/\/)/i.test(url)) return url;
  const [, path, tail = ''] = url.match(/^([^?#]*)([?#].*)?$/s);
  if (!path.endsWith('.html')) return url;
  const clean = /(^|\/)index\.html$/.test(path) ? path.slice(0, -'index.html'.length) || './' : path.slice(0, -'.html'.length);
  return clean + tail;
}
// Only real links are rewritten: code samples in lessons are escaped text, so they never match a tag.
export const cleanLinks = (html) => (!SITE.cleanUrls ? html : html.replace(/<(?:a|button)\b[^<>]*>/g,
  (tag) => tag.replace(/(\s(?:href|data-first)=")([^"]*)"/g, (m, head, url) => `${head}${cleanHref(url)}"`)));

// ---------- optional Google AdSense (owner decision 2026-11-05) ----------
// Everything is OFF unless ADSENSE_CLIENT is set. Stage 1 (approval): ADSENSE_CLIENT only -> Google loader script,
// verification meta tag, ads.txt, privacy wording. Stage 2 (ads visible): also ADS_SLOTS=on plus AD_SLOT_RAIL /
// AD_SLOT_END / AD_SLOT_FOOTER (ad unit ids from the AdSense account). A slot without an id is not rendered.
const env = (k) => (process.env[k] || '').trim();
export const ADS = { client: env('ADSENSE_CLIENT'), slotsOn: env('ADS_SLOTS') === 'on',
  slots: { rail: env('AD_SLOT_RAIL'), end: env('AD_SLOT_END'), footer: env('AD_SLOT_FOOTER') } };
if (ADS.client && !/^ca-pub-[0-9]{10,20}$/.test(ADS.client)) throw new Error('ADSENSE_CLIENT must look like ca-pub-1234567890123456');
for (const [k, v] of Object.entries(ADS.slots)) if (v && !/^[0-9]{6,20}$/.test(v)) throw new Error(`AD_SLOT_${k.toUpperCase()} must be the numeric ad unit id`);
if (ADS.client && !SITE.url) throw new Error('ADSENSE_CLIENT is set but SITE_URL is not. AdSense needs the real site address: set SITE_URL=https://your-domain');
export function adSlot(name) {
  const id = ADS.slots[name];
  if (!ADS.client || !ADS.slotsOn || !id) return '';
  return `<aside class="ad-slot ad-slot-${name}" aria-label="Advertisement"><p class="ad-label">Advertisement</p><ins class="adsbygoogle" data-ad-client="${esc(ADS.client)}" data-ad-slot="${esc(id)}" data-ad-format="auto" data-full-width-responsive="true"></ins></aside>`;
}
const FOOTER_AD_PAGES = /^(glossary\.html|hardware\.html|cases\/|projects\/)/;

const ICON = {
  menu: '<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20"><path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/></svg>',
  progress: '<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18"><path d="M4 19V9M10 19V5M16 19v-7M22 19H2" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
  focus: '<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
  logo: '<svg aria-hidden="true" viewBox="0 0 32 32" width="28" height="28"><rect width="32" height="32" rx="7" fill="var(--accent)"/><path d="M8 22l5-12 5 12M10 18h6M21 10v12" stroke="var(--accent-ink)" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};

// Navigation tree. "key" is matched against the current page to mark it active.
export function navGroups(lessonsById) {
  const groups = [
    { id: 'begin', title: 'Start here', items: [
      { href: 'start.html', label: 'Welcome and how to use this guide' }, { href: 'roadmaps.html', label: 'Visual roadmaps' },
      { href: 'plan.html', label: '12-week study plan' }, { href: 'lessons.html', label: 'All lessons with filters' },
      { href: 'roles.html', label: 'AI engineer or ML engineer?' } ] },
  ];
  for (const m of MODULES) {
    const ids = m.groups.flatMap((g) => g.lessons);
    groups.push({ id: m.id, title: m.short, progressIds: ids.map((id) => `lesson:${id}`), items: [
      { href: m.page, label: 'Part overview' },
      ...ids.map((id) => ({ href: `lessons/${id}.html`, label: lessonsById[id].title, progressId: `lesson:${id}`, level: lessonsById[id].level })),
    ] });
  }
  groups.push({ id: 'practice', title: 'Practice and industry', items: [
    { href: 'solve.html', label: 'Solve any case: decision guide' }, { href: 'cases.html', label: 'Real-world cases' }, { href: 'tutorials.html', label: 'Practical tutorials' }, { href: 'calculators.html', label: 'AI calculators' },
    { href: 'projects.html', label: 'Capstone projects' }, { href: 'assessment.html', label: 'Quick checks and readiness' } ] });
  groups.push({ id: 'reference', title: 'Reference', items: [
    { href: 'simulations.html', label: 'Simulation lab' }, { href: 'animations.html', label: 'Animation gallery' }, { href: 'cheatsheets.html', label: 'Cheat sheets' }, { href: 'maths.html', label: 'Maths map' }, { href: 'hardware.html', label: 'Hardware: laptop to cloud' },
    { href: 'glossary.html', label: 'Glossary' }, { href: 'progress.html', label: 'My progress and calendar' },
    { href: 'about.html', label: 'About this guide' } ] });
  return groups;
}

function sidebar(groups, current, root) {
  const currentGroup = groups.find((g) => g.items.some((i) => i.href === current))?.id || 'begin';
  return `<nav id="sidebar" class="sidebar" aria-label="Course navigation">
  <div class="sidebar-search">
    <label for="nav-filter">Filter the course list</label>
    <input id="nav-filter" type="search" autocomplete="off" placeholder="Type to filter lessons">
    <p id="nav-filter-status" class="sr-only" role="status" aria-live="polite"></p>
  </div>
  <div class="nav-actions"><button type="button" class="link-btn" data-nav-expand="all">Expand all</button><button type="button" class="link-btn" data-nav-expand="none">Collapse all</button></div>
  ${groups.map((g) => {
    const open = g.id === currentGroup;
    return `<div class="nav-group" data-group="${g.id}">
    <h2 class="nav-heading"><button type="button" class="nav-toggle" aria-expanded="${open}" aria-controls="ng-${g.id}"><span class="nav-title">${esc(g.title)}</span>${
      g.progressIds ? `<span class="nav-count" data-progress-ids="${g.progressIds.join(' ')}" aria-label="lessons completed">0/${g.progressIds.length}</span>` : ''}<span class="chev" aria-hidden="true"></span></button></h2>
    <ul id="ng-${g.id}" class="nav-list"${open ? '' : ' hidden'}>
      ${g.items.map((i) => `<li><a href="${root}${i.href}"${i.href === current ? ' aria-current="page"' : ''}${i.progressId ? ` data-progress-id="${i.progressId}"` : ''}><span class="nav-check" aria-hidden="true"></span><span class="nav-label">${esc(i.label)}</span>${i.level === 'Advanced' || i.level === 'Expert' ? `<span class="nav-level">${esc(i.level)}</span>` : ''}</a></li>`).join('\n      ')}
    </ul></div>`;
  }).join('\n')}
  <p class="sidebar-note">Progress is saved only in this browser on this device. <a href="${root}progress.html">Export or reset</a>.</p>
</nav>`;
}

// A 1200 x 630 picture for links shared on social media and in chat apps. It needs the full address, so only with SITE_URL.
const socialImage = (title, desc) => (SITE.url ? `
<meta property="og:image" content="${esc(SITE.url)}/assets/og-image.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="AI &amp; ML Quick Path: a free guide to AI and machine learning">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${esc(SITE.url)}/assets/og-image.png">` : '');

// Structured data (JSON-LD, schema.org) tells search engines and AI tools what a page is. It is a data block, not a script
// that runs, so the strict Content-Security-Policy is unaffected. Needs the full address, so only with SITE_URL.
// The publisher is described in full once, on the home page; other pages point at it with the same @id. The author (owner
// approval 2026-12-02, src/data/author.mjs) is described in full on author.html; lessons, capstones and cases name him with the
// same Person @id (<site>/author#person). The home page's Organization names him as founder.
const TOPICS = ['Artificial intelligence', 'Machine learning', 'Deep learning', 'Large language models', 'Retrieval-augmented generation', 'Python', 'ML.NET'];
function structuredData({ path, title, desc, crumbs, lessonMeta, canonical, schema }) {
  if (!SITE.url) return '';
  const url = (p) => `${SITE.url}/${publicPath(p)}`;
  const orgId = `${SITE.url}/#organization`;
  const org = { '@type': 'Organization', '@id': orgId, name: SITE.short, url: `${SITE.url}/` };
  const picture = `${SITE.url}/assets/og-image.png`;
  const person = { '@type': 'Person', '@id': `${url('author.html')}#person`, name: AUTHOR.name, url: url('author.html') };
  const graph = [];
  if (path === 'index.html') {
    graph.push({ ...org, logo: `${SITE.url}/assets/logo.png`, description: SITE.description, ...(env('CONTACT_EMAIL') ? { email: env('CONTACT_EMAIL') } : {}), knowsAbout: TOPICS, founder: person });
    graph.push({ '@type': 'WebSite', '@id': `${SITE.url}/#website`, name: SITE.name, alternateName: SITE.short, url: `${SITE.url}/`, description: SITE.description, inLanguage: 'en', publisher: { '@id': orgId } });
  }
  if (crumbs.length) graph.push({ '@type': 'BreadcrumbList', itemListElement: [['Home', 'index.html'], ...crumbs].map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: url(p) })) });
  if (lessonMeta) graph.push({ '@type': 'LearningResource', name: title, description: desc, url: canonical, inLanguage: 'en', isAccessibleForFree: true, learningResourceType: 'lesson', educationalLevel: lessonMeta.level, teaches: lessonMeta.teaches, timeRequired: `PT${lessonMeta.minutes}M`, dateModified: lessonMeta.modified, image: picture, isPartOf: { '@type': 'CreativeWork', name: lessonMeta.part[0], url: url(lessonMeta.part[1]) }, author: person, publisher: org });
  if (schema) graph.push(...schema({ url, canonical, desc, org, picture, person }));   // what a page definition adds about itself
  if (!graph.length) return '';
  return `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>`;
}

export function page({ path, title, description, body, crumbs = [], groups, toc = '', wide = false, bodyClass = '', lessonId = '', scripts = [], lessonMeta = null, landing = false, headTitle = '', schema = null }) {
  const depth = path.split('/').length - 1;
  // The 404 page is served for a missing address at any depth (/lessons/typo), so its links and assets start at the site
  // root; every other page uses relative links so the site also works from a local folder (REL-01A.2).
  const root = path === '404.html' ? '/' : depth ? '../'.repeat(depth) : '';
  // The brand is added only when the whole title fits in about 60 characters; search results cut longer titles.
  const named = headTitle || title;
  const branded = `${named} | ${SITE.short}`;
  const fullTitle = path === 'index.html' && !headTitle ? SITE.name : branded.length <= 60 ? branded : named;
  // The 404 page is never a canonical address: no canonical tag, and noindex in case /404 is opened directly (REL-01A).
  const canonical = SITE.url && path !== '404.html' ? `${SITE.url}/${publicPath(path)}` : '';
  const desc = description || SITE.description;
  return `<!doctype html>
<html lang="en" dir="ltr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="color-scheme" content="light dark">
<meta name="aiea-root" content="${root}">${lessonId ? `
<meta name="aimlqp-lesson" content="${esc(lessonId)}" data-title="${esc(title)}">` : ''}
${path === '404.html' ? '<meta name="robots" content="noindex">' : ''}${canonical ? `<link rel="canonical" href="${esc(canonical)}">\n<meta property="og:url" content="${esc(canonical)}">` : ''}
<meta property="og:type" content="${path.startsWith('lessons/') ? 'article' : 'website'}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:site_name" content="${esc(SITE.name)}">${socialImage(title, desc)}
${structuredData({ path, title, desc, crumbs, lessonMeta, canonical, schema })}
<link rel="icon" href="${root}favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${root}assets/app.css">
${ADS.client ? `<meta name="google-adsense-account" content="${esc(ADS.client)}">
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${esc(ADS.client)}" crossorigin="anonymous"></script>` : ''}
<script>${INLINE_SCRIPT}</script>
</head>
<body class="${landing ? 'lp' : bodyClass}">
<a class="skip-link" href="#main">Skip to main content</a>${landing ? `
${body}
<script src="${root}assets/app.js" defer></script>
</body>
</html>` : ''}${landing ? '' : `
<header class="topbar">
  <button type="button" id="sidebar-toggle" class="btn btn-quiet" aria-controls="sidebar" aria-expanded="true">${ICON.menu}<span class="btn-label">Contents</span></button>
  <a class="brand" href="${root}index.html">${ICON.logo}<span class="brand-text">${SITE.short}</span></a>
  <div class="search" role="search">
    <label for="site-search" class="sr-only">Search the guide</label>
    <input id="site-search" type="search" autocomplete="off" placeholder="Search lessons, terms, questions" aria-controls="search-results" aria-expanded="false" aria-describedby="search-hint">
    <span id="search-hint" class="sr-only">Results appear below as you type: page titles first, then matching text inside lessons. Press the down arrow to move into the results.</span>
    <div id="search-results" class="search-results" hidden><p class="search-status" role="status" aria-live="polite"></p><ul></ul></div>
  </div>
  <a class="btn btn-quiet topbar-progress" href="${root}progress.html">${ICON.progress}<span class="btn-label">Progress</span></a>
  <button type="button" id="focus-toggle" class="btn btn-quiet" aria-pressed="false">${ICON.focus}<span class="btn-label">Focus</span></button>
  <label class="theme-picker"><span class="theme-label">Theme</span>
    <select id="theme-select"><option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option></select>
  </label>
</header>
<div class="layout">
<button type="button" id="sidebar-edge" class="edge-tab edge-left" aria-controls="sidebar" aria-expanded="true" aria-label="Hide course navigation"></button>
${sidebar(groups, path, root)}
<div class="scrim" hidden></div>
<div class="main-col">
<main id="main" tabindex="-1" class="${wide ? 'wide' : ''}${toc ? ' has-toc' : ''}">
${crumbs.length ? `<nav class="crumbs" aria-label="Breadcrumb"><ol>${[['Home', 'index.html'], ...crumbs].map(([label, href], k, arr) =>
    k === arr.length - 1 ? `<li><span aria-current="page">${esc(label)}</span></li>` : `<li><a href="${root}${href}">${esc(label)}</a></li>`).join('')}</ol></nav>` : ''}
<div class="content-grid">
<div class="content${['about.html', 'assessment.html'].includes(path) || path.startsWith('cases/') || path.startsWith('projects/') ? ' cols' : ''}${path === 'assessment.html' ? ' cols-single' : ''}">
${body}
</div>
${toc}
</div>
</main>
${FOOTER_AD_PAGES.test(path) ? adSlot('footer') : ''}
<footer class="site-footer">
  <p>${SITE.name}. Content reviewed ${REVIEWED}. ${ADS.client ? 'This site is supported by advertising.' : (SITE.cloudflare ? 'No advertising, no cookies, no account.' : 'No advertising, no tracking, no account.')} Lessons work without leaving the site; links to official documentation are optional reading. Text CC BY 4.0, code MIT.</p>
  <ul class="footer-links"><li><a href="${root}about.html">About and accessibility</a></li><li><a href="${root}editorial.html">Editorial policy</a></li><li><a href="${root}privacy.html">Privacy and cookies</a></li><li><a href="${root}cases.html">Real-world cases</a></li>${env('CONTACT_EMAIL') ? `<li><a href="${root}privacy.html#contact-h">Contact</a></li>` : ''}<li><a href="${root}progress.html">Progress export</a></li></ul>
</footer>
</div>
</div>
<button type="button" class="to-top btn" hidden>Back to top</button>
<script src="${root}assets/search-index.js" defer></script>
<script src="${root}assets/app.js" defer></script>${(scripts || []).map((s) => `
<script src="${root}${s}" defer></script>`).join('')}
</body>
</html>`}`;
}
