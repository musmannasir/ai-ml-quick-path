// Page dates for the sitemap <lastmod> and for structured data (SEO-02 M4, 2026-12-04).
//
// Rules (Google: lastmod must be the date of the last SIGNIFICANT change to the page's main content):
//   - Lessons: the front matter `updated:` only. `reviewed:` is a different event (a check, not a content change) and is never
//     used as a lastmod; a lesson without `updated:` gets no lastmod. Bump `updated:` when the lesson's
//     teaching content changes (text, code, maths, diagrams, simulations, animations). Not for typos, styling, links checks
//     or shared page furniture (header, footer, attribution line).
//   - Every case, capstone and cheat sheet is listed BY HAND below (no generated lists): a new one gets no date until a verified
//     date and its evidence are added here.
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
//   - 2026-12-04: SEO-03B rewrote the main content of three cases (github-copilot, morgan-stanley, intercom-fin); SEO-03C
//     extended the LoRA capstone (c08-lora-finetune).

export const SITE_LAUNCH = '2026-11-20';

const LAUNCHED = Object.freeze({ published: SITE_LAUNCH, modified: SITE_LAUNCH, evidence: 'live since the first build; content unchanged since 70c3af3' });
const CHEAT_2026_11_24 = Object.freeze({ modified: '2026-11-24', evidence: 'created by PR 13 (27346ef) / PR 15 (4969054)' });

export const PAGE_DATES = {
  'animations.html': { modified: '2026-12-01', evidence: 'created by PR 23 (49ec29e)' },
  'author.html': { modified: '2026-12-02', evidence: 'written for PR 25 (2f3b298)' },
  'editorial.html': { modified: '2026-12-02', evidence: 'written for PR 25 (2f3b298)' },
  // 11 cases and 8 capstones: live since the first build, content unchanged since 70c3af3 (2026-11-16).
  'cases/morgan-stanley.html': { published: SITE_LAUNCH, modified: '2026-12-04', evidence: 'SEO-03B: summary, verified facts, measurement limits, design and Python and C# examples rewritten' },
  'cases/klarna.html': LAUNCHED,
  'cases/indeed.html': LAUNCHED,
  'cases/duolingo.html': LAUNCHED,
  'cases/john-deere.html': LAUNCHED,
  'cases/deepmind-cooling.html': LAUNCHED,
  'cases/intercom-fin.html': { published: SITE_LAUNCH, modified: '2026-12-17', evidence: 'DEV-AI-REL-01A (2026-12-17): the broken comparison source was replaced by the Fin site and the pricing page, and the unsupported ecommerce range was removed; before that, SEO-03B: summary, verified facts, measurement limits, design and Python and C# examples rewritten' },
  'cases/moderna.html': LAUNCHED,
  'cases/lowes.html': LAUNCHED,
  'cases/github-copilot.html': { published: SITE_LAUNCH, modified: '2026-12-04', evidence: 'SEO-03B: summary, verified facts, measurement limits, design and Python and C# examples rewritten' },
  'cases/toyota.html': LAUNCHED,
  'projects/c01-churn.html': LAUNCHED,
  'projects/c02-forecast.html': LAUNCHED,
  'projects/c03-vision.html': LAUNCHED,
  'projects/c04-rag-assistant.html': LAUNCHED,
  'projects/c05-agent.html': LAUNCHED,
  'projects/c06-tiny-llm.html': LAUNCHED,
  'projects/c07-local-assistant.html': LAUNCHED,
  'projects/c08-lora-finetune.html': { published: SITE_LAUNCH, modified: '2026-12-16', evidence: 'SEO-06B: a small LoRA training program (Python and C#) with its real output added (2026-12-16); before that, SEO-03C: summary, step-by-step guide (configuration, versions, evaluation, adapter loading, hardware, troubleshooting) and a new executed starter' },
  // Practical tutorials (SEO-04A/04B) and calculators (SEO-05A-C): published with the 2026-12-08 release (REL-01B.1; change the date
  // before merging if the deployment happens on a later day). Before release they carried NO `published` date: `created` is the day the page was
  // written (internal only, never output), `modified` the last content change (sitemap lastmod and dateModified), and
  // `pending: true` marks the publication date as unknown. Release gate: on the day a page goes live, replace `pending: true`
  // with `published: '<that day>'`. `RELEASE=1 npm run test:dates` fails while any page is still pending.
  // The tutorial index has no date (it is a catalogue).
  'tutorials/mlnet-time-series-forecasting.html': { created: '2026-12-07', modified: '2026-12-07', published: '2026-12-08', evidence: 'SEO-04A: tutorial written and its program run on 2026-12-07; published with the 2026-12-08 release' },
  'tutorials/local-llm-vs-cloud-api-cost.html': { created: '2026-12-07', modified: '2026-12-07', published: '2026-12-08', evidence: 'SEO-04B: tutorial written and its Python and C# programs run on 2026-12-07; published with the 2026-12-08 release' },
  'tutorials/generative-ai-project-lifecycle.html': { created: '2026-12-07', modified: '2026-12-07', published: '2026-12-08', evidence: 'SEO-04B: tutorial written and its Python and C# programs run on 2026-12-07; published with the 2026-12-08 release' },
  'tutorials/model-versioning-and-registry.html': { created: '2026-12-07', modified: '2026-12-07', published: '2026-12-08', evidence: 'SEO-04C: tutorial written and its Python and C# programs run on 2026-12-07; published with the 2026-12-08 release' },
  'calculators/llm-vram-calculator.html': { created: '2026-12-07', modified: '2026-12-07', published: '2026-12-08', evidence: 'SEO-05A: calculator written and its formulas checked by tests/calc.test.mjs on 2026-12-07; published with the 2026-12-08 release' },
  'calculators/lora-parameter-calculator.html': { created: '2026-12-07', modified: '2026-12-07', published: '2026-12-08', evidence: 'SEO-05A: calculator written and its formulas checked by tests/calc.test.mjs on 2026-12-07; SEO-05B rank message and rule-of-thumb wording clarified the same day; published with the 2026-12-08 release' },
  'calculators/forecast-error-calculator.html': { created: '2026-12-07', modified: '2026-12-07', published: '2026-12-08', evidence: 'SEO-05B: calculator written and its formulas checked by tests/calc.test.mjs on 2026-12-07; published with the 2026-12-08 release' },
  'calculators/classification-metrics-calculator.html': { created: '2026-12-07', modified: '2026-12-07', published: '2026-12-08', evidence: 'SEO-05C: calculator written and its formulas checked by tests/calc.test.mjs on 2026-12-07; published with the 2026-12-08 release' },
  'calculators/embedding-storage-calculator.html': { created: '2026-12-07', modified: '2026-12-07', published: '2026-12-08', evidence: 'SEO-05B: calculator written and its formulas checked by tests/calc.test.mjs on 2026-12-07; published with the 2026-12-08 release' },
  // A new lesson released on 2026-12-18 (DEV-AI-REL-01C; change the date before merging if the deployment happens on a later day).
  // Lessons take lastmod from `updated:` and never emit datePublished, so this entry only held the lesson under the release gate.
  // `modified` must equal the lesson's `updated:`.
  'lessons/app-mcp.html': { created: '2026-12-17', modified: '2026-12-18', published: '2026-12-18', evidence: 'DEV-AI-01.1: new lesson written and its Python examples run on 2026-12-17; publication date set for the 2026-12-18 release (DEV-AI-REL-01C); hardware panel corrected on 2026-12-18 to show Windows 11 as measured and macOS and Linux as expected compatibility, not tested (DEV-AI-01.4)' },
  'tutorials/mcp-server-python.html': { created: '2026-12-17', modified: '2026-12-18', published: '2026-12-18', evidence: 'DEV-AI-01.3: new tutorial written and its example run with the MCP Python SDK 2.3.0 client on 2026-12-17; publication date set for the 2026-12-18 release (DEV-AI-REL-01C); hardware panel corrected on 2026-12-18 to show Windows 11 as measured and macOS and Linux as expected compatibility, not tested (DEV-AI-01.4)' },
  'tutorials/mcp-server-csharp.html': { created: '2026-12-17', modified: '2026-12-18', published: '2026-12-18', evidence: 'DEV-AI-01.2: tutorial written and its program built and run with the official MCP C# SDK 2.4.1 on 2026-12-17; publication date set for the 2026-12-18 release (DEV-AI-REL-01C); hardware panel corrected on 2026-12-18 to show Windows 11 as measured and macOS and Linux as expected compatibility, not tested (DEV-AI-01.4)' },
  'tutorials/causal-inference-ab-testing.html': { created: '2026-12-07', modified: '2026-12-07', published: '2026-12-08', evidence: 'SEO-04C: tutorial written and its Python and C# programs run on 2026-12-07; published with the 2026-12-08 release' },
  // Simulations on their own page (SEO-07A). Published with the 2026-12-16 release (change the date before merging if the deployment happens on a later day).
  'simulations/k-means-dbscan.html': { created: '2026-12-16', modified: '2026-12-16', published: '2026-12-16', evidence: 'SEO-07A: page written on 2026-12-16; its numbers are printed by examples/sim-core/core.py and compared by scripts/check-sims.mjs; published with the 2026-12-16 release' },
  'simulations/q-learning-grid-world.html': { created: '2026-12-16', modified: '2026-12-16', published: '2026-12-16', evidence: 'SEO-07A: page written on 2026-12-16; its numbers are printed by examples/sim-dl/dl.py and compared by scripts/check-sims.mjs; published with the 2026-12-16 release' },
  'simulations/rag-chunking.html': { created: '2026-12-16', modified: '2026-12-16', published: '2026-12-16', evidence: 'SEO-07A: page written on 2026-12-16; its numbers are printed by examples/sim-llm/llm.py and compared by scripts/check-sims.mjs; published with the 2026-12-16 release' },
  'simulations/attention.html': { created: '2026-12-16', modified: '2026-12-16', published: '2026-12-16', evidence: 'SEO-07A: page written on 2026-12-16; its numbers are printed by examples/sim-attention/attention_forward.py and compared by scripts/check-sims.mjs; published with the 2026-12-16 release' },
  'simulations/temperature-top-p.html': { created: '2026-12-16', modified: '2026-12-16', published: '2026-12-16', evidence: 'SEO-07A: page written on 2026-12-16; its numbers are printed by examples/sim-tokens/gen_tokens.py and compared by scripts/check-sims.mjs; published with the 2026-12-16 release' },
  // 13 cheat sheets: created 2026-11-24 (PR 13 / PR 15), no content change since.
  'cheat-big-picture.html': CHEAT_2026_11_24,
  'cheat-data.html': CHEAT_2026_11_24,
  'cheat-ml.html': CHEAT_2026_11_24,
  'cheat-deep-learning.html': CHEAT_2026_11_24,
  'cheat-llm.html': CHEAT_2026_11_24,
  'cheat-apps.html': CHEAT_2026_11_24,
  'cheat-production.html': CHEAT_2026_11_24,
  'cheat-hardware.html': CHEAT_2026_11_24,
  'cheat-llm-maths.html': CHEAT_2026_11_24,
  'cheat-algorithms.html': CHEAT_2026_11_24,
  'cheat-metrics.html': CHEAT_2026_11_24,
  'cheat-rag-agents.html': CHEAT_2026_11_24,
  'cheat-checklist.html': CHEAT_2026_11_24,
};

// The one place that decides a page's lastmod. `lesson` is the parsed lesson for lesson pages, otherwise null.
// Returns '' when there is no trustworthy date; the sitemap then omits <lastmod>.
// Pages written but not yet live: their publication date must be set at release (see `pending` above).
export const pendingPublication = () => Object.keys(PAGE_DATES).filter((p) => PAGE_DATES[p].pending);

export function pageModified(path, lesson = null) {
  if (lesson) return lesson.updated || '';
  return PAGE_DATES[path]?.modified || '';
}
