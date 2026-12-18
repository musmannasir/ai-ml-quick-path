# QA report — AI & ML Quick Path

Date: 2026-11-03. Environment: Linux, Node 22.23, Python 3.13.18 (NumPy 2.5.3, pandas 3.0.5, scikit-learn 1.9.1),
Playwright 1.63 with Chromium. Every result below comes from a command that was actually run; the final run
was after the last change.

## Results

| Check | Command | Result |
|---|---|---|
| Build and content validation (section order, quick-check format, internal links, **no external links**) | `npm run build` | 89 pages, 49 lessons, 7 capstones, 11 cases; 0 errors |
| Static HTML checks | `npm run test:static` | 89 pages, 8,711 internal links, **0 external links**, passed |
| Browser tests | `npm run test:e2e` | **52 / 52 passed** (`qa/e2e-results.json`) |
| Python examples | `npm run test:examples` | 14 runs and 63 files compiled, 0 failures |
| Quoted outputs vs real runs | one-off script (see below) | 116 quoted lines compared, 0 mismatches |
| C# code | independent desk review of all 50 files | 5 issues found and fixed (see CONTENT_SOURCES.md); **not compiled** |

## What the 52 browser checks cover
- No JavaScript errors on all 89 pages in light and dark themes.
- WCAG AA text contrast on every page in both themes (13,218 text elements each), and in dynamic states:
  empty filters, search results, open drawer, expanded roadmap, quiz feedback, calendar error.
- **Self-contained:** no external `a`, `script`, `link` or `img` on any page.
- No document-level horizontal scroll: 421 page × width combinations (320–1920 px), plus a 200% zoom equivalent.
- Desktop sidebar hide/show (3 cycles), persistence after reload, focus mode, sidebar group expand/collapse and filter.
- Mobile drawer at 320, 390 and 768 px: scrim, Escape, scrim click, button, focus return.
- Theme persistence and the System option.
- Roadmaps: 3 tracks with 10, 9 and 9 steps, connectors, collapse/expand per step and all, URL and Back button,
  arrow-key tabs, deep links, print layout (PDF written).
- Filters: cases (industry × difficulty × area × effort, empty state, reset), hardware, capstones, glossary
  (158 terms), lesson catalogue (part × level × code status).
- Header search (results, arrow keys, Escape, no-results message).
- Progress: completion, sidebar count, JSON export (schema `aimlqp-progress`), reset, import, invalid import
  rejected, study calendar validation.
- Blocked localStorage, skip link, visible focus, accessible names, copy buttons, quiz feedback, reduced motion.

## Quoted-output verification
Every ```` ```text Output of <script> <demo> (executed) ```` block for quickpath.py, ml_basics.py,
applied_basics.py, gap_topics.py, ai_extras.py and math_for_ai.py was compared line by line with a fresh run:
116 lines, 0 mismatches. Lines with machine-dependent timings (serving latency, batching speed-up) were skipped
and the lessons say those numbers vary by machine. Outputs of the other example folders were verified when the
sibling editions were built and their scripts are unchanged.

## Screens reviewed by eye
Home (1440 light, 390 dark), solve guide (1440 dark), maths map (1280), lesson at 1920, plan at 390,
capstone page, roadmap expanded at 390. Fixed after review: duplicate sidebar label ("Start here" vs
"1 Start here", Part 1 renamed "The big picture"), duplicate sidebar group id, over-tall boxes in vertical
architecture flows, comma-joined lesson lists in the plan.

## Known limits
- **C# not compiled:** no .NET SDK, and NuGet/npm registries were unreachable from the build environment.
  The code was reviewed by a separate reviewer; one experimental-API finding (Microsoft.Extensions.AI approval
  types) is uncertain and is flagged in the lesson.
- FastAPI, MLflow, PyTorch, TorchSharp, LangGraph, Ollama and hosted-model calls were not run (packages or
  models not available); every such block says so.
- Chromium only; Firefox and Safari not tested; no screen-reader session.
- Text was written and checked by the author and an automated reviewer; no independent subject-matter expert review.

## Diagrams added 2026-11-04
- 352 diagrams across all 49 lessons (6 to 11 per lesson; at least 3 is enforced by `npm run test:static`). Each
  lesson has a diagram next to every concept it introduces (flows, loops, layers, comparisons, nested boxes,
  2 by 2 matrices, lanes, fan/merge and proportional bars). They are HTML and CSS (no images, no inline styles).
- Checked: `node scripts/check-diagrams.mjs` (352 diagrams, 0 problems), `npm run build` (89 pages),
  `npm run test:static` (0 external links), `npm run test:e2e:edge` (52/52 in Microsoft Edge, including contrast in
  both themes and no horizontal scroll from 320 to 1920 px). Layout of every diagram type was reviewed visually at
  1280 px light and 360 px dark. Not every one of the 352 diagrams was reviewed by eye.
- Honesty review: numbers in diagrams were spot-checked against the lesson text and executed outputs (88% to 74%,
  15 caught / 5 missed / 30 false alarms, 0.980 and 0.965). Percentages in `bar` diagrams are labelled illustrative.
- Fixes during this work: the lesson parser now ignores `## ` lines inside fenced blocks; the static check now fails
  on an empty `dist/`.

## Layout, typography and browsers 2026-11-04
- Body text 17px (18px on wide screens), clearer heading scale, prose limited to 76 characters, zebra tables.
- Wide screens: lesson prose flows into two columns with diagrams full width below it (a side-by-side text and diagram
  layout was tried and rejected); about, checkpoints, case and capstone pages use two balanced columns from 1360px; plan weeks, roadmap steps and glossary entries use grids. Fixed a rule that capped
  card-like list items at 80 characters (plan weeks and roadmap steps were half-width).
- Tablet and phone: reviewed by screenshot at 768 and 390px (diagrams stack, no horizontal scroll). `npm run test:e2e:edge`
  and the same suite with `--channel=chrome` both pass 52/52 (contrast in light and dark, no horizontal scroll at
  320, 360, 390, 430, 768, 1024, 1280, 1440 and 1920px).
- Firefox: checked by headless screenshots (lesson at 1600 and 390px, roadmaps); no automated Firefox run and no
  Safari/WebKit test were possible here. Container-query fallbacks exist for older browsers.

## Concept checklist coverage 2026-11-04
- The owner supplied four checklists (LLM basics, RAG, agents, evals and ops: 60 concepts). Each concept now has a plain-words
  explanation with a diagram in the lesson named in the glossary entry, and a glossary entry (158 terms, up from 114).
  Missing or thin before this work: agent loop, tool design, handoffs, sandboxing, computer use, skills, subagents, durable
  workflows, context packing, PDF parsing, re-indexing, regression tests, latency budgets, response caching, tracing,
  observability, token cost tracking, model selection, among others. New sections are `####` headings under
  "Related concepts" in the lesson's How it works section. No code blocks were added or changed (44 Python and 50 C# blocks
  as before); the new text describes concepts generally with no model names, prices or invented numbers.
- During this work one edit damaged an existing diagram header in app-rag.md; the build caught it and it was repaired.
  A structural scan of all lessons found nothing else. Content was not independently reviewed for accuracy.

## Report-style presentation 2026-11-04
- Restyled to match the owner's AssistBot architecture report: numbered panel sections, left-bar callouts, status pills for code status, tinted bordered tables, quiet cards. Checked in light, dark and at 390px by screenshot; automated checks below.

## Overview pages 2026-11-04
- Part pages: intro text now spans the width; an "At a glance" panel (lessons, study time, level mix, previous and next part, capstones that use the part) sits beside it and the part's glossary terms fill the left column. All values are computed from the guide's own data (no new claims).
- Home hero heading and text widened; lesson cards on part pages use auto-fit so no empty grid cells; callout and card text uses the full box width; prose limit raised from 76 to 100 characters outside lesson prose columns.
- Checked: build, static, Edge and Chrome e2e 52/52; screenshots of part pages at 1280 and 1600px and on a 390px phone.

## Applied Maths - Statistics 2026-11-05
- Owner decision: the guide no longer says "no maths". All such statements were removed (home page, about, Maths map, README, CLAUDE.md, plan, prompt file, lesson goal).
- New optional lesson section `## Applied Maths - Statistics` (before "Maths behind it", which was renamed from "Maths behind it (names only)"). Added to 47 of 49 lessons (s-setup and app-frameworks are tooling only, so skipped). Each topic is a collapsible panel with a formula block, plain words and at least two worked examples; the build enforces this (`node scripts/check-maths.mjs`).
- Worked numbers are illustrative hand calculations, checked by the authoring agents with node where non-trivial; they were NOT independently reviewed by a subject expert. Report errors if you spot any.
- Checks: build 89 pages, static passed, Edge and Chrome e2e 52/52, screenshots at 1400 px light and 390 px dark.

## New advanced lesson 2026-11-05
- Added `app-genai-agentic` "Generative AI and Agentic AI: the whole picture" (Part 6, Advanced, new group "Advanced: the whole picture"; also in the AI engineer roadmap step 8). 50 lessons, 90 pages, 160 glossary terms. Simple-English overview, 11 diagrams, worked example, Python and C# agent-loop samples (NOT run/compiled: no Python or .NET SDK here, so no output block), Applied Maths topics (agent cost, chain success p^n).
- Checks: build 90 pages, static passed, Edge and Chrome e2e 52/52 (lesson-count checks updated 49 to 50).

## Training-technique gaps closed 2026-11-05
- Added plain-words explanation, diagram, Applied Maths topic (formula + 2 worked examples), Python and C# snippets for: batch normalisation, gradient clipping, learning-rate schedule (dl-training); transfer learning, data augmentation (dl-vision); epsilon-greedy code (dl-rl); bagging (ml-algorithms); k-means centre update (ml-unsupervised); QLoRA, DPO, RLHF (llm-finetune). Six glossary terms added (166).
- New capstone c08-lora-finetune "Fine-tune a small model with LoRA" (8 capstones; e2e capstone filter test updated to 8 total / 3 language models).
- All new snippets are NOT run or compiled (no Python or .NET SDK here) and carry no output blocks; `code:` front matter shows a "not run" pill. Worked numbers recomputed with node by the authors, not independently reviewed.
- Checks: build 91 pages, static passed, Edge and Chrome e2e 52/52.

## Upgrade 2026-11-13 (V2 specification), branch upgrade/v2-2026-11

Machine: Windows 11 Pro, Node 22.17.0, .NET SDK 10.0.400, Python 3.12.10 (numpy 2.5.2, pandas 3.0.5, scikit-learn 1.9.1),
Playwright Chromium. Nothing was deployed.

| Check | Command | Result |
|---|---|---|
| Build | `npm run build` | 92 pages |
| Maths | `npm run check:maths` | 52 maths moments, 118 applied-maths topics, 697 calculations checked, 0 problems |
| Static | `npm run test:static` | 9,761 internal links; 97 outside reference links to 59 registered sources; 0 unregistered outside addresses or resources. Passed |
| Browser | `npm run test:e2e` | 59 of 59 passed (was 52; 7 added, 3 changed) |
| Python examples | `npm run test:examples` | 14 runs, 0 failures (2 failed before the UTF-8 fix on Windows) |
| Code verification | `npm run verify:code` | C# 58 of 58 compiled; Python blocks: 9 ran, 41 syntax only, 1 fragment |
| Links | `npm run check:links` | 55 ok, 1 moved, 5 blocked, of 61 |
| Ads build | build and static with fake ids | passed; default build has 0 pages with ad markup |

Tests changed on purpose, with the reason:
- "Self-contained: no external links..." became "Nothing loaded from other sites ... every outside link is a marked reference link" (owner decision: vetted links allowed).
- "Export produces versioned JSON (... version 1)" now expects version 2 (data migration). Version 1 files still import.
- The catalogue code filter value changed from `python-output-from-a-real-run` to `python-example-run` (labels now come from the verification record).

Tests added: catalogue maths and progress filters; maths calculator journey (default, change, invalid input, reset, keyboard,
dark theme at 390 px); all 8 calculator types against the hand-worked result; code language switch and deep link; search inside
lesson text; start chooser and resume; version 1 to version 2 data migration.

Defects found and fixed during the work: Maths map overflowed by 3 px at 320 px (no-wrap on step code); verification records for a
nested sample folder were filed under the wrong lesson; the lesson-code README was deleted by re-extraction (script now keeps it).

Screens reviewed by eye (qa/screenshots): lesson with a maths moment at 1440 px light, maths moment at 1280 px light and 390 px dark,
lesson header at 390 px light, home at 1440 px light. Not reviewed by eye after the change: roadmaps, plan, hardware, glossary,
assessment, progress, capstone and print layouts (they are covered only by the automated contrast and overflow checks).

Still not done, and not claimed: axe scan; screen-reader pass; Edge, Firefox, Safari and real phones for the new features;
Lighthouse; running any C# sample; PyTorch, FastAPI, MLflow, LangGraph and live model calls; an independent review of the lesson
text and of the maths teaching; re-reading the case facts against their sources.

## Upgrade round 2, 2026-11-16

Real results on this date: build 92 pages; `check:maths` 697 calculations, 0 problems; static checks passed; browser tests 59 of 59;
C#: 57 of 57 samples compiled and 25 ran to the end; Python: 14 of 14 example programmes ran, and of 51 lesson blocks 9 ran on their own, 41 passed a syntax check only and 1 is a fragment.

- **Cases re-checked against their sources.** Each claim on the 11 case pages was compared with the source pages that could be opened.
  Ten wordings or figures were corrected (for example Intercom now quotes 12,000+ customers, not 8,000+; Klarna's share of chats differs
  between sources and the page says so). Every case page has a dated "Source check" section saying what was confirmed and what rests on a
  page that refused an automated request. Six such pages still need a person to open them.
- **Capstones.** Each of the 8 has a "Starter code you can run today" section: the exact command (all run on 2026-11-13), the lessons whose
  C# samples cover the .NET route, and what the starter does not give you. Vision and LoRA have no runnable training starter here.
- **Assessments.** One practical question added to each checkpoint (read numbers, find a leakage bug, diagnose training, estimate memory,
  name a defence, defend a release decision): 32 questions in total.
- **Older Applied Maths examples** are shown one sentence per numbered line (240 examples). Layout only; wording and numbers unchanged.
- **Maths moment placement.** 25 moments moved from after "Related concepts" to the step they belong to.
- **C# samples are now also run**, not only compiled, where that is possible without a model, a service or data.
- Static checks now also require the source-check section and two linked sources on every case, and the starter section on every capstone.

Still open after round 2: lesson-by-lesson teaching review; rewording or trimming the older maths topics; the six unopened sources; roadmap
redesign; diagram audit; separate progress for exercises; quiz retry flow; feedback link; screen reader, other browsers, phones, axe and
Lighthouse; PyTorch, FastAPI, MLflow, LangGraph and live model calls; the migration pack.

## Search ranking fixes, 2026-11-26

Real results on this date, on the final text: build 131 pages; `check:maths` 1012 calculations, 0 problems; static checks passed on the default
build and on the clean-address build (`SITE_URL` with `CLEAN_URLS=on`); browser tests in Microsoft Edge 141 of 141; local IIS deploy done and
smoke test passed (pages 200, unknown page 404, security headers present). Run earlier the same day, before four descriptions were reworded:
static checks on the advertising build (made-up ids) and with `SITE_URL` only, `check:sims` (13 simulations agree) and the diagram check
(529 diagrams, 0 problems). In the browser, on the clean-address build: 130 internal links from ten pages answered 200 with no `.html`;
search results, a featured lesson link and a 360 px home page worked; no console errors.

New static checks: titles at most 60 characters, descriptions 50 to 160, six featured lesson links, and in clean-address builds no internal
link ending in `.html`.

Not done: nothing measured on the live site (not published yet); no speed (Core Web Vitals) measurement; the effect on Google ranking is unknown.

## SEO and GEO audit fixes, 2026-11-30

Real results on this date: build 131 pages; `check:maths` 1012 calculations, 0 problems; diagram check 529 diagrams, 0 problems; `check:sims`
13 simulations agree; static checks passed on the default build, the clean-address build, a build with `SITE_URL` only and the advertising
build (made-up ids); browser tests in Microsoft Edge 141 of 141; local IIS deploy and smoke test passed (pages 200, unknown page 404,
security headers present, no HSTS on the local copy). The new static checks were tried against two deliberate faults and reported both. In the
browser, on a clean-address build: the expected structured data types on six pages, the logo, the About wording and one new lesson opening;
no console errors.

Changed: structured data (Organization, ItemList, Article, DefinedTermSet, capstone LearningResource, lesson `teaches` and `image`),
`llms.txt` (cheat sheet count, case studies, capstones), a defining first sentence in 16 lessons, About page dates and wording, and a one-day
HSTS header for https builds.

Not done: no check with Google's Rich Results Test or another outside validator; nothing measured on the live site (not published yet); the
16 new sentences have had no independent subject review.

## Source links for 22 lessons, 2026-11-30

Real results on this date: `check:links` 118 sources, 112 ok, 2 moved and 4 blocked (the same six older sources as before; all 43 new ones ok);
build 131 pages; static checks passed on the default, clean-address and advertising builds; `check:maths` 1012 calculations, 0 problems; diagram
check 529 diagrams, 0 problems; `check:sims` 13 simulations agree; browser tests in Microsoft Edge 141 of 141; in the browser at 360 px, all 22
lessons show the "Further reading (optional)" box (48 links), no sideways scroll on the page checked and no console errors; local IIS deploy and
smoke test passed. All 73 lessons now have at least one outside source link.

Each new page was opened and checked for its topic words before it was registered. That is not a subject review: nobody checked that each source
supports every statement in its lesson. Some lessons are covered only in part (for example no new source for genetic algorithms or the Kalman filter).

## Small audit items, 2026-11-30

Real results on this date: `check:links` 119 sources, 113 ok, 2 moved and 4 blocked (the same six older sources), including the new Cloudflare
privacy policy; build 131 pages; static checks passed on the default, Cloudflare-style and advertising builds; the new checks reported a changed
script with an old fingerprint and a privacy page that did not name Cloudflare (a third trial, a missing icon file, was not run); `check:maths`
1012 calculations, 0 problems; diagram check 529 diagrams, 0 problems; `check:sims` 13 simulations agree; browser tests in Microsoft Edge 141 of
141. In the browser on a Cloudflare-style build: all seven scripts and style sheet of a lesson loaded with fingerprints (the search text too),
the search showed results, the simulation controls appeared, `favicon.ico` answered, no console errors. Local IIS deploy and smoke test passed
(no HSTS and no year-long caching on the local copy).

Not done: the year-long caching itself is applied by Cloudflare, so it can only be checked after publishing; L6 left open on purpose; L3 needs
the Cloudflare dashboard.

## Concept animations, Phase 0, 2026-12-01

New browser checks (section 12n of tests/e2e.mjs) on `lessons/app-llm-api`: the tabs (Boxes, Visual, Animated) and the remembered choice;
Next, Previous and the arrow keys; the counter, the current step in the list and the spoken line; scenario switching; Play and Pause; the dot moving
under the site's real CSP (served by scripts/serve.mjs); one animation playing at a time; no text outside or on top of other text in any animated
picture; no sideways page scroll at 320, 390 and 768 px; reduced motion (the dot jumps); and the page with scripts turned off (every scenario and its
steps readable, no dead controls). Static checks accept two or three tabs and require a step list, a picture title and `assets/anim.js` wherever an
Animated tab exists. Screenshots were reviewed by eye at 1440 px light, 1280 px dark and 390 px. Not done: a screen-reader session and Firefox or Safari.

## Concept animations, all phases, 2026-12-01

`npm run check:anims` parses every animation block and checks it against its scene (scenarios and step counts, positions inside the picture).
New browser checks: the Animation gallery (every hand-made animation listed by part, sidebar link), a gallery link opening the right tab and scrolling
to it, the side-panel list opening the right animation, and a pass that steps to the end of all 129 scenarios of the 81 hand-made animations and fails
on any text outside its picture or overlapping other text. During development every step of every scene (about 620 states) was also checked for overlap,
and about 30 scenes were reviewed by eye from screenshots. The old two-tab test now expects a third "Animated" tab, because diagrams gained one on purpose.
Not done: a screen-reader session, Firefox and Safari runs, an independent subject review of the scene content.

## Cloudflare Web Analytics and deployment addresses (SEO-02 M1, M2), 2026-12-02

- M1: Cloudflare already added its Web Analytics beacon to every page, and the CSP blocked it, so every page logged a console error. On the Cloudflare build only (`WORKERS_CI`), the CSP now adds exactly `https://static.cloudflareinsights.com` to `script-src`. Nothing else changed. In a test on 3 production pages, the beacon reported to the site's own `/cdn-cgi/rum`, so `connect-src` stays `'self'`. `privacy.html` gained a "Visit statistics" section, and the "no tracking" lines say "no cookies" on the Cloudflare build.
- M2: `wrangler.jsonc` sets `workers_dev: false` and `preview_urls: false`. Workers Builds has one trigger (branch `main`, `npx wrangler deploy`), and no repository file or workflow uses a workers.dev or preview address.
- Checks run: Cloudflare-mode build plus `test:static` passed (CSP as above). A default build plus `test:static` passed, with no outside origin. The new guard fails when the analytics origin is present in a non-Cloudflare build (tested). `check:maths` and `check:anims` passed. `test:e2e:edge` passed 166/166.
- Pre-deploy browser check: Edge loaded 3 production pages, desktop and Pixel 7, with the new CSP swapped in. In every case the beacon returned 200, `POST /cdn-cgi/rum` returned 204, there were 0 console errors and the site script ran. The beacon set no cookies and stored nothing except the site's own `aimlqp.v1`.

## Author and editorial policy (SEO-02 M3), 2026-12-02

- New pages: `author.html` (owner-approved wording in `src/data/author.mjs`, no photo, no advertisement) and `editorial.html` (research, sources, code and maths testing, AI assistance by Claude, reporting mistakes, limits). The About page names the author, keeps "no independent review by a second subject expert", and links to both pages. The footer gained "Editorial policy".
- Attribution: lessons have a "Created and maintained by" facts row, and capstones and cases have a "Created and maintained by" line. Both link to the author and editorial pages.
- Structured data: one Person (`<site>/author#person`) is the `author` of 73 lessons, 8 capstones and 11 cases and the `founder` of the Organization. A ProfilePage on author.html holds the full Person: name, jobTitle, description, knowsAbout and sameAs GitHub. Neither page gets `datePublished`. Both new pages have sitemap lastmod 2026-12-02, the day they were created.
- New sources `author-github` and `repo-issues`: `npm run check:links` returned 200 for both. The other sources' results are unchanged (115 ok, 2 moved, 4 blocked).
- Checks run:
  - Cloudflare-mode build plus `test:static`: passed (new checks: one Person @id and name, author on every lesson, capstone and case, ProfilePage, both pages in sitemap and llms.txt).
  - Default build plus `test:static`: passed.
  - `check:maths`, `check:anims`: passed.
  - `test:e2e:edge`: 170/170. Console and contrast pass in light and dark on both new pages; no sideways scroll from 320 to 1440 px; the attribution link and the editorial statements are tested.

## Accurate sitemap and structured-data dates (SEO-02 M4), 2026-12-04

- `src/data/page-dates.mjs` decides every date, and the newest-lesson fallback is gone. Sitemap: **108 URLs with a verified lastmod**, **25 without**. Those 25 are the home page, catalogues, part pages and tools.
- Dates and evidence:
  - 73 lessons: `updated: 2026-12-01`, when PR 23 (49ec29e) added animations to every lesson.
  - animations: 2026-12-01 (created by PR 23).
  - author and editorial: 2026-12-02.
  - 13 cheat sheets: 2026-11-24 (PR 13, PR 15).
  - 11 cases and 8 capstones: 2026-11-20. That is the first successful Cloudflare build (Worker and zone also created that day, per the Cloudflare API). Their content last changed on 2026-11-16 (70c3af3). Later edits were metadata or furniture only.
- Case pages show "Published on this site … Content last changed …", and their Article markup carries the same `datePublished` and `dateModified`.
- Checks run:
  - `npm run test:dates`: passed. It checks valid ISO dates, no future dates, evidence for each date, no fallback dates, and that changing one lesson moves only that lesson's date.
  - `test:static`: passed. Every sitemap lastmod must equal the expected value; lesson and case structured data and visible case dates must match it. Tested by tampering: a fallback date added to /lessons was rejected.

## M4 refinements and contextual internal links (SEO-02 M5), 2026-12-04 (local only, not committed or deployed)

Under the owner's release policy of 2026-12-04, this work stays in the local working tree on `seo-02-m4-dates`. PR 26 stays open, and nothing is committed, pushed or deployed to production.

**M4 refinements**
- `src/data/page-dates.mjs` lists every case, capstone and cheat sheet by hand, so a new one gets no date until a verified date is added.
- `pageModified()` no longer falls back to `reviewed:`; a lesson without `updated:` has no lastmod.
- `updated:` may now be earlier than `reviewed:` (the build check in `markdown.mjs` only rejects bad or future dates).
- `tests/dates.test.mjs` checks four things: a later review leaves lastmod unchanged; there is no reviewed fallback; new pages inherit no date; no stale entries remain. The 108 verified dates stay as they were (19 at 2026-11-20, 13 at 2026-11-24, 74 at 2026-12-01 = 73 lessons + animations, 2 at 2026-12-02). No document claimed 74 lessons.

**M5: contextual links**
- `src/data/link-map.mjs` is one reusable map. It has the parts each cheat sheet covers, the lessons and capstone behind each company case, and the topics that already have search visibility, which are listed first.
- Everything else is derived from existing data: cheat-sheet panels, capstone prerequisites and lesson simulations. The build fails on an unknown or missing id.
- Lesson side panel: a compact "Related resources" card with up to 3 cheat sheets, 2 capstones and 3 company cases, plus a link to the Animation gallery.
- Part pages: "Quick reference" (that part's cheat sheets) in the "At a glance" box.
- Cheat sheets: "Practise and apply" with part pages, up to 4 simulations, capstones and company cases.
- Case pages: "Learn the concepts behind it", with the lessons and the capstone that rebuilds the pattern.
- Capstones: "Companies using a similar pattern".
- The roadmaps page links to roles, and the simulation lab links to the Animation gallery.
- Three panels now also cite lessons they summarise: reinforcement learning value and policy methods, clustering, and how embedding models are trained.
- No page dates were changed: these are navigation links, not content changes.
- `npm run audit:links` (`scripts/audit-links.mjs`, also in `npm test`) counts links inside `<main>`. It fails on broken links and orphans (pages with no link from another page's main text) and reports targets repeated more than 3 times on one page.

| Measure (default build) | Before | After |
|---|---|---|
| Internal links, whole pages | 16,740 | 17,163 |
| Internal links in main text | 2,767 | 3,190 |
| Broken links | 0 | 0 |
| Orphans (main text) | 2 (animations, roles) | 0 |
| Pages linking each cheat sheet (main text) | 1 each (cheatsheets.html only) | 6 to 22 (ml 22, deep-learning 17, apps 15, llm 15, checklist 13, metrics 11, llm-maths 9, rag-agents 9, algorithms 8, production 8, big-picture 7, data 6, hardware 6) |

- Repeated targets: 70 before, 72 after. All of them are existing patterns: glossary terms, maths map rows, part-page term links, roadmap checkpoints, and per-panel "Learn more" links on cheat sheets. The 2 new ones are cheat-sheet simulation links to a lesson that the panels already cite.

**Checks run**
- Default build, `test:static`, `audit:links`: passed.
- Cloudflare-mode build (`WORKERS_CI=1 SITE_URL=…`), `test:static`, `audit:links`: passed (133 sitemap URLs, 108 with lastmod).
- `test:dates`, `check:maths`, `check:anims`: passed.
- Mobile (375 px) and desktop checks in the preview: no sideways scroll on a lesson, cheat sheet, capstone or part page.
- `test:e2e:edge`: 170/170.

## SEO-03A: reinforcement learning lessons, 2026-12-04 (local only, not committed or deployed)

The full report, with Search Console evidence, is in `docs/audits/SEO-03A_RL_REPORT.md`. It is untracked on purpose, because it quotes search figures.

- **dl-rl:**
  - Answer-first definition, with agent, environment, state, action, reward, policy, return and episode defined.
  - A table comparing reinforcement learning with supervised and unsupervised learning.
  - Q-learning step by step, with pseudocode.
  - The two method families, with links to the follow-up lessons and the cheat sheet.
  - When reinforcement learning fits, and its limits.
- **dl-rl-value:**
  - The Bellman equation, value iteration and policy iteration.
  - A new maths moment and a new diagram.
  - A table comparing four value methods.
  - Python and C# programs extended with value iteration and policy iteration.
- **dl-rl-policy:**
  - An actor-critic maths moment.
  - REINFORCE from sampled episodes.
  - A table comparing policy-based and value-based methods.
  - PPO in practice: the Stable-Baselines3 defaults and a CartPole sketch, labelled as not run.
  - Python and C# programs extended with sampled REINFORCE and an actor-critic step.
- **Metadata:**
  - New H1 for all three lessons.
  - New search title for dl-rl-value.
  - New descriptions for all three.
  - URLs unchanged.
  - `updated: 2026-12-04` on all three; `reviewed` unchanged.
- **Other changes:**
  - Glossary: Bellman equation, Value iteration, Policy iteration, REINFORCE (290 terms).
  - Sources: `spinningup-intro`, `spinningup-kinds`, `sb3-ppo`.
- **New regression tests for the M5 blocks:**
  - `tests/static-checks.mjs`, for every lesson, case and cheat sheet: a "Related resources" card with 1 to 3 cheat sheets, at most 2 capstones and 3 cases; "Learn the concepts behind it" on each case; "Practise and apply" on each cheat sheet.
  - `tests/e2e.mjs` block 12y: card content and limits, links open, keyboard toggle and focus, the cheat sheet block with reinforcement learning first, case and capstone cross-links, and no sideways scroll at 320, 390 and 1280 px.

**Checks run**
- Python: `rl_value.py` and `rl_policy.py` executed. The quoted outputs are copied from those runs.
- C#: compiled and ran with the .NET SDK. The output matches the Python output line by line.
- `npm run verify:code`: C# 83 compiled, 0 failed; Python 33 ran, 44 syntax only, 0 syntax errors; example programs 47/47 ran.
- `npm run check:links`: 118 ok, 2 moved, 4 blocked, 0 failed. The new sources returned 200.
- `check:maths`: 121 maths moments, 1,028 calculations, 0 problems. `check:anims` and `check-diagrams dl`: passed.
- `test:dates`: passed. There are still 108 dated pages: 3 at 2026-12-04 and 71 at 2026-12-01.
- Default build plus `test:static` plus `audit:links`: passed (0 broken links, 0 orphans).
- Cloudflare-mode build plus `test:static`: passed.
- Mobile at 375 px in dark mode and desktop in light mode: checked in the preview, no sideways scroll. The contrast check in the e2e run covers every page in both themes.
- `test:e2e:edge`: 176/176 (170 before, plus the 6 new contextual-link checks).

## SEO-03B: AI company case studies, 2026-12-04 (local only, not committed or deployed)

The full report, with Search Console evidence, is in `docs/audits/SEO-03B_CASE_STUDIES_REPORT.md`. It is untracked on purpose, because it quotes search figures.

- **Pages:** /cases/github-copilot, /cases/morgan-stanley and /cases/intercom-fin. No new pages.
- **New sections on each:**
  - "In short", an answer-first summary.
  - "How the results were measured, and their limits".
  - "Educational architecture, explained", with a diagram labelled as written for this guide and notes on security, IP or privacy, and cost.
  - "Try it in Python and C#".
- **Rewritten from the sources (read 2026-12-04):** the facts box, the results (each with source, date and caveat) and the source check (now dated).
- **Maths moments:**
  - Copilot: time saved from the published averages.
  - Intercom: involvement, resolution and automation rates on a made-up month.
  - Every step is checked by the build.
- **Metadata:**
  - New H1, search titles (53 to 55 characters) and descriptions.
  - The structured data headline equals the H1.
  - URLs and canonical tags unchanged.
  - `modified: 2026-12-04` in page-dates.mjs; `published` stays 2026-11-20.
- **Sources:** `copilot-accenture`, `copilot-context`, `copilot-code-ref` (the final address after a redirect), `copilot-security-paper` and `intercom-metrics`. The `ms-openai` title was updated to the page's current title.
- **Code:**
  - `src/content/cases/<id>.md` holds the markdown parts, loaded by `src/data/cases.mjs`; an `@include` line copies in the example program.
  - `casePage` renders the optional parts; `CASE_CHECKS` accepts `{ date, text }`.
  - The examples are in `examples/case-studies/`: `copilot_study.py`, `ms_permission_rag.py` and `fin_metrics.py`, with C# twins in `copilot/`, `permission-rag/` and `fin-metrics/`.
  - All three Python programs were added to `run-examples.mjs` and `verify-code.mjs`.

**Checks run**
- Python: all three programs executed, and the quoted outputs are copied from those runs. `ms_permission_rag.py` fails one of its six evaluation items on purpose. Word overlap cites a permitted but wrong document; there is no leak. The page explains this.
- C#: all three compiled and ran (net10.0, by hand, because `verify:code` covers only lesson code). Each prints exactly the same lines as its Python program (checked with `diff`).
- `npm run check:links`: 129 sources: 123 ok, 2 moved, 4 blocked, 0 failed. The new sources returned 200.
- `check:maths`: 0 problems. `check:anims` passed. `test:dates`: passed with 108 dated pages.
- Default build plus `test:static` plus `audit:links`: passed (0 broken links, 0 orphans).
- Cloudflare-mode build (`WORKERS_CI=1`, `SITE_URL` set) plus `test:static`: passed. The sitemap lastmod and dateModified are 2026-12-04.
- Preview at 375 px in dark mode and at desktop width in light mode: no sideways scroll on the three pages.
- `test:e2e:edge`: 176/176 passed.
- Local IIS deploy (`scripts/deploy.ps1`): the three case pages returned 200 with the new H1 at http://localhost:8091/.

## SEO-03C: LoRA, fine-tuning and embeddings, 2026-12-04 (local only, not committed or deployed)

The full report, with Search Console evidence, is in `docs/audits/SEO-03C_LORA_EMBEDDINGS_REPORT.md`. It is private and Git-ignored.

- **Pages:** /lessons/llm-finetune, /projects/c08-lora-finetune, /lessons/app-embeddings and /lessons/llm-embed-train. No new pages; URLs and canonical tags unchanged.
- **llm-finetune:**
  - New sections: full fine-tuning against PEFT; rank, `lora_alpha` and target modules (PEFT defaults); training memory against inference memory; data checks; evaluation and overfitting.
  - Two new maths moments.
  - `examples/lora-budget/lora_budget.py` and its C# twin, with the executed output.
  - The TRL and PEFT training code is labelled not run, with the versions it was checked against.
  - New H1: "LoRA and QLoRA fine-tuning explained: from SFT to preference tuning".
- **c08-lora-finetune:**
  - "In short" and an eight-part step-by-step guide: prerequisites, model and data, configuration and pinned versions (not tested together), workflow, executed base-against-tuned scoring, adapter save and load (not run), hardware limits and troubleshooting.
  - The starter now runs `lora_budget.py` (dated 2026-12-04).
- **app-embeddings:**
  - A table and a maths moment comparing cosine similarity, dot product and Euclidean distance.
  - New sections on normalising, the limits of vector search, and the link to RAG.
  - `examples/embed-search/semantic_search.py` and its C# twin, which run with no model.
- **llm-embed-train:**
  - New sections: hard negatives, training objectives (InfoNCE, triplet, CoSENT), retrieval metrics (recall@k, MRR, nDCG) and practical limits.
  - Two maths moments.
  - `examples/embed-train/retrieval_metrics.py` and its C# twin.
- **Metadata:**
  - New search titles for c08 and app-embeddings.
  - New descriptions for all four pages.
  - `updated: 2026-12-04` on the three lessons; `modified: 2026-12-04` for c08. Still 108 dated pages.
- **Sources:** `peft-lora-ref`, `peft-quant`, `hf-transformers-peft`, `trl-sft`, `qlora-paper`, `sbert-docs`, `sbert-losses` and `sbert-eval`.
- **Safeguards:**
  - `verify-code.mjs` compiles and runs every C# twin in `TWIN_PAIRS` (the three cases and the three new programs) and fails unless it prints exactly what its Python program prints.
  - `npm run verify:cases` runs only the twins.
  - The example runners now list each program separately. A multi-file entry had been running only its first file.
  - `.gitignore` and `scripts/package.mjs` exclude the private Search Console reports.
  - Shared `src/lib/parts.mjs` loads the case and capstone markdown parts.

**Checks run**
- Python: the three new programs were executed. Every quoted output was copied in from a real run.
- `npm run verify:cases`: 6/6 twins compiled, ran and printed identical output. In a negative test, a changed C# line gave "output DIFFERENT" and exit code 1.
- `npm run extract:code`, then `npm run verify:code`: C# 86 compiled, 0 failed; Python 36 ran, 44 syntax only, 0 syntax errors; example programs 53/53 ran.
- `npm run check:links`: 137 sources: 130 ok, 2 moved, 4 blocked, 1 failed. The failure is the existing `whisper` source (HTTP 504, a server error). All new sources returned 200.
- `check:maths`: 126 maths moments, 1,052 calculations, 0 problems. `check:anims` passed. `test:dates`: passed with 108 dated pages.
- Default build plus `test:static` plus `audit:links`: passed (0 broken links, 0 orphans).
- Cloudflare-mode build plus `test:static`: passed. The sitemap lastmod is 2026-12-04 for the four pages.
- Git ignore: all five private reports are ignored, no tracked file matches the new rules, and `git add -A --dry-run` lists no private report.
- Preview at 375 px in dark mode and at 1024 px in light mode: no sideways scroll on the four pages.
- `test:e2e:edge`: 176/176 passed.
- Local IIS deploy: the four pages and a case page returned 200 with the new titles at http://localhost:8091/.
- Not run: training, QLoRA loading and adapter loading (no GPU or PyTorch; no model downloads without approval).

## SEO-03D: machine learning algorithms and time-series forecasting, 2026-12-04 to 2026-12-07 (local only, not committed or deployed)
Pages: lessons/ml-algorithms and lessons/ml-timeseries. They were chosen from Search Console evidence; the figures are in the private report.
- **Refinements:**
  - Both example runners now read one list, `scripts/example-runs.mjs`. `checkRuns()` stops a run when a program is hidden among the arguments; it was negative-tested.
  - refreshers and sim-tokens each had a second program that never ran. Both are fixed.
  - check-links: 3 tries per address, and a new `temporary` result for 5xx answers and timeouts.
  - The LoRA lesson and the c08 capstone now say plainly that the output is weights-only and not a benchmark.
  - The ZIP exclusions were emulated, because zip is missing on this machine (release gate).
- **Content:**
  - ml-algorithms: types of learning, a 9-algorithm table, a decision guide and a maths moment.
  - ml-timeseries: cycles, a methods table with ARIMA, SARIMA and Holt-Winters, leak-free lag features, and error measures with a maths moment.
  - New twin: `examples/forecasting` (Python standard library and C#, identical output).
  - 20 new registered sources.
- **Interrupted run:** the first `npm run verify:code` (2026-12-04) stopped after 28 of 87 C# compiles when the previous session ended. It recorded no failure, and it is **not** counted as passed. It was rerun in full on 2026-12-07.
- **verify:code:**
  - C# 87 compiled, 0 failed.
  - Python blocks: 37 ran, 46 syntax only, 1 fragment, 0 syntax errors.
  - Example programs: 56/56 ran.
  - Twins: 7/7 identical, including the new forecasting twin.
  - Lesson C# that is compiled but not run, because it needs data or a model, is unchanged in kind. For example, ml-timeseries Program.cs (ML.NET SSA) has no data in the snippet.
- **test:examples:** 56 programs ran, exit 0 (was 53 before the refreshers and sim-tokens split, plus the forecasting program).
- **Content checks:**
  - check:maths: 128 maths moments, 1,063 calculations, 0 problems.
  - check:anims passed.
  - test:dates: 108 dated pages, no fallback dates.
- **check:links (2026-12-04):** 157 sources: 148 ok, 2 moved (old), 4 blocked (old), 3 temporary (sbert.net timeouts), 0 failed. All 20 new sources are ok.
- **Cloudflare build** (`WORKERS_CI=1`, `SITE_URL` set): built, and test:static passed (151 registered sources, 0 unregistered). The sitemap lastmod is 2026-12-04 for both lessons.
- **Default build:** test:static passed. audit:links: 0 broken, 0 orphans.
- **Preview** (2026-12-04): no horizontal scroll at 375 px on both pages, light and dark themes checked; desktop dark checked.
- **test:e2e:edge** (2026-12-07): 176/176 passed.
- **Local IIS:** `scripts/deploy.ps1` exit 0. http://localhost:8091/, /lessons/ml-algorithms.html and /lessons/ml-timeseries.html returned 200 with the new H1s.
- **Not run:** the statsmodels and scikit-learn sketches (statsmodels not installed), and a real `zip` package run (no zip on this machine; release gate).

## SEO-03E: consolidated content quality review, 2026-12-07 (local only, not committed or deployed)

An automated and author-side review of the 12 pages optimised in SEO-03A to SEO-03D. It is not an independent subject-expert review.

**Corrections**
- Six stale code labels: the technique snippets in dl-rl (epsilon_greedy.py, EpsilonGreedy.cs), llm-finetune (qlora_dpo_rlhf.py, TuningIdeas.cs) and ml-algorithms (bagging_demo.py, BaggingDemo.cs) said "not run", but `npm run verify:code` on 2026-12-07 ran them. Titles and `code:` lines now say so. `npm run extract:code` changed only the header comments of the extracted files.
- Capstone pages: the `LearningResource` node now carries `datePublished` and `dateModified` from `PAGE_DATES`, and the page shows the same dates visibly (the line used on case pages), so sitemap, structured data and visible text agree.
- Sources: John Deere press release moved (address updated); Docker "Get started" is now "Docker Learn" (address and title updated). `npm run check:links`: 157 sources, 153 ok, 4 blocked (bot protection; check by hand, not broken), 0 temporary, 0 failed.

**Checked, no change needed:** all 19 quoted output blocks on the 12 pages match fresh runs; GPU memory, forecasting leakage and company-fact wording; no duplicate titles or descriptions; canonicals; private reports git-ignored; no credentials in the working tree (only the documented placeholder publisher id); no horizontal scroll at 320 px (dark) and 1920 px (light).

**Validation (actual):** extract:code, build, check:maths (1,063 calculations, 0 problems), check:anims, test:dates (108 dated pages), test:static and audit:links (0 broken, 0 orphans) passed; Cloudflare build (`WORKERS_CI=1`, `SITE_URL`) plus test:static passed after the capstone visible-date fix; test:e2e:edge 176/176. No executable code changed, so the 2026-12-07 verify:code result is reused (C# 87 compiled, 0 failed; 7/7 twins; 56/56 example programs). Local IIS redeployed; smoke test 200 for home, a capstone and a lesson, 404 for a missing page.

**Release gate:** `zip` is not installed on this machine, so `npm run package` was not run; the exclusion list was only emulated. A real package run remains a mandatory release step.

## SEO-04A: practical tutorials and the ML.NET forecasting tutorial, 2026-12-07 (local only, not committed or deployed)

**What changed**
- New tutorial category: `tutorials.html` (index) and `tutorials/mlnet-time-series-forecasting.html`. Metadata in `src/data/tutorials.mjs`, text in `src/content/tutorials/`, rendered by `tutorialsIndex()` and `tutorialPage()` in `src/pages/pages.mjs`. Practice sidebar link, `tutorial:` link scheme, llms.txt section, TechArticle structured data with visible dates (PAGE_DATES), breadcrumbs, search title and description.
- Links back: ml-timeseries lesson text and side panel ("Practical tutorials"), capstone c02-forecast ("Practical tutorials for this project").
- Program: `examples/mlnet-forecasting` (net10.0, Microsoft.ML 6.0.0, Microsoft.ML.TimeSeries 6.0.0), made-up 112-day series, chronological split, two baselines, window chosen on validation days, MAE and RMSE, 95% bounds, save and load, 7-day forecast.
- Verification: `verify:code` and `verify:cases` build and run the project and fail unless the 7 quoted output blocks appear in the real output; the build fails if a C# line on the page is not in the program.
- Sources added: ForecastBySsa API reference, the ML.NET forecasting code sample, the Microsoft.ML.TimeSeries NuGet page (all ok in check:links).
- Tests: `tests/dates.test.mjs` now knows tutorial pages and expects 109 dated pages (was 108; the tutorial is the new one). `tests/e2e.mjs` has 6 tutorial checks and two tutorial pages in the key page list.

**Measured results (made-up data, one test fortnight):** seasonal naive MAE 6.50; ML.NET SSA with window 21 (chosen on validation, MAE 4.21) MAE 3.91, RMSE 4.75; window 7 does worse than the baseline on validation (11.42 vs 8.07); 11 of 14 actual values inside the 95% bounds; reloaded model gives the same forecast. Output identical across repeated runs.

**Validation (actual):** verify:cases: tutorial compiled, ran, quoted output identical; 7/7 twins identical (C# 87 compiled, 0 failed; 56/56 programs from the last full run). Default build 136 pages; check:maths 1,063 lesson calculations, 0 problems (the tutorial's maths moment is evaluated by the build); check:anims passed; test:dates 109 pages; test:static passed; audit:links 0 broken, 0 orphans; Cloudflare build + test:static passed; test:e2e:edge 182/182. check:links: 160 sources, 153 ok, 4 blocked, 3 temporary (sbert.net timeouts), 0 failed.

**Open:** the tutorial's `published` date is the day it was written (2026-12-07); set it to the production release date at the final release. `npm run package` still not run (zip missing).

## SEO-04B: local LLM vs API cost and the generative AI lifecycle tutorials, 2026-12-07 (local only, not committed or deployed)

**Publication-date safeguard:** pages written but not yet live carry `created`, `modified` and `pending: true` in `PAGE_DATES`, and no `published`. They show only "Content last changed" and their TechArticle has `dateModified` but no `datePublished`. The three tutorials are pending. `RELEASE=1 npm run test:dates` fails until each gets its real publication date (checked: fails as intended); a normal run reports "Pending publication (release gate): 3 pages". The verified dates of all other pages are unchanged.

**New pages:** `tutorials/local-llm-vs-cloud-api-cost` and `tutorials/generative-ai-project-lifecycle` (138 pages in total). Each has an answer-first summary, objectives, prerequisites, level, steps, diagrams, a maths moment checked by the build, related pages, sources and a verified-code pill. Links back: llm-local and s-lifecycle (text and side panel), llm-hardware, ops-scale, app-rag, app-evals, ops-mlops and ops-monitoring (side panel), capstones c07 and c04, and the two tutorials link each other.

**Code:** `examples/llm-cost` (cost per request, memory fit, monthly cost, break-even, payback, cumulative cost; made-up prices) and `examples/genai-eval` (release gate on 12 made-up evaluation cases), each a Python program with a C# twin in `TWIN_PAIRS` and in `scripts/example-runs.mjs`. Tutorial examples may now be twins (`example.twin`, `example.files`). Every Python and C# line on a tutorial page must exist in its program. The tutorial splitter now ignores `## ` inside fenced blocks.

**Sources:** 8 added (OpenAI Batch API, Anthropic pricing, Azure OpenAI pricing, Hugging Face GGUF, OpenAI accuracy guide, NIST AI 600-1, Microsoft Foundry observability, Microsoft RAG design guide). Pricing mechanisms (separate input and output prices, cached input, 50% batch discounts) were checked on the providers' pages on 2026-12-07. No provider per-token price is quoted; all worked prices are labelled as made up. The Azure pricing page moved and its address was updated.

**Validation (actual):** verify:cases: 9/9 twins identical, all 3 tutorial outputs identical (C# 87 compiled, 0 failed); test:examples: 58 runs, 148 files compiled, 0 failures; build 138 pages; check:maths 1,063 lesson calculations, 0 problems (tutorial maths moments evaluated by the build); check:anims passed; test:dates 111 dated pages, 3 pending; test:static passed; audit:links 0 broken, 0 orphans; check:links 168 sources: 164 ok, 4 blocked, 0 failed. Intended test changes: dated-page count 109 to 111, and the tutorial browser checks now cover all three tutorials (pending dates instead of two visible dates). test:e2e:edge 185/185 on the final run. Two earlier runs had 184/185, because the mobile drawer check read the drawer mid-slide (a fixed 260 ms wait after a 0.2 s transition). The test now polls every 50 ms, for up to 1.5 s, until the unchanged closed-state condition holds; no assertion was loosened. The Cloudflare build and test:static passed: the 3 tutorials are in the sitemap and llms.txt, with `dateModified` and no `datePublished`. No private files are in dist. Local IIS was deployed; smoke test 200 for the home page, the tutorials index, both new tutorials and llm-local, and 404 for a missing page.

## SEO-04C: model registry and causal inference tutorials, 2026-12-07 (local only, not committed or deployed)

**New pages:** `tutorials/model-versioning-and-registry` and `tutorials/causal-inference-ab-testing` (140 pages in total). Both are pending publication: `created` and `modified` 2026-12-07, no `published`, no `datePublished`. Links back: ops-mlops and ml-causal (text and side panel), ops-serving, ops-monitoring, ops-data-debt, ml-evaluation and ml-bayes (side panel), capstone c01-churn, and the two tutorials link each other.

**Code:** `examples/model-registry` (a simplified educational registry: immutable versions, lineage, SHA-256 checksums, a multi-criteria gate, champion and candidate aliases, rollback, tamper detection, audit trail; not a replacement for MLflow) and `examples/causal-ab` (sample size, A/B test with a 95% interval and z-test, a too-small test, difference-in-differences, misleading before/after and after-only comparisons, pre-trends and a placebo check). Both are Python programs with C# twins in `TWIN_PAIRS` and `scripts/example-runs.mjs`. The MLflow snippet is syntax-checked and labelled not run; the tutorial line guard now skips only blocks titled "not run".

**Sources:** 6 added and read on 2026-12-07 (MLflow Model Registry and its workflow page, Azure Machine Learning model management, NIST e-Handbook 7.2.4.1 and 7.3.3, Cunningham's difference-in-differences chapter). MLflow stages are deprecated since 2.9.0, so the tutorial uses aliases and tags. The World Bank DIME page returned 403 to automated fetching and was not registered.

**Validation (actual):** verify:cases 11/11 twins identical, 5/5 tutorial outputs identical (C# 87 compiled, 0 failed); test:examples 60 runs, 150 files compiled, 0 failures; build 140 pages; check:maths 1,063 lesson calculations, 0 problems (tutorial maths evaluated by the build); check:anims passed; test:dates 113 dated pages, 5 pending, `RELEASE=1` fails as intended; test:static passed; audit:links 0 broken, 0 orphans; check:links 174 sources: 170 ok, 4 blocked, 0 failed; Cloudflare build and test:static passed (sitemap, llms.txt, `dateModified` without `datePublished`); no private files in dist; test:e2e:edge 189/189 on the first run. Intended test changes: dated-page count 111 to 113; tutorial browser checks cover 5 tutorials. Drawer assertions are unchanged. Local IIS deployed; smoke test 200 for the home page, the tutorials index, both new tutorials, ops-mlops and ml-causal, and 404 for a missing page.

**Release gates:** set the real publication date of all 5 tutorials at go-live; run `npm run package` (zip missing).

## DEV-AI-REL-02C: corrective review of pull request 31, 2026-12-18 (not merged or deployed)
Corrections after the owner's independent review, on branch `release/structured-outputs-history`.
- Context budget (Python and C#): trimming now keeps 30 estimated tokens for one retry note besides the 60 for the answer; the retry note is shortened to fit that room; every request is checked against the limit before the model call; a question that cannot fit even with no history is not sent, not stored, and gets a clear "too long" answer. The application's retry note is now a system message, so customer text that starts with the same words is read as a question; the simulated model no longer fails when no user message remains, and it takes order numbers only from user messages.
- Factual correctness: for any reply about an order, the customer sees a sentence built from the order record; the model's free text is checked for dates, status words and order numbers, and any conflict is logged. A status field that contradicts the record still falls back. The lesson's failure table, worked-example text, excerpts (`trimmed`, new `record_text`), a Note on the limits of the text check and two common mistakes were updated.
- New regression checks 15 to 20 in both programs: oversized question, retry inside the budget, user text that looks like a retry note, correct status with an invented delivery date, wrong facts in the free text, valid and authorized reply. Python 3.12.10: 20 of 20, exit 0; C# (.NET 10): no warnings, 20 of 20, output identical. Python mutation runs: removing the retry room fails check 16, removing the size guard fails 15, the old prefix filter fails 17, showing the model text fails 18 and 19.
- Lesson output excerpt (35 lines) compared with the real run: every line present, in order. `extract:code`: 89 Python and 90 C# files. `npm run verify:code` exit 0 (C# 90 compiled, 0 failed; Python blocks 42 ran, 46 syntax only, 0 syntax errors; example programs 63 of 63; all twins identical). `npm run test:examples`: 63 runs, 0 failures.
- Production-equivalent build: 154 pages, sitemap 153; `test:static`, `RELEASE=1 test:dates`, `audit:links` (0 broken), `check:maths`, `check:anims`, `check:sims` (13 agree), `test:calc` (259) and `test:package` (59) passed. `npm run test:e2e:edge` after the change: 230 of 230 (the lesson text changed, so the browser run was repeated; the layout audit was not repeated because only text inside one lesson changed and the e2e run checks sideways scrolling on every page at nine widths).
- `qa/progress-export.json` and `qa/roadmaps-print.pdf` are rewritten by every browser run (export timestamp, PDF bytes); the `main` versions were restored.

## DEV-AI-REL-02A/02B: Structured Outputs and Hardware Improvements release preparation, 2026-12-18 (not merged or deployed)
The owner accepted DEV-AI-01.4. Owner decisions: keep the `app-llm-api` address and search title; release the MCP hardware accuracy and phone-layout corrections together with it; no separate support-assistant tutorial yet; no social media edits; DEV-AI-01.5 not started.
- Diff against `main` (9da6f0c, unchanged on GitHub): only DEV-AI-01.4 content, the support-assistant example, the `sov` and `ctx` simulations, the hardware panel changes, tests, QA records and marketing documents. No Cloudflare, build or deployment configuration changed.
- Simulation coverage: `sov` and `ctx` had no explicit browser check before; both were added to the "all simulations start" check (now fifty-nine) and each got its own behaviour check with values printed by `examples/sim-apps/apps.py`. `npm run test:e2e:edge`: 230 of 230. The animation-count change (9 to 11) changes only the expected count; every animation interaction check is unchanged.
- Hardware panels on `app-llm-api`, `app-mcp` and both MCP tutorials at 360, 375 and 390 px in light and dark (Edge, local IIS on port 8092): 24 page loads, no clipped cell, no sideways scroll, no console error; Windows 11 shows "measured", macOS and Linux "expected compatibility", in words and colour.
- SEO: address, canonical and title equal production; the meta description now names structured JSON and conversation history (152 characters); one internal link added (prompt injection to `app-security`); `audit:links` 0 broken, 0 orphans; sitemap 153. Dates: publication dates unchanged; content dates moved only for `app-llm-api`, `app-mcp` and the two MCP tutorials. Production-equivalent build, `test:static` and `RELEASE=1 npm run test:dates` passed.
- Safety: no credentials, private reports, local paths, virtual environments or build output in the diff; marketing documents are not in `dist/`; the build and `npm run package` do not use the migration pack (the pack was not refreshed because its sync reads the original working folder, which stays untouched).
- Production unchanged at preparation time: Worker version 3f302cde-97cf-45a9-ac7c-83be16ade5b9 at 100%, deployment a8bfb8bc-eaad-41d9-a298-b5604c71c541; rollback target after this release: version 3f302cde.

## DEV-AI-01.4: structured outputs, conversation history and marketing synchronisation, 2026-12-18 (LOCAL_ONLY, not committed or deployed)
Branch `dev-ai-01.4-structured-outputs` from `main` at 9da6f0c. Nothing was committed, pushed, merged or deployed to production; only the local IIS preview on port 8092 was updated.
- Content: the existing lesson `app-llm-api` gained "Structured outputs in depth" (JSON mode against schema-constrained output, a JSON Schema contract, typed objects, a comparison with function calling and MCP, four checks on every reply, a failure table, bounded retry and fallback) and "Conversation history and the context window" (roles, stateless requests, sessions, a token budget maths moment, trimming, summaries, reset and deletion, privacy, prompt injection, and history against memory, RAG and agent state). No new page, as the inventory's GAP-01A plan says. Four new registered sources, five glossary terms, one new story animation and one new animated flow.
- Worked example `examples/support-assistant`: a simulated, rule-based model (not a real LLM), synthetic orders, offline and deterministic. Python 3.12.10: 14 of 14 checks, exit 0. C# (.NET 10, System.Text.Json only): builds with no warnings, 14 of 14, output identical to Python. Negative test: allowing three attempts instead of two makes checks 5 and 8 fail (12 of 14, exit 1).
- Simulations `sov` (checking a structured reply) and `ctx` (conversation history and the context window): calculations in `fnd.js`, Python twin in `examples/sim-apps/apps.py`; `npm run check:sims`: 13 simulations agree (fnd 58 lines). Token counts are labelled estimates (characters ÷ 4, rounded up), not tokenizer counts.
- Hardware panels: `os:` rows and the statuses expected and not tested added. The lesson and the three MCP pages now say Windows 11 measured, macOS and Linux expected compatibility (not tested). "Any laptop" and "any CPU" removed from every panel and lesson; the build now rejects those phrases and a measured operating system that the `tested:` line does not name (negative tests: all three rejected). The panel tables now stack into cards below 720 px (before, the status column was cut off at 375 px; this also affected the live pages).
- Checks run 2026-12-18 on this branch: `npm run verify:code` exit 0 (C# 90 compiled, 0 failed; Python blocks 41 ran, 46 syntax only, 0 syntax errors; example programs 63 of 63; all 15 twins output identical, including support-assistant); `npm run build` 154 pages (74 lessons); production-equivalent build (`WORKERS_CI=1`, `SITE_URL` set) with sitemap of 153 addresses and `npm run test:static` passed; `check:maths` 1068 calculations, 0 problems; `check:anims` passed; `test:dates` 126 dated pages passed (`RELEASE=1` passed too); `audit:links` passed; `test:calc` 259 checks; `check:links` 199 sources: 192 ok, 0 failed, 4 blocked and 3 temporary (all older sources; the 4 new ones answered 200); `test:package` 59 checks passed; `npm run test:layout` 1159 page loads, 0 problems; `npm run test:e2e:edge` 228 of 228 (see the note below for the one expected-count change). After the two fixes from the browser review (the stacked hardware tables and a shorter option label in the `ctx` simulation) the production-equivalent build, `test:static`, `check:sims`, `check:maths`, `check:anims`, `test:dates`, `audit:links`, `test:calc`, `test:e2e:edge` (228 of 228) and `test:layout` (1159 page loads, 0 problems) were run again and passed.
- Browser review (Edge pane, 2026-12-18): the lesson's new sections, both simulations (outcomes, model calls, challenge ticks) and the MCP tutorial panel at 375 px light and desktop dark. Production checked read-only: the live lesson does not yet have the new simulations and the sitemap still lists 153 addresses.
- Test change: the e2e animation check on `app-llm-api` expected 9 animations; the lesson now has 11 by design (the new story and the animated "Four checks" flow), so the expected count was changed to 11 with a comment. No check was removed or loosened.
- Local IIS preview: `scripts/deploy.ps1` to the second local IIS site (port 8092), `node tests/iis-render.mjs http://localhost:8092`: 292 checks on 28 addresses passed. Port 8091 still answers 200. Production was not touched.
- Marketing documents: website status and social status are separate columns; `docs/marketing/SOCIAL_POST_LOG.md` created (Post 06 published on Facebook and Instagram, owner statement; earlier posts not recorded); the three MCP briefs corrected (live addresses, hardware wording, one hook each); `docs/marketing/DEV_AI_01_4_MARKETING_BRIEF.md` written with website status LOCAL_ONLY and social status PLANNED. No post was published or scheduled.
- Not done: no screen-reader session; no run on macOS or Linux; no hosted-model run of the assistant.

## DEV-AI-REL-01F: release closure and marketing synchronisation, 2026-12-18 (documentation only)
- Documentation pull request from branch `docs/mcp-foundations-live`: marketing records set to LIVE_VERIFIED and ready for marketing, this report, IMPLEMENTATION_PROGRESS.md and the release plan. No website file changed.
- Build input audit: a traced production build (`WORKERS_CI=1`, `SITE_URL` set) opened only `scripts/build.mjs`, `src/**`, `public/**`, `qa/code-status.json` and example programs under `examples/**` (334 files). It opened nothing under `docs/`, no root Markdown file and no other `qa/` file.
- Same build before (main, 48f09b6) and after the documentation changes, each from a clean `git archive` of the tree: all 236 files in `dist/` are identical (compared by SHA-256), including sitemap.xml, llms.txt and _headers.
- Recommended Cloudflare production build watch path exclusions (owner to apply; nothing was changed): docs/*, migration-src/*, QA_REPORT.md, IMPLEMENTATION_PROGRESS.md, PROJECT_PLAN.md, CONTENT_SOURCES.md, DEPLOYMENT.md, README.md, CLAUDE.md, qa/e2e-results.json, qa/layout-audit.json, qa/zoom-results.json, qa/progress-export.json, qa/roadmaps-print.pdf, qa/print-lesson.pdf, qa/print-assessment.pdf, qa/bad.json. Includes stay `*`.

## DEV-AI-REL-01D: MCP Foundations production release, 2026-12-18
Pull request 29 was marked ready and merged with a merge commit (48f09b6, parents a7136db and 82097f6). Cloudflare build 05e31b30-b4ad-4c72-b1e2-83fc945f3e0a succeeded; Worker version 3f302cde-97cf-45a9-ac7c-83be16ade5b9 serves 100% of traffic in deployment a8bfb8bc-eaad-41d9-a298-b5604c71c541. Previous production and rollback target: version a308b1f1-9708-4a04-8e4c-b1a81417c7ce. No rollback was needed. Production checks the same day:
- All 153 sitemap addresses answered 200 (sitemap identical to the local production-equivalent build); each has a self-referencing canonical, one H1, no noindex and no ad code. Every `dateModified` equals the sitemap `lastmod`, and every structured date is shown as a visible `<time>`.
- The three new pages are live; the tutorials show published 18 December 2026 and changed 17 December 2026, the lesson shows changed 17 December 2026. All 73 site assets referenced by the pages answered 200.
- Microsoft Edge, 52 page loads (13 pages, light and dark, 1440 and 390 px): no console or CSP errors, no failed requests, no sideways scrolling or overflow, simulations start, animations advance, hardware panels and code shown, no author row in the lesson side panel.
- Security headers, 301 redirects (http, bare domain, `.html`), robots.txt and llms.txt correct; Cloudflare Web Analytics beacon loaded on every page and reports answered 204; `ads.txt` and the repository documents answer 404.
- Checks ran through Cloudflare's public address because this machine's DNS resolver returns addresses that time out (see IMPLEMENTATION_PROGRESS.md, maintenance backlog).

## DEV-AI-REL-01C.1: Cloudflare configuration closure, 2026-12-18 (not merged or deployed)
The owner turned off Cloudflare builds for non-production branches after the branch-preview command failed (`wrangler.jsonc` has no `previews` block; it was not changed). Read-only results on 2026-12-18:
- Cloudflare: one build trigger, `main` only (build `npm run build`, deploy `npx wrangler deploy`), modified 06:43 UTC today; `workers.dev` and preview URLs off. Production: deployment ff8d3fcc, version a308b1f1 at 100%, unchanged.
- GitHub pull request 29: draft, open, mergeable. `main` has no branch protection, required checks or rulesets; the stale red preview check on 58f4cb9 is not required.
- `RELEASE=1 npm run test:dates`: passed, 0 pending. Cloudflare-equivalent build (`WORKERS_CI=1`, `SITE_URL` set): exit 0, 154 pages, sitemap 153 addresses. `npm run test:static` with the same variables: passed.
- Marketing status unchanged: PENDING_RELEASE.

## DEV-AI-REL-01C: publication dates for the 2026-12-18 release, 2026-12-18 (branch release/mcp-foundations; not merged or deployed)
The owner chose 18 December 2026 as the release day. The three MCP pages now have `published: '2026-12-18'` in `src/data/page-dates.mjs`; their content dates stay 2026-12-17. Results on 2026-12-18:
- `RELEASE=1 npm run test:dates`: passed, 126 dated pages, 0 pending (the release gate is now open).
- Cloudflare-equivalent build (`WORKERS_CI=1`, `SITE_URL=https://www.aimlquickpath.com`): exit 0, 154 pages, sitemap 153 addresses (production has 150; the 3 new pages are the only additions).
- The two tutorials: canonical address correct, visible dates "18 December 2026" (published) and "17 December 2026" (changed), structured data `datePublished` 2026-12-18 and `dateModified` 2026-12-17, sitemap `lastmod` 2026-12-17, no noindex. The lesson: canonical correct, `dateModified` 2026-12-17, no `datePublished` (by design), sitemap `lastmod` 2026-12-17. All three are in llms.txt and linked from other pages (the lesson from the navigation on every page, each tutorial from 7 pages).
- `npm run test:static` (with `SITE_URL` and `WORKERS_CI`): passed, 154 pages, 22225 internal links, 0 unregistered outside addresses. `audit:links`: passed.
- `check:maths` 1063 calculations, `check:anims`, `check:sims` 13, `test:calc` 259: passed.
- `test:e2e:edge`: 228 of 228. `test:layout`: 1159 page loads, 0 problems.
- `npm run package`: source 684 files, dist 234 files; `test:package`: 59 checks passed.
- Local IIS (port 8092): deploy exit 0, render check 292 checks passed; port 8091 answers 200; the marketing files are not served (404) and are not in the deploy folder.
- Marketing: the release table and the three briefs record the intended release date and this evidence; the status stays PENDING_RELEASE until production is checked.

## DEV-AI-REL-01B: GitHub release preparation and draft PR, 2026-12-17 (branch release/mcp-foundations; not merged or deployed)

- **Corrections:** the C# lesson samples that use the MCP SDK are pinned in `scripts/verify-code.mjs` (`MCP_PINS`: ModelContextProtocol 2.4.1, Microsoft.Extensions.Hosting 11.0.1, Microsoft.Extensions.Logging.Console 11.0.1) and passed again with the SDK client (`verify:code --only=app-mcp,app-frameworks`: C# 89 compiled, 0 failed). Intercom resolution rates are now labelled vendor-reported in the case summary, its evidence table and its results. Marketing rows and briefs moved to PENDING_RELEASE (not publicly available); none is LIVE_VERIFIED; posts promote only LIVE_VERIFIED pages.
- **Before branching:** `origin/main` = a7136db = the base of the worktree, so no production changes were missed and nothing conflicts; no branch named `release/mcp-foundations` existed locally or on GitHub. Cloudflare: only `main` deploys (`npx wrangler deploy`); other branches get a preview build (`npx wrangler preview`). The preview build of this branch failed at the release-date gate as intended, before any upload, and production stayed on version a308b1f1. GitHub workflow: manual only. Production: commit a7136db, Worker version a308b1f1 (30), deployment ff8d3fcc, 150 sitemap addresses, health checks 200.
- **Publication dates:** the 3 MCP pages stay `pending: true`; the release gate is unchanged (`RELEASE=1 npm run test:dates` and a `WORKERS_CI` build fail until go-live, as intended).
- Results of the final gates, the staged-file audit, the commit ids and the draft PR are in the pull request description.

## DEV-AI-REL-01A: MCP Foundations release readiness, 2026-12-17 (worktree curriculum-applied-ai-v2; local only, not committed or deployed)

Scope: global UI fixes, hardware panel, layout test, DEV-AI-01.1 to 01.3, marketing files. No new learning topics. Release plan: `docs/DEV_AI_REL_01A_RELEASE_PLAN.md`.

**Fixed in this milestone**
- Publication dates: only 2 of the 3 new pages were pending because lessons have no publication-date field (they take lastmod from `updated:` and never emit `datePublished`), so `lessons/app-mcp.html` was outside the release gate. It is now listed in `PAGE_DATES` with `pending: true` (its `modified` must equal its `updated:`, checked by `tests/dates.test.mjs`). `npm run test:dates`: 126 dated pages, 3 pending; `RELEASE=1 npm run test:dates` fails as intended; a Cloudflare-variant build (`WORKERS_CI=1`) stops with the release-gate message (exit 1).
- Intercom source: `intercom-compare` (404) replaced by the Fin site (76% across 12,000+ customers) and the Intercom pricing page ($0.99 per outcome); the unsupported "ecommerce 70–84%" figure removed from the case, its results and its source-check note; `cases/intercom-fin.html` modified date set to 2026-12-17. `npm run check:links`: 195 sources, 191 ok, 4 blocked (403/429, manual check), 0 failed.
- Streamable HTTP: both tutorials and the lesson now say plainly that it was not run (stdio only).
- Code badges: a stdio MCP server sample used to count as "ran" when it merely started and stopped on closed input. `verify:code` now drives C# stdio MCP samples with the official SDK client (`check_lesson_sample.py --dotnet`): tools/list, a valid call, and a call for another customer's order. This found that the lesson's C# sample threw `InvalidOperationException`, whose message the C# SDK hides; it now throws `McpException`, and the refusal text reaches the client. The `app-frameworks` C# MCP sample also passes (its stand-in answers every order alike; reported as observed).
- `.gitignore`: `bin/`, `obj/`, `.vs/`, `.env`, `.env.*` (the release ZIPs already excluded them).

**Quality checks**
- Real browser zoom (Edge 159, profile zoom setting `default_zoom_level`, headed; keyboard zoom cannot be sent by automation): 100/125/150/200% on 8 pages (home, app-mcp, both MCP tutorials, VRAM calculator, attention simulation, lessons, glossary). devicePixelRatio scaled exactly (1.25 to 2.5), CSS width 1258 to 629 px, sidebar becomes the drawer, no horizontal scroll and no element past the viewport in all 32 loads (`qa/zoom-results.json`). Playwright screenshots under real zoom come out cropped and rescaled, so they were not kept as evidence.
- Screen reader: Windows Narrator is installed, but no manual listening session was possible. Automated accessibility-tree checks of the 3 new pages, light and dark: one h1, no heading jumps, 4 landmarks, no unnamed buttons, links, pictures or inputs, live regions present, first Tab reaches "Skip to main content".
- Firefox: not installed (not tested). Safari: no macOS device (not tested); Playwright WebKit was not used and is not Safari.
- Production comparison (production sitemap against a Cloudflare-variant build with `ALLOW_PENDING_DATES=1`): 150 production URLs, 153 in the release candidate; added exactly lessons/app-mcp and the two MCP tutorials; none removed. Titles and descriptions unique, canonicals equal the clean address, no noindex, robots.txt and CSP identical to production, llms.txt gains only the 3 pages. Changed dates against production: cases/intercom-fin and lessons/app-frameworks (both 2026-12-17). New pages carry `dateModified` 2026-12-17 and no `datePublished`. Catalogue pages have no publisher node, unchanged from production (by design).
- Dependencies: Python `mcp==2.3.0` pinned with a 29-package lock; OSV batch query: 0 known vulnerabilities. C# tutorial pins ModelContextProtocol 2.4.1 and Microsoft.Extensions.Hosting 10.0.0; `dotnet list package --vulnerable --include-transitive`: none. Limitation: lesson C# samples compile against the newest NuGet versions, and OSV/NuGet only know published advisories.
- Git safety: untracked files are 30 source, docs, example and evidence files; no `.venv`, `bin`, `obj`, secrets (pattern scan) or local paths; marketing files are not ignored (eligible for Git) and return 404 on the IIS preview. Release ZIPs: source 684 files and dist 234 files, 0 `.venv`, 0 bin/obj; marketing only in the source ZIP. Main working folder unchanged (only its own `.claude/` and `qa/mockups/`).

**Regression (all 2026-12-17)**: verify:code exit 0 (C# 89 compiled, 0 failed; Python blocks 39 ran, 46 syntax only, 0 errors; 62/62 example programs; 7 tutorial programs with identical quoted output); test:examples 62 runs, 157 files, 0 failures; build 154 pages; check:maths 1063; check:anims pass; check:sims 13; test:calc 259; test:dates 126 (3 pending); test:static pass (154 pages, 22225 internal links, 188 sources); audit:links 0 broken, 0 orphans; package plus test:package 59 checks; test:e2e:edge 228/228; test:layout 1159 page loads, 0 problems; deploy to port 8092 and iis-render 292 checks; port 8091 still 200.
**Expected release-gate failures (not defects):** `RELEASE=1 npm run test:dates` and a `WORKERS_CI` build fail until the 3 pending pages get their real publication date.
**Still open:** manual screen-reader session, Firefox, Safari; 4 sources blocked to automated checks; owner approvals in the release plan.

## DEV-AI-01.3: Build your first MCP server in Python, 2026-12-17 (worktree curriculum-applied-ai-v2; local only, not committed or deployed)

- **SDK:** `mcp` 2.3.0 (official MCP Python SDK, MIT, released 2026-10-02, needs Python 3.10+), pinned in `examples/mcp-server-python/requirements.txt`; `requirements-lock.txt` lists all 29 installed packages. OSV reported no known vulnerabilities in any of them on 2026-12-17. Installed only in `examples/mcp-server-python/.venv` (git-ignored, left out of release ZIPs, the migration snapshot and the example compile walk); the system Python was not changed. `npm run verify:code` creates the environment from requirements.txt when it is missing.
- **Integration results:** `test_client.py` (official SDK client over stdio) passed 13 of 13 checks: protocol 2026-07-28, tool list, input schema, valid call, another customer's order refused, invalid input, structured result, missing argument, unknown tool (a tool error in this SDK), resource, prompt, clean shutdown, and an older 2025-11-25 client (`mode="legacy"`). Two runs and a run from a fresh virtual environment produced identical output (same md5).
- **Python against C#:** the business results of both test clients were identical; the differences are the SDKs' error prefixes, the argument name (order_id against orderId), the missing-argument detail and the unknown tool (Python: tool error; C#: protocol error -32602). These are documented in the tutorial's comparison table.
- **DEV-AI-01.1 closure:** the lesson app-mcp Python SDK sample (now raising `ToolError`) is run by verify:code with the SDK client (`check_lesson_sample.py`): one valid and one refused call; its record changed from syntax-only to ran. The `code:` note was updated after the run.
- **Assertion review:** the e2e changes of the previous milestone only strip the aria-hidden status mark before comparing the exact pill label; the pill height, value-column width, sideways-scroll and details checks are unchanged. The Python tutorial was added to the tutorial checks and to the layout audit's zoom pages.
- **Marketing:** docs/marketing/DEV_AI_01_3_MARKETING_BRIEF.md (LOCAL_ONLY) and a third row in docs/MARKETING_RELEASES.md; the two earlier briefs are unchanged. http://localhost:8092/docs/MARKETING_RELEASES.md answers 404.

Tests run 2026-12-17 on the final build: build (154 pages), check:maths (1063), check:anims, check:sims (13), test:calc (259), test:dates (126 dated pages; 2 pending publication), test:static, audit:links, test:package (52 checks), verify:code (C# 89 compiled, 0 failed; Python blocks 39 ran; 7 tutorial programs with quoted output identical), test:examples (62 runs, 0 failures), test:e2e:edge (228 of 228), test:layout (154 pages, 1159 page loads, 0 problems), deploy to port 8092 and test:iis (292 checks); port 8091 still answers 200. Not done: real browser zoom, a manual screen-reader session, Firefox and Safari; Streamable HTTP was explained but not run.

## UI-FIX and DEV-AI-01.2: lesson facts panel and the C# MCP server tutorial, 2026-12-17 (worktree curriculum-applied-ai-v2; local only, not committed or deployed)

- **Cause of the side-panel defect (every lesson):** the facts list was a two-column grid whose label column took the width of its longest label. "Created and maintained by" took 177px of the 280px panel, leaving 50px for values, so dates, the author name and status pills broke inside words and the level badge pushed the panel into sideways scrolling (295px content in 270px).
- **Shared fix (scripts/build.mjs, app.css):** the author row is removed from the panel (author page, editorial page, case, capstone and tutorial bylines and the Person structured data are unchanged); "How this guide is checked" sits at the foot of the facts card; labels sit above values when the panel is narrower than 26rem (container query); both dates use one format in a `<time>`; code status is a list of one-line pills with a text mark (aria-hidden); the `code:` note is in a "How the code was checked" details element.
- **New permanent checks:** `npm run test:layout` (tests/layout-audit.mjs: every page at 1920, 1440, 1366, 1024, 768, 390 and 360px, zoom widths 1152, 960 and 720px, and dark theme, focus mode and hidden sidebar at 1440 and 390px); static checks for no author row in side panels, editorial link on lessons, author structured data on lessons when SITE_URL is set, and no docs or marketing files in dist; e2e checks for the facts panel (no sideways scroll, value column at least 200px, one-line pills, details element). The audit flagged all 9 old defects on the previous build and 0 on the new one.
- **DEV-AI-01.1 closure:** app-frameworks `updated:` set to 2026-12-17 (its simulation note now states which handshake it shows, a technical correction). Tracked in IMPLEMENTATION_PROGRESS.md: the 404 Intercom source, the missing manual screen-reader pass, and the MCP Python SDK sample to be run in DEV-AI-01.3.
- **DEV-AI-01.2:** tutorial `mcp-server-csharp` (pending publication date) with project `examples/mcp-server-csharp` (ModelContextProtocol 2.4.1, Microsoft.Extensions.Hosting 10.0.0; no known vulnerable packages). The SDK test client passed 13 of 13 checks, including protocol 2026-07-28, an older 2025-11-25 client and clean shutdown; the setup commands were also run in a clean folder; raw server/discover and tools/call replies were captured by hand. Tutorials accept several C# files (`files.cs` array). Five sources registered and checked.
- **Marketing:** docs/MARKETING_RELEASES.md, docs/marketing/DEV_AI_01_1_MARKETING_BRIEF.md and DEV_AI_01_2_MARKETING_BRIEF.md (both LOCAL_ONLY); the rule is in CLAUDE.md.

Tests run 2026-12-17 on the final build: build (153 pages), check:maths (1063), check:anims, check:sims (13 of 13), test:calc (259), test:dates (125 dated pages; RELEASE=1 fails on the pending tutorial, as designed), test:static (also with SITE_URL), audit:links, test:package (50 checks), check:links (new sources ok; intercom-compare 404), verify:code (C# 89 compiled, 0 failed; 13 twins identical; 6 tutorial programs with quoted output identical), test:examples (62 runs, 0 failures), test:e2e:edge (226 of 226, after updating 7 checks for the pill mark and the sixth tutorial), test:layout (153 pages, 1143 page loads, 0 problems), deploy to port 8092 and test:iis (292 checks). Screenshots in qa/screenshots/ui-fix/ (light and dark). No manual screen-reader session; Firefox and Safari not tested.

## DEV-AI-01.1: MCP architecture and fundamentals, 2026-12-17 (worktree curriculum-applied-ai-v2; local only, not committed or deployed)

- New lesson `app-mcp` (Part 6, after app-frameworks; both roadmaps): host, client and server; tools, resources and prompts; the 2026-07-28 request flow (server/discover, `_meta` in every request, no session); protocol errors against tool errors (`isError`); stdio and Streamable HTTP; the older initialize handshake; security basics; MCP compared with function calling, REST and A2A. 4 diagrams, 1 drawing (`mcp-roles.svg`), 1 story animation.
- Simulation `mcp`: new preset `lifecycle` with five scenarios (works, version retry -32022, unknown tool -32602, tool refusal with isError, service timeout) and two challenges. The app-frameworks preset is unchanged; its leaves-out note now says it shows the older handshake.
- New reusable block ```` ```hardware ```` ("Can I run this on my laptop?", src/lib/hardware.mjs): fixed setup names, needed yes/no/optional, status measured/estimate/not measured/not applicable, and a required `tested:` line.
- Twin example `examples/mcp-basics` (Python standard library and C# System.Text.Json), added to RUNS and TWIN_PAIRS. SDK versions checked 2026-12-17: PyPI `mcp` 2.3.0 (MIT), NuGet `ModelContextProtocol` 2.4.1 (Apache-2.0; resolved by verify:code).
- Sources registered and checked (all ok): mcp-spec, mcp-python-sdk, mcp-csharp-sdk, a2a, jsonrpc. Glossary: 5 new terms. tests/dates.test.mjs expects 124 dated pages (74 lessons).

Tests run 2026-12-17: build (152 pages, 74 lessons), check:maths (1063 calculations, 0 problems), check:anims, check:sims (13 of 13), test:calc (259), test:dates (124), test:static, audit:links, test:package (50 checks), check:links (new sources ok; intercom-compare still 404), verify:code (C# 89 compiled, 0 failed; 13 twins identical), test:examples (62 runs, 0 failures), test:e2e:edge (224 of 224), deploy to IIS site AIGuideV2 on port 8092 and test:iis (292 checks on 28 addresses). Light and dark themes were checked by screenshot; no screen-reader session was run.

## SEO-07A step 2: four more simulation pages, 2026-12-16

Approved by the owner for release on 2026-12-16, with the page dates set to that day. The site has 151 pages.

- New pages: `q-learning-grid-world`, `rag-chunking`, `attention`, `temperature-top-p`. Every experiment number is printed by the simulation's Python program and compared by check:sims; the browser test also compares each experiment table with the running simulator.
- **Error corrected in the RAG simulation (app-rag):** the question mark stayed attached to the last word, so "Saturdays?" never matched "Saturdays". Fixed in llm.js and llm.py, and the lesson's answer text was rewritten from the new results. The chunk-size row now has tick and cross marks; the lesson had called the blue cells green.
- **Text corrected in the attention simulation (dl-transformers):** head 2 looks back at singular subjects too (86% to 95%), not only plural ones.
- New source registered: the top-p paper (link checked, ok). The same link check found `intercom-compare` failing (404) and `moderna-biospace` not confirmed (202). Neither was changed.

Tests run 2026-12-16 on the final build: check:maths, check:sims (13 of 13), check:anims, test:calc (259), test:dates (123 dated pages, also with RELEASE=1), test:static, audit:links (0 broken, 0 orphans), test:package (50) and test:examples (61 runs, 0 failures) passed; test:e2e:edge 224/224; local IIS deploy and test:iis passed.

## SEO-07A step 1: a page for the clustering simulation, 2026-12-16

Released together with step 2.

- New page `simulations/k-means-dbscan.html` and the framework for more (CLAUDE.md 4.14). The site has 147 pages.
- **Error corrected in the lesson simulation (ml-unsupervised):** on the old curved points DBSCAN reported 2 clusters at its default distance, but one of them held points of both curves, so "DBSCAN follows the curves" was not true. No setting separated the curves. New points (`curves2` in core.js and core.py) have a clear gap: 3 clusters at distance 0.20, the two real curves at 0.25, one cluster at 0.30. K-means groups 167 of 200 points with their own curve.
- The k-means step buttons are hidden in DBSCAN mode, where they did nothing.
- **Error corrected on the five calculator pages (live since 2026-12-08):** section titles were printed as text with the ## marks, so the pages had no section headings there. `test:static` now fails on this; it failed on the old build and passes on the new one.

Tests run 2026-12-16: build 147 pages; check:maths 1063 lesson calculations, 0 problems; check:sims 13 of 13 agree; check:anims, test:calc (259), test:dates (119 dated pages, 1 pending), test:static and audit:links (0 broken, 0 orphans) passed; test:examples 61 runs, 0 failures; test:e2e:edge 222/222 (first run 220/222: the Simulation lab check was changed because the page now has a second list, and the other failure was the missing headings); local IIS deploy and test:iis 245 checks passed.

## SEO-06B: deeper content on three search pages, 2026-12-16

Released together with SEO-07A. Titles and descriptions were left as SEO-06A set them.

| Page | Change |
|---|---|
| lessons/dl-rl-policy | New section "What is policy optimization in reinforcement learning?" with a table of four methods |
| lessons/dl-rl-value | New section "Value iteration worked by hand": the steps, the existing maths moment, a sweep table and reading off the policy |
| projects/c08-lora-finetune | New step 4 with a real LoRA training run on one tiny layer (96 weights, made-up data, not a language model), a maths moment, and the Python and C# programs; starter commands updated |

New example: `examples/lora-train/` (Python, with a C# twin in `TWIN_PAIRS`). No language model was trained.

Results: `npm run verify:cases` all twins identical; `npm run test:examples` 61 runs, 151 files compiled, 0 failures; `npm run check:maths` 1,063 calculations, 0 problems; `npm test` 216/216; `npm run test:e2e:edge` 216/216. The three new sections were also viewed in Edge at 1400 px in the light theme. A long capstone guide now uses the full content width (`section.span-all` in app.css) instead of one of the two columns; the Edge tests were run again after that change.

## SEO-06A: search titles and descriptions for four high-ranking pages, 2026-12-15

Reason: Search Console (28 days to 2026-12-14) shows four pages at positions 5 to 20 with impressions but no clicks. Their search titles and descriptions in `src/data/seo.mjs` were rewritten to lead with the words people search for and to say what the page really contains. Page headings, content and page dates are unchanged (a search title is not a significant content change).

| Page | Main search (position) | New title |
|---|---|---|
| lessons/dl-rl-policy | "policy optimization reinforcement learning" (5.8) | Policy optimization in reinforcement learning, step by step |
| lessons/dl-rl-value | "value iteration reinforcement learning" (1.5) | Value iteration and Q-learning in reinforcement learning |
| cases/github-copilot | case page at position 8.5 | GitHub Copilot case study: what the 55% study shows |
| projects/c08-lora-finetune | "lora finetune" (19.6) | LoRA fine-tuning example: a step-by-step project |

Tests run 2026-12-15: `npm run build` passed (146 pages); `npm run check:maths` 1063 calculations, 0 problems; `npm run check:anims` passed; `npm run test:static` passed (146 pages, titles and descriptions within length limits); `npm run test:e2e:edge` 216/216; `scripts/deploy.ps1` then `npm run test:iis` 223 checks on 22 addresses passed. Effect on clicks can only be judged after several weekly Search Console snapshots.

## REL-01B.1: final release preparation, 2026-12-08 (local commits only, not pushed or deployed)

**Owner manual QA:** passed (corrected IIS layouts and the Narrator accessibility checklist), confirmed by the owner on 2026-12-08.
**Publication dates:** the 5 tutorials and 5 calculators now have `published: '2026-12-08'` in `PAGE_DATES`; `created` and `modified` (2026-12-07) are unchanged and `pending` is removed. Intended test change: `tests/dates.test.mjs` allows a page that has `created` to be published after its last content change (written 2026-12-07, live 2026-12-08), but never before `created`. The tutorial and GPU-calculator browser checks now compare the visible dates with `PAGE_DATES` and read the wording from the date line, not the site top bar.
**Source checks (7):** none blocks the release; no content changed and nothing was marked verified by hand. Reachable and supporting: sbert losses and evaluation pages, InvestmentNews (2024-06-28), Indeed Lead (2024-08-14). Not reachable from this machine: sbert home (timeout; the GitHub repository is an alternative), Klarna press (403; OpenAI's Klarna page states the same company-reported figures), aboutads.info (429 after a redirect; used only in the ads-build privacy wording).
**Validation (actual):** test:dates and `RELEASE=1 npm run test:dates` passed (118 dated pages, 0 pending); Cloudflare build without `ALLOW_PENDING_DATES` exit 0, 146 pages, sitemap 145 URLs with 118 `lastmod`; test:static passed (Cloudflare and default builds); audit:links 0 broken, 0 orphans; test:calc 259 checks; check:maths 1,063 calculations, 0 problems; check:anims passed; test:e2e:edge 216/216; `npm run package` source ZIP 648 files and dist ZIP 226 files; test:package 57 checks with both of today's archives inspected (the earlier 50 was the same suite before today's archives existed: 7 checks inspect archives); local IIS deployed, smoke test passed, test:iis 223 checks on 22 addresses including a styled nested 404 page. No AdSense loader in any page.

## REL-01A.2: unstyled pages at clean addresses on local IIS, 2026-12-08 (local only, not committed or deployed)

**Defect (P1, found in manual QA):** http://localhost:8091/calculators/lora-parameter-calculator showed raw HTML.
**Root cause:** two faults together.
1. The local IIS deploy had no support for clean addresses (no URL Rewrite module; the public site serves `/x` and redirects `/x.html` there). Every clean address returned 404, for old and new pages alike.
2. IIS then served `404.html`, whose links were relative (`assets/app.css`). At a nested address they resolved to `/calculators/assets/app.css` and failed, so the 404 page itself had no CSS or JS. Fault 2 also exists on the live site for any missing nested address (for example `/lessons/typo`).

**Why the tests missed it:** e2e and the static checks open `dist/` through `.html` addresses only. No test requested a clean address, a missing nested address, or the IIS deployment, and the deploy smoke test only checked status codes and markup, not rendering.

**Fix:**
- `404.html` uses root-absolute links and assets. The hosted build's fingerprint pattern now accepts a leading `/`.
- `scripts/deploy.ps1` writes exact-match `httpRedirect` rules (302) from every clean address to its `.html` page, using IIS's built-in HTTP Redirection module. A missing page still returns 404.
- No CSP, design, SEO or canonical change.

**Regression protection:**
- New `tests/iis-render.mjs` (`npm run test:iis`) opens 22 addresses on the running IIS site in Edge (clean, `.html`, one at 390 px, and a missing nested address). It checks the final status, that every stylesheet and script loaded with the right Content-Type, the site font instead of the browser default, the hidden skip link, the sidebar layout, the calculator result and no sideways scroll. It failed with 119 problems on the old deployment and passes with 223 checks on the fixed one.
- `tests/static-checks.mjs` fails if `404.html` has any relative link.
- `deploy.ps1` checks that a clean calculator address reaches its page and that `app.css` is served as `text/css`.

**Validation (actual):**
- Default and Cloudflare builds: test:static passed.
- audit:links, test:dates, test:calc 259, check:maths, check:anims, check:sims and test:package passed.
- IIS redeployed; test:iis 223/223.
- Screenshots of the 5 tutorials, the 5 calculators, the indexes, a lesson, the home page and the 404 page at desktop and mobile, light and dark, are in `qa/screenshots/rel01a2/` (before and after). The calculator recomputes on input at the clean address.
- e2e: 216/216 on a complete run. Earlier runs were not counted: one had 3 failures because `404.html` was opened from `file://`, which the test now fixes by serving it over HTTP; one stopped at a bug in the test server. The new check covers a missing nested address.

## REL-01A: consolidated QA and release readiness, 2026-12-07 (local only, not committed or deployed)

Feature freeze. Full verification of the accumulated local work (M5, SEO-03A to 05C) as one release candidate. Three defects found and fixed:
- Lessons with several simulations loaded the same shared script more than once (dl-transformers loaded `attn-model.js` and `attn.js` four times). `simScripts()` in `src/lib/sim.mjs` now lists each file once, in first-use order.
- Lessons had a `dateModified` in their structured data but no matching date on the page. The lesson facts now show "Content last changed" with a `<time>` when the lesson has `updated:`.
- `404.html` had a canonical tag to `/404`. It now has `noindex` and no canonical.

New static checks: no script loaded twice on a page; every structured-data date appears as a visible `<time>`; the 404 page is noindex without a canonical, and no other page is noindex. One intended test change: the canonical check no longer expects a canonical on the 404 page.

**Validation (actual):**
- verify:code: C# 87 compiled, 0 failed; Python blocks 37 ran, 46 syntax only, 0 syntax errors; 60/60 example programmes ran; 11 twins and 5 tutorial outputs identical.
- test:examples: 60 runs, 0 failures. test:calc: 259 checks. test:package: 55 checks, with both archives inspected.
- check:maths: 1,063 calculations. check:diagrams: 531 diagrams. check:sims: 13 sets. check:anims passed.
- test:dates: 118 dated, 10 pending; `RELEASE=1` fails as intended. test:static and audit:links passed (0 broken, 0 orphans).
- test:e2e:edge: 215/215 after the fixes. One earlier run was stopped on purpose when a defect was found, and is not counted.
- Cloudflare variant: sitemap has 145 URLs, 118 with lastmod, and no 404. Titles and descriptions are unique, and canonicals and structured data are consistent.
- The source ZIP (666 files) was extracted and rebuilt: 146 pages.
- Local IIS deploy smoke test passed.

**Release gates (owner):** real publication dates for the 10 pending pages on go-live day, a manual Narrator session, approvals for commit, push, PR and merge, a decision on untracked files, and a manual check of the 3 sbert.net and 4 blocked sources.

## SEO-05C: classification metrics and threshold explorer, release packaging, 2026-12-07 (local only, not committed or deployed)

**New page:** `calculators/classification-metrics-calculator` (146 pages, 145 in the sitemap), pending publication. Mode 1 turns TP, FN, FP and TN into accuracy, precision, recall, specificity, F1 (2TP ÷ (2TP + FP + FN)), balanced accuracy, FPR, FNR, NPV and MCC. A zero denominator shows "not defined" with the reason, never 0. It has a labelled confusion matrix (rows actual, columns predicted) and an imbalance warning with the majority-class baseline. Mode 2 takes labels and probabilities, a threshold slider (positive when probability ≥ threshold, ties positive), optional costs, a comparison table and a precision, recall and F1 chart. Both modes share one metric function. Verified: lesson fraud model 0.965, 0.333, 0.75 and 0.462; synthetic data at 0.50 gives TP 6, FP 3, FN 2, TN 9 and F1 0.706; at 0.30 the two tied scores both count as positive.

**Packaging and privacy:** `scripts/private-files.mjs` is the one list of private reports, credentials and local artefacts. `scripts/package.mjs` now works without `zip` on Windows (.NET ZipFile through PowerShell, forward-slash names), excludes `.git` (the old script did not) and scans for secret-looking text. `npm run test:package` (new, in `npm test`) checks the rules and inspects the real archives. The migration sync withholds private file names in `10-sync-log.md`.

**Validation (actual):** test:calc 259 checks passed; test:package 55 checks passed, with both of today's archives inspected (source 666 files, dist 226). The extracted source archive built 146 pages and passed test:calc. Build 146 pages. check:maths 1,063 calculations, 0 problems; check:anims passed. test:dates 118 dated pages, 10 pending, and `RELEASE=1` fails as intended. test:static and audit:links passed (0 broken, 0 orphans). check:links: 182 sources, 175 ok, 4 blocked, 0 failed, 3 temporary (sbert.net connect timeouts, unresolved, run once). test:e2e:edge 215/215 on one complete run (9 new checks; the index now expects 5 cards). Cloudflare build and test:static passed. No private files in dist. Local IIS deployed and smoke-tested. No screen-reader session: it stays a release gate.

## SEO-05B: forecast error and embedding storage calculators, 2026-12-07 (local only, not committed or deployed)

**New pages:** `calculators/forecast-error-calculator` and `calculators/embedding-storage-calculator` (145 pages in total), both pending publication (no `published`, `dateModified` only, no FAQ markup).

**Forecast error:** error = actual − forecast (FPP3 section 5.8). The page shows MAE, MSE, RMSE, MAPE, MASE (scaled by the training history at seasonal lag m) and the mean error (bias). A zero actual value makes MAPE "not defined" without dropping the point; MASE is "not calculated" without enough history and "not defined" when the scale is 0. It has an actual-versus-forecast chart (solid against dashed lines, round against square markers, a text legend) and a per-point error table. **Embedding storage:** vectors × dimensions × bytes (Float32, Float16, Int8); metadata, index overhead and copies are user assumptions; a total above Number.MAX_SAFE_INTEGER bytes is refused. Sources added: pgvector, Qdrant quantization, and two Azure AI Search vector storage pages. The infrastructure gained a `list` field type, grouped presets, result tables, a `series` chart and an `info` verdict status.

**SEO-05A refinements:** the LoRA rank limit is worded as a calculator scope; the 16 bytes per parameter rule is labelled as depending on the setup; the KV-cache text states the equal-full-length and uniform-layer assumptions.

**Validation (actual):** test:calc 174 checks passed. Build 145 pages. check:maths 1,063 calculations, 0 problems; check:anims passed. test:dates 117 dated pages, 9 pending, and `RELEASE=1` fails as intended. test:static and audit:links passed (0 broken, 0 orphans). check:links: 182 sources, 175 ok, 4 blocked, 0 failed; 3 temporary, the sbert.net connect timeouts, which are **unresolved** and need a recheck from another network. test:e2e:edge 206/206 on the complete run; an earlier run stopped by a command timeout is not counted. Cloudflare build, test:static, sitemap (144 addresses, 117 with lastmod), llms.txt and structured data all checked. No private files in dist. Local IIS deployed and smoke-tested (200 for the new pages and scripts, 404 for a missing page). Intended test changes: one byte-unit expectation (KB instead of MB under 1 MB), the LoRA rank wording, and four calculator cards on the index. verify:code, verify:cases and test:examples were not rerun because no executable code changed. Owner follow-up: `scripts/migration-sync.mjs` now leaves private reports out of the migration snapshot (795 entries, none private).

**Release gates:** the real publication dates of 4 calculators and 5 tutorials; `npm run package` (zip missing); a manual screen-reader session; a recheck of the sbert.net sources.

## SEO-05A: calculator infrastructure, GPU memory and LoRA calculators, 2026-12-07 (local only, not committed or deployed)

**New pages:** `calculators.html`, `calculators/llm-vram-calculator` and `calculators/lora-parameter-calculator` (143 pages in total). The two calculators are pending publication: `created` and `modified` 2026-12-07, no `published`, `WebApplication` structured data with `dateModified` only, no FAQ markup.

**Architecture:** one logic file, `public/assets/calc-logic.js`, holds fields, validation, formulas and result text. The build uses it to render the form and a worked default result (readable without JavaScript), `public/assets/calc.js` runs it in the browser (textContent only; nothing sent, stored or tracked), and `tests/calc.test.mjs` checks it. Shared components: number, select and check fields with units, hints and linked errors; presets; reset; copy result; a polite live verdict with a text mark; bars with a text legend. Links: `calculator:` scheme, lesson side panels, capstones c07 and c08, cheat sheets hardware, llm and llm-maths, lessons llm-hardware and llm-finetune (text), the cost tutorial, one Practice sidebar link and an llms.txt section.

**Formulas (verified examples equal the lessons):** weights = parameters × bits ÷ 8 (8B FP16 = 16 GB = 14.90 GiB), metadata as extra bits per weight (4.5 bits per weight gives 4.5 GB for 8B), KV cache = 2 × layers × KV heads × head dimension × tokens × sequences × bits ÷ 8 (131,072 bytes per token and 1 GiB for the lesson example), 24 GiB = 25.77 GB; LoRA r × (d + k) per matrix (65,536, 81,920, and 8,388,608 for the default, 16.8 MB at 16 bits). Sources added: Hugging Face Llama configuration, Transformers cache strategies, the GQA paper and PyTorch Adam.

**Validation (actual):** test:calc 69 checks passed; build 143 pages; check:maths 1,063 lesson calculations, 0 problems (calculator maths moments evaluated by the build); check:anims passed; test:dates 115 dated pages, 7 pending, `RELEASE=1` fails as intended; test:static passed; audit:links 0 broken, 0 orphans; check:links 178 sources: 171 ok, 4 blocked, 3 temporary (sbert.net timeouts), 0 failed; Cloudflare build and test:static passed after adding the two scripts to the long-cache list; no private files in dist; test:e2e:edge 199/199 on the final run. Intended test changes: dated-page count 113 to 115; 10 calculator browser checks and 3 key pages added; the llm-finetune side-panel check now expects the new "Calculators" group (first run 198/199 until updated); `npm test` includes test:calc. Drawer assertions are unchanged. Local IIS deployed; smoke test 200 for the home page, the calculators index, both calculators, both scripts and llm-finetune, and 404 for a missing page.

**Release gates:** set the real publication date of the 2 calculators and 5 tutorials at go-live; run `npm run package` (zip missing). No screen-reader session yet.

