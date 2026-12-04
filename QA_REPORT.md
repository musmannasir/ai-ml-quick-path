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
