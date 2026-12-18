# CLAUDE.md — AI & ML Quick Path: From Concepts to Industry

Read this file before making any change. It explains what the product is, who it serves, how the code is
organised, and the rules every change must follow. Also see README.md, DEPLOYMENT.md, CONTENT_SOURCES.md,
QA_REPORT.md and PROJECT_PLAN.md.

---

## 1. Product and business purpose

**What it is:** a free, static learning website that gives someone **new to AI** the quickest complete grip on
AI and machine learning: every main concept explained in plain words, how industry uses it, and working
examples in **both Python and .NET (C#)**, ending with the skills to plan and build real AI/ML systems.

**Audience:** beginners (no AI background) who want to build industry AI/ML applications. They can program a
little, or are learning to. They do not want heavy mathematics, so maths is kept short and practical.

**Three defining rules of this edition (do not break them):**
1. **Maths is taught at the point of need (owner priority 2026-11-13, builds on the 2026-11-05 decision).** Where a
   calculation matters, the lesson has a ```maths block (a "maths moment", section 4.8) inside the section that needs it:
   an everyday situation, tiny numbers, one hand step per line, then the formula and why AI uses it. The build checks every
   step. The collapsible `## Applied Maths - Statistics` section holds extra worked examples. Do not force maths into a
   lesson that does not need it (front matter `maths: none`). No proofs in the main text; formal detail goes in a
   `deeper:` line. Never write "no maths" claims. Every worked number must be correct and labelled as made-up.
2. **Nothing is loaded from other sites; outside links only to vetted sources** (owner decision 2026-11-13, replaces
   "no external links"). Every lesson can be finished without leaving the site. An outside address may appear only as an
   ordinary link to a source registered in `src/data/sources.mjs` (official documentation, case evidence), written in
   content as `[text](source:id)`. `scripts/build.mjs` fails on a raw `https?://` address in content, and
   `tests/static-checks.mjs` fails on any unregistered outside address, any outside script, image, font or frame, and any
   web address printed as visible text. Only `localhost`/`127.0.0.1` inside code samples is allowed. Exactly one
   third-party script exists, Google AdSense, and only in the opt-in build (section 9). Run `npm run check:links` after
   adding a source; pages show the real result of the last check.
3. **Python and .NET for every lesson.** Every lesson has both a "Python example" and a ".NET (C#) example".

**Sibling projects:** "AI, ML & Language Model Engineering Academy" (for .NET developers, storage key
`aiea.v1`) and "Complete AI Academy" (for CS graduates, with full maths, key `caia.v1`) share this code base.
Keep them separate: this site uses storage key `aimlqp.v1` and export schema `aimlqp-progress`.

**Structure (7 parts, 73 lessons):** 1 The big picture (5), 2 Data (4), 3 Machine learning (20),
4 Deep learning (15), 5 Large language models (11), 6 AI applications (12), 7 Production (6).
Roadmaps: `applied` "Quick path: complete grip" (10 steps), `ml` "ML engineer view" (9), `lm` "AI engineer view" (9).
Capstones: c01-churn, c02-forecast, c03-vision, c04-rag-assistant, c05-agent, c06-tiny-llm, c07-local-assistant, c08-lora-finetune.

**Non-negotiable product principles:**
1. Real teaching content, never placeholders.
2. Honesty: never invent case-study facts, metrics, citations, benchmarks or prices. Never claim code ran if it
   did not. Every number quoted from an example must come from a real run.
3. Plain international English: short sentences, define every term on first use, concrete inputs and outputs.
   No patronising labels ("for dummies", "super easy"). Durations are study estimates; quizzes are self-checks.
4. Privacy: no backend, no sign-in, no external fonts or images. No external scripts, except the optional Google AdSense build (section 9), which is OFF unless `ADSENSE_CLIENT` is set, and Cloudflare Web Analytics (owner decision 2026-12-02): on the Cloudflare build only (`WORKERS_CI`), Cloudflare adds its cookieless beacon at the edge, the CSP allows exactly `https://static.cloudflareinsights.com` in `script-src` (reports go to the site's own `/cdn-cgi/rum`, covered by `connect-src 'self'`), and `privacy.html` describes it. No other analytics. The build never writes the beacon into pages; `npm run test:static` enforces both.
5. Accessibility: WCAG 2.2 AA in light and dark themes, keyboard operable, no horizontal page scroll 320–1920 px.
6. Layout: use the full screen (sidebar, cards, tables, side rail) while keeping prose lines near 80 characters.

---

## 2. Architecture

A **zero-dependency Node.js static site generator**. Playwright is the only dev dependency (tests).

```
scripts/build.mjs        Loads lessons + data, validates, renders dist/, writes search index, robots.txt,
                         sitemap.xml (only if SITE_URL set), _headers and staticwebapp.config.json (CSP)
scripts/serve.mjs        Local server on port 8080
scripts/run-examples.mjs Runs the Python examples and compiles every .py file under examples/
scripts/example-runs.mjs The ONE list of example programs both runners execute (RUNS), plus checkRuns(): the runners stop if an entry hides a second program among its arguments or names a missing file
scripts/verify-code.mjs  Compiles every C# lesson sample (dotnet) and runs/syntax-checks every Python one; writes
                         qa/code-status.json, which the build reads for the status pills on each lesson
                         It also compiles and runs every twin example and compares it with its Python program (TWIN_PAIRS)
src/lib/parts.mjs        Loads the optional markdown parts of cases, capstones and tutorials from src/content/cases|projects|tutorials/<id>.md
src/data/tutorials.mjs   Practical tutorials (SEO-04A): metadata (TUTORIALS), parts loader and quotedOutputs(); see 4.12
src/data/sim-pages.mjs   Simulations with a page of their own (SEO-07A): metadata and the lesson block each page shows; see 4.14
src/data/link-map.mjs    Contextual links (SEO-02 M5): cheat sheet -> parts, case -> lessons + capstone, priority topics; helpers used by build.mjs and pages.mjs
scripts/audit-links.mjs  Internal link audit of dist/ (npm run audit:links): broken links, orphans, repeated targets, incoming links per cheat sheet
scripts/check-links.mjs  Opens every address in src/data/sources.mjs (3 tries); results ok, moved, blocked, temporary (5xx or timeout: kept, rechecked later) or failed; writes src/data/source-status.json
scripts/check-maths.mjs  Parses every lesson and checks every "calculation = result" in the maths text
scripts/check-sims.mjs   Runs each simulation's calculation in Node and compares it with its Python program (examples/sim-*)
scripts/check-anims.mjs  Checks every ```anim block (actors, scenarios, step counts against its scene) and counts the animations (npm run check:anims)
scripts/shot.mjs         Page or element screenshots for design review
scripts/list-visuals.mjs  Lists every Visual tab: lesson, section, diagram and drawing file (npm run list:visuals)
scripts/visual-sheet.mjs  Builds the review page with every visual (served at /visuals-sheet.html by npm run serve)
src/lib/visual.mjs       Joins a ```visual block to its diagram as Boxes and Visual tabs; inlines the SVG from src/visuals/
src/visuals/             The drawings (SVG, my own); src/data/cheatsheets.mjs holds the 12 cheat sheets
src/lib/sim.mjs          Parses and renders ```sim blocks (simulations); public/assets/sim.js is the engine, public/assets/sims/<module>.js the modules
src/lib/anim.mjs         Renders the "Animated" diagram tab (auto, sequence and scene animations); public/assets/anim.js is the engine
src/lib/scenes/          Scene animations: kit.mjs (shared builders), apps.mjs, dlm.mjs, found.mjs, rag-evidence.mjs; registered in index.mjs
src/lib/maths.mjs        Safe arithmetic evaluator, maths-moment renderer, prose arithmetic scanner, calculator definitions
src/design/tokens.mjs    The only place theme tokens are defined; the build writes them into dist/assets/app.css
src/data/seo.mjs         Search-result titles and descriptions (docs/SEO_AND_GEO.md); clean-address builds also link to clean addresses
src/data/page-dates.mjs  Sitemap lastmod and structured-data dates: PAGE_DATES (with evidence) and pageModified(); see 4.1
src/data/author.mjs      The author's public, owner-approved details (SEO-02 M3); used by author.html, editorial.html, the "Created and maintained by" row and the Person structured data
src/data/sources.mjs     Register of vetted outside sources (SOURCES) and the references shown per lesson (LESSON_REFS)
scripts/extract_lesson_code.py  Copies lesson code blocks into examples/lesson-code/{python,dotnet}/
scripts/package.mjs      Release ZIPs: source and dist (Windows: .NET ZipFile through PowerShell; elsewhere `zip`); file list and secret scan from scripts/private-files.mjs
scripts/private-files.mjs The one list of private reports, credentials and local artefacts kept out of release ZIPs and the migration snapshot
src/lib/markdown.mjs     Markdown-subset renderer, lesson parser and validator (REQUIRED_SECTIONS)
src/lib/layout.mjs       Page shell, sidebar tree (navGroups), SITE config, INLINE_SCRIPT
src/pages/pages.mjs      All non-lesson pages + roadmapComponent() + the cheat-sheet pages
src/data/curriculum.mjs  MODULES (parts), ROADMAPS, ROUTES, LEVELS, REVIEWED
src/data/cases.mjs       CASES (11), sources without URLs
src/data/projects.mjs    PROJECTS (8 capstones, each with python and dotnet routes)
src/data/reference.mjs   HARDWARE, WORKLOADS, GLOSSARY (290), CHECKPOINTS (7 quizzes)
src/content/lessons/<part>/<id>.md   73 lessons; part folders: start, data, ml, dl, llm, apps, ops
public/assets/app.css    The only stylesheet
public/assets/app.js     The main client script (sim.js and anim.js load only on pages that need them)
examples/                Runnable code; examples/quickpath/quickpath.py is the main demo file
tests/static-checks.mjs  HTML checks on dist/ (including zero external links)
tests/e2e.mjs            Playwright checks (the count is printed at the end of the run; includes a layout check of every drawing); writes qa/e2e-results.json and qa/screenshots/
```

**Pages (151, including 5 simulation pages, the tutorials index, 5 tutorials, the calculators index and 5 calculators):** index (the landing page: title, a "Get started: free learning" button to start.html, an overview with live counts, no sidebar), start (the welcome page with the starting-point chooser and resume card), plan (12 weeks), roles, roadmaps, lessons (catalogue with filters), solve (decision guide),
maths (maths names map, generated from every lesson's maths section), simulations (the Simulation lab catalogue), animations (the Animation gallery, generated from every lesson's animations), 7 part pages (`part-1-start.html` …
`part-7-production.html`), 73 lessons, projects + 8 capstones, cases + 11, hardware, glossary, cheat sheets (an index and 13 sheets), assessment,
progress, about, author (About the author), editorial (Editorial policy), 404. Output uses **relative links** and works from `file://`; the one exception is `404.html`, which uses root-absolute links because hosts serve it at any depth (REL-01A.2).

---

## 3. Commands

```bash
npm run build          # always run after any change; fails on content, link or external-link errors
npm run serve          # preview at http://localhost:8080
npm run test:static    # links, anchors, one h1, heading order, unique ids, placeholders, ZERO external links; no script twice; structured dates visible as <time>; 404 noindex without canonical
npm run test:e2e:edge  # same browser tests in installed Microsoft Edge (use this one on the owner's machine)
npm run test:e2e       # browser tests (first time: npm install && npx playwright install chromium)
npm run test:examples  # needs Python 3.10+ with numpy, pandas, scikit-learn
npm run extract:code   # after editing any code block in a lesson
npm run verify:code    # after extract:code: really compiles C# and runs Python; updates qa/code-status.json (needs .NET SDK, internet for NuGet)
npm run verify:cases   # twin examples only: compiles and runs each C# twin and fails (exit 1) unless it prints exactly what its Python program prints
npm run check:sims     # every simulation's JavaScript calculation equals its Python program's numbers (also part of npm test)
npm run check:anims    # every animation block parses and matches its scene (also part of npm test)
npm run test:calc      # calculator formulas, units, validation and presets (tests/calc.test.mjs; also part of npm test)
npm run check:maths    # every maths moment and Applied Maths calculation adds up (also part of npm test)
npm run test:dates     # page dates: valid, not in the future, no fallback dates (also part of npm test)
npm run audit:links    # internal links in dist/: broken links and orphans fail (also part of npm test)
npm run check:links    # after adding or changing a source in src/data/sources.mjs (needs internet)
npm run package        # release ZIPs into release/ (rebuilds dist: never run it during a browser test run)
npm run test:package   # archive exclusion regression test; also inspects today's release ZIPs when they exist (part of npm test)
npm run test:iis       # after deploy.ps1: Edge opens clean, .html and missing nested addresses on http://localhost:8091 and checks status, asset Content-Type and computed styles
npm run list:visuals    # which lesson and diagram each Visual tab belongs to
```

**Definition of done for every change:** `npm run build`, `npm run check:maths`, `npm run check:anims`, `npm run test:static` and `npm run test:e2e:edge` pass
(the Playwright Chromium download is blocked on the owner's Windows machine, so browser tests use the installed
Microsoft Edge via `--channel=msedge` or `PW_CHANNEL=msedge`).
After a layout or shared-template change also run `PW_CHANNEL=msedge npm run test:layout` (every page at 1920, 1440, 1366, 1024, 768, 390 and 360 px, zoom widths, dark theme, focus mode and hidden sidebar; fails on sideways scrolling, broken words in metadata and badges, a narrow facts column or an author row in a side panel; writes qa/layout-audit.json).
**Marketing synchronisation (owner requirement 2026-12-17, every content milestone):** keep `docs/MARKETING_RELEASES.md` (one row per milestone: ID, completion date, title, summary, brief path, proposed canonical URL, status `LOCAL_ONLY`, `PENDING_RELEASE` or `LIVE_VERIFIED`, production check date and evidence, priority, campaign ideas) and write `docs/marketing/DEV_AI_<id>_MARKETING_BRIEF.md` for each milestone (content, audience, advantages, primary and long-tail keywords, search-demand evidence or "not measured", Facebook and Instagram hooks, caption, carousel with alt text per slide, Reel ideas, visuals, Python and C# verification status, CPU/GPU/RAM/VRAM points, live and future URLs, growth recommendations). Never invent search volumes, benchmarks or publication status; new content stays `LOCAL_ONLY` until production publication is approved and verified. These files are repository documentation only: the build never copies `docs/` into `dist/` and `npm run test:static` fails if it does. No credentials, Search Console figures or private machine details; no final marketing images (the marketing conversation makes them).
**Release policy (owner decision 2026-12-04, overrides per-change merges):** no deployment per milestone. Work continues locally on the
current branch (`seo-02-m4-dates`; PR 26 stays open and unmerged). Do NOT create commits, push, open PRs, merge into `main` or deploy to
Cloudflare without the owner's explicit final release approval, and do not ask for merge or production approval after each milestone.
Local builds, tests and the local IIS deploy below are allowed. Record each milestone and its real test evidence in QA_REPORT.md. Never
reset, discard or rewrite history; keep all existing uncommitted changes. At the final release, consolidate all approved work into one PR
review and one production deployment.
**Deployment (standing rule from the owner):** after every requested change, once the checks above pass, run
`powershell -ExecutionPolicy Bypass -File scripts/deploy.ps1` (elevated). It rebuilds the site and mirrors dist/ as plain static files into `D:\AI\GuideApp\deploy`, writes a
`web.config` there (security headers from dist/_headers, the site 404 page) and redeploys the local IIS site "AIGuide"
(http://localhost:8091/, pool "AIGuide"). Clean addresses (`/lessons/x`, `/calculators`) answer with a 302 to the `.html` page through IIS's built-in HTTP Redirection module (no URL Rewrite), so the addresses used in production also work locally; then run `npm run test:iis`. No exe or server code is used: the deploy folder is a complete static site
that can be uploaded to any static host. Report the smoke test.
**Migration pack (owner request 2026-11-05):** `D:\AI\GuideApp\migration` (beside `deploy`) holds the migration markdown files, `source-snapshot.zip` and `UpdateMigration.exe`, used to continue development on a second machine. The hand-written parts live in `migration-src/*.md`; the generator is `scripts/migration-sync.mjs` and the exe source is `scripts/migration-exe/UpdateMigration.cs`. After a change that affects context, decisions, design, environment or open items, update the matching `migration-src` file and run `D:\AI\GuideApp\migration\UpdateMigration.exe --no-pause` (or `node scripts/migration-sync.mjs`). Never put migration files in `deploy`. The sync leaves private reports (the `.gitignore` report patterns and any `search-console/` folder) out of the snapshot and the inventory.
If you changed an example or a quoted output, also run `npm run test:examples` and re-copy the real output.
If you changed lesson code, run `npm run extract:code`. Report actual results; never claim a test passed
without running it. If a test must change because behaviour intentionally changed, say why.

---

## 4. Content model

### 4.1 Lessons (`src/content/lessons/<part>/<id>.md`)

```yaml
---
id: app-rag                    # unique, lowercase, hyphens; file name = id
title: "RAG: answering from your own documents"
module: apps                   # start | data | ml | dl | llm | apps | ops
level: Intermediate            # Beginner | Intermediate | Advanced | Expert
minutes: 90                    # study estimate
goal: One-sentence learning goal.
prereqs: app-embeddings, app-llm-api   # lesson ids (may be empty)
reviewed: 2026-11-02
evidence: What the learner produces to prove completion.
code: Python executed 2026-11-02 (quickpath.py chunking); C# not compiled (no .NET SDK in the build environment)
---
```
Titles may be written with or without surrounding double quotes; the parser removes them.

Optional front matter `updated: YYYY-MM-DD` is the date the lesson's content last changed (it feeds the sitemap `lastmod` and the lesson's structured data). It is independent of `reviewed`: a later review does not change it, and a lesson without `updated:` gets no `lastmod`. The lesson facts show it as "Content last changed" (a `<time>`), so the visible date matches the structured data (REL-01A).
**Page dates (SEO-02 M4):** `src/data/page-dates.mjs` is the only source of sitemap `lastmod` and structured-data dates. When you make a significant content change (text, code, maths, diagrams, simulations, animations), set the lesson's `updated:` to that day, or the page's `modified` (with `evidence`) in `PAGE_DATES`. Every case, capstone and cheat sheet is listed there by hand: a new one gets no date until a verified date is added. Typos, styling, link checks and shared page furniture are not significant. Pages not listed (home, catalogues, part pages, tools) get no `lastmod`; never use the build date, file timestamps or the newest lesson date. `published` is the day the page first went live here (site launch 2026-11-20). `npm run test:dates` and `npm run test:static` enforce this. SEO and AI-search details are in `docs/SEO_AND_GEO.md`.

Optional front matter `maths:` is one of `none`, `basic arithmetic` (default), `algebra`, `advanced optional`; it is shown on
the lesson and is a catalogue filter. The `code:` line is a human note about Python and about tools that were not run; it must
not state a C# result, because the pills come from `qa/code-status.json`.

**Required `##` sections, exact titles, in this order** (the build enforces order):
`In plain words` (≥ 50 words), `Real-world example`, `How it works`, `Python example`, `.NET (C#) example`,
`Maths behind it` (a `-` list of names; it feeds maths.html), `Common mistakes`, `Quick check`.

**Optional section `## Applied Maths - Statistics`** sits anywhere after `How it works` and before `Maths behind it`. One intro sentence,
then 2–4 topics, each `### Topic (plain description)` containing: `**Where it is used:**`, a ```` ```formula Title ```` block
(plain-text formula, no LaTeX), `**In plain words:**`, and two or more `**Example 1: label.**` / `**Example 2: label.**`
worked examples. The build renders each topic as a collapsible `<details class="maths-item">` and enforces the formula and
example counts. Check without building: `node scripts/check-maths.mjs <lesson.md ...>`.

Optional `### Related concepts` at the end of "How it works" covers closely related terms in a few lines each
(14 lessons use it so that no concept is missing).

**Quick check** (2–5 questions):
```
Q: Question text?
A: Answer and explanation.
```

**Markdown supported:** `###`/`####`, paragraphs, `-` and `1.` lists, pipe tables, fenced code with language and
title (```` ```python serve.py (FastAPI; not run here) ````), `` `code` ``, `**bold**`, `*italic*`, callouts
(`> **Note:**`, `> **Warning:**`, `> **Expected output:**`).
Output blocks are ```` ```text Output of quickpath.py <demo> (executed) ````; keep that title format, because a
verification script compares those lines with real runs.

**Links** (the build fails on unknown targets and on any raw outside address):
`[text](lesson:app-rag)`, `[text](project:c04-rag-assistant)`, `[text](case:klarna)`, `[text](page:solve.html)`,
and `[text](source:sklearn-linear)` for a registered outside source.

**Adding a lesson:** create the file, add its id to a group in `MODULES` (curriculum.mjs), optionally to a
roadmap node, add glossary terms if it introduces new ones, then build, test and `npm run extract:code`.

### 4.2 Roadmaps (`ROADMAPS`)
Node fields: `n`, `title`, `short`, `effort` ("X–Y h"; the calendar parses both numbers), `desc`, `lessons[]`,
optional `projects[]`. The overview grid supports 9, 10 or 12 steps (`.steps-9/10/12` in app.css).

### 4.3 Cases (`CASES`)
Fields: `id, company, industry, category, difficulty, tracks[], effort, confirmed, problem, concept,
results[{text, date, caveat}], workflow[], tech[[layer, suggested, alternatives]], example{input, output},
project, acceptance[], risks[], sources[{ref, title, publisher, type}]`. `ref` is an id in `src/data/sources.mjs`, which holds
the address; there is **no `url` field** in cases.mjs. Research notes stay in CONTENT_SOURCES.md. `confirmed` and `results` contain only what sources state; `workflow`/`tech` are the
guide's suggested design and are labelled as such on the page.
Optional longer parts (SEO-03B): `src/content/cases/<id>.md` with sections `=== headline ===`, `=== summary ===`, `=== evidence ===`, `=== design ===`, `=== code ===` (lesson markdown: diagrams, maths moments, code, `source:` links; a line `@include <repo path>` copies an example program in). `CASE_CHECKS` entries may be `{ date, text }`. Case example programs live in `examples/case-studies/` (Python plus C# twins).

### 4.4 Capstones (`PROJECTS`)
Fields: `id, n, title, track (applied|ml|lm), level, effort, reuses[], requirement, prereqs[], architecture[],
steps[], python, dotnet, io{input, output}, data, tests[], rubric[], stretch[], security, acceptance[],
structure, evidence`. Optional longer parts (SEO-03C): `src/content/projects/<id>.md` with `=== summary ===` ("In short") and `=== guide ===` (step-by-step guide); loaded by `src/lib/parts.mjs`, the same loader the cases use. A `STARTERS` entry may carry `date` (the day its commands were last run).

### 4.5 Reference data
`HARDWARE` tiers have no prices (not verified). `GLOSSARY` is `[term, definition, lessonId]`.
`CHECKPOINTS` are `{id, title, questions[{q, options[], answer (index), why}]}`, one per part (32 questions; the last in each part is a practical one).
`CASE_CHECKS` (cases.mjs) holds the dated source-check note per case; `STARTERS` (projects.mjs) holds each capstone's verified starter commands and limits.

### 4.6 Examples
`examples/quickpath/quickpath.py <demo>` backs most lessons (demos: env, rules_vs_ml, lifecycle, data, anomaly,
pca, bpe, bigram, sampling, llm_size, lora, chunking, hybrid, pii, fairness, cache, serving, registry, batching).
Other folders are described in `examples/README.md`. All data is synthetic. API keys only from environment
variables or .NET user secrets.
**Twin examples (SEO-03C):** a Python program with a C# twin that must print exactly the same lines. They are listed in `TWIN_PAIRS` in `scripts/verify-code.mjs` (the three company case examples, `examples/lora-budget`, `examples/lora-train`, `examples/embed-search`, `examples/embed-train/retrieval_metrics.py`, `examples/forecasting`, `examples/llm-cost`, `examples/genai-eval`, `examples/model-registry`, `examples/causal-ab`, `examples/mcp-basics`, `examples/support-assistant`); `npm run verify:code` and `npm run verify:cases` compile and run each twin and compare the output, and a difference fails the run. Add a new twin to that list. Example runner entries run ONE program each (`[folder, [file, ...args]]`) and live only in `scripts/example-runs.mjs`: list each program separately; `checkRuns()` fails the run otherwise.
**Private reports:** Search Console figures never go into the repository. Reports that quote them (`docs/audits/SEO-*_REPORT.md`, `docs/audits/GEO-AUDIT-REPORT-*.md`, `docs/audits/SEO-02_TECHNICAL_GEO_AUDIT.md`, `docs/audits/private/`) and any `search-console/` folder are in `.gitignore`, and `scripts/private-files.mjs` keeps them out of the release ZIPs (`scripts/package.mjs`) and the migration snapshot (`scripts/migration-sync.mjs`, which also withholds their names in `10-sync-log.md`); `npm run test:package` checks it. Name new private reports to match those patterns.

### 4.7 Diagrams (every lesson has at least 3; one for each concept the lesson introduces)
A fenced block `diagram <type> <title>` renders accessible HTML+CSS (src/lib/diagram.mjs, styles at the end of app.css).
No images, inline styles or scripts. Body lines: `note: caption`, `loop: label`, items `- Label | detail | kind`, groups `## Title | kind`.
Types: flow, loop, layers, compare, nest, matrix (x:, y:, 4 items), lanes, fan, merge, bar (detail = percent).
Kinds: input, process, model, output, store, warn, bad (plain if omitted). Label max 48 chars, detail max 130, 2-8 items.
Diagrams must agree with the lesson text, hold no formulas (formulas live in the Applied Maths section) and no invented numbers (bar percents are illustrative).
Check without building: `node scripts/check-diagrams.mjs [part...]`. `npm run test:static` fails on a lesson with fewer than 3.

---

### 4.8 Maths moments (worked calculations inside a section)
A fenced block `maths <title>` with one item per line, `key: text`. Required: `situation:`, `find:`, at least one `step:`, `why:`.
Optional: `table:`/`row:`, `note:`, `result:`, `formula:`, `means:`, `caution:`, `try:` with `answer:`, `widget:`, `deeper:`.
A step is `step: what we do | calculation = result`; use × ÷ − and write powers as `^2`. The build evaluates every step and fails
if it is wrong (rounded results use `≈`). Widgets: `mean`, `line`, `confusion`, `gradient`, `dot`, `softmax`, `weighted`, `memory`
(see WIDGETS in src/lib/maths.mjs), for example `widget: mean 2,4,6`. Numbers must be small enough to check in the head, the
situation everyday, and the `why:` must tie the result to the lesson. Put the block where the idea is first needed.

### 4.9 Simulations (live, in the lesson; plan in docs/SIMULATIONS_FULL_PLAN.md)
An optional lesson section `## Live simulation` (after "How it works", before "Python example") holds one or more fenced blocks
`sim <module> <Title>` with keys `preset:`, `question:`, `watch:` (1-4), `try: id | goal` (0-4), `predict: question | option | option` with
`answer: n | explanation`, `leaves-out:` (required) and `reference: examples/.../file.py`. The build renders readable static markup; `public/assets/sim.js`
(engine: controls, narrator live region, readouts, loop, challenges, theme colours) and the module file `public/assets/sims/<module>.js` bring it to life.
Modules so far: `nn` (neural network playground), `bpe` (tokens), `gen` (text generation loop), `attn` (one attention layer, tiny trained model in
`attn-model.js`), `sup` (supervised algorithms), the Transformer series `tf1` (words to numbers), `tf4` (one block stage by stage), `tf5` (writing one word at a time, cache),
`tf6` (training against using), all on the same tiny model (21 words, one block with 2 heads, feed-forward and layer norm), plus `gd` (gradient descent), `train` (optimiser race) and `bp`
(backpropagation), and the Phase 2 set `reg`, `cls`, `bv`, `cv`, `km` (k-means and DBSCAN), `pca`, `anom`, whose shared calculations are in `core.js` (Python twin
`examples/sim-core/core.py`; helper `AIQPSim.plot`), and the Phase 3 set `mb` (model builder), `lw` (a count model learning to write), `emb` (embedding training), `lora` (LoRA, its variants and quantisation), `hw` (does a model fit in GPU memory, and a memory-bound speed limit; lesson llm-hardware), `vs` (vector search), `rag` (retrieval), whose calculations are in `llm.js` (Python twin `examples/sim-llm/llm.py`), and the Phase 4 set `cnn` (convolution), `seq` (running state), `txt` (TF-IDF), `ae` (autoencoder and diffusion noise), `gnn` (message passing), `spec` (spectrogram with a real Fourier transform), `rl` (Q-learning grid world and bandit), whose calculations are in `dl.js` (Python twin `examples/sim-dl/dl.py`), and the Phase 5 set `rec` (recommender), `ts` (forecasting), `bay` (probability of a test result), `cau` (Simpson's paradox), `srch` (maze search and a game tree), `csp` (backtracking), whose calculations are in `ai.js` (Python twin `examples/sim-ai/ai.py`), and the Phase 6 set `rul`, `loop`, `spl`, `cln`, `feat`, `lab`, `api`, `agent`, `mm`, `inj`, `evl`, `fair`, `mcp`, `sov` (checking a structured reply), `ctx` (conversation history and the context window) for the start, data and application lessons, whose calculations are in `fnd.js` (Python twin `examples/sim-apps/apps.py`; `mcp` is a step-through with no calculation), and the Phase 7 set `val`, `rel`, `mon`, `srv`, `arch` (production lessons) and `ppl` (perplexity and answer scoring), whose calculations are in `ops.js` (Python twin `examples/sim-ops/ops.py`). `simulations.html` ("Simulation lab") is generated from every lesson's `## Live simulation` section, so a new simulation appears there by itself. Register a new module in `SIM_MODULES` (src/lib/sim.mjs); a module that needs the shared model lists `attn-model.js` and `attn.js` in `SIM_FILES`. The shared UI helpers
(`AIQPSim.ui.vecRows`, `bars`, `legend`) live in `attn.js`.
Rules: the calculation is real, repeatable (LCG random numbers) and kept in `AIQPSim.logic.<module>` so Node can run it; every module has a Python
program in `examples/sim-*` that prints the same headline numbers and `scripts/check-sims.mjs` compares them; data is made up and labelled; a "What this leaves
out" note is required; colours come from the `--sim-*` tokens; no inline styles or scripts; reduced motion is respected; the default settings must not already
satisfy a `try:` goal. Challenge ticks are stored under a separate key `aimlqp.sim.v1` (not yet in the progress export). The trained weights of the attention model are
produced by `examples/sim-attention/train_tiny.py` (NumPy, hand-written gradients checked numerically). C# versions of the simulation calculations are not written yet.

### 4.10 Visual tabs and cheat sheets (owner requirement 2026-11-23; plan and status in docs/VISUALS_PLAN.md)
Every diagram keeps its boxes. A drawn picture is added as a second tab of the same diagram: a ```` ```visual <title> ```` block placed straight after a
```` ```diagram ```` block, with `file:` (src/visuals/<file>.svg), `alt:` (the text alternative, required) and `caption:` (one visible sentence). `src/lib/visual.mjs`
joins the two into `<div class="vz">` with a tab list ("Boxes" first, then "Visual"). Without the script both panels show; `app.js` adds the tab bar, remembers the
choice in `prefs.visualTab`, and the arrow keys switch tabs. A diagram with no visual is unchanged. Rules: the visual says the same thing as its boxes and text (same labels,
same numbers); made-up numbers are labelled; the SVG uses only the `vz-*` classes in app.css, which take colours from the tokens (no `style=`, no script, no outside address, no `<image>`);
text must stay inside the picture and never overlap other text (checked for every drawing by tests/e2e.mjs); drawings are my own, never copies of other people's pictures.
Look at all of them: `npm run list:visuals` (which lesson, section and diagram), `npm run serve` then http://localhost:8080/visuals-sheet.html (every visual on one page, light and dark).
Cheat sheets live in `src/data/cheatsheets.mjs` (13 sheets: one per part and six by topic) and are built into `cheat-<id>.html` plus `cheatsheets.html`; every panel links to its lessons
and may show one of the drawings.

### 4.11 Concept animations, the "Animated" tab (owner request 2026-12-01; plan and status in docs/ANIMATIONS_PLAN.md)
A third diagram tab, after "Boxes" and "Visual". Two kinds, both rendered by `src/lib/anim.mjs` and driven by `public/assets/anim.js` (loaded only on pages that have one):
- **Auto:** a `flow`, `loop`, `layers`, `fan`, `merge` or `lanes` diagram is animated from its own items, so it always agrees with the boxes. Every lesson has them (225 auto animations).
- **Story:** a ```` ```anim <title> ```` block placed straight after a diagram (or after its `visual` block) with `actor: Name | subtitle` (2-6), `scenario: Name | description | ok|warn|bad`
  (1-5, the first `ok`), `step: Actor -> Actor | label | detail | warn|bad` (2-12 per scenario, tone optional) and `note:` (say the example is made up). The build fails on unknown actors and on limits.
- **Scene:** an `anim` block with `scene: <name>` and steps written `step: label | detail | tone` (no actors). The picture comes from `src/lib/scenes/<name>.mjs`
  (registered in `SCENES` in anim.mjs), which gives every element one state per step (`x`, `y`, `o`, `s` bar length, `c` class, `t` text, `type`); the build checks that the scene and
  the block have the same scenarios and step counts. First scene: `rag-evidence` in lessons/app-rag. Scene classes are `sc-*` in app.css.
The build writes the picture (SVG with `an-*` classes, colours from the `--anim-*` tokens) and an ordered step list into the page, so everything is readable without the script and in print.
The script adds the controls (Previous, Play/Pause, Next, Restart, progress, speed saved as `prefs.animSpeed`), highlights the current step, moves the dot with the Web Animations API (allowed by the CSP;
with reduced motion it jumps), never starts on its own, plays one animation at a time and pauses out of view. The chosen tab is `prefs.visualTab` (`boxes`, `visual` or `anim`).
Stories must agree with the lesson text and hold no formulas or invented facts.

### 4.12 Practical tutorials (SEO-04A, 2026-12-07)
A tutorial builds ONE complete, tested program step by step; it must not repeat a lesson's theory (link to the lesson instead).
Metadata in `TUTORIALS` (src/data/tutorials.mjs): `id, title, description (≤160 chars), level, minutes, language, tools[], objectives[], knowledge[], prereqs[] (lesson ids), related{lessons, projects, cheats, sims}, example{folder, project | twin: true, files{cs, python}}, sources[]`. A `twin` example is a Python program with a C# twin listed in `TWIN_PAIRS`.
Text in `src/content/tutorials/<id>.md` with `=== summary ===` (In short, answer first) and `=== body ===` (one `##` section per step; inside, the lesson markdown subset).
Pages: `tutorials.html` (index, no date) and `tutorials/<id>.html` (TechArticle structured data, visible and structured dates from `PAGE_DATES`, Practice nav link, llms.txt section). Link to one with `[text](tutorial:id)`; lessons in `related.lessons` and capstones in `related.projects` link back automatically.
Guards: every ```cs and ```python line must exist in `example.files` (the build fails otherwise), except a block whose title says "not run" (for example an MLflow call that needs a server; syntax-check it and claim no run); `npm run verify:code` / `verify:cases` build and run the project (or run the Python program after its C# twin has been compared) and fail unless every quoted ```` ```text Output of examples/... ```` block appears in the real output (result in `qa/code-status.json` → `tutorialExamples`, shown as the page's pill). The tutorial splitter ignores `## ` lines inside fenced blocks (diagram groups).
Tutorials (5): `mlnet-time-series-forecasting` (examples/mlnet-forecasting, ML.NET 6.0.0), `local-llm-vs-cloud-api-cost` (examples/llm-cost twin; made-up prices, pricing mechanisms checked on provider pages 2026-12-07) `generative-ai-project-lifecycle` (examples/genai-eval twin, release gate), `model-versioning-and-registry` (examples/model-registry twin; a simplified educational registry, not a replacement for MLflow; MLflow aliases and tags, not deprecated stages) and `causal-inference-ab-testing` (examples/causal-ab twin; normal-approximation intervals with stated assumptions, difference-in-differences, placebo check).
**Publication dates (SEO-04B):** a page written but not yet live has `created`, `modified` and `pending: true` in `PAGE_DATES` and NO `published`. It shows only "Content last changed" and its structured data has `dateModified` but no `datePublished`. Release gate: on the day it goes live replace `pending: true` with `published: '<that day>'`; `RELEASE=1 npm run test:dates` fails while any page is pending. This applies to every new dated page. The Cloudflare production build (`WORKERS_CI`) also stops while any page is pending (REL-01A.1), so a merge to `main` cannot deploy undated pages; to check the Cloudflare variant locally before go-live, add `ALLOW_PENDING_DATES=1` (Cloudflare never sets it).

### 4.13 Calculators (SEO-05A, SEO-05B and SEO-05C, 2026-12-07)
Standalone interactive calculators at `calculators.html` (index) and `calculators/<id>.html`: `llm-vram-calculator` (inference GPU memory: weights = parameters × bits ÷ 8, quantization metadata as extra bits per weight, optional KV cache = 2 × layers × KV heads × head dimension × tokens × sequences × cache bits ÷ 8, runtime allowance; GB and GiB) and `lora-parameter-calculator` (r × (d + k) per targeted matrix, up to 4 shape groups, adapter weights at FP16 and FP32, optional gradients and two 32-bit Adam states per parameter, full fine-tuning rule of thumb 16 bytes per parameter, labelled as depending on the setup; the rank limit is a calculator scope, not a mathematical rule), `forecast-error-calculator` (SEO-05B; error = actual − forecast; MAE, MSE, RMSE, MAPE, MASE and mean error (bias) as in FPP3 section 5.8; MASE is scaled by the training history at seasonal lag m, never by the test values; a zero actual value makes MAPE "not defined" and no point is dropped; a constant history or a history of m values or fewer leaves MASE undefined or not calculated) and `embedding-storage-calculator` (SEO-05B; raw bytes = vectors × dimensions × bytes per dimension for Float32, Float16 or Int8; metadata, index overhead percent and stored copies are the user's assumptions; totals above Number.MAX_SAFE_INTEGER bytes are refused; no model-specific dimensions).
- **One copy of every formula:** `public/assets/calc-logic.js` holds fields, validation, formulas and result text (`AIQPCalc.defs`). The build imports it (via `src/data/calculators.mjs`) to render the form and a worked result for the default inputs (readable without JavaScript), `public/assets/calc.js` runs it in the browser (textContent only, nothing sent or stored), and `tests/calc.test.mjs` checks it (`npm run test:calc`). Never duplicate a formula in another file.
- Metadata in `CALCULATORS` (`src/data/calculators.mjs`): `id, title, short, description, level, related{lessons, tutorials, projects, cheats}, sources`. Text in `src/content/calculators/<id>.md` (`=== summary ===`, `=== body ===`); its maths moments are evaluated by the build. Link with `[text](calculator:id)`. Related lessons (side panel), capstones and cheat sheets ("Practise and apply") link back automatically.
- Structured data: `WebApplication` (factual, no FAQ or rating markup) with `dateModified` from `PAGE_DATES`; new calculators are `pending: true` until they go live.
- `classification-metrics-calculator` (SEO-05C) has two modes on one page: `CALCULATORS` entry `modes: ['classification-threshold-explorer']` renders a second widget from that definition. Both modes share `AIQPCalc.clsMetrics(tp, tn, fp, fn)` (accuracy, precision, recall, specificity, F1 = 2TP ÷ (2TP + FP + FN), balanced accuracy, FPR, FNR, NPV, MCC); a zero denominator gives `null`, shown as "not defined" with the reason, never 0. Confusion matrix rows are the actual class and columns the predicted class (scikit-learn). Threshold rule: predicted positive when probability ≥ threshold; labels must be 0 or 1 and probabilities 0 to 1, and nothing is skipped. Widget headings and ids carry the definition id, so several widgets fit on one page.
- Field types: `number`, `select`, `check`, `range` (a slider with a live `<output>`; `step`) and `list` (a textarea of numbers separated by commas, semicolons, spaces or new lines; strict number syntax, values within ±1e12, a maximum count, `optional` allowed). Presets may be grouped: an entry `[label, values, group]` with `presetLabels[group]`. Field groups get their fieldset legend from `groupLegends[group]`. A result view may add `table` (one or an array; caption, head, rows, optional `rowHeads` and `cls`; rendered by the build and the script) and `bars` of five kinds: stacked (optional `capacity` marker), `compare`, `scores` (0 to 1 bars, an undefined score in words), `lines` (metric curves against a threshold with dash patterns, marker shapes and a threshold line) or `series` (actual-versus-forecast SVG line chart: solid line with round markers against dashed line with square markers, never colour alone). Verdict `data-status` is `ok`, `bad` (both with a text mark) or `info`. A metric that is undefined is shown as words, never NaN or Infinity, and any non-finite number turns into a form error.
- Results are estimates: every result states what it leaves out. Do not invent model architecture values or benchmarks; presets are parameter counts or labelled illustrative shapes.

### 4.14 Simulation pages (SEO-07A, 2026-12-16; plan in docs/SIMULATION_PAGES_PLAN.md)
A simulation may have its own page, `simulations/<id>.html`, beside its place in the lesson. Five exist: `k-means-dbscan` (ml-unsupervised), `q-learning-grid-world` (dl-rl), `rag-chunking` (app-rag), `attention` (dl-transformers) and `temperature-top-p` (llm-tokens). Metadata in `SIM_PAGES` (src/data/sim-pages.mjs): `id, title, short, description, level, lesson, module, preset, related{lessons, tutorials, projects, calculators, cheats}, sources[]`.
The ```sim block is read from the lesson (never copied); the build fails if the lesson has no single matching block. The page's own text is `src/content/simulations/<id>.md` (`=== summary ===`, `=== body ===`): how to use it, experiments with real numbers, a worked step, mistakes. It must not repeat the lesson's theory.
Every quoted number must be printed by the simulation's Python program (`npm run check:sims`), and tests/e2e.mjs compares the page's tables with the simulator. On its own page the tool comes first and "Predict first" becomes "Test yourself" (`ctx.simGoals` in src/lib/sim.mjs); goal ticks are shared with the lesson.
Link with `[text](simulation:id)`. The lesson (under the simulation and in the side panel), the Simulation lab and llms.txt link to it automatically. New pages are `pending: true` in `PAGE_DATES`, which stops the Cloudflare build until the go-live date is set.
Page text with `## ` sections must be rendered with `sectionsHtml()` in pages.mjs: the markdown renderer knows only ### and ####. `npm run test:static` fails if a `#` mark is printed as text.

### 4.15 "Can I run this on my laptop?" panel (2026-12-17)
A fenced block ```` ```hardware <title> ```` in a lesson or tutorial, rendered by `src/lib/hardware.mjs`: `setup: <name> | <needed: yes, no, optional> | <what it needs> | <status>` (2 or more rows; names from `HW_SETUPS`: API client, CPU only, NVIDIA GPU (CUDA), Apple silicon (Metal), Adapter fine-tuning, Full training; status measured, estimate, expected, not tested, not measured or not applicable), optional `os: <system> | <measured, expected or not tested> | <evidence>` rows (DEV-AI-01.4: an operating system the examples were not run on is `expected`, never `measured`), a required `tested:` line saying where the examples ran, and optional `note:` lines. The build fails when a measured operating system is not named in `tested:` and on the phrases "any laptop" or "any CPU". Never merge system RAM and VRAM into one number; mark anything not run as an estimate.

### 4.16 Lesson facts panel (2026-12-17)
The side panel shows Level, Study time, Maths, Content last changed, Reviewed (both as "17 December 2026" in a `<time>`), Code checks (one status pill per line with a text mark, the `code:` note in a "How the code was checked" details element) and a "How this guide is checked" link. The author is not repeated in side panels (owner decision 2026-12-17); the author page, editorial page, case and capstone bylines and the Person structured data stay. In the narrow panel the labels sit above their values (container query on `.rail-card`).

## 5. Design system and UI rules
- Theme tokens live ONLY in `src/design/tokens.mjs` (each colour once, as [light, dark]); the build writes them at the top of
  `dist/assets/app.css`. Never hard-code colours in `app.css`; text contrast ≥ 4.5:1 in both themes (e2e measures it).
  Full reference: `docs/DESIGN_SYSTEM.md`.
- Layout states on `<html>`: `data-theme`, `data-sidebar="hidden"`, `data-focus="on"`. Below 1024 px the sidebar
  is a drawer (scrim, `inert` main, Escape closes, focus returns). Lessons use `.lesson-layout` with a sticky
  `.lesson-rail` at ≥ 1200 px.
- No document-level horizontal scroll; wide content goes in `.table-wrap` or `.stack-on-mobile`.
- Real `<button>`s for actions, `<a>` for navigation, accessible names, visible focus, `aria-expanded` in sync.
- CSP: no inline `style=""` and no new inline `<script>`; JSON data blocks are fine.
- Full screen (owner 2026-12-01): at 1200 px and wider the lesson column fills the space beside the side panel (no fixed cap), and in focus mode a lesson uses the whole screen.
- Type and layout: lesson text is ONE column, at most 72ch wide (owner priority 2026-11-13, replaces the two-column prose of 2026-11-04); diagrams, code and tables may use the full lesson width and stay BELOW the text (never side by side with text: the owner rejected that). Below 1200px the lesson side panel moves under the lesson. about/assessment/case/capstone pages use two columns (.content.cols, 1500px), plan/roadmap/glossary use 2+ column grids. Card-like list items must override the prose max-width with a `.content`-prefixed rule.
- Report style (2026-11-04, modelled on the owner's AssistBot architecture report): every lesson section is a bordered panel with a numbered blue badge heading (CSS counters), callouts have a coloured left bar, tables have a tinted header and cell borders above 720px, and the lesson facts show Python/C# status as pills (`pill-ok`, `pill-warn`; built by codeStatus() in build.mjs from the `code:` front matter). About, quiz, case and capstone sections use the same panel (`.content.cols`). Not copied from the report: its filter bar, its zoom button and its CDN diagram library (external scripts are not allowed).
- Sidebar group ids must be unique (the "Start here" pages group is `begin`, Part 1 is `start`).

## 6. Client behaviour (app.js)
- Storage key `aimlqp.v1` (never rename it): `{ version: 2, prefs: { theme, sidebar, focus, rail, lang, start }, progress: { "<type>:<id>": { done, at } }, last: { id, title, at } }`.
  `migrate()` in app.js upgrades version 1 data in place and never drops progress; add a case there whenever the shape changes.
  Types: `lesson:`, `project:`, `skill:`, `exercise:`. All storage access in try/catch; the site works with storage blocked.
- Export `{ schema: "aimlqp-progress", version: 2, exportedAt, progress }`; import accepts version 1 or 2, validates schema and
  ids, then replaces progress. Reset clears progress only.
- Search: titles from `search-index.js` (loaded with the page); lesson text from `search-text.js`, loaded on first use of the box.
- Maths calculators (`.mm-widget`) and the code language switch (`[data-lang-switch]`) are hidden until the script runs.
- Filters: `.filters[data-filter-target]` with `select[data-filter]` values slugified; cards carry `data-<key>`.
- Roadmaps: tablist, panels `#applied #ml #lm`, deep links `#node-<id>-<n>`.

## 7. How to work on this project
1. Read this file and the relevant sources first; follow existing patterns.
2. Prefer editing content and data files; do not add npm runtime dependencies or frameworks without asking.
3. Build → static checks → e2e after every change. Fix failures rather than weakening tests.
4. New facts about companies: record the source with date in CONTENT_SOURCES.md and show title + publisher on
   the page (never a link). If you cannot verify something, say so in the content.
5. Update QA_REPORT.md and PROJECT_PLAN.md when behaviour changes.
6. Summarise what you changed, the commands you ran and their real results.

**Do not:** add outside links that are not in the source register, load anything from another site, force maths where it adds nothing, add a backend, analytics other than the approved Cloudflare Web Analytics, or CDNs, put keys in code, invent numbers,
claim untested code works, use root-absolute `/` links, or add inline styles/scripts.

## 8. Known limitations
- C# samples: all lesson samples **compile** (.NET SDK 10.0.400, newest NuGet packages) and those that need no model, service or data also **run**; the rest are compiled only (see each lesson and `qa/code-status.json`, last run 2026-11-16).
  FastAPI, MLflow, PyTorch, LangGraph and model calls are not run and are labelled. Most Python lesson blocks are excerpts and
  are syntax-checked only; the example programmes they quote do run. See `qa/code-status.json`.
- The lesson text has had no independent subject review. The older Applied Maths topics are verified numerically but not yet
  rewritten step by step. Open work is listed in `IMPLEMENTATION_PROGRESS.md`.
- Browser tests run in Microsoft Edge and Google Chrome (e2e); Firefox was checked by screenshots only (no automated run, Playwright cannot drive stock Firefox); Safari/WebKit is untested. Every simulation passes automated structural accessibility checks in light and dark themes (labelled pictures, buttons and controls, an announcing status line, text status for goals, keyboard order), but no real screen-reader session has been run and there is no independent subject-matter review.
- Search is simple term matching.

---

## 9. Advertising (Google AdSense) - owner decision 2026-11-05

The owner will host the site publicly and earn from Google AdSense. Everything is **off by default**; the default build is the fully self-contained site and all tests keep their strict meaning.

Environment variables read by the build (no values are stored in the repository):
- `ADSENSE_CLIENT=ca-pub-...` : stage 1 (approval). Adds the Google loader script and `google-adsense-account` meta tag to every page, writes `dist/ads.txt`, switches the privacy wording and sends the CSP as `Content-Security-Policy-Report-Only`. **Requires `SITE_URL`**: the build fails without it.
- `ADS_SLOTS=on` plus `AD_SLOT_RAIL`, `AD_SLOT_END`, `AD_SLOT_FOOTER` (numeric ad unit ids) : stage 2 (ads visible). A slot with no id is not rendered.
- `CONTACT_EMAIL` : optional; adds a contact line to `privacy.html`.

Slots (`adSlot()` in `src/lib/layout.mjs`): `rail` (bottom of the lesson side rail), `end` (after the lesson completion panel), `footer` (content pages only: glossary, hardware, each case and each capstone; changed 2026-11-25 because Google does not allow ads on navigation or thin pages, so catalogue, part, index and map pages have none). Each is a fixed-height box labelled "Advertisement", hidden in print and in focus mode. **Never** place ads inside lesson text, diagrams, code, quizzes, near buttons, or on the home, progress, about, privacy and 404 pages. Not more than 2 ads per lesson page.

Rules: do not put publisher or ad unit ids in the repository. Do not add inline scripts for ads (the `push({})` call lives in `public/assets/app.js`). Google supports only a strict nonce-based CSP; a static host cannot add nonces, so the ads build uses Report-Only CSP until a host that can add nonces is chosen. The consent message for the EEA, UK and Switzerland must be set up inside the AdSense account (Privacy & messaging); no consent code is in this repository.
`npm run test:static` allows only the Google loader URL, and only when `ADSENSE_CLIENT` is set (and the site's own `SITE_URL` for canonical tags). `npm run test:e2e` is meant for the default build: its "no external resources" check fails on an ads build by design.
