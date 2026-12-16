# Project plan — AI & ML Quick Path

## Goal
The quickest complete route for someone new to AI to understand every main AI and ML concept and build
industry systems, in plain words, with Python and .NET examples, real company cases, short practical maths with worked examples
and no external links.

## Requirements and how they are met

| Requirement | Implementation |
|---|---|
| Beginner to advanced, proper flow | 7 parts, 49 lessons with prerequisites, 3 roadmaps, 12-week plan |
| Short, practical maths | "Applied Maths - Statistics" collapsible panels (formula + two worked examples) where maths applies; "Maths behind it" names; generated Maths map |
| Very simple words, step by step | Fixed 8-section lesson template; "In plain words" first; "How it works" as numbered steps |
| Simple examples and implementations | Python example (real output) and C# example in every lesson; all code also in `examples/lesson-code/` |
| No external links, fully standalone | Build fails on external links; static and e2e checks assert zero; sources shown as text |
| RAG, LLM design and implementation | app-rag, app-rag-advanced, llm-how, llm-tokens, llm-design; capstone 4 |
| Train a model on a laptop, scale to large hardware | llm-train-laptop, llm-scale, hardware page "laptop to large-scale"; capstone 6 |
| Cover all AI/ML concepts | Coverage check over ~150 concepts; 14 "Related concepts" blocks fill gaps; 158-term glossary |
| .NET and Python | Both in every lesson and every capstone; hybrid .NET + Python architecture lesson |
| Real-world cases | 11 sourced company cases with confirmed facts separated from suggested designs |
| Ready for any case | "Solve any case" decision guide (9 steps, approach table, worked examples) |

## Done (2026-11-02 / 03)
- All 49 lessons, 7 part pages, roadmaps, plan, roles, solve guide, maths map, capstones, cases, hardware,
  glossary, 7 checkpoint quizzes, progress, about.
- New demos: serving (real HTTP model server), registry (promotion gate), batching.
- Independent C# review; 5 fixes applied.
- Tests: static checks with zero-external-links rule; 52 Playwright checks; examples runner; output verification.

## Open items
1. Compile and run all C# samples with a .NET 9/10 SDK; pin package versions; update `code:` labels.
2. Run the FastAPI, MLflow, PyTorch and Ollama samples on a machine with those installed.
3. Test in Firefox and Safari; screen-reader pass (NVDA, VoiceOver).
4. Independent subject-matter review of lessons.
5. Re-check case-study facts at least every 6 months (sources in CONTENT_SOURCES.md).
6. Optional: downloadable offline notebook versions of the Python examples.

## Done 2026-11-04
- Diagrams for every lesson (352), renderer `src/lib/diagram.mjs`, styles in `app.css`, rules in CLAUDE.md 4.7.
- Browser tests run in installed Microsoft Edge (`npm run test:e2e:edge`); the site is deployed to local IIS
  through `scripts/deploy.ps1` as plain static files with a generated web.config (site "AIGuide"; no exe).

## 2026-11 upgrade (V2 specification)

Stage-by-stage status, the requirements-to-test matrix, the acceptance checklist and the ordered list of open work are kept in
`IMPLEMENTATION_PROGRESS.md`. Baseline: `docs/audits/BASELINE_2026_UPGRADE.md`. Summary on 2026-11-13: Stages 0 and 1 done;
Stages 2, 3, 4 and 6 partly done; Stage 5 not started apart from case source links; nothing deployed.

## 2026-11-24: visuals

The guide now has Visual tabs (a drawn picture beside the boxes of a diagram) and 12 cheat sheets. Plan and status: `docs/VISUALS_PLAN.md`; design rules: `CLAUDE.md` section 4.10.

## 2026-11-24: hardware lesson

New lesson `llm-hardware` in Part 5 ("Hardware for AI: CPU, GPU, CUDA and putting a model to work"): what a GPU and CUDA are, the software stack, VRAM and memory arithmetic, number formats, loading a model onto a GPU, what to do when it does not fit, other vendors, troubleshooting. Adds a simulation (`hw`), 4 Visual tabs, 14 glossary terms, a cheat sheet and 6 registered sources. 73 lessons in all.

## 2026-11-24: landing page

`index.html` is now a landing page (title, overview, a "Get started: free learning" button). The old welcome page moved to `start.html`. Three mock-ups were compared; the first (classic landing) was chosen by the owner.

## 2026-11-25: AdSense readiness and search descriptions

Privacy wording and opt-out links for the advertising build, no false "no tracking" claim there, contact links, footer ad slots only on content pages, a different description for every page and different titles for capstones. Static checks cover them. Details in `MONETIZATION_READINESS.md`.

## 2026-11-26: search ranking fixes

Internal links name the clean address in clean-address builds (no redirect); search titles and descriptions moved to `src/data/seo.mjs`, with new titles for case studies and the pages already shown in Google, and every description at most 160 characters; six featured lessons on the home page. Static checks cover all of this. Details in `docs/SEO_AND_GEO.md`.

## 2026-11-30: fixes from the SEO and GEO audit

The audit report of that day is kept outside the repository, because it quotes search figures. Done in code: fuller structured data, a corrected and longer `llms.txt`, a defining first sentence in 16 lessons, the About page dates and wording, and a one-day HSTS header. Open (owner or later): Bing Webmaster Tools and IndexNow, a named author or reviewer, outside links, and the low-priority items L2 to L7.

Later the same day: the 22 lessons without an outside source each got one to three further-reading links (43 sources added to `src/data/sources.mjs`), so all 73 lessons now have at least one. The box is headed "Further reading (optional)" because it holds papers and courses as well as documentation.

Also 2026-11-30, small audit items: Cloudflare named on the privacy page of the Cloudflare build (L2), `favicon.ico` (L5), fingerprinted scripts and styles with long caching in hosted builds (L4). L6 (menu position in the page code) is left as it is, to keep keyboard order matching the screen. L3 (two redirects for old addresses) needs a rule in the Cloudflare dashboard.

## 2026-12-01: concept animations, Phase 0

The owner asked for animated, step-by-step pictures of each concept, modelled on the animated request path in a separate report. The plan is in
`docs/ANIMATIONS_PLAN.md`: an "Animated" tab beside "Boxes" and "Visual" on 306 process diagrams, 79 hand-written story animations with failure
scenarios, and an Animation gallery page, in six phases. Phase 0 (this change) builds the renderer, the engine, the tab and the styles, with one story
and eight auto animations on the LLM API lesson. The owner reviews the look before Phase 1.

## 2026-12-01: concept animations, all phases

After the Phase 0 review the owner asked for scenes (the concept's own objects moving) instead of copying the reference report's arrows everywhere,
full use of wide screens, and every pending phase finished before one consolidated pull request. Done: an "Animated" tab on every process diagram
(225 auto animations), 75 scene animations and 6 request-path (sequence) animations, so every one of the 73 lessons has at least one hand-made
animation (129 scenarios); a scene toolkit (`src/lib/scenes/kit.mjs`); the Animation gallery page (`animations.html`); an "Animations in this lesson"
list in each lesson's side panel; deep links that open an animation's tab; `npm run check:anims`; and a lesson column that fills the screen at 1200 px and wider.
Nothing is committed yet; the owner reviews first.

## 2026-12-07: practical tutorials (SEO-04A)

A new "Practical tutorials" category (`tutorials.html`, `tutorials/<id>.html`; metadata in `src/data/tutorials.mjs`, text in `src/content/tutorials/`)
for step-by-step builds of one complete, tested program, separate from the concept lessons. First tutorial: time-series forecasting in C# with ML.NET
(`examples/mlnet-forecasting`, compiled and run by `npm run verify:code`, which also checks the quoted output). Local only, not committed or deployed.
Next candidates (not started): see the SEO-04 list in the private SEO-03E report. Calculators (SEO-05) are not started.

## 2026-12-08: final release preparation (REL-01B.1)

Owner manual QA passed. The 5 tutorials and 5 calculators are dated for publication on 2026-12-08, all release gates pass, and the work is committed locally in milestone commits. Not pushed, merged or deployed: that needs the owner's final release approval.

## 2026-12-08: clean addresses on local IIS and the 404 page (REL-01A.2)

Manual QA found unstyled pages at clean addresses on the local IIS site. Two causes: IIS did not serve clean addresses, and the 404 page used relative asset links that fail at nested addresses (also true on the live site). Fixed with root-absolute links in `404.html` and exact clean-address redirects in `deploy.ps1`. A new IIS rendering test checks computed styles (`npm run test:iis`). Local only; not committed or deployed.

## 2026-12-07: consolidated QA and release readiness (REL-01A)

Feature freeze and a full verification of the local release candidate. Three defects were fixed: duplicate simulation script tags, lesson structured-data dates not shown on the page, and a canonical tag on the 404 page (now noindex). Three static guards were added to stop them coming back. All checks pass, including e2e 215/215. The release, rollback and owner QA plans are written; the private copies are kept out of Git. Status: ready for owner review, not deployed. Nothing is committed, and PR 26 is unchanged.

## 2026-12-07: classification metrics and threshold explorer, release packaging (SEO-05C)

The fifth calculator completes the plan. One page has two modes: metrics from a confusion matrix, and a threshold explorer with a slider, costs and a metric chart. Release packaging now works on this machine without extra software, shares one private-file list with the migration snapshot, and has an archive regression test. The page is pending publication. Local only, not committed or deployed. The consolidated release is not started.

## 2026-12-07: forecast error and embedding storage calculators (SEO-05B)

Two more calculators on the shared infrastructure. The forecast error calculator gives MAE, MSE, RMSE, MAPE, training-scaled MASE and bias, with a chart and an error table. The embedding storage calculator turns vectors, dimensions and Float32, Float16 or Int8 into storage, with metadata, index overhead and copies as assumptions. SEO-05A wording was refined: the LoRA rank scope, the 16 bytes per parameter rule and the KV-cache assumptions. Both pages are pending publication. Local only, not committed or deployed. SEO-05C is not started.

## 2026-12-07: calculator infrastructure and two calculators (SEO-05A)

A reusable calculator category (`calculators.html`, `calculators/<id>.html`) with one shared logic file (`public/assets/calc-logic.js`, used by the
build, the browser and `tests/calc.test.mjs`): an LLM GPU memory calculator (weights, quantization metadata, KV cache, runtime allowance, GB and GiB)
and a LoRA parameter and memory calculator (r × (d + k) over up to four shape groups, adapter memory, optional gradients and Adam states). Both pages
are pending publication. Local only, not committed or deployed. SEO-05B and SEO-05C are not started.

## 2026-12-07: model registry and causal inference tutorials (SEO-04C)

Two more tutorials complete the five-tutorial plan: model versioning and a model registry (`examples/model-registry`, a simplified
educational registry with a C# twin; MLflow aliases and tags, Azure Machine Learning model versions) and causal inference with A/B tests and
difference-in-differences (`examples/causal-ab`, twin; normal-approximation intervals, sample size, placebo check). Both pages are pending
publication. Local only, not committed or deployed. SEO-05 is not started.

## 2026-12-07: two more tutorials and the publication-date gate (SEO-04B)

Two tutorials on the existing tutorial infrastructure: a local LLM vs cloud API cost and break-even guide (`examples/llm-cost`, Python and C# twin)
and a generative AI project lifecycle guide with a knowledge assistant example and a tested release gate (`examples/genai-eval`, twin). Pages not yet
live now carry `pending: true` and no publication date; `RELEASE=1 npm run test:dates` is the release gate. Local only, not committed or deployed.
SEO-04C and SEO-05 are not started.

## SEO-06B and SEO-07A, 2026-12-16

SEO-06B: deeper content on two reinforcement learning lessons and the LoRA capstone (new twin `examples/lora-train`). SEO-07A: five simulations
have a page of their own (`simulations/<id>.html`; plan in `docs/SIMULATION_PAGES_PLAN.md`). The site has 151 pages. The same release repairs the
section headings of the five calculator pages and corrects the clustering and RAG simulations. Next: judge the new pages after at least four weekly
reports before building more; replace the Intercom source that now returns 404.
