// Page dates for the sitemap <lastmod> and for structured data (SEO-02 M4, 2026-12-04).
//
// Rules (Google: lastmod must be the date of the last SIGNIFICANT change to the page's main content):
//   - Lessons: the front matter `updated:` (or `reviewed:` when there is no `updated:`). Bump `updated:` when the lesson's
//     teaching content changes (text, code, maths, diagrams, simulations, animations). Not for typos, styling, links checks
//     or shared page furniture (header, footer, attribution line).
//   - The pages listed in PAGE_DATES below: bump `modified` (and `evidence`) when that page's own content changes.
//   - Every other page (catalogues, part pages, home, tools) has NO lastmod: their content is assembled from many lessons, so no
//     single trustworthy date exists. Never fill the gap with the build date, a file timestamp or the newest lesson date.
//   - `published` is the day the page first went live on this site, never the date of an outside source.
//
// Evidence used for the first set of dates:
//   - 2026-11-20: first successful Cloudflare Workers build of `main`; the Worker and the aimlquickpath.com zone were created that
//     day (Cloudflare API, read 2026-12-04). Case and capstone pages existed in the repository since 2026-11-11 (git), and their
//     content was last changed on 2026-11-16 (commit 70c3af3), so they were first published on 2026-11-20, unchanged since.
//     Later edits to those pages were metadata or page furniture only: search titles (c921e88, 2026-11-26), structured data
//     (30838d4, 2026-11-30), one extra prerequisite link on c07 (4969054, 2026-11-24) and the attribution line (2f3b298).
//   - 2026-11-24: the cheat sheets were created (27346ef, PR 13; the hardware sheet in 4969054, PR 15); no content change since.
//   - 2026-12-01: PR 23 (49ec29e) created animations.html and added animations to all 73 lessons (their `updated:` dates).
//   - 2026-12-02: the author and editorial pages were written (PR 25, merged 2026-12-04 as 2f3b298).
import { CASES } from './cases.mjs';
import { PROJECTS } from './projects.mjs';
import { CHEATSHEETS } from './cheatsheets.mjs';

export const SITE_LAUNCH = '2026-11-20';

export const PAGE_DATES = {
  'animations.html': { modified: '2026-12-01', evidence: 'created by PR 23 (49ec29e)' },
  'author.html': { modified: '2026-12-02', evidence: 'written for PR 25 (2f3b298)' },
  'editorial.html': { modified: '2026-12-02', evidence: 'written for PR 25 (2f3b298)' },
  ...Object.fromEntries(CASES.map((c) => [`cases/${c.id}.html`, { published: SITE_LAUNCH, modified: SITE_LAUNCH, evidence: 'live since the first build; content unchanged since 70c3af3' }])),
  ...Object.fromEntries(PROJECTS.map((p) => [`projects/${p.id}.html`, { published: SITE_LAUNCH, modified: SITE_LAUNCH, evidence: 'live since the first build; content unchanged since 70c3af3' }])),
  ...Object.fromEntries(CHEATSHEETS.map((c) => [`cheat-${c.id}.html`, { modified: '2026-11-24', evidence: 'created by PR 13 / PR 15' }])),
};

// The one place that decides a page's lastmod. `lesson` is the parsed lesson for lesson pages, otherwise null.
// Returns '' when there is no trustworthy date; the sitemap then omits <lastmod>.
export function pageModified(path, lesson = null) {
  if (lesson) return lesson.updated || lesson.reviewed || '';
  return PAGE_DATES[path]?.modified || '';
}
