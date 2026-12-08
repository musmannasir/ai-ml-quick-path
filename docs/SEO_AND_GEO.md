# SEO and GEO (search and AI-answer visibility)

Status 2026-11-23. Honest summary: these steps make the site easy for search engines and AI tools to read and
describe. Nobody can promise rankings or citations; links from other sites, mentions and time matter most.

## What the build does (needs `SITE_URL`; Cloudflare builds also set clean addresses)
- Canonical tag and `og:url` on every page; clean addresses (no `.html`) on Cloudflare (`WORKERS_CI`, `CF_PAGES` or `CLEAN_URLS=on`).
- `sitemap.xml`: `lastmod` only where a verified date exists (a lesson's `updated:`, or a hand-listed entry in `src/data/page-dates.mjs`); other pages have none. `reviewed:` is never used as a lastmod.
- Structured data (JSON-LD, schema.org, a data block that the strict CSP does not touch): the full `Organization`
  (logo `public/assets/logo.png`, topics, and `CONTACT_EMAIL` when set) and `WebSite` on the home page, referred to by `@id`
  elsewhere; `BreadcrumbList` on pages with breadcrumbs; `LearningResource` on every lesson (with what it teaches) and every
  capstone; `ItemList` on part pages; `Article` on case studies; `DefinedTermSet` on the glossary. A page definition adds
  its own data through `schema` in `src/pages/pages.mjs`. No author person, publication date or outside profile address
  (`sameAs`) is claimed: the first two are not recorded and the third would publish a personal account, so the owner decides.
- `Strict-Transport-Security: max-age=86400` (one day) in `_headers`, only for an https `SITE_URL`. Raise the time only after
  the site has run well with it: a browser keeps the rule for that long.
- Social sharing: `og:image` (`public/assets/og-image.png`, 1200 x 630, made by `scripts/make-og-image.mjs`), `twitter:card` and the matching title and description.
- Titles: the brand suffix is added only when the whole title fits in 60 characters.
- `llms.txt`: a plain list of the main pages, every lesson with its goal, every case study and every capstone, for AI tools. An optional convention whose benefit is unproven.
- A lesson's "In plain words" should open with one sentence that defines its topic, so that the passage can be quoted on its own.
- `robots.txt` allows all crawlers and names the sitemap.
- `npm run test:static` (with `SITE_URL` set) checks the JSON-LD, the image tags, title length, sitemap dates and `llms.txt`.

## Caching, icon and hosting statement
In a build for an https `SITE_URL`, every style sheet and script address ends in `?v=` and a fingerprint of the file, and
`_headers` lets browsers keep those files for a year. A changed file gets a new address, so nobody sees an old one. Pictures
keep the host's normal caching. Local builds keep plain names. `public/favicon.ico` is made from `favicon.svg` by
`node scripts/make-og-image.mjs logo`. In a Cloudflare build the privacy page says that Cloudflare delivers the site.

The sidebar stays before the main text in the page code (audit item L6, left open on purpose): moving it would make the
keyboard order differ from what the screen shows.

## Search titles and descriptions
`src/data/seo.mjs` holds the title and description used in search results where a page's own are weak or too long. Page
headings do not change. Lessons without an entry use their title and goal. `npm run test:static` fails on a title over
60 characters, a description outside 50 to 160 characters, or a title or description used by two pages. Say only what the
page really contains.

## Links inside the site
In a clean-address build (Cloudflare, or `CLEAN_URLS=on`) every internal link, and the search index, names the clean
address, so no click or crawl goes through a redirect. Other builds keep `.html`, so the site works from a local file.
`npm run serve` serves both forms. A few links that the script creates for returning learners ("Continue learning") still
use `.html` and are redirected by the host; search crawlers do not see them.

## Contextual links (SEO-02 M5)
`src/data/link-map.mjs` decides which cheat sheets, capstones, company cases and simulations a page links to. The lesson side panel has "Related resources", part pages have "Quick reference", cheat sheets have "Practise and apply", case pages have "Learn the concepts behind it", and capstones have "Companies using a similar pattern". Lists are short and use the target's own title as the anchor text. `npm run audit:links` fails on broken links or orphan pages.

## Featured lessons
The home page links six lessons chosen by hand (`FEATURED` in `src/pages/pages.mjs`). They are not called popular, because
the site does not measure what is read.

## Front matter
`updated: YYYY-MM-DD` (optional) is the date a lesson's content last changed in a real way. It is independent of `reviewed`
(a later review does not move it). Set it when you change a lesson; do not use it for a subject review (that is `reviewed`).

## Owner checks in the dashboards (not code)
- Cloudflare, AI Crawl Control: make sure the AI crawlers you want citations from are allowed. Cloudflare can block them by default.
- Google Search Console: sitemap status, then the Pages report after a week.
- Sitemap dates: `lastmod` only where a real date exists (lesson `updated:`/`reviewed:`, or `PAGE_DATES` in src/data/page-dates.mjs); catalogue and hub pages have none. Case pages show and mark up `datePublished`/`dateModified`; capstone pages mark them up in their `LearningResource` node from the same `PAGE_DATES` entry (SEO-03E), so sitemap and structured data agree.
- Traffic: Cloudflare Web Analytics (cookieless beacon added by Cloudflare, allowed in the CSP on the Cloudflare build only), Search Console and Cloudflare's own traffic charts. No other analytics script.

## Left out on purpose
- FAQ structured data: Google shows FAQ results only for a few site types, so it would add nothing.
