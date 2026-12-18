// Non-lesson pages for AI & ML Quick Path. Each function returns { path, title, description, body, crumbs, ... }.
// Lessons work without leaving the site. Outside links are allowed only to sources registered in src/data/sources.mjs
// (S.sourceItem / S.sourceLink); the build and static checks enforce this.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CASE_LINKS, cheatsForPart, casesForProject, relatedForCheat } from '../data/link-map.mjs';
import { inlineVisual } from '../lib/visual.mjs';
import { SEARCH } from '../data/seo.mjs';
import { simScripts } from '../lib/sim.mjs';
import { AUTHOR, ISSUES_SOURCE } from '../data/author.mjs';

const TRACK_LABEL = { applied: 'AI application', ml: 'Machine learning', lm: 'Language models' };

// Search titles and descriptions that differ from a page's own live in src/data/seo.mjs.
export function allPages(S) {
  return [
    landing(S), home(S), plan(S), roles(S), roadmaps(S), catalogue(S), solve(S), maths(S), simulations(S), animations(S),
    ...S.MODULES.map((m) => modulePage(S, m)),
    projectsIndex(S), ...S.PROJECTS.map((p) => projectPage(S, p)),
    casesIndex(S), ...S.CASES.map((c) => casePage(S, c)),
    tutorialsIndex(S), ...S.TUTORIALS.map((t) => tutorialPage(S, t)),
    ...S.SIM_PAGES.map((p) => simulationPage(S, p)),
    calculatorsIndex(S), ...S.CALCULATORS.map((c) => calculatorPage(S, c)),
    hardware(S), glossary(S), assessment(S), progress(S), about(S), authorPage(S), editorial(S), privacy(S), notFound(S),
    cheatIndex(S), ...S.CHEATSHEETS.map((c) => cheatSheet(S, c)),
  ];
}

const list = (items, esc) => `<ul>${items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`;
// Options are strings, or [label, value] pairs when the visible label differs from the filter value.
const filterBar = (S, target, selects, label) => `
<div class="filters" data-filter-target="#${target}" role="group" aria-label="${S.esc(label)}">
  ${selects.map(([key, title, options]) => `<label class="field"><span>${S.esc(title)}</span><select data-filter="${key}"><option value="">All</option>${
    options.map((o) => { const [lab, val] = Array.isArray(o) ? o : [o, o]; return `<option value="${S.esc(S.slug(val))}">${S.esc(lab)}</option>`; }).join('')}</select></label>`).join('')}
  <label class="field field-grow"><span>Search</span><input type="search" data-filter-text placeholder="Type words to match"></label>
  <button type="button" class="btn" data-filter-reset>Reset filters</button>
  <p class="filter-status" role="status" aria-live="polite"></p>
</div>`;
const emptyState = (what) => `<div class="empty-state" hidden><p>No ${what} match these filters.</p><button type="button" class="btn" data-filter-reset>Reset filters</button></div>`;
const dataAttrs = (S, obj) => Object.entries(obj).map(([k, v]) => `data-${k}="${S.esc([].concat(v).map(S.slug).join(' '))}"`).join(' ');
const hoursOf = (S, ids) => Math.round(ids.reduce((a, id) => a + S.lessons[id].minutes, 0) / 60);
const table = (S, label, head, rows, cls = '') => `<div class="table-wrap stack-on-mobile" tabindex="0" role="region" aria-label="${S.esc(label)}"><table${cls ? ` class="${cls}"` : ''}><thead><tr>${head.map((h) => `<th scope="col">${S.esc(h)}</th>`).join('')}</tr></thead><tbody>${
  rows.map((r) => `<tr><th scope="row">${r[0]}</th>${r.slice(1).map((c, i) => `<td data-label="${S.esc(head[i + 1])}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;

// What the last real verification run found, as one sentence (numbers come from qa/code-status.json).
function codeSummary(S) {
  const all = Object.values(S.CODE_STATUS.lessons || {});
  const cs = all.flatMap((x) => x.csharp || []), ex = S.CODE_STATUS.examples || [];
  if (!cs.length && !ex.length) return 'No verification run has been recorded yet.';
  const ok = cs.filter((x) => x.result === 'compiled').length, ran = ex.filter((x) => x.result === 'ran').length;
  const date = (cs[0] || ex[0] || {}).date || '';
  return `On ${date}, ${ran} of ${ex.length} Python example programmes ran and ${ok} of ${cs.length} C# lesson samples compiled with .NET SDK ${S.esc(S.CODE_STATUS.tools?.dotnet || '')}; each lesson shows its own result.`;
}

// ---------- Home ----------
function home(S) {
  const ctx = S.ctxFor('start.html');
  const total = S.LESSON_ORDER.length;
  const hours = hoursOf(S, S.LESSON_ORDER);
  const parts = ['Big picture', 'Data', 'Machine learning', 'Deep learning', 'Language models', 'AI applications', 'Production'];
  const sections = [
    ['In plain words', 'The idea explained in plain words; every new word is defined.'],
    ['Real-world example', 'Where a real business uses it and what it decides.'],
    ['How it works', 'The steps in order, with what goes in and what comes out.'],
    ['Python example', 'Runnable code, with the real output it printed.'],
    ['.NET (C#) example', 'The same idea in C#, with the packages it needs.'],
    ['Maths moments (inside the sections above)', 'Where a calculation matters, a small box works it out by hand with tiny everyday numbers, one step per line, then shows the formula and why AI uses it. Many have a "try one change" question and a small calculator.'],
    ['Applied Maths - Statistics', 'Optional, collapsible extra worked examples for the maths ideas the lesson uses (where it applies).'],
    ['Maths behind it', 'The names of the maths topics involved, so you can recognise them in documentation and job descriptions.'],
    ['Common mistakes', 'What goes wrong in real projects.'],
    ['Quick check', 'Questions with hidden answers to confirm you understood.'],
  ];
  const body = `
<section class="hero" aria-labelledby="hero-h">
  <div class="hero-text">
    <h1 id="hero-h">AI and machine learning, from zero to industry projects</h1>
    <p class="lede">A complete, step-by-step guide for people new to AI. It explains every concept in plain words, shows how companies use it, and gives working examples in both Python and .NET (C#). Where a lesson needs a calculation, it is worked out by hand with tiny numbers, exactly where you need it. You can finish every lesson without leaving the site; links to official documentation are optional extra reading.</p>
    <p class="hero-facts"><span>${total} lessons</span><span>About ${hours} hours of study</span><span>${S.MODULES.length} parts</span><span>${S.ROADMAPS.length} visual roadmaps</span><span>${S.PROJECTS.length} capstone projects</span><span>${S.CASES.length} real company cases</span></p>
    <p class="actions"><a class="btn btn-primary" href="lessons/s-what-is-ai.html" id="hero-start">Start lesson 1</a><a class="btn" href="#start-h">Choose where to start</a><a class="btn" href="plan.html">See the 12-week plan</a></p>
    <div id="resume-card" class="resume-card" hidden><p class="resume-k">Continue where you left off</p><p class="resume-line"><a id="resume-link" href="lessons/s-what-is-ai.html"></a></p><p class="small muted" id="resume-next"></p></div>
  </div>
  <figure class="hero-figure" aria-labelledby="hero-fig-cap">
    <svg viewBox="0 0 360 262" role="img" aria-labelledby="hero-fig-title">
      <title id="hero-fig-title">Seven parts that build on each other, from the big picture to production</title>
      ${parts.map((t, i) => `<rect x="${8 + i * 24}" y="${226 - i * 34}" width="190" height="28" rx="6" class="svg-box"/><text x="${103 + i * 24}" y="${244 - i * 34}" class="svg-label" text-anchor="middle">${i + 1}. ${t}</text>`).join('')}
    </svg>
    <figcaption id="hero-fig-cap" class="small muted">Each part uses the ones below it. You can go back to any part at any time.</figcaption>
  </figure>
</section>

<section aria-labelledby="start-h" class="start-here">
  <h2 id="start-h">Where do you want to start?</h2>
  <p>Pick the line that fits you best. It only changes what this page suggests first; every lesson stays open, there is no sign-up, and you can change your choice at any time. The choice is saved in this browser only.</p>
  <div class="persona-grid" data-persona-chooser>
  ${S.STARTS.map((p) => `<article class="persona-card" data-persona="${p.id}" aria-labelledby="persona-${p.id}">
    <h3 id="persona-${p.id}">${S.esc(p.title)}</h3>
    <p>${S.esc(p.who)}</p>
    <p><strong>Start with:</strong> ${S.lessonLink(p.first, ctx)}</p>
    <p class="small">${S.esc(p.then)}</p>
    <p class="small muted">${S.esc(p.skip)}</p>
    <p class="persona-actions"><button type="button" class="btn btn-small" data-persona-pick="${p.id}" data-first="lessons/${p.first}.html" data-lang="${p.lang}" aria-pressed="false" hidden>Use this starting point</button></p>
  </article>`).join('')}
  </div>
  <p class="small">Prefer one subject? Open a roadmap: <a href="roadmaps.html#applied">Applied AI (the full quick path)</a>, <a href="roadmaps.html#ml">machine learning</a> or <a href="roadmaps.html#lm">language models</a>.</p>
</section>

<section aria-labelledby="parts-h">
  <h2 id="parts-h">The seven parts</h2>
  <ul class="card-list stage-grid">${S.MODULES.map((m) => { const ids = m.groups.flatMap((g) => g.lessons);
    return `<li class="card"><p class="card-kicker"><span class="badge">Part ${S.esc(m.stage)}</span><span class="small muted">${ids.length} lessons, about ${hoursOf(S, ids)} h</span></p><h3 class="card-title"><a href="${m.page}">${S.esc(m.title.replace(/^Part [^:]+: /, ''))}</a></h3><p class="small">${S.esc(m.intro)}</p><p class="small"><span data-module-progress="${ids.map((i) => 'lesson:' + i).join(' ')}">0</span> of ${ids.length} completed</p></li>`; }).join('')}</ul>
</section>

<section aria-labelledby="lesson-h">
  <h2 id="lesson-h">How every lesson is built</h2>
  <p>All ${total} lessons use the same sections in the same order, so you always know where to look. Maths is not a separate chapter: it appears inside a section at the moment it is needed.</p>
  ${table(S, 'Lesson sections', ['Section', 'What you get'], sections.map(([a, b]) => [S.esc(a), S.esc(b)]))}
</section>

<section aria-labelledby="routes-h">
  <h2 id="routes-h">Choose how to start</h2>
  <div class="route-grid">
  ${S.ROUTES.map((r) => `<article class="route-card" aria-labelledby="route-${r.id}">
    <h3 id="route-${r.id}">${S.esc(r.title)}</h3>
    <p>${S.esc(r.advice)}</p>
    <ol class="route-steps">${r.steps.map((id) => `<li>${S.lessonLink(id, ctx)}</li>`).join('')}</ol>
    <p class="small muted">${S.esc(r.estimate)}</p>
  </article>`).join('')}
  </div>
</section>

<section aria-labelledby="build-h">
  <h2 id="build-h">What you will be able to build</h2>
  <ul class="card-list two">${S.PROJECTS.map((p) => `<li class="card"><p class="card-kicker"><span class="badge">Capstone ${p.n}</span> <span class="badge">${S.esc(TRACK_LABEL[p.track])}</span></p><h3 class="card-title"><a href="projects/${p.id}.html">${S.esc(p.title)}</a></h3><p class="small">${S.esc(p.requirement)}</p></li>`).join('')}</ul>
</section>

<section aria-labelledby="levels-h">
  <h2 id="levels-h">How lessons are labelled</h2>
  <div class="two-col">
    <ul class="plain-list"><li><span class="badge badge-beginner">Beginner</span> needs only the lessons listed as prerequisites.</li><li><span class="badge badge-intermediate">Intermediate</span> builds on several earlier lessons.</li><li><span class="badge badge-advanced">Advanced</span> needs Parts 1 to 3 and some practice.</li><li><span class="badge badge-expert">Expert</span> combines many parts into full systems.</li></ul>
    <div class="callout callout-note"><p><strong>Honest about the code.</strong> Every lesson shows what was really checked. ${codeSummary(S)} Compiled is not the same as run: samples that call a model or need your own data were not executed. Durations are study estimates for reading; practice and projects take longer. Quick checks are self-checks, not certificates, and finishing the lessons does not by itself make anyone an expert. Progress is saved only in this browser (see <a href="progress.html">progress</a>).</p></div>
  </div>
</section>`;
  return { path: 'start.html', title: 'Start here', description: 'A free, plain-words guide to AI and machine learning from beginner to industry level, with small worked maths and Python and .NET examples.', body, crumbs: [], wide: true, section: 'Start', keywords: 'start beginner fresh ai ml guide python dotnet plain words' };
}

// ---------- 12-week plan ----------
function plan(S) {
  const ctx = S.ctxFor('plan.html');
  const weeks = [
    { t: 'The big picture and your setup', lessons: ['s-what-is-ai', 's-lifecycle', 's-setup', 'd-basics'], build: 'Install Python and .NET, run the environment check, and write a one-page description of an AI idea at your workplace using the lifecycle steps.' },
    { t: 'Data skills', lessons: ['d-collect', 'd-clean-eda', 'd-features'], build: 'Clean and explore a messy synthetic customer table; create five features and explain each.' },
    { t: 'How models learn', lessons: ['ml-learning', 'ml-regression', 'ml-classification'], build: 'Train a price predictor and a spam classifier; beat a baseline with both.' },
    { t: 'Algorithms and evaluation', lessons: ['ml-algorithms', 'ml-unsupervised', 'ml-evaluation'], build: 'Compare four algorithms with cross-validation; segment customers; choose a metric for a rare-event problem.' },
    { t: 'Improve and apply ML', lessons: ['ml-improve', 'ml-timeseries', 'ml-recommenders'], build: 'Start capstone 1 (churn). Tune it, explain it and pick a threshold.' },
    { t: 'Neural networks and vision', lessons: ['dl-neural-nets', 'dl-training', 'dl-vision', 'dl-sequences'], build: 'Train a small network, watch for overfitting, and run a small image classifier.' },
    { t: 'Transformers and other model families', lessons: ['dl-transformers', 'dl-generative', 'dl-speech', 'dl-rl', 'dl-graphs'], build: 'Run the attention demo and describe one business use for each model family.' },
    { t: 'Inside a language model', lessons: ['llm-how', 'llm-tokens', 'llm-design', 'llm-train-laptop'], build: 'Train the tiny language model on your laptop and generate text at three temperatures.' },
    { t: 'Scale, adapt and run LLMs', lessons: ['llm-scale', 'llm-finetune', 'llm-local', 'llm-eval'], build: 'Run a local model, measure its speed, and write a memory estimate for a model ten times larger.' },
    { t: 'LLM apps and RAG', lessons: ['app-llm-api', 'app-prompting', 'app-embeddings', 'app-rag', 'app-rag-advanced'], build: 'Start capstone 4: a cited policy assistant with a 30-question evaluation set.' },
    { t: 'Agents, quality and trust', lessons: ['app-agents', 'app-frameworks', 'app-multimodal', 'app-evals', 'app-security', 'app-responsible'], build: 'Add an approval-based tool to your assistant and run 15 adversarial tests.' },
    { t: 'Production', lessons: ['ops-serving', 'ops-mlops', 'ops-monitoring', 'ops-scale', 'ops-architecture'], build: 'Serve capstone 1 as an API, add a promotion gate and a drift check, and draw its architecture.' },
  ];
  const body = `
<h1>12-week study plan</h1>
<p class="lede">The shortest sensible route through the whole guide, planned for about 8 to 12 hours a week. Each week has lessons and one practical task. Move on when the task is done, not when the calendar says so.</p>
<ol class="sprint">${weeks.map((w, i) => `<li class="sprint-week" id="week-${i + 1}">
  <div class="sprint-head"><span class="sprint-n">Week ${i + 1}</span><h2>${S.esc(w.t)}</h2><span class="meta">Lessons about ${hoursOf(S, w.lessons)} h, plus practice (study estimate)</span><span class="meta week-progress"><span data-progress-ids="${w.lessons.map((l) => 'lesson:' + l).join(' ')}">0/${w.lessons.length}</span> lessons read, <span data-progress-ids="${w.lessons.map((l) => 'exercise:' + l).join(' ')}">0/${w.lessons.length}</span> exercises done</span></div>
  <dl class="kv"><dt>Lessons</dt><dd><ul class="plain-list">${w.lessons.map((l) => `<li><a class="rm-lesson" href="${ctx.root}lessons/${l}.html" data-progress-id="lesson:${l}"><span class="nav-check" aria-hidden="true"></span>${S.esc(S.lessons[l].title)}</a></li>`).join('')}</ul></dd><dt>Build</dt><dd>${S.esc(w.build)}</dd></dl>
</li>`).join('')}</ol>
<div class="callout callout-note"><p><strong>After week 12.</strong> Finish at least two capstones (one ML, one AI application), then use the <a href="solve.html">decision guide</a> on the <a href="cases.html">company cases</a> to practise planning any new problem.</p></div>`;
  return { path: 'plan.html', title: '12-week study plan', body, crumbs: [['12-week plan', 'plan.html']], section: 'Start', keywords: 'twelve week plan schedule hours study order beginner' };
}

// ---------- Roles ----------
function roles(S) {
  const rows = [
    ['Main question', 'How do we build a reliable product on top of existing models?', 'How do we learn a predictive model from our own data and run it?'],
    ['Typical work', 'RAG assistants, agents, document processing, AI features inside apps', 'Churn, fraud, demand, pricing, quality and recommendation models'],
    ['Core skills', 'LLM APIs, prompting, embeddings, retrieval, evaluation, security, APIs', 'Data preparation, features, algorithms, validation, MLOps'],
    ['Languages', 'Python or C#; both are used widely', 'Mostly Python; C# with ML.NET in .NET companies'],
    ['Maths in daily work', 'Little: metrics and similarity scores', 'Some: statistics and metrics; tools do the heavy maths'],
    ['Hardware', 'A normal laptop; models through an API or run locally', 'A normal laptop for most tabular work; GPUs for deep learning'],
    ['Parts of this guide', 'Parts 1, 2, 5, 6 and 7, plus the basics of Part 3', 'Parts 1, 2, 3, 4 and 7, plus the basics of Part 6'],
    ['Common confusion', 'Calling an API is the start, not the job: evaluation, security and operations are most of the work', 'ML is much more than LLMs; most business ML is on tables of data'],
  ];
  const others = [
    ['Data scientist', 'Answers business questions with data: analysis, experiments (A/B tests), and models. Overlaps strongly with the ML engineer; usually less production engineering.'],
    ['MLOps or platform engineer', 'Builds the pipelines, registries, serving and monitoring that let other teams ship models safely (Part 7).'],
    ['Data engineer', 'Builds and runs the pipelines that collect, clean and store data (Part 2 at large scale).'],
    ['Research scientist', 'Invents and tests new model designs and training methods; usually needs advanced maths and a research background.'],
  ];
  const body = `
<h1>AI engineer or ML engineer?</h1>
<p class="lede">Job titles vary between companies, and many jobs mix both. This page shows the centre of each role so you can choose a roadmap. The guide covers both.</p>
<div class="table-wrap stack-on-mobile" tabindex="0" role="region" aria-label="Role comparison table"><table class="compare">
<caption class="sr-only">Comparison of AI engineer and ML engineer</caption>
<thead><tr><th scope="col">Aspect</th><th scope="col" class="th-lm">AI engineer</th><th scope="col" class="th-ml">ML engineer</th></tr></thead>
<tbody>${rows.map((r) => `<tr><th scope="row">${r[0]}</th>${r.slice(1).map((c, i) => `<td data-label="${['AI engineer', 'ML engineer'][i]}">${S.esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
<h2>A concrete example of each</h2>
<div class="track-grid">
  <article class="track-card track-lm"><h3 class="track-name">AI engineer</h3><p>An employee asks, "How many leave days do I get?" The system checks their permissions, retrieves the HR policy passage and answers with a citation, or says it does not know. See <a href="lessons/app-rag.html">RAG</a> and <a href="projects/c04-rag-assistant.html">capstone 4</a>.</p></article>
  <article class="track-card track-ml"><h3 class="track-name">ML engineer</h3><p>A model trained on two years of customer records predicts who is likely to cancel next month, is served as an API and is checked for drift every week. See <a href="lessons/ml-classification.html">classification</a> and <a href="projects/c01-churn.html">capstone 1</a>.</p></article>
</div>
<h2>Related roles</h2>
${table(S, 'Related roles', ['Role', 'What they do'], others.map(([a, b]) => [S.esc(a), S.esc(b)]))}
<p><a class="btn" href="roadmaps.html">Open the visual roadmaps</a></p>`;
  return { path: 'roles.html', title: 'AI engineer or ML engineer?', body, crumbs: [['Roles', 'roles.html']], wide: true, section: 'Start', keywords: 'role comparison ai engineer ml engineer data scientist mlops difference career' };
}

// ---------- Roadmaps ----------
// For one roadmap step: what to finish first and which part checkpoint covers it. Everything is derived from the data.
function stepContext(S, r, n, ctx) {
  const own = new Set(n.lessons), done = new Set(r.nodes.filter((x) => x.n < n.n).flatMap((x) => x.lessons));
  const outside = [...new Set(n.lessons.flatMap((id) => S.lessons[id].prereqs))].filter((p) => !own.has(p) && !done.has(p)).slice(0, 4);
  const prev = r.nodes.find((x) => x.n === n.n - 1);
  const parts = [...new Set(n.lessons.map((id) => S.MODULES.find((m) => m.groups.some((g) => g.lessons.includes(id)))))];
  const before = !prev ? 'Nothing. You can start here.' : `Finish <a href="#node-${r.id}-${prev.n}">step ${prev.n}: ${S.esc(prev.title)}</a>.${outside.length ? ` Also needed, because this route skips it: ${outside.map((p) => S.lessonLink(p, ctx)).join(', ')}.` : ''}`;
  const check = parts.length ? parts.map((m) => `<a href="${ctx.root}assessment.html#cp-${m.id}">Part ${S.esc(m.stage)} checkpoint</a>`).join(', ') : '';
  return `<p class="node-meta"><strong>Before this step:</strong> ${before}</p>${n.lessons.length ? `<p class="node-meta"><strong>Finished:</strong> <span data-progress-ids="${n.lessons.map((id) => 'lesson:' + id).join(' ')}">0/${n.lessons.length}</span> lessons read, <span data-progress-ids="${n.lessons.map((id) => 'exercise:' + id).join(' ')}">0/${n.lessons.length}</span> exercises done. ${check ? `<strong>Check yourself:</strong> ${check}.` : ''}</p>` : ''}`;
}

export function roadmapComponent(S, ctx) {
  return `
<div class="roadmap-bar">
  <div role="tablist" aria-label="Choose a roadmap" class="tabs">
    ${S.ROADMAPS.map((r, i) => `<button type="button" role="tab" id="tab-${r.id}" aria-controls="${r.id}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" class="tab track-${r.color}">${S.esc(r.title)}</button>`).join('')}
  </div>
  <div class="expand-controls"><button type="button" class="btn btn-small" data-roadmap-expand>Expand all steps</button><button type="button" class="btn btn-small" data-roadmap-collapse>Collapse all steps</button><button type="button" class="btn btn-small" data-print>Print</button></div>
</div>
${S.ROADMAPS.map((r) => `<section role="tabpanel" id="${r.id}" aria-labelledby="tab-${r.id}" class="roadmap track-${r.color}" tabindex="-1">
  <h2>${S.esc(r.title)} roadmap</h2>
  <p>${S.esc(r.summary)}</p>
  <p class="rm-continue-row"><a class="btn btn-primary rm-continue" href="#node-${r.id}-1" hidden>Continue this route</a> <span class="small muted rm-continue-note" role="status"></span></p>
  <nav class="overview" aria-label="${S.esc(r.title)} steps at a glance"><ol class="steps-${r.nodes.length}">${r.nodes.map((n) => `<li><a href="#node-${r.id}-${n.n}"><span class="ov-n">${n.n}</span><span class="ov-t">${S.esc(n.short)}</span></a></li>`).join('')}</ol></nav>
  <ol class="flow">${r.nodes.map((n) => `
    <li class="node" id="node-${r.id}-${n.n}">
      <div class="node-card">
        <div class="node-head"><span class="node-n" aria-hidden="true">${n.n}</span><h3 class="node-title"><span class="sr-only">Step ${n.n} of ${r.nodes.length}: </span>${S.esc(n.title)}</h3><span class="node-effort">${S.esc(n.effort)}<span class="sr-only"> study estimate</span></span></div>
        <p class="node-desc">${S.esc(n.desc)}</p>
        ${stepContext(S, r, n, ctx)}
        <button type="button" class="node-toggle" aria-expanded="true" aria-controls="np-${r.id}-${n.n}"><span class="when-closed">Show lessons</span><span class="when-open">Hide lessons</span><span class="sr-only"> for step ${n.n}, ${S.esc(n.title)}</span></button>
        <div class="node-panel" id="np-${r.id}-${n.n}">
          <ul class="node-lessons">${n.lessons.map((id) => `<li><a class="rm-lesson" href="${ctx.root}lessons/${id}.html" data-progress-id="lesson:${id}"><span class="nav-check" aria-hidden="true"></span>${S.esc(S.lessons[id].title)}</a> ${S.levelBadge(S.lessons[id].level)} <span class="small muted">${S.fmtMinutes(S.lessons[id].minutes)}</span></li>`).join('')}${
            (n.projects || []).map((p) => `<li><a href="${ctx.root}projects/${p}.html">Capstone ${S.projectsById[p].n}: ${S.esc(S.projectsById[p].title)}</a> <span class="small muted">${S.esc(S.projectsById[p].effort)}</span></li>`).join('')}</ul>
        </div>
      </div>
    </li>`).join('')}
  </ol>
</section>`).join('')}`;
}

function roadmaps(S) {
  const ctx = S.ctxFor('roadmaps.html');
  const body = `
<h1>Visual roadmaps</h1>
<p class="lede">Three routes through the same lessons. The quick path covers everything in order; the other two put either model training or AI applications first. Effort ranges are study estimates. Not sure which role you are aiming for? <a href="roles.html">Compare the AI engineer and ML engineer roles</a>.</p>
${roadmapComponent(S, ctx)}`;
  return { path: 'roadmaps.html', title: 'Visual roadmaps', body, crumbs: [['Roadmaps', 'roadmaps.html']], wide: true, section: 'Start', keywords: 'roadmap flow diagram quick path ml engineer ai engineer steps' };
}

// ---------- Lesson catalogue ----------
function catalogue(S) {
  const ctx = S.ctxFor('lessons.html');
  const codeKind = (l) => S.codeEvidence(l).map((e) => e.label);
  const MATHS = { none: 'No maths', 'basic arithmetic': 'Basic arithmetic', algebra: 'Some algebra', 'advanced optional': 'Optional advanced maths' };
  const bucket = (m) => (m <= 60 ? 'Up to 1 h' : m <= 90 ? '1–1.5 h' : 'Over 1.5 h');
  const body = `
<h1>All lessons</h1>
<p class="lede">All ${S.LESSON_ORDER.length} lessons in the recommended order. Combine the filters to find what you need. Every lesson has a Python and a C# example; the code filter uses the results of the last real verification run.</p>
${filterBar(S, 'cat-list', [['part', 'Part', S.MODULES.map((m) => m.short)], ['level', 'Level', S.LEVELS], ['code', 'Code check', [...new Set(S.LESSON_ORDER.flatMap((id) => codeKind(S.lessons[id])))].sort()], ['maths', 'Maths needed', Object.values(MATHS)], ['time', 'Study time', ['Up to 1 h', '1–1.5 h', 'Over 1.5 h']], ['done', 'My progress', [['Not finished yet', 'no'], ['Finished', 'yes']]]], 'Filter lessons')}
<ol id="cat-list" class="card-list catalogue">${S.MODULES.flatMap((m) => m.groups.flatMap((g) => g.lessons.map((id) => {
    const l = S.lessons[id];
    return `<li class="card" ${dataAttrs(S, { part: m.short, level: l.level, code: codeKind(l), maths: MATHS[l.maths], time: bucket(l.minutes) })} data-done="no" data-done-id="lesson:${id}" data-text="${S.esc((l.title + ' ' + l.goal + ' ' + m.title).toLowerCase())}">
  <p class="card-kicker"><span class="badge">Part ${S.esc(m.stage)}</span>${S.levelBadge(l.level)}<span class="small muted">${S.fmtMinutes(l.minutes)} · ${S.esc(MATHS[l.maths])}</span></p>
  <h2 class="card-title"><a href="${ctx.root}lessons/${id}.html" data-progress-id="lesson:${id}"><span class="nav-check" aria-hidden="true"></span>${S.esc(l.title)}</a></h2>
  <p class="small">${S.esc(l.goal)}</p></li>`; }))).join('')}</ol>
${emptyState('lessons')}`;
  return { path: 'lessons.html', title: 'All lessons', body, crumbs: [['All lessons', 'lessons.html']], wide: true, section: 'Start', keywords: 'catalogue all lessons filter level part' };
}

// ---------- Solve any case ----------
function solve(S) {
  const ctx = S.ctxFor('solve.html');
  const L = (id) => S.lessonLink(id, ctx);
  const choose = [
    ['The rules are clear and stable (tax rate, opening hours)', 'Plain code, no AI', 'Cheapest, testable and explainable. Use AI only where rules break down.', L('s-what-is-ai')],
    ['Predict a number from a table (price, delivery time, demand)', 'Regression (gradient boosting first)', 'Tables of business data are where classic ML is strongest.', L('ml-regression')],
    ['Pick a category from a table or short text (churn, fraud, spam, intent)', 'Classification', 'Needs labelled history; choose the metric from the cost of each mistake.', L('ml-classification')],
    ['No labels; find groups or unusual cases', 'Clustering or anomaly detection', 'Segments customers or flags fraud and faults for review.', L('ml-unsupervised')],
    ['Predict future values over time', 'Time-series forecasting', 'Split by time; beat a seasonal baseline.', L('ml-timeseries')],
    ['Suggest items to users', 'Recommender system', 'Collaborative filtering plus content features for new items.', L('ml-recommenders')],
    ['Images, audio or video', 'Deep learning with a pretrained model', 'Transfer learning needs far less data than training from scratch.', `${L('dl-vision')}, ${L('dl-speech')}`],
    ['Write, summarise, translate or extract from text', 'An LLM with a good prompt and structured output', 'Start with a hosted or local model; validate every output.', `${L('app-llm-api')}, ${L('app-prompting')}`],
    ['Answer questions from your own documents', 'RAG', 'Keeps answers current and cited; no retraining.', `${L('app-rag')}, ${L('app-rag-advanced')}`],
    ['Take actions in other systems (refunds, bookings, tickets)', 'Agent with tools and human approval', 'Least privilege and approval in code.', L('app-agents')],
    ['A specific style, format or narrow skill the prompt cannot reach', 'Fine-tuning (for example LoRA)', 'Only after prompting and RAG are measured and fall short.', L('llm-finetune')],
    ['Data must never leave the building', 'A local model', 'Small quantised models run on laptops and servers you control.', L('llm-local')],
    ['Learn by trial and error from a simulator (control, scheduling)', 'Reinforcement learning', 'Rarely the first choice in business; needs a safe simulator.', L('dl-rl')],
  ];
  const steps = [
    ['Write the decision', 'What will the system decide or produce, for whom, and how often? What does a wrong answer cost? Example: "Each morning, rank customers by risk of cancelling, for the retention team; a missed churner costs about a month of revenue, a wasted call costs ten minutes."'],
    ['Check whether AI is needed', 'If clear rules work, write rules. If the pattern is fuzzy, changes often, or involves language, images or sound, AI may help.'],
    ['Find the data', 'What data exists, who owns it, is it labelled, is it allowed to be used, and does it contain personal data?'],
    ['Pick the approach', 'Use the table below. Start with the simplest approach that could work.'],
    ['Define success before building', 'A baseline, a metric tied to the business cost, and an evaluation set that is never used for training or tuning.'],
    ['Build the smallest working version', 'A notebook or script for ML; a prompt plus validation for LLM apps. Measure it against the baseline.'],
    ['Plan the risks', 'Privacy, fairness, security (prompt injection, excessive agency), cost, and what happens when the model is wrong or down.'],
    ['Ship it safely', 'Serve it as an API or batch job, with model version, monitoring, a fallback and a rollback plan.'],
    ['Measure and improve', 'Watch drift, quality and cost; turn every confirmed failure into a new test.'],
  ];
  const worked = [
    { t: 'An insurance company wants to speed up claims', a: 'Two separate problems. (1) Read the claim form and photos: an LLM with structured output extracts fields from text, and a vision model sorts photos by damage type. (2) Decide which claims need a human: a classification model on claim history flags likely fraud for review. Every claim decision stays with a person; the AI prepares and prioritises.', lessons: ['app-multimodal', 'app-llm-api', 'dl-vision', 'ml-classification', 'app-responsible'] },
    { t: 'A hospital IT team wants doctors to search internal guidelines', a: 'RAG over approved guideline documents, with permission filtering, citations and "I don\u2019t know" when not covered. Because data is sensitive, a local model or a provider with suitable data agreements. An evaluation set written with clinicians before launch. No diagnosis by the system.', lessons: ['app-rag', 'app-rag-advanced', 'llm-local', 'app-evals', 'app-security'] },
    { t: 'A logistics firm wants fewer late deliveries', a: 'Forecast daily parcel volume per depot (time series) to plan staff, and predict delivery time per route (regression) to warn customers early. Monitor drift when new areas open. A dashboard for planners, not automatic decisions.', lessons: ['ml-timeseries', 'ml-regression', 'ops-monitoring', 'ops-serving'] },
  ];
  const body = `
<h1>Solve any case: a decision guide</h1>
<p class="lede">Use this page whenever you meet a new problem at work or in an interview. Follow the nine steps, use the table to pick an approach, then study the worked examples.</p>
<section aria-labelledby="steps-h"><h2 id="steps-h">Nine steps for any AI or ML case</h2>
<ol class="flow flow-simple">${steps.map(([t, d], i) => `<li class="node"><div class="node-card"><div class="node-head"><span class="node-n" aria-hidden="true">${i + 1}</span><h3 class="node-title"><span class="sr-only">Step ${i + 1}: </span>${S.esc(t)}</h3></div><p class="node-desc">${S.esc(d)}</p></div></li>`).join('')}</ol></section>
<section aria-labelledby="choose-h"><h2 id="choose-h">Which approach fits the problem?</h2>
${table(S, 'Problem to approach table', ['If the problem is…', 'Start with', 'Why', 'Learn it in'], choose.map(([a, b, c, d]) => [S.esc(a), `<strong>${S.esc(b)}</strong>`, S.esc(c), d]))}
<div class="callout callout-note"><p><strong>Rule of thumb.</strong> Most real systems combine several rows. Solve each sub-problem with the simplest approach that works, and connect them with ordinary software (see ${L('ops-architecture')}).</p></div></section>
<section aria-labelledby="worked-h"><h2 id="worked-h">Worked examples</h2>
<div class="track-grid">${worked.map((w) => `<article class="track-card"><h3 class="track-name">${S.esc(w.t)}</h3><p>${S.esc(w.a)}</p><p class="small">Lessons: ${w.lessons.map(L).join(', ')}</p></article>`).join('')}</div>
<p>For real, documented examples from companies, see the <a href="cases.html">case studies</a>. Practise by applying the nine steps to each one before reading its suggested workflow.</p></section>`;
  return { path: 'solve.html', title: 'Solve any case: decision guide', body, crumbs: [['Solve any case', 'solve.html']], wide: true, section: 'Practice', keywords: 'decision guide which approach rag fine-tuning classification regression agent choose problem case' };
}

// ---------- Animation gallery (built from every animation the lessons render) ----------
function animations(S) {
  const KIND = { scene: 'Scene', story: 'Request path' };
  const groups = [];
  let made = 0, auto = 0;
  for (const m of S.MODULES) {
    const ids = m.groups.flatMap((g) => g.lessons);
    const items = S.animIndex.filter((a) => ids.includes(a.lesson) && a.kind !== 'auto').sort((a, b) => ids.indexOf(a.lesson) - ids.indexOf(b.lesson));
    const autoN = S.animIndex.filter((a) => ids.includes(a.lesson) && a.kind === 'auto').length;
    made += items.length; auto += autoN;
    if (items.length || autoN) groups.push({ m, items, autoN });
  }
  const body = `
<h1>Animation gallery</h1>
<p class="lead">${made} hand-made animations and ${auto} animated diagrams. Each one plays a concept step by step: press Play, or step through it at your own pace. Most show the objects of the idea moving (chunks being ranked, points finding their group, a loss curve falling); a few follow a request between systems. Many include a second scenario that shows what goes wrong.</p>
<p class="small muted">Every animation also has a numbered list of its steps, so it can be read without the motion, without JavaScript and in print. Numbers in the animations are made up unless the lesson says otherwise.</p>
${groups.map((g) => `<section aria-labelledby="anlab-${S.esc(g.m.id)}"><h2 id="anlab-${S.esc(g.m.id)}">${S.esc(g.m.title)} <span class="small muted">(${g.items.length} hand-made, ${g.autoN} animated diagrams)</span></h2>
<ul class="sim-lab">${g.items.map((a) => `<li><a class="sim-lab-t" href="lessons/${a.lesson}.html#${a.id}">${S.esc(a.title)}</a><p class="small"><span class="an-kind">${KIND[a.kind] || 'Animation'}</span>${a.scenarios > 1 ? ` · ${a.scenarios} scenarios` : ''}</p><p class="small muted">In the lesson: ${S.esc(S.lessons[a.lesson].title)}</p></li>`).join('')}</ul></section>`).join('\n')}`;
  return { path: 'animations.html', title: 'Animation gallery', body, crumbs: [['Animation gallery', 'animations.html']], wide: true, section: 'Reference', keywords: 'animation animations animated step by step watch concept gallery' };
}

// ---------- Simulation lab (built from every lesson's "Live simulation" section) ----------
function simulations(S) {
  const groups = [];
  let total = 0;
  for (const m of S.MODULES) {
    const items = [];
    for (const id of m.groups.flatMap((g) => g.lessons)) {
      const sec = S.lessons[id].sections.find((x) => x.title === 'Live simulation');
      if (!sec) continue;
      const re = /```sim\s+(\w+)\s+([^\n]+)\n([\s\S]*?)```/g;
      let k;
      while ((k = re.exec(sec.body))) {
        const q = (k[3].match(/^question:\s*(.+)$/m) || [])[1] || '';
        items.push({ id, title: k[2].trim(), q, tries: (k[3].match(/^try:/gm) || []).length });
      }
    }
    if (items.length) { groups.push({ m, items }); total += items.length; }
  }
  const strip = (t) => S.esc(String(t).replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[`*]/g, ''));
  const body = `
<h1>Simulation lab</h1>
<p class="lead">${total} live simulations, one or more in most lessons. Each lets you change a setting and watch the calculation respond. Every simulation asks you to guess first, offers small goals to try, and says what it leaves out. The numbers are made up, and each one is checked against a Python program.</p>
<p class="small muted">A simulation needs JavaScript. Without it, the lesson still shows what the simulation is about and what to watch. For step-by-step animated diagrams, open the <a href="animations.html">Animation gallery</a>.</p>
<section aria-labelledby="simlab-own"><h2 id="simlab-own">Open on their own page</h2>
<ul class="sim-lab" id="simulator-list">${S.SIM_PAGES.map((p) => `<li><a class="sim-lab-t" href="simulations/${p.id}.html">${S.esc(p.title)}</a><p>${S.esc(p.description)}</p></li>`).join('')}</ul></section>
${groups.map((g) => `<section aria-labelledby="simlab-${S.esc(g.m.id)}"><h2 id="simlab-${S.esc(g.m.id)}">${S.esc(g.m.title)} <span class="small muted">(${g.items.length})</span></h2>
<ul class="sim-lab">${g.items.map((i) => `<li><a class="sim-lab-t" href="lessons/${i.id}.html#live-simulation">${strip(i.title)}</a><p>${strip(i.q)}</p><p class="small muted">In the lesson: ${S.esc(S.lessons[i.id].title)}${i.tries ? ` · ${i.tries} goal${i.tries > 1 ? 's' : ''} to try` : ''}</p></li>`).join('')}</ul></section>`).join('\n')}`;
  return { path: 'simulations.html', title: 'Simulation lab', body, crumbs: [['Simulation lab', 'simulations.html']], wide: true, section: 'Reference', keywords: 'simulation simulations interactive lab try watch explore live' };
}

// ---------- A simulation on its own page (SEO-07A). The simulation block is the lesson's own (src/data/sim-pages.mjs). ----------
function simulationPage(S, p) {
  const path = `simulations/${p.id}.html`, ctx = S.ctxFor(path);
  ctx.simGoals = p.lesson;
  const parts = S.simPageParts(p.id);
  if (!parts.summary || !parts.body) throw new Error(`src/content/simulations/${p.id}.md: needs the parts "summary" and "body"`);
  const sim = S.md(S.simBlock(p, S.lessons), ctx);
  const rel = p.related, row = (dt, items) => (items.length ? `<dt>${dt}</dt><dd>${items.join(' · ')}</dd>` : '');
  const body = `
<header class="lesson-head"><p class="eyebrow-line"><a href="${ctx.root}simulations.html">Simulation</a></p><h1>${S.esc(p.title)}</h1>
<div class="meta-row"><span class="badge">Runs in your browser</span>${S.levelBadge(p.level)}</div>
${byline(ctx.root)}${pageDates(S, path)}</header>
<section aria-labelledby="summary" class="case-summary"><h2 id="summary">In short</h2>${S.md(parts.summary, ctx)}</section>
<section aria-labelledby="simulator"><h2 id="simulator">The simulator</h2>${sim}</section>
${sectionsHtml(S, parts.body, ctx)}
<section aria-labelledby="related"><h2 id="related">Related pages</h2><dl class="kv">
${row('Lessons', rel.lessons.map((id) => S.lessonLink(id, ctx)))}
${row('Tutorials', rel.tutorials.map((id) => `<a href="${ctx.root}tutorials/${id}.html">${S.esc(S.tutorialsById[id].title)}</a>`))}
${row('Calculators', rel.calculators.map((id) => `<a href="${ctx.root}calculators/${id}.html">${S.esc(S.calculatorsById[id].title)}</a>`))}
${row('Capstone projects', rel.projects.map((id) => `<a href="${ctx.root}projects/${id}.html">Capstone ${S.projectsById[id].n}: ${S.esc(S.projectsById[id].title)}</a>`))}
${row('Cheat sheets', rel.cheats.map((id) => `<a href="${ctx.root}cheat-${id}.html">${S.esc(S.CHEATSHEETS.find((y) => y.id === id).short)} cheat sheet</a>`))}
${row('Other simulators', S.SIM_PAGES.filter((x) => x.id !== p.id).map((x) => `<a href="${ctx.root}simulations/${x.id}.html">${S.esc(x.short)}</a>`))}
${row('More', [`<a href="${ctx.root}simulations.html">Simulation lab: every simulation</a>`])}
</dl></section>
<section aria-labelledby="sources"><h2 id="sources">Sources</h2><p class="small muted">Each link opens an outside site, which is not part of this guide. The numbers on this page come from the simulator's own calculation, which is compared with a Python program in an automated check.</p><ul class="refs-list">${p.sources.map((id) => S.sourceItem(id)).join('')}</ul></section>`;
  return { path, title: p.title, description: p.description, body, crumbs: [['Simulation lab', 'simulations.html'], [p.short, path]], section: 'Simulations',
    keywords: `${p.description} ${parts.summary.slice(0, 400)}`,
    scripts: [...simScripts(ctx.sims), ...(ctx.anims ? ['assets/anim.js'] : [])],
    schema: ({ canonical, desc, org, person }) => [{ '@type': 'WebApplication', name: p.title, description: desc, url: canonical, inLanguage: 'en', isAccessibleForFree: true, applicationCategory: 'EducationalApplication', operatingSystem: 'Any (runs in a web browser)', browserRequirements: 'Requires JavaScript for the live simulation', author: person, publisher: org, ...articleDates(S, path) }] };
}

// ---------- Maths names map (built from each lesson's "Maths behind it" section) ----------
function maths(S) {
  const ctx = S.ctxFor('maths.html');
  const rows = [];
  for (const m of S.MODULES) for (const id of m.groups.flatMap((g) => g.lessons)) {
    const sec = S.lessons[id].sections.find((x) => x.title === 'Maths behind it');
    const names = sec ? sec.body.split('\n').filter((x) => /^\s*-\s+/.test(x)).map((x) => x.replace(/^\s*-\s+/, '').trim()) : [];
    const has = S.lessons[id].sections.some((x) => x.title === 'Applied Maths - Statistics');
    rows.push([S.lessonLink(id, ctx) + (has ? ' <span class="pill pill-ok">formulas</span>' : ''), S.esc(m.short), names.length ? `<ul class="plain-list">${names.map((n) => `<li>${S.esc(n)}</li>`).join('')}</ul>` : '']);
  }
  const areas = [
    ['Statistics', 'Averages, spread, distributions, sampling, hypothesis tests, percentiles', 'Data exploration, evaluation, A/B tests, monitoring'],
    ['Probability', 'Chance of events, conditional probability, Bayes\u2019 theorem', 'Classifier scores, language-model sampling, spam filters'],
    ['Linear algebra', 'Vectors, matrices, dot products, matrix multiplication', 'Embeddings, neural networks, attention, recommenders, PCA'],
    ['Calculus', 'Derivatives, gradients, the chain rule', 'How every model is trained (gradient descent, backpropagation)'],
    ['Optimisation', 'Minimising a loss, learning rates, regularisation', 'Training ML and deep-learning models'],
    ['Information theory', 'Entropy, cross-entropy, KL divergence', 'Classification and language-model losses, perplexity, drift scores'],
    ['Graph theory', 'Nodes, edges, neighbours', 'Graph neural networks, knowledge graphs, recommendations'],
  ];
  const moments = S.mathsIndex.map((m) => [
    `<strong>${S.esc(m.title)}</strong>`,
    S.md(m.find, ctx).replace(/^<p>|<\/p>$/g, ''),
    `<ul class="plain-list mm-mini">${m.steps.slice(0, 3).map((s) => `<li><code>${S.esc(s)}</code></li>`).join('')}${m.steps.length > 3 ? `<li class="small muted">and ${m.steps.length - 3} more step${m.steps.length - 3 > 1 ? 's' : ''} in the lesson</li>` : ''}</ul>`,
    `<a href="lessons/${m.lesson}.html#${m.id}">${S.esc(S.lessons[m.lesson].title)}</a>`,
  ]);
  const body = `
<h1>Maths map</h1>
<p class="lede">You do not need to study maths before you start. Each lesson teaches the one calculation it needs, at the moment it needs it, with tiny numbers you can check in your head. This page is an optional index: use it when you want to find a worked example again or see which lessons use an idea.</p>
<section aria-labelledby="moments-h"><h2 id="moments-h">Worked examples, by idea</h2>
<p>${S.mathsIndex.length} maths moments from the lessons. Every step shown here is checked by the site's build: a lesson cannot be published if one of its steps does not add up. All numbers are small, made-up teaching values, not measurements.</p>
${table(S, 'Maths moments', ['Idea', 'The question it answers', 'First steps, by hand', 'Lesson'], moments)}</section>
<section aria-labelledby="areas-h"><h2 id="areas-h">The main areas</h2>
${table(S, 'Maths areas', ['Area', 'Topics it includes', 'Where it appears in AI and ML'], areas.map(([a, b, c]) => [S.esc(a), S.esc(b), S.esc(c)]))}</section>
<section aria-labelledby="by-lesson-h"><h2 id="by-lesson-h">By lesson</h2>
<p>The names of the maths topics behind each lesson, so you can recognise them in documentation and job descriptions. "formulas" marks lessons with an extra "Applied Maths - Statistics" section of worked examples.</p>
${table(S, 'Maths names by lesson', ['Lesson', 'Part', 'Maths names'], rows)}</section>`;
  return { path: 'maths.html', title: 'Maths map', body, crumbs: [['Maths map', 'maths.html']], wide: true, section: 'Reference', keywords: 'maths map statistics probability linear algebra calculus formulas applied maths' };
}

// ---------- Part pages ----------
function modulePage(S, m) {
  const ctx = S.ctxFor(m.page);
  const ids = m.groups.flatMap((g) => g.lessons);
  const extra = { llm: llmExtra, apps: appsExtra, ops: opsExtra }[m.id];
  const body = `
<header class="page-intro"><div class="page-intro-main">
<h1>${S.esc(m.title)}</h1>
<p class="lede">${S.esc(m.intro)}</p>
<p class="meta-row"><span class="meta">${ids.length} lessons</span><span class="meta">About ${hoursOf(S, ids)} hours of study (estimate)</span><span class="meta"><span data-module-progress="${ids.map((i) => 'lesson:' + i).join(' ')}">0</span> of ${ids.length} completed in this browser</span></p>
${keyTerms(S, ids, ctx)}</div>${glance(S, m, ids, ctx)}</header>
${extra ? extra(S, ctx, 'before') : ''}
${m.groups.map((g, gi) => `<section aria-labelledby="g-${m.id}-${gi}">
  <h2 id="g-${m.id}-${gi}">${S.esc(g.title)}</h2>
  <ol class="lesson-list">${g.lessons.map((id) => {
    const l = S.lessons[id];
    return `<li class="lesson-item"><a href="${ctx.root}lessons/${id}.html" data-progress-id="lesson:${id}"><span class="nav-check" aria-hidden="true"></span><span class="lesson-item-title">${S.esc(l.title)}</span></a>
      <p>${S.esc(l.goal)}</p><p class="meta-row">${S.levelBadge(l.level)}<span class="meta">${S.fmtMinutes(l.minutes)}</span>${l.prereqs.length ? `<span class="meta">Needs: ${l.prereqs.map((p) => S.esc(S.lessons[p].title)).join(', ')}</span>` : ''}</p></li>`;
  }).join('')}</ol></section>`).join('')}
${extra ? extra(S, ctx, 'after') : ''}`;
  return { path: m.page, title: m.title, description: m.intro, body, crumbs: [[m.short, m.page]], section: m.short, keywords: `${m.intro} ${ids.join(' ')}`,
    schema: ({ url, canonical }) => [{ '@type': 'ItemList', name: m.title, url: canonical, numberOfItems: ids.length, itemListElement: ids.map((id, i) => ({ '@type': 'ListItem', position: i + 1, name: S.lessons[id].title, url: url(`lessons/${id}.html`) })) }] };
}

// "At a glance" panel for a part page: only facts that come from the guide's own data.
function glance(S, m, ids, ctx) {
  const i = S.MODULES.findIndex((x) => x.id === m.id);
  const prev = S.MODULES[i - 1], next = S.MODULES[i + 1];
  const levels = {};
  for (const id of ids) levels[S.lessons[id].level] = (levels[S.lessons[id].level] || 0) + 1;
  const projects = S.PROJECTS.filter((p) => (p.prereqs || []).some((x) => ids.includes(x)));
  const link = (mod) => `<a href="${ctx.root}${mod.page}">${S.esc(mod.title)}</a>`;
  return `<aside class="glance" aria-labelledby="glance-h"><details class="rail-details" open><summary><h2 id="glance-h" class="glance-title">This part at a glance</h2></summary>
<dl class="facts"><dt>Lessons</dt><dd>${ids.length}</dd><dt>Study time</dt><dd>About ${hoursOf(S, ids)} h</dd>
<dt>Levels</dt><dd>${Object.entries(levels).map(([lv, n]) => `${S.levelBadge(lv)} <span class="small muted">${n}</span>`).join(' ')}</dd>
${prev ? `<dt>Comes after</dt><dd>${link(prev)}</dd>` : ''}${next ? `<dt>Leads to</dt><dd>${link(next)}</dd>` : ''}</dl>
${cheatsForPart(S, m.id).length ? `<h3 class="rail-sub">Quick reference</h3><ul class="rail-list">${cheatsForPart(S, m.id).map((c) => `<li><a href="${ctx.root}cheat-${c.id}.html">${S.esc(c.title)}</a></li>`).join('')}</ul>` : ''}
${projects.length ? `<h3 class="rail-sub">Capstones that use this part</h3><ul class="rail-list">${projects.map((p) => `<li><a href="${ctx.root}projects/${p.id}.html">${S.esc(p.title)}</a></li>`).join('')}</ul>` : ''}
</details></aside>`;
}

// Glossary terms explained in this part, as links (left column of the part intro).
function keyTerms(S, ids, ctx) {
  const terms = S.GLOSSARY.filter((g) => ids.includes(g[2])).map((g) => g[0]);
  if (!terms.length) return '';
  const shown = terms.slice(0, 30);
  return `<h2 class="key-terms-title">Key terms in this part (${terms.length})</h2><ul class="chip-list">${shown.map((x) => `<li><a href="${ctx.root}glossary.html#${S.slug(x)}">${S.esc(x)}</a></li>`).join('')}${terms.length > shown.length ? `<li><a href="${ctx.root}glossary.html">+ ${terms.length - shown.length} more in the glossary</a></li>` : ''}</ul>`;
}

function llmExtra(S, ctx, where) {
  if (where === 'after') return '';
  return `<ol class="hflow" aria-label="Order of the language-model part"><li><strong>Understand</strong><span>How LLMs work, tokens, sampling</span></li><li><strong>Design</strong><span>Size, context and vocabulary</span></li><li><strong>Train</strong><span>A small model on your laptop</span></li><li><strong>Scale</strong><span>The same code on GPUs and many machines</span></li><li><strong>Adapt and run</strong><span>Fine-tune, run locally, evaluate</span></li></ol>
<div class="callout callout-warn"><p><strong>Realistic scope.</strong> You will train small models that show every mechanism. Training a modern large model from scratch needs very large datasets, many GPUs and a specialised team; this part teaches the principles so you understand, adapt and run such models.</p></div>`;
}
function appsExtra(S, ctx, where) {
  if (where === 'after') return '';
  return `<ol class="hflow" aria-label="How an AI application grows"><li><strong>Call a model</strong><span>API or local, structured output</span></li><li><strong>Add knowledge</strong><span>Embeddings and RAG</span></li><li><strong>Add actions</strong><span>Tools and agents with approval</span></li><li><strong>Make it trustworthy</strong><span>Evaluation, security, responsibility</span></li></ol>`;
}
function opsExtra(S, ctx, where) {
  if (where === 'before') return '';
  return `<section aria-labelledby="hybrid-h"><h2 id="hybrid-h">The reference architecture: .NET application with a Python model service</h2>
<p>Many companies keep their business system in .NET and run ML models in Python. The two talk through a small, versioned contract. Details and code are in ${S.lessonLink('ops-architecture', ctx)}.</p>
<ol class="hflow" aria-label="Hybrid request flow">
  <li><strong>Client</strong><span>Web or mobile app</span></li>
  <li><strong>ASP.NET Core API</strong><span>Sign-in, permissions, business rules, audit</span></li>
  <li><strong>Python service /v1</strong><span>Model inference only; validated input and output</span></li>
  <li><strong>Model</strong><span>scikit-learn, PyTorch, ONNX or an LLM</span></li>
</ol></section>`;
}

// ---------- Capstone projects ----------
function projectsIndex(S) {
  const body = `
<h1>Capstone projects</h1>
<p class="lede">${S.PROJECTS.length} projects that combine many lessons into something you can show an employer. Each has a business requirement, an architecture, build steps, a Python route and a .NET route, tests and a definition of done. Effort values are study estimates.</p>
${filterBar(S, 'project-list', [['track', 'Area', Object.values(TRACK_LABEL)], ['level', 'Level', ['Intermediate', 'Advanced']]], 'Filter projects')}
<ol id="project-list" class="card-list">${S.PROJECTS.map((p) => `<li class="card" ${dataAttrs(S, { track: TRACK_LABEL[p.track], level: p.level })} data-text="${S.esc((p.title + ' ' + p.requirement + ' ' + p.python + ' ' + p.dotnet).toLowerCase())}">
  <p class="card-kicker">Capstone ${p.n} <span class="badge track-badge-${p.track}">${TRACK_LABEL[p.track]}</span> <span class="badge">${p.level}</span></p>
  <h2 class="card-title"><a href="projects/${p.id}.html" data-progress-id="project:${p.id}"><span class="nav-check" aria-hidden="true"></span>${S.esc(p.title)}</a></h2>
  <p>${S.esc(p.requirement)}</p>
  <p class="small muted">Effort ${S.esc(p.effort)}${p.reuses.length ? ` · Builds on ${p.reuses.map((r) => 'capstone ' + S.projectsById[r].n).join(', ')}` : ''}</p>
</li>`).join('')}</ol>
${emptyState('projects')}`;
  return { path: 'projects.html', title: 'Capstone projects', body, crumbs: [['Capstones', 'projects.html']], wide: true, section: 'Practice', keywords: 'capstone portfolio projects churn forecast vision rag agent tiny llm local assistant' };
}

function projectPage(S, p) {
  const path = `projects/${p.id}.html`;
  const ctx = S.ctxFor(path);
  const sec = (t, html) => `<section aria-labelledby="${S.slug(t)}"><h2 id="${S.slug(t)}">${t}</h2>${html}</section>`;
  const body = `
<header class="lesson-head"><p class="eyebrow-line">Capstone ${p.n} of ${S.PROJECTS.length}</p><h1>${S.esc(p.title)}</h1>
<div class="meta-row"><span class="badge track-badge-${p.track}">${TRACK_LABEL[p.track]}</span><span class="badge">${p.level}</span><span class="meta">Effort ${S.esc(p.effort)} (estimate)</span></div>
${byline(ctx.root)}${pageDates(S, path)}</header>
${p.summary ? sec('In short', S.md(p.summary, ctx)) : ''}
${sec('Business requirement', `<p>${S.esc(p.requirement)}</p>`)}
${sec('Lessons to finish first', `<ul>${p.prereqs.map((id) => `<li>${S.lessonLink(id, ctx)}</li>`).join('')}${p.reuses.map((r) => `<li>Capstone ${S.projectsById[r].n}: <a href="${r}.html">${S.esc(S.projectsById[r].title)}</a></li>`).join('')}</ul>`)}
${casesForProject(S, p.id).length ? sec('Companies using a similar pattern', `<ul>${casesForProject(S, p.id).map((c) => `<li><a href="../cases/${c.id}.html">${S.esc(c.company)}: ${S.esc(c.category)}</a></li>`).join('')}</ul><p class="small muted">Each case states only what its published sources confirm; its workflow is a suggestion written for this guide.</p>`) : ''}
${sec('Architecture', `<ol class="hflow vertical-sm">${p.architecture.map((a) => `<li><span>${S.esc(a)}</span></li>`).join('')}</ol>`)}
${sec('Build steps', `<ol>${p.steps.map((s) => `<li>${S.esc(s)}</li>`).join('')}</ol>`)}
${p.guide ? sec('Step-by-step guide: setup, configuration and troubleshooting', S.md(p.guide, ctx)).replace('<section ', '<section class="span-all" ') : ''}
${S.CALCULATORS.some((c) => c.related.projects.includes(p.id)) ? sec('Calculators for this project', `<ul>${S.CALCULATORS.filter((c) => c.related.projects.includes(p.id)).map((c) => `<li><a href="../calculators/${c.id}.html">${S.esc(c.title)}</a>: ${S.esc(c.description)}</li>`).join('')}</ul>`) : ''}
${S.TUTORIALS.some((t) => t.related.projects.includes(p.id)) ? sec('Practical tutorials for this project', `<ul>${S.TUTORIALS.filter((t) => t.related.projects.includes(p.id)).map((t) => `<li><a href="../tutorials/${t.id}.html">${S.esc(t.title)}</a>: ${S.esc(t.description)}</li>`).join('')}</ul>`) : ''}
${sec('Python route and .NET route', `<dl class="kv"><dt>Python</dt><dd>${S.esc(p.python)}</dd><dt>.NET (C#)</dt><dd>${S.esc(p.dotnet)}</dd></dl>`)}
${sec('Example input and output', `<dl class="kv"><dt>Input</dt><dd><code>${S.esc(p.io.input)}</code></dd><dt>Output</dt><dd><code>${S.esc(p.io.output)}</code></dd></dl>`)}
${sec('Data', `<p>${S.esc(p.data)}</p>`)}
${S.STARTERS[p.id] ? sec('Starter code you can run today', (() => { const st = S.STARTERS[p.id]; const ctx2 = S.ctxFor(path); return `<p>${S.esc(st.shows)}</p>
<figure class="code"><figcaption>Shell — from the folder ${S.esc(st.folder)} (run on ${st.date || '2026-11-13'}, finished without error)</figcaption><pre tabindex="0"><code>${S.esc(st.commands.join('\n'))}</code></pre></figure>
<p><strong>For the .NET route:</strong> the C# samples in ${st.cs.map((id) => S.lessonLink(id, ctx2)).join(', ')} compile with the current .NET SDK. They are building blocks, not a finished project.</p>
<div class="callout callout-warn"><p><strong>What the starter does not give you.</strong> ${S.esc(st.gap)}</p></div>`; })()) : ''}
${sec('Starter file structure', `<figure class="code"><figcaption>Structure (Python file | .NET project)</figcaption><pre tabindex="0"><code>${S.esc(p.structure)}</code></pre></figure>`)}
${sec('Tests', list(p.tests, S.esc))}
${sec('How it will be judged', list(p.rubric, S.esc))}
${sec('Security and privacy', `<p>${S.esc(p.security)}</p>`)}
${sec('Definition of done', list(p.acceptance, S.esc))}
${sec('Stretch goals', list(p.stretch, S.esc))}
${sec('What to show an employer', `<p>${S.esc(p.evidence)}</p>`)}
<section class="completion"><h2>Completion</h2><label class="check-row"><input type="checkbox" data-progress-checkbox="project:${p.id}"> I have met every item in the definition of done</label><p class="small muted">Saved in this browser only.</p></section>`;
  return { path, title: p.title, headTitle: `Capstone: ${p.title}`, description: p.requirement, body, crumbs: [['Capstones', 'projects.html'], [`Capstone ${p.n}`, path]], section: 'Capstones', keywords: `${p.requirement} ${p.python} ${p.dotnet}`,
    schema: ({ canonical, desc, org, picture, person }) => [{ '@type': 'LearningResource', name: p.title, description: desc, url: canonical, inLanguage: 'en', isAccessibleForFree: true, learningResourceType: 'project', educationalLevel: p.level, image: picture, author: person, publisher: org, ...articleDates(S, path) }] };
}

// ---------- Case studies ----------
const effortBucket = (e) => (parseInt(e, 10) >= 40 ? '40 h or more' : '25–39 h');
const TRACK_OPTS = [['AI application', 'applied'], ['Machine learning', 'ml'], ['Language models', 'lm'], ['.NET', 'dotnet'], ['Python', 'python']];
function casesIndex(S) {
  const uniq = (k) => [...new Set(S.CASES.map((c) => c[k]))].sort();
  const body = `
<h1>Real company cases</h1>
<p class="lede">${S.CASES.length} publicly documented uses of AI by real companies. Each page states only what the published sources say, then shows a <strong>suggested workflow written for this guide</strong> (not the company's confirmed internal system) and a small project to rebuild the idea yourself.</p>
${filterBar(S, 'case-list', [['industry', 'Industry', uniq('industry')], ['category', 'AI category', uniq('category')], ['difficulty', 'Difficulty', ['Beginner', 'Intermediate', 'Advanced']], ['tracks', 'Area', TRACK_OPTS], ['effort', 'Estimated effort', ['25–39 h', '40 h or more']]], 'Filter case studies')}
<ul id="case-list" class="card-list two">${S.CASES.map((c) => `<li class="card" ${dataAttrs(S, { industry: c.industry, category: c.category, difficulty: c.difficulty, tracks: c.tracks, effort: effortBucket(c.effort) })} data-text="${S.esc((c.company + ' ' + c.industry + ' ' + c.category + ' ' + c.problem + ' ' + c.project).toLowerCase())}">
  <p class="card-kicker"><span class="badge">${S.esc(c.industry)}</span> <span class="badge">${S.esc(c.category)}</span> <span class="badge">${c.difficulty}</span></p>
  <h2 class="card-title"><a href="cases/${c.id}.html">${S.esc(c.company)}</a></h2>
  <p>${S.esc(c.problem)}</p>
  <p class="small muted">Rebuild it: ${S.esc(c.project)} Effort ${S.esc(c.effort)}.</p>
</li>`).join('')}</ul>
${emptyState('case studies')}`;
  return { path: 'cases.html', title: 'Real company cases', body, crumbs: [['Company cases', 'cases.html']], wide: true, section: 'Practice', keywords: S.CASES.map((c) => c.company + ' ' + c.industry).join(' ') };
}

function casePage(S, c) {
  const path = `cases/${c.id}.html`, ctx = S.ctxFor(path);
  // Optional richer fields (SEO-03B): headline, summary (answer first), evidence, design and code are markdown.
  const mdSec = (id, title, src) => (src ? `<section aria-labelledby="${id}"><h2 id="${id}">${title}</h2>${S.md(src, ctx)}</section>` : '');
  const chk = S.CASE_CHECKS[c.id], chkText = chk && (chk.text || chk), chkDate = (chk && chk.date) || '13 November 2026';
  const body = `
<header class="lesson-head"><p class="eyebrow-line">Company case</p><h1>${S.esc(c.headline || `${c.company}: ${c.category}`)}</h1>
<div class="meta-row"><span class="badge">${S.esc(c.industry)}</span><span class="badge">${c.difficulty}</span><span class="meta">Rebuild effort ${S.esc(c.effort)} (estimate)</span></div>${byline('../')}${pageDates(S, path)}</header>
${c.summary ? `<section aria-labelledby="summary" class="case-summary"><h2 id="summary">In short</h2>${S.md(c.summary, ctx)}</section>` : ''}
<section aria-labelledby="confirmed"><h2 id="confirmed">What the published sources confirm</h2><p>${S.esc(c.confirmed)}</p></section>
${chk ? `<section aria-labelledby="checked"><h2 id="checked">Source check, ${S.esc(chkDate)}</h2><p>${S.esc(chkText)}</p></section>` : ''}
<section aria-labelledby="problem"><h2 id="problem">Business problem and AI concept</h2><dl class="kv"><dt>Problem</dt><dd>${S.esc(c.problem)}</dd><dt>Concept</dt><dd>${S.esc(c.concept)}</dd></dl></section>
${caseLearn(S, c)}
<section aria-labelledby="results"><h2 id="results">Reported results</h2><ul class="results">${c.results.map((r) => `<li><p>${S.esc(r.text)}</p><p class="small muted">${S.esc(r.date)}. Caveat: ${S.esc(r.caveat)}</p></li>`).join('')}</ul></section>
${mdSec('evidence', 'How the results were measured, and their limits', c.evidence)}
<section aria-labelledby="workflow"><h2 id="workflow">Suggested workflow</h2>
<div class="callout callout-warn"><p><strong>Written for learning, not the company's system.</strong> This flow shows how you could build something similar. It is not a description of ${S.esc(c.company)}'s private architecture.</p></div>
<ol class="flow flow-simple">${c.workflow.map((w, i) => `<li class="node"><div class="node-card"><div class="node-head"><span class="node-n" aria-hidden="true">${i + 1}</span><p class="node-title"><span class="sr-only">Step ${i + 1}: </span>${S.esc(w)}</p></div></div></li>`).join('')}</ol></section>
${mdSec('design', 'Educational architecture, explained', c.design)}
${mdSec('code', 'Try it in Python and C#', c.code)}
<section aria-labelledby="tech"><h2 id="tech">Suggested technologies and alternatives</h2>
<div class="table-wrap stack-on-mobile" tabindex="0" role="region" aria-label="Technology choices"><table><thead><tr><th scope="col">Layer</th><th scope="col">Suggested</th><th scope="col">Alternatives</th></tr></thead><tbody>${c.tech.map(([a, b, d]) => `<tr><th scope="row">${S.esc(a)}</th><td data-label="Suggested">${S.esc(b)}</td><td data-label="Alternatives">${S.esc(d)}</td></tr>`).join('')}</tbody></table></div></section>
<section aria-labelledby="io"><h2 id="io">Small example</h2><dl class="kv"><dt>Input</dt><dd>${S.esc(c.example.input)}</dd><dt>Output</dt><dd>${S.esc(c.example.output)}</dd></dl></section>
<section aria-labelledby="repro"><h2 id="repro">Rebuild it yourself</h2><p>${S.esc(c.project)}</p><h3>Definition of done</h3>${list(c.acceptance, S.esc)}<h3>Security and privacy risks</h3>${list(c.risks, S.esc)}</section>
<section aria-labelledby="sources"><h2 id="sources">Sources</h2><p class="small muted">The facts and results above come only from these published sources. Each link opens the publisher's own site, which is outside this guide. The note after each link says what the last automatic link check found; "review needed" means a person should open it before relying on it.</p><ul class="refs-list">${c.sources.map((s) => (s.ref && S.SOURCES[s.ref] ? S.sourceItem(s.ref, [s.publisher.includes(',') ? s.publisher.slice(s.publisher.indexOf(',') + 1).trim() : '', s.type].filter(Boolean).join('. ')) : `<li><cite>${S.esc(s.title)}</cite>. <span class="small muted">${S.esc(s.publisher)}. ${S.esc(s.type)}.</span></li>`)).join('')}</ul></section>`;
  return { path, title: `${c.company} case`, description: c.problem, body, crumbs: [['Company cases', 'cases.html'], [c.company, path]], section: 'Company cases', keywords: `${c.industry} ${c.category} ${c.problem}`,
    scripts: ctx.anims ? ['assets/anim.js'] : [],
    schema: ({ canonical, desc, org, picture, person }) => [{ '@type': 'Article', headline: c.headline || `${c.company} case study: ${c.category}`, description: desc, url: canonical, inLanguage: 'en', isAccessibleForFree: true, image: picture, about: { '@type': 'Organization', name: c.company }, author: person, publisher: org, ...articleDates(S, path) }] };
}

// ---------- Hardware ----------
function hardware(S) {
  const ctx = S.ctxFor('hardware.html');
  const mark = { yes: ['Suitable', 'ok'], limited: ['Limited', 'mid'], no: ['Not practical', 'no'] };
  const body = `
<h1>Hardware: laptop to large-scale</h1>
<p class="lede">What each class of machine can reasonably do, how to estimate GPU memory, and when to move from your laptop to bigger hardware. Specifications checked ${S.REVIEWED}. New to GPUs and CUDA? Read ${S.lessonLink('llm-hardware', ctx)} first.</p>
<div class="callout callout-warn"><p><strong>No prices.</strong> Prices change by region and month and were not verified for this guide, so machines are grouped by relative cost. Nothing here is a purchasing recommendation.</p></div>
<section aria-labelledby="vram"><h2 id="vram">GPU memory: the simple arithmetic</h2>
<p>For running a model (<strong>weights only</strong>): number of parameters × bytes per weight. An 8-billion-parameter model at 16 bits (2 bytes) needs about 8 × 2 = 16 GB. That is the minimum; real use needs more.</p>
<div class="table-wrap" tabindex="0" role="region" aria-label="Memory estimates"><table><thead><tr><th scope="col">What</th><th scope="col">8B model estimate</th><th scope="col">Why it changes</th></tr></thead><tbody>
<tr><th scope="row">Weights at 32 / 16 / 8 / 4 bits</th><td data-label="Estimate">32 / 16 / 8 / 4 GB</td><td data-label="Why">Bytes per weight (see quantisation)</td></tr>
<tr><th scope="row">KV cache, 16-bit, 8,192 tokens</th><td data-label="Estimate">≈ 1.07 GB per conversation</td><td data-label="Why">Grows with context length and number of users (assumes 32 layers, 8 KV heads, head size 128)</td></tr>
<tr><th scope="row">Full fine-tuning (AdamW, mixed precision)</th><td data-label="Estimate">≈ 128 GB before activations</td><td data-label="Why">Weights, gradients and optimiser state ≈ 16 bytes per parameter</td></tr>
<tr><th scope="row">LoRA or QLoRA fine-tuning</th><td data-label="Estimate">Far less than full fine-tuning</td><td data-label="Why">Base model frozen (and quantised for QLoRA); only small adapters train</td></tr>
</tbody></table></div>
<p>These numbers come from <code>examples/memory-estimate/memory_estimate.py</code>. The method is explained in ${S.lessonLink('llm-scale', ctx)} and ${S.lessonLink('llm-local', ctx)}.</p></section>
<section aria-labelledby="tiers"><h2 id="tiers">Six hardware scenarios</h2>
${filterBar(S, 'hw-list', [['cost', 'Cost tier', [['No new spend', 'existing'], ['Low', 'low'], ['Medium', 'medium'], ['High', 'high'], ['Pay per use', 'usage']]], ['work', 'Workload that must be suitable', S.WORKLOADS.map((w) => w[1])]], 'Filter hardware scenarios')}
<ul id="hw-list" class="card-list two">${S.HARDWARE.map((h) => `<li class="card" ${dataAttrs(S, { cost: h.cost, work: S.WORKLOADS.filter(([k]) => h.supports[k] === 'yes').map((w) => w[1]) })} data-text="${S.esc((h.tier + ' ' + Object.values(h.spec).join(' ') + ' ' + h.note).toLowerCase())}">
  <p class="card-kicker"><span class="badge">Cost: ${S.esc(h.costLabel)}</span></p>
  <h3 class="card-title">${S.esc(h.tier)}</h3>
  <dl class="spec">${Object.entries(h.spec).map(([k, v]) => `<dt>${S.esc(k)}</dt><dd>${S.esc(v)}</dd>`).join('')}</dl>
  <h4>Reasonable workloads</h4>
  <ul class="support">${S.WORKLOADS.map(([k, label]) => `<li class="sup-${mark[h.supports[k]][1]}"><span class="sup-mark" aria-hidden="true"></span>${S.esc(label)}: <strong>${mark[h.supports[k]][0]}</strong></li>`).join('')}</ul>
  <p>${S.esc(h.note)}</p>
</li>`).join('')}</ul>
${emptyState('hardware scenarios')}
<p class="small muted">Ratings are planning guidance. Whether a model fits depends on precision, context length, batch size and the software used; always measure.</p></section>
<section aria-labelledby="scale"><h2 id="scale">From laptop to large-scale: what changes</h2>
${table(S, 'Scaling steps', ['Stage', 'Hardware', 'What changes in your code'], [
    ['Learn and prototype', 'Your laptop (CPU, maybe a small GPU)', 'Nothing special: small data, small models, short runs.'],
    ['Serious experiments', 'One desktop or cloud GPU (16–24 GB)', 'Move model and data to the GPU (<code>.to("cuda")</code>), use mixed precision, larger batches.'],
    ['Bigger models', 'One large GPU (48–96 GB) or several', 'Gradient accumulation, gradient checkpointing, quantised loading for fine-tuning (QLoRA).'],
    ['Many GPUs', 'A multi-GPU server or cluster', 'Data parallel training (DDP), then sharded training (FSDP or DeepSpeed) when the model no longer fits one GPU.'],
    ['Production serving', 'GPU servers behind a load balancer', 'A dedicated LLM server (for example vLLM), batching, autoscaling and monitoring.'],
  ].map(([a, b, c]) => [S.esc(a), S.esc(b), c]))}
<p>The laptop-to-GPU path is shown with real code in ${S.lessonLink('llm-train-laptop', ctx)} and ${S.lessonLink('llm-scale', ctx)}.</p></section>
<section aria-labelledby="decide"><h2 id="decide">Model API, own machine or cloud GPU?</h2>
<div class="three-col"><div><h3>Use a model API when</h3><p>You are building products, RAG or agents and do not need to change model weights. Check how the provider handles and stores your data.</p></div>
<div><h3>Use your own machine when</h3><p>You do classical ML, small deep-learning and language-model experiments, local models, or data must not leave the device.</p></div>
<div><h3>Rent cloud GPUs when</h3><p>A job does not fit your machine, needs several GPUs, or runs rarely. Estimate GPU-hours × hourly rate + storage, set a budget alert, and shut machines down when idle.</p></div></div></section>
<section aria-labelledby="check"><h2 id="check">Check your own machine</h2>
<figure class="code"><figcaption>Commands</figcaption><pre tabindex="0"><code>python --version                 # Python 3.10 or newer
python -c "import sklearn; print(sklearn.__version__)"
nvidia-smi                       # NVIDIA GPU name, memory and driver (if you have one)
python -c "import torch; print(torch.cuda.is_available())"   # True if PyTorch can use the GPU
dotnet --version                 # .NET SDK version</code></pre></figure>
<p>On Apple silicon Macs, PyTorch uses the GPU through <code>torch.backends.mps.is_available()</code>. ${S.lessonLink('s-setup', ctx)} walks through the full setup.</p></section>
<section aria-labelledby="hw-terms"><h2 id="hw-terms">Hardware terms</h2><dl class="kv">
<dt>VRAM</dt><dd>Memory on the GPU. Model weights, KV cache and training data in use must fit here.</dd>
<dt>System RAM</dt><dd>Main memory; holds datasets and can hold model parts that do not fit the GPU (much slower).</dd>
<dt>CUDA</dt><dd>NVIDIA's software platform for GPU computing; PyTorch builds target specific CUDA versions.</dd>
<dt>Mixed precision</dt><dd>Training with 16-bit numbers where safe and 32-bit where needed; faster and uses less memory.</dd>
<dt>NVMe SSD</dt><dd>Fast storage; models and datasets load faster.</dd>
<dt>Board power</dt><dd>How much power the GPU can draw; size the power supply and cooling to match.</dd>
</dl></section>`;
  return { path: 'hardware.html', title: 'Hardware: laptop to large-scale', body, crumbs: [['Hardware', 'hardware.html']], wide: true, section: 'Reference', keywords: 'gpu vram laptop desktop workstation cloud memory scale up 8b' };
}

// ---------- Glossary ----------
function glossary(S) {
  const ctx = S.ctxFor('glossary.html');
  const terms = [...S.GLOSSARY].sort((a, b) => a[0].localeCompare(b[0]));
  const body = `
<h1>Glossary</h1>
<p class="lede">${terms.length} terms in plain words, each linked to the lesson that explains it with an example.</p>
<div class="filters" data-filter-target="#gl-list" role="group" aria-label="Filter glossary"><label class="field field-grow"><span>Find a term</span><input type="search" data-filter-text placeholder="For example: token"></label><button type="button" class="btn" data-filter-reset>Reset filters</button><p class="filter-status" role="status" aria-live="polite"></p></div>
<dl id="gl-list" class="glossary">${terms.map(([t, d, l]) => `<div class="gl-item card-plain" data-text="${S.esc((t + ' ' + d).toLowerCase())}"><dt id="${S.slug(t)}">${S.esc(t)}</dt><dd>${S.esc(d)} <span class="small">Lesson: ${S.lessonLink(l, ctx)}</span></dd></div>`).join('')}</dl>
${emptyState('terms')}`;
  return { path: 'glossary.html', title: 'Glossary', body, crumbs: [['Glossary', 'glossary.html']], section: 'Reference', keywords: terms.map((t) => t[0]).join(' '),
    schema: ({ canonical }) => [{ '@type': 'DefinedTermSet', '@id': `${canonical}#terms`, name: 'AI and machine learning glossary', url: canonical, inLanguage: 'en', hasDefinedTerm: terms.map(([t, d]) => ({ '@type': 'DefinedTerm', name: t, description: d, url: `${canonical}#${S.slug(t)}` })) }] };
}

// ---------- Assessment ----------
function assessment(S) {
  const ready = {
    'AI engineer': ['Explain a RAG failure you found, how you measured it and how you fixed it', 'Build an API that calls a model with secrets in configuration and validated output', 'Show an evaluation set and the score you require before release', 'Choose between prompting, RAG and fine-tuning for a given problem and defend it', 'Describe the prompt-injection defences you built and tested'],
    'ML engineer': ['Choose a metric for a rare-event problem and justify it in business terms', 'Show a repeatable pipeline: same command, same data hash, same metrics', 'Explain an overfitting case and how you detected it', 'Serve a model as an API and describe how you monitor it for drift', 'Explain one prediction of your model to a non-technical person'],
  };
  const body = `
<h1>Checkpoints and readiness</h1>
<p class="lede">A short quiz for each of the ${S.CHECKPOINTS.length} parts. Use them to find gaps; they are self-checks, not a certificate.</p>
<div class="actions"><button type="button" class="btn btn-small" data-expand-all="#checkpoints">Show all explanations</button><button type="button" class="btn btn-small" data-collapse-all="#checkpoints">Hide all explanations</button></div>
<div id="checkpoints">${S.CHECKPOINTS.map((cp) => `<section class="checkpoint" aria-labelledby="${cp.id}"><h2 id="${cp.id}">${S.esc(cp.title)}</h2>
<ol class="mcq-list">${cp.questions.map((q, qi) => `<li><fieldset class="mcq" data-answer="${q.answer}"><legend>${S.esc(q.q)}</legend>
${q.options.map((o, oi) => `<label class="opt"><input type="radio" name="${cp.id}-${qi}" value="${oi}"> ${S.esc(o)}</label>`).join('')}
<div class="mcq-actions"><button type="button" class="btn btn-small" data-check-answer>Check answer</button><p class="mcq-feedback" role="status" aria-live="polite"></p></div>
<details><summary>Explanation</summary><p>${S.esc(q.why)}</p></details></fieldset></li>`).join('')}</ol>
<div class="cp-foot"><p class="cp-score small" role="status" aria-live="polite"></p><button type="button" class="btn btn-small" data-retry-quiz hidden>Retry this quiz</button></div></section>`).join('')}</div>
<section aria-labelledby="ready-h"><h2 id="ready-h">Interview readiness signals</h2><p>Things you can demonstrate with your own capstones. Tick them to track your self-assessment (stored in this browser only).</p>
<div class="two-col">${Object.entries(ready).map(([role, items]) => `<div><h3>${role}</h3><ul class="checklist">${items.map((it, i) => `<li><label class="check-row"><input type="checkbox" data-progress-checkbox="skill:${S.slug(role)}-${i}"> ${S.esc(it)}</label></li>`).join('')}</ul></div>`).join('')}</div></section>`;
  return { path: 'assessment.html', title: 'Checkpoints and readiness', body, crumbs: [['Checkpoints', 'assessment.html']], wide: true, section: 'Practice', keywords: 'quiz checkpoint interview readiness skills assessment' };
}

// ---------- Progress ----------
function progress(S) {
  const data = {
    modules: S.MODULES.map((m) => ({ id: m.id, title: m.title, lessons: m.groups.flatMap((g) => g.lessons).map((id) => ({ id, title: S.lessons[id].title, minutes: S.lessons[id].minutes })) })),
    projects: S.PROJECTS.map((p) => ({ id: p.id, title: p.title, effort: p.effort })),
    roadmaps: S.ROADMAPS.map((r) => ({ id: r.id, title: r.title, nodes: r.nodes.map((n) => ({ n: n.n, title: n.title, effort: n.effort, lessons: n.lessons })) })),
  };
  const body = `
<h1>My progress and study calendar</h1>
<p id="resume-progress" class="resume-card" hidden><span class="resume-k">Continue where you left off</span><br><a id="resume-link" href="start.html"></a><br><span class="small muted" id="resume-next"></span></p>
<div class="callout callout-note"><p><strong>How progress works.</strong> A lesson has two ticks: reading it, and producing its exercise evidence. A project has one. It is your own record, not a test result. Completion marks are stored in this browser on this device. They are not uploaded or shared. Clearing browser data removes them, so export a file to keep a backup or move to another device.</p></div>
<p id="storage-warning" class="callout callout-warn" hidden>This browser is blocking local storage, so progress cannot be saved here. Lessons still work; use export before closing the page.</p>
<section aria-labelledby="dash-h"><h2 id="dash-h">Progress by part</h2><div id="progress-dashboard" class="dash"></div></section>
<section aria-labelledby="io-h"><h2 id="io-h">Export, import and reset</h2>
<div class="actions">
  <button type="button" class="btn" id="export-progress">Export progress as JSON</button>
  <label class="btn file-btn">Import progress from JSON<input type="file" id="import-progress" accept="application/json,.json" class="sr-only"></label>
  <button type="button" class="btn btn-danger" id="reset-progress">Reset learning progress</button>
</div>
<p id="io-status" role="status" aria-live="polite" class="small"></p>
<p class="small muted">Reset removes lesson, capstone and skill marks only; theme and layout choices stay. Import replaces current progress with the file's contents after checking its format (schema "aimlqp-progress", version 1 or 2). Exports made before this version still import.</p></section>
<section aria-labelledby="cal-h"><h2 id="cal-h">Study calendar</h2>
<p>Choose a roadmap and your weekly hours to see an estimated schedule. It uses each step's lower and upper effort; real progress varies.</p>
<div class="filters calendar-form" role="group" aria-label="Study calendar settings">
  <label class="field"><span>Roadmap</span><select id="cal-roadmap">${S.ROADMAPS.map((r) => `<option value="${r.id}">${S.esc(r.title)}</option>`).join('')}</select></label>
  <label class="field"><span>Hours per week</span><input id="cal-hours" type="number" min="2" max="40" step="1" value="8" inputmode="numeric" aria-describedby="cal-hours-help"></label>
  <span id="cal-hours-help" class="small muted">Between 2 and 40.</span>
</div>
<p id="cal-error" class="field-error" role="alert" hidden></p>
<div id="calendar-output"></div></section>
<script type="application/json" id="curriculum-data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
  return { path: 'progress.html', title: 'My progress and study calendar', body, crumbs: [['Progress', 'progress.html']], wide: true, section: 'Reference', keywords: 'progress export import reset calendar schedule' };
}

// ---------- About ----------
function about(S) {
  // "Reviewed" and "changed" are different claims: a later change to a lesson is not a new review.
  const changed = S.LESSON_ORDER.map((id) => S.lessons[id].updated || S.lessons[id].reviewed).sort().pop();
  const body = `
<h1>About, sources and privacy</h1>
<section aria-labelledby="about-h"><h2 id="about-h">About this guide</h2><p>A free guide that takes someone new to AI to the point of planning and building industry AI and ML systems. It explains concepts and their implementation in Python and .NET. Maths is taught at the point of need: where a calculation matters, a "maths moment" works it out by hand with tiny numbers inside the lesson, and the <a href="maths.html">maths map</a> indexes them. Everything needed to learn is on these pages; links to official documentation and to case-study sources are optional reading on outside sites.</p>
<p>Content reviewed ${S.REVIEWED}; the newest lesson change was made on ${changed}. Tools, model versions and package APIs change quickly: each lesson shows its review date and states honestly whether its code was run. Python outputs quoted in lessons were copied from real runs. ${codeSummary(S)} Durations are study estimates. Completing lessons does not certify job readiness.</p>
<p><strong>Review status.</strong> The arithmetic in every worked example is checked automatically. The lesson text has not yet had an independent review by a second subject expert.</p>
<p><strong>Who makes it.</strong> Created and maintained by <a href="author.html">${S.esc(AUTHOR.name)}</a>, with AI assistance from Claude (Anthropic). How lessons are researched, tested and corrected is in the <a href="editorial.html">editorial policy</a>.</p></section>
<section aria-labelledby="sources"><h2 id="sources">Sources for company cases</h2>
<p>Case facts and results come only from published sources, linked on each case page with the date of the last link check. Each case separates documented facts from the guide's suggested workflow.</p>
<ul>${S.CASES.map((c) => `<li><a href="cases/${c.id}.html">${S.esc(c.company)}</a>: ${c.sources.map((s) => S.esc(s.publisher)).join('; ')}</li>`).join('')}</ul></section>
<section aria-labelledby="privacy"><h2 id="privacy">Privacy</h2><p>What the site stores, what it shares and how advertising works is on the <a href="privacy.html">Privacy and cookies</a> page. In short: no account or sign-in, and your progress stays in your browser. All example data is synthetic. Do not paste confidential data into exercises that call outside model APIs.</p></section>
${process.env.CONTACT_EMAIL ? `<section aria-labelledby="contact"><h2 id="contact">Contact</h2><p>Questions, or a mistake to report in a lesson: <a href="mailto:${S.esc(process.env.CONTACT_EMAIL)}">${S.esc(process.env.CONTACT_EMAIL)}</a>.</p></section>` : ''}
<section aria-labelledby="licence"><h2 id="licence">Licences</h2><p>Lesson text and diagrams: Creative Commons Attribution 4.0 (CC BY 4.0). Example code: MIT licence. Company and product names belong to their owners and are used only to identify them.</p></section>
<section aria-labelledby="a11y"><h2 id="a11y">Accessibility</h2><p>The site targets WCAG 2.2 level AA: semantic structure, keyboard operation for every control, visible focus, text contrast of at least 4.5:1 in light and dark themes, support for 200% zoom and reduced motion, and readable print output. Test results and their limits are in <code>QA_REPORT.md</code> in the source package.</p></section>`;
  return { path: 'about.html', title: 'About, sources and privacy', body, crumbs: [['About', 'about.html']], section: 'Reference', keywords: 'about privacy licence accessibility sources' };
}

// ---------- Privacy and cookies (wording depends on whether the AdSense build is on) ----------

// ---------- Author and editorial policy (SEO-02 M3, owner-approved wording in src/data/author.mjs) ----------
// The attribution used on lessons, capstones and cases. "Created and maintained by", because Claude assists with drafting.
export function byline(root) {
  return `<p class="small muted">Created and maintained by <a href="${root}author.html">${AUTHOR.name.replace(/&/g, '&amp;')}</a> · <a href="${root}editorial.html">How this guide is checked</a></p>`;
}

function authorPage(S) {
  const links = [AUTHOR.github && `<li>${S.sourceLink(AUTHOR.github)} (GitHub)</li>`, AUTHOR.linkedin && `<li>${S.sourceLink(AUTHOR.linkedin)} (LinkedIn)</li>`,
    process.env.CONTACT_EMAIL && `<li>Email: <a href="mailto:${S.esc(process.env.CONTACT_EMAIL)}">${S.esc(process.env.CONTACT_EMAIL)}</a></li>`].filter(Boolean);
  const body = `
<h1>About the author</h1>
<p class="lede">${S.esc(AUTHOR.name)}: ${S.esc(AUTHOR.role)}</p>
<section aria-labelledby="bg-h"><h2 id="bg-h">Background</h2><p>${S.esc(AUTHOR.background)}</p><p>${S.esc(AUTHOR.dotnet)}</p></section>
<section aria-labelledby="why-h"><h2 id="why-h">Why this guide exists</h2><div class="callout callout-note"><p>${S.esc(AUTHOR.purpose)}</p></div></section>
<section aria-labelledby="how-h"><h2 id="how-h">How the guide is made</h2><p>${S.esc(AUTHOR.name)} created and maintains AI &amp; ML Quick Path. Claude, developed by Anthropic, assists with research, drafting, code and maintenance. Automated checks run the code, recalculate the maths and check the outside sources before a change goes live. The full process and its limits, including the fact that no independent expert review has taken place yet, are in the <a href="editorial.html">editorial policy</a>.</p></section>
${links.length ? `<section aria-labelledby="links-h"><h2 id="links-h">Links and contact</h2><ul>${links.join('')}</ul></section>` : ''}
<p><a class="btn btn-primary" href="start.html">Start learning</a></p>`;
  return { path: 'author.html', title: `About the author: ${AUTHOR.name}`, body, crumbs: [['About', 'about.html'], ['Author', 'author.html']], section: 'Reference', keywords: 'author creator founder about who editorial',
    schema: ({ canonical, org, url }) => [{ '@type': 'ProfilePage', url: canonical, name: `About the author: ${AUTHOR.name}`, inLanguage: 'en', mainEntity: personLd(S, url('author.html'), org) }] };
}

// Visible publication dates for a page with verified dates (src/data/page-dates.mjs); the same values go into structured data.
const longDate = (d) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
function pageDates(S, path) {
  const d = S.PAGE_DATES[path];
  if (!d) return '';
  // Not yet live: show only the last content change. No publication date is invented (it is set at release).
  if (d.pending) return d.modified ? `<p class="small muted">Content last changed <time datetime="${d.modified}">${longDate(d.modified)}</time>.</p>` : '';
  if (!d.published) return '';
  return `<p class="small muted">Published on this site <time datetime="${d.published}">${longDate(d.published)}</time>. Content last changed <time datetime="${d.modified}">${longDate(d.modified)}</time>.</p>`;
}
function articleDates(S, path) {
  const d = S.PAGE_DATES[path];
  if (d && d.pending) return d.modified ? { dateModified: d.modified } : {};
  return d && d.published ? { datePublished: d.published, dateModified: d.modified } : {};
}

// The Person node. Its @id is the same on every page: <site>/author#person.
function personLd(S, authorUrl, org) {
  const id = `${authorUrl}#person`;
  const sameAs = [AUTHOR.github, AUTHOR.linkedin].filter(Boolean).map((k) => S.SOURCES[k].url);
  return { '@type': 'Person', '@id': id, name: AUTHOR.name, url: authorUrl, jobTitle: AUTHOR.role, description: AUTHOR.background, knowsAbout: ['.NET', 'C#', 'Artificial intelligence', 'Machine learning', 'Software architecture'], ...(sameAs.length ? { sameAs } : {}) };
}

function editorial(S) {
  const email = process.env.CONTACT_EMAIL;
  const body = `
<h1>Editorial policy: how this guide is written and checked</h1>
<p class="lede">What is checked automatically, what is not, and how to report a mistake.</p>
<section aria-labelledby="ed-who"><h2 id="ed-who">Who makes it</h2><p>AI &amp; ML Quick Path is created and maintained by <a href="author.html">${S.esc(AUTHOR.name)}</a>. Claude, an AI assistant developed by Anthropic, assists with researching, drafting, developing and maintaining the lessons, code, simulations and checks. The author sets the scope, decides what is published and runs the checks below before each release. Not every sentence has been reviewed by hand, and the guide does not claim that.</p></section>
<section aria-labelledby="ed-research"><h2 id="ed-research">How lessons are researched</h2><p>Each lesson is planned from the official documentation of the tools it uses, for example scikit-learn, PyTorch, Microsoft Learn and ML.NET. Each lesson lists those sources under further reading. Everything needed to learn is on the page; outside links are optional.</p></section>
<section aria-labelledby="ed-sources"><h2 id="ed-sources">How sources are chosen</h2><ul><li>Only official documentation, standards bodies and, for <a href="cases.html">company cases</a>, the company's own publications or established news outlets.</li><li>Every outside address is kept in one register. A script opens each one, and each page shows the result and date of the last check.</li><li>Case pages keep what the sources confirm apart from the guide's suggested design. Results, prices and benchmarks are never invented.</li></ul></section>
<section aria-labelledby="ed-code"><h2 id="ed-code">How the code is tested</h2><p>Python example programmes are run by a script, and the outputs quoted in lessons are copied from those runs and compared with them automatically. Every C# lesson sample is compiled with the .NET SDK; samples that need no model, service or data are also run. ${codeSummary(S)} Samples that call a language model, a paid service or your own data are labelled as compiled only or not run.</p></section>
<section aria-labelledby="ed-maths"><h2 id="ed-maths">How the maths is checked</h2><p>Every worked step in a <a href="maths.html">maths moment</a> is written as "calculation = result", and the build recalculates it and fails on a wrong number. Each <a href="simulations.html">simulation</a> repeats its calculation in a separate Python program, and a script checks that both give the same numbers. All example data is made up and labelled.</p></section>
<section aria-labelledby="ed-ai"><h2 id="ed-ai">How AI assistance is used</h2><ul><li>Claude helps research topics, draft and edit text, write and fix code, and build the tests.</li><li>Facts must come from the registered sources, and quoted numbers must come from real runs.</li><li>The same automated checks apply to every change, whoever or whatever wrote it: page structure, links, maths, code, accessibility and browser tests.</li><li>No independent subject expert has reviewed the lessons yet.</li></ul></section>
<section aria-labelledby="ed-errors"><h2 id="ed-errors">Reporting and fixing mistakes</h2><p>If you find a mistake, please report it${email ? ` by email to <a href="mailto:${S.esc(email)}">${S.esc(email)}</a> or` : ''} as a public issue: ${S.sourceLink(ISSUES_SOURCE)}. Confirmed mistakes are fixed, and the lesson's "updated" date changes.</p></section>
<section aria-labelledby="ed-limits"><h2 id="ed-limits">Limits and review status</h2><ul><li>No independent review by a second subject expert has taken place yet.</li><li>Accessibility is tested automatically in Microsoft Edge and Google Chrome, in light and dark themes; no session with a screen reader has been run.</li><li>Study times are estimates and quick checks are self-checks, not certificates.</li><li>Tools and model versions change quickly; each lesson shows the date it was last reviewed.</li></ul></section>`;
  return { path: 'editorial.html', title: 'Editorial policy', body, crumbs: [['About', 'about.html'], ['Editorial policy', 'editorial.html']], section: 'Reference', keywords: 'editorial policy sources testing code maths ai assistance corrections review' };
}

function privacy(S) {
  const ads = !!S.ADS.client;
  const own = `<section aria-labelledby="own-h"><h2 id="own-h">What this site stores</h2><ul><li>${S.CLOUDFLARE ? 'No account or sign-in. Visits are counted with Cloudflare Web Analytics (see "Visit statistics" below); there is no other analytics.' : 'No account, sign-in or analytics of our own.'}</li><li>Your progress and preferences (theme, sidebar, focus mode, completed lessons) are stored only in your browser under the key <code>aimlqp.v1</code>. Nothing is sent to a server. You can export or reset them on the <a href="progress.html">progress page</a>.</li><li>${ads ? 'The site itself loads no external fonts or images. Advertisements are loaded from Google and its partners.' : 'The site loads no external fonts or images.'}</li></ul></section>`;
  const host = S.CLOUDFLARE ? `\n<section aria-labelledby="host-h"><h2 id="host-h">Hosting</h2><p>This site is delivered by Cloudflare. To send you a page, Cloudflare receives technical request data, such as your IP address, your browser type and the address you ask for. Its responses also ask your browser to report network errors, such as a failed connection, to Cloudflare. Cloudflare handles this data under its own policy: ${S.sourceLink('cloudflare-privacy')}.</p></section>
<section aria-labelledby="stats-h"><h2 id="stats-h">Visit statistics</h2><p>To learn which lessons people use and how fast pages load, this site uses Cloudflare Web Analytics. Cloudflare adds a small script, loaded from Cloudflare, to each page. When a page has loaded, the script sends a short report to this site's own address: the page address, how long the page took to load and draw, and basic browser details. It sets no cookies and stores nothing in your browser. The site owner sees only totals, such as visits per page, referring sites and countries, never individual visitors. If your browser blocks the script, the lessons work the same.</p></section>` : '';
  const adText = ads ? `<section aria-labelledby="ads-h"><h2 id="ads-h">Advertising</h2>
<p>This site shows advertisements served by Google AdSense. Advertisements pay for the free lessons. They are marked "Advertisement" and never appear inside lesson text, quizzes, code or diagrams.</p>
<ul>
<li>Third-party vendors, including Google, use cookies to serve ads based on your earlier visits to this website or other websites.</li>
<li>Google's use of advertising cookies enables it and its partners to serve ads to you based on your visits to this site and/or other sites on the internet.</li>
<li>You can opt out of personalised advertising in ${S.sourceLink('google-ads-settings')}.</li>
<li>You can also opt out of some third-party vendors' use of cookies for personalised advertising at ${S.sourceLink('aboutads-choices')}.</li>
<li>Other advertising companies may show or measure ads here. Google publishes information about them, with links to their privacy policies, in ${S.sourceLink('google-ad-partners')}. See also ${S.sourceLink('google-ads-cookies')}.</li>
<li>In the European Economic Area, the United Kingdom and Switzerland, a consent message asks for your choice before personalised ads are used. You can change your choice from the same message when it is shown.</li>
<li>You can block cookies or ads in your browser. The lessons work either way.</li>
</ul>
<p>The ad providers, not this site, receive the data that advertising cookies collect.</p></section>` : `<section aria-labelledby="ads-h"><h2 id="ads-h">Advertising</h2><p>This edition shows no advertisements and sets no cookies.</p></section>`;
  const contact = process.env.CONTACT_EMAIL ? `<section aria-labelledby="contact-h"><h2 id="contact-h">Contact</h2><p>Questions about privacy or corrections to a lesson: <a href="mailto:${S.esc(process.env.CONTACT_EMAIL)}">${S.esc(process.env.CONTACT_EMAIL)}</a>.</p></section>` : '';
  const body = `<h1>Privacy and cookies</h1>\n${own}${host}\n${adText}\n${contact}`;
  return { path: 'privacy.html', title: 'Privacy and cookies', body, crumbs: [['Privacy and cookies', 'privacy.html']], section: 'Reference', keywords: 'privacy cookies advertising adsense consent data storage' };
}

function notFound() {
  return { path: '404.html', title: 'Page not found', body: '<h1>Page not found</h1><p>The address may have changed. Use search above, or go to the <a href="/index.html">welcome page</a> or <a href="/lessons.html">all lessons</a>.</p>', crumbs: [] };
}

// ---------- Cheat sheets (src/data/cheatsheets.mjs) ----------
function cheatIndex(S) {
  const parts = S.CHEATSHEETS.filter((c) => /^(big-picture|data|ml|deep-learning|llm|apps|production)$/.test(c.id));
  const topics = S.CHEATSHEETS.filter((c) => !parts.includes(c));
  const card = (c) => `<li><a class="sim-lab-t" href="cheat-${S.esc(c.id)}.html">${S.esc(c.title)}</a><p>${S.esc(c.intro)}</p><p class="small muted">${c.panels.length} panels</p></li>`;
  const body = `
<h1>Cheat sheets</h1>
<p class="lede">${S.CHEATSHEETS.length} one-page summaries for revision: one for each part of the guide, and ${topics.length} that cut across parts. Every line repeats something a lesson teaches, and each panel links to the lessons that explain it. They print on one or two pages.</p>
<h2 id="by-part">By part</h2>
<ul class="sim-lab">${parts.map(card).join('')}</ul>
<h2 id="by-topic">By topic</h2>
<ul class="sim-lab">${topics.map(card).join('')}</ul>`;
  return { path: 'cheatsheets.html', title: 'Cheat sheets', body, crumbs: [['Cheat sheets', 'cheatsheets.html']], section: 'Reference', keywords: 'cheat sheet summary revision formulas one page print' };
}

// "Practise and apply" block under a cheat sheet (links from src/data/link-map.mjs).
function cheatRelated(S, c, ctx) {
  const r = relatedForCheat(S, c);
  const row = (dt, items) => (items.length ? `<dt>${dt}</dt><dd>${items.join(' · ')}</dd>` : '');
  return `<section class="cheat-related" aria-labelledby="cr-${S.esc(c.id)}"><h2 id="cr-${S.esc(c.id)}">Practise and apply</h2><dl class="kv">
${row('Full lessons', r.parts.map((m) => `<a href="${ctx.root}${m.page}">${S.esc(m.title)}</a>`))}
${row('Try it live', r.sims.map((id) => `<a href="${ctx.root}lessons/${id}.html#live-simulation">${S.esc(S.lessons[id].title)} simulation</a>`))}
${row('Capstone projects', r.projects.map((p) => `<a href="${ctx.root}projects/${p.id}.html">Capstone ${p.n}: ${S.esc(p.title)}</a>`))}
${row('Company cases', r.cases.map((k) => `<a href="${ctx.root}cases/${k.id}.html">${S.esc(k.company)}: ${S.esc(k.category)}</a>`))}
${row('Calculators', S.CALCULATORS.filter((x) => x.related.cheats.includes(c.id)).map((x) => `<a href="${ctx.root}calculators/${x.id}.html">${S.esc(x.short)} calculator</a>`))}
</dl></section>`;
}
// "Learn the concepts behind it" block on a case page.
function caseLearn(S, c) {
  const v = CASE_LINKS[c.id]; if (!v) return '';
  const ctx = S.ctxFor(`cases/${c.id}.html`), p = v.project && S.projectsById[v.project];
  return `<section aria-labelledby="learn"><h2 id="learn">Learn the concepts behind it</h2><ul>${v.lessons.map((id) => `<li>${S.lessonLink(id, ctx)}</li>`).join('')}${p ? `<li>Rebuild the pattern: <a href="${ctx.root}projects/${p.id}.html">Capstone ${p.n}: ${S.esc(p.title)}</a></li>` : ''}</ul></section>`;
}

function cheatSheet(S, c) {
  const path = `cheat-${c.id}.html`, ctx = S.ctxFor(path), where = `cheatsheets.mjs (${c.id})`;
  const panels = c.panels.map((p, i) => {
    const id = `cp-${c.id}-${i + 1}`;
    for (const l of p.lessons || []) if (!S.lessons[l]) throw new Error(`${where}: unknown lesson id "${l}"`);
    const v = p.visual ? inlineVisual(p.visual, id, where) : null;
    return `<section class="cheat-panel${v ? ' has-vis' : ''}" aria-labelledby="${id}">
<div class="cheat-text"><h2 id="${id}"><span class="cp-n" aria-hidden="true">${i + 1}</span>${S.esc(p.title)}</h2>
<ul>${p.points.map((t) => `<li>${S.esc(t)}</li>`).join('')}</ul>
${p.formula ? `<pre class="cheat-formula" tabindex="0"><code>${p.formula.map(S.esc).join('\n')}</code></pre>` : ''}
<p class="cheat-links small">Learn more: ${(p.lessons || []).map((l) => S.lessonLink(l, ctx)).join(' · ')}</p></div>
${v ? `<figure class="cheat-vis vz-fig">${v.svg}<figcaption>${S.esc(v.caption)}</figcaption></figure>` : ''}
</section>`;
  }).join('\n');
  const body = `
<p class="small"><a href="cheatsheets.html">All cheat sheets</a></p>
<h1>${S.esc(c.title)}</h1>
<p class="lede">${S.esc(c.intro)} <button type="button" class="btn btn-small" data-print>Print this sheet</button></p>
<div class="cheat-grid">${panels}</div>
${cheatRelated(S, c, ctx)}`;
  return { path, title: c.title, description: `Cheat sheet, ${c.short}: ${c.intro}`, body, crumbs: [['Cheat sheets', 'cheatsheets.html'], [c.short, path]], wide: true, section: 'Reference', keywords: `cheat sheet summary revision ${c.short}` };
}

// ---------- Landing page (index.html): the first page a visitor sees; the old welcome page is start.html ----------
// Chosen by hand as starting points; "featured", not "popular", because the site does not measure what is read.
const FEATURED = ['s-what-is-ai', 'ml-algorithms', 'ml-timeseries', 'dl-rl', 'llm-finetune', 'app-rag'];
function landing(S) {
  const ext = S.esc;
  const hours = hoursOf(S, S.LESSON_ORDER);
  let sims = 0, visuals = 0;
  for (const id of S.LESSON_ORDER) for (const sec of S.lessons[id].sections) { sims += (sec.body.match(/^```sim\s/gm) || []).length; visuals += (sec.body.match(/^```visual\s/gm) || []).length; }
  const demo = inlineVisual('attention-it', 'lp-demo', 'landing page');
  const partLines = { start: 'What AI is and how a project runs', data: 'Collecting, cleaning, features', ml: 'Models, metrics and algorithms', dl: 'Neural networks, vision, transformers', llm: 'Tokens, fine-tuning, running locally', apps: 'RAG, agents, security, evaluation', ops: 'Releases, monitoring, cost' };
  const body = `
<header class="lp-top">
  <a class="lp-brand" href="index.html"><span class="lp-logo" aria-hidden="true">AI</span>AI &amp; ML Quick Path</a>
  <nav class="lp-nav" aria-label="Main"><a href="lessons.html">Lessons</a><a href="roadmaps.html">Roadmaps</a><a href="simulations.html">Simulations</a><a href="cheatsheets.html">Cheat sheets</a><a href="about.html">About</a></nav>
</header>
<main id="main" tabindex="-1">
<div class="lp-wrap">
  <section class="lp-hero" aria-labelledby="lp-h">
    <div>
      <span class="lp-kicker">Free · No sign-up</span>
      <h1 id="lp-h">Learn AI and machine learning, <em>from zero</em> to real projects</h1>
      <p class="lp-lede">Every idea explained in plain words, shown as a picture, and tried in a live simulation. Working examples in Python and .NET (C#), and the skills to plan and build real AI systems.</p>
      <div class="lp-cta">
        <a class="lp-btn" href="start.html" data-landing-cta>Get started: free learning <span aria-hidden="true">→</span></a>
        <a class="lp-btn lp-btn-2" href="roadmaps.html">See the roadmaps</a>
      </div>
      <p class="lp-note" data-landing-note>${S.ADS.client ? 'No account needed. Your progress stays in your own browser. This site shows advertising: see <a href="privacy.html">Privacy and cookies</a>.' : (S.CLOUDFLARE ? 'No account, no cookies. Your progress stays in your own browser.' : 'No account, no tracking. Your progress stays in your own browser.')}</p>
    </div>
    <div class="lp-demo" role="group" aria-label="A preview of one lesson picture">
      <div class="lp-demo-tabs" aria-hidden="true"><span>Boxes</span><span class="on">Visual</span></div>
      ${demo.svg}
      <p>A real picture from the <a href="lessons/dl-transformers.html">Transformers lesson</a>: the word "it" decides which earlier words to listen to.</p>
    </div>
  </section>

  <section class="lp-stats" aria-label="What is inside">
    <div class="lp-stat"><b>${S.LESSON_ORDER.length}</b><span>lessons</span></div>
    <div class="lp-stat"><b>${sims}</b><span>live simulations</span></div>
    <div class="lp-stat"><b>${visuals}</b><span>picture tabs</span></div>
    <div class="lp-stat"><b>${S.CHEATSHEETS.length}</b><span>cheat sheets</span></div>
    <div class="lp-stat"><b>${S.PROJECTS.length}</b><span>capstone projects</span></div>
  </section>

  <section class="lp-sec" aria-labelledby="lp-why">
    <h2 id="lp-why">Why learn it this way</h2>
    <p class="lp-sub">AI looks hard from the outside. Here it is taken one small, clear step at a time.</p>
    <div class="lp-cards">
      <article class="lp-card"><div class="lp-ico lp-i1" aria-hidden="true">💬</div><h3>Plain words first</h3><p>Short sentences, every new term defined, concrete inputs and outputs. Maths comes in small steps, only where it helps.</p></article>
      <article class="lp-card"><div class="lp-ico lp-i2" aria-hidden="true">🖼️</div><h3>See it, not only read it</h3><p>Each idea has a diagram, and many have a drawn picture on a second tab, so you can pick the way that clicks for you.</p></article>
      <article class="lp-card"><div class="lp-ico lp-i3" aria-hidden="true">🎛️</div><h3>Try it live</h3><p>Move a slider, watch the numbers change, and answer a quick prediction. The calculations are real.</p></article>
      <article class="lp-card"><div class="lp-ico lp-i4" aria-hidden="true">🛠️</div><h3>Build real things</h3><p>Python and .NET (C#) examples, ${S.PROJECTS.length} capstone projects, and how companies use AI in production.</p></article>
    </div>
  </section>

  <section class="lp-sec" aria-labelledby="lp-how">
    <h2 id="lp-how">How it works</h2>
    <div class="lp-steps">
      <div class="lp-step"><h3>Pick a starting point</h3><p>New to AI, a developer, or aiming at a job role: each has a suggested first lesson.</p></div>
      <div class="lp-step"><h3>Read, look, try</h3><p>A lesson has the idea, a real example, a picture, a simulation and code. Study times are estimates: about ${hours} hours in all.</p></div>
      <div class="lp-step"><h3>Check yourself</h3><p>Quick questions after each lesson, a quiz for each part, and cheat sheets to revise.</p></div>
    </div>
  </section>

  <section class="lp-sec" aria-labelledby="lp-path">
    <h2 id="lp-path">${S.MODULES.length} parts, one path</h2>
    <p class="lp-sub">Each part builds on the one before. You can start at the top or jump to what you need.</p>
    <ol class="lp-parts">${S.MODULES.map((m, i) => `<li><b>${i + 1}</b><span><a href="${ext(m.page)}"><strong>${ext(m.title.replace(/^Part \d+: /, ''))}</strong></a><br>${ext(partLines[m.id] || '')}</span></li>`).join('')}</ol>
  </section>

  <section class="lp-sec" aria-labelledby="lp-feat">
    <h2 id="lp-feat">Featured lessons</h2>
    <p class="lp-sub">Six good places to look first. Each opens a full lesson, free and with no sign-up.</p>
    <ul class="lp-feat">${FEATURED.map((id) => `<li><h3><a href="lessons/${id}.html">${ext(S.lessons[id].title)}</a></h3><p>${ext(SEARCH[`lessons/${id}.html`]?.description || S.lessons[id].goal)}</p></li>`).join('')}</ul>
  </section>

  <section class="lp-band" aria-labelledby="lp-go">
    <h2 id="lp-go">Ready to start?</h2>
    <p>The whole guide is free. Begin with the first lesson, or choose your own starting point.</p>
    <a class="lp-btn" href="start.html" data-landing-cta>Get started: free learning <span aria-hidden="true">→</span></a>
  </section>
</div>
</main>
<footer class="lp-wrap lp-foot"><span>AI &amp; ML Quick Path</span><a href="about.html">About this guide</a><a href="privacy.html">Privacy</a>${process.env.CONTACT_EMAIL ? '<a href="privacy.html#contact-h">Contact</a>' : ''}<span>Built to be honest: made-up numbers are labelled, and code that was not run says so.</span></footer>`;
  return { path: 'index.html', title: 'AI & ML Quick Path', description: 'A free, plain-language guide to AI and machine learning, with live simulations, pictures, and Python and .NET (C#) examples. No sign-up.', body, landing: true, section: 'Home', keywords: 'ai machine learning free guide start learn' };
}

// ---------- Practical tutorials (SEO-04A) ----------
// Metadata in src/data/tutorials.mjs; text in src/content/tutorials/<id>.md (parts "summary" and "body", ## sections).
function tutorialsIndex(S) {
  const body = `
<h1>Practical tutorials</h1>
<p class="lede">Step-by-step guides that build one complete, working program each, from an empty folder to tested output. Lessons explain the ideas; tutorials show one way to put them into code. Every program is compiled and run by the guide's checks, and every number shown comes from that run. Study times are estimates.</p>
<ul id="tutorial-list" class="card-list two">${S.TUTORIALS.map((t) => `<li class="card">
  <p class="card-kicker"><span class="badge">${S.esc(t.language)}</span> ${S.levelBadge(t.level)}</p>
  <h2 class="card-title"><a href="tutorials/${t.id}.html">${S.esc(t.title)}</a></h2>
  <p>${S.esc(t.description)}</p>
  <p class="small muted">About ${S.fmtMinutes(t.minutes)} · ${t.tools.map(S.esc).join(' · ')}</p>
</li>`).join('')}</ul>`;
  return { path: 'tutorials.html', title: 'Practical tutorials', description: 'Step-by-step practical AI and machine learning tutorials with complete, tested code.', body, crumbs: [['Tutorials', 'tutorials.html']], wide: true, section: 'Practice',
    keywords: S.TUTORIALS.map((t) => `${t.title} ${t.language}`).join(' ') };
}

// Splits page text at "## " lines outside fenced blocks (diagram groups inside a fence also start with "## "). The markdown
// renderer itself only knows ### and ####, so text with "## " sections must go through here.
function splitSections(S, text) {
  const sections = [];
  let fenced = false;
  for (const line of text.split('\n')) {
    if (line.startsWith('```')) fenced = !fenced;
    const h = !fenced && line.match(/^## (.+)$/);
    if (h) sections.push({ title: h[1].trim(), id: S.slug(h[1].trim()), md: '' });
    else if (sections.length) sections[sections.length - 1].md += line + '\n';
    else if (line.trim()) throw new Error(`text before the first "## " heading would be lost: ${line.slice(0, 60)}`);
  }
  return sections;
}
const sectionsHtml = (S, text, ctx) => splitSections(S, text).map((s) => `<section aria-labelledby="${s.id}"><h2 id="${s.id}">${S.esc(s.title)}</h2>\n${S.md(s.md, ctx)}</section>`).join('\n');

function tutorialPage(S, t) {
  const path = `tutorials/${t.id}.html`, ctx = S.ctxFor(path);
  const parts = S.tutorialParts(t.id);
  if (!parts.summary || !parts.body) throw new Error(`src/content/tutorials/${t.id}.md: needs the parts "summary" and "body"`);
  // Every C# and Python block must be copied from the tested programs, so the page cannot drift from what verify:code runs.
  // The one exception is a block whose title says "not run" (for example an MLflow call that needs a server): it claims no test.
  for (const [lang, file] of Object.entries(t.example.files)) {
    // A project may have several source files (files.cs can be an array); a line may come from any of them.
    const program = new Set([].concat(file).flatMap((x) => readFileSync(join(S.ROOT, t.example.folder, x), 'utf8').split(/\r?\n/)).map((l) => l.trim()).filter(Boolean));
    const fence = new RegExp('^```' + lang + '([^\\n]*)\\n([\\s\\S]*?)^```', 'gm');
    for (const m of parts.body.matchAll(fence)) for (const l of (/\bnot run\b/.test(m[1]) ? [] : m[2].split('\n').map((x) => x.trim()).filter(Boolean))) {
      if (!program.has(l)) throw new Error(`src/content/tutorials/${t.id}.md: ${lang} line not found in ${t.example.folder}/${file}: ${l}`);
    }
  }
  const sections = splitSections(S, parts.body);
  const run = (S.CODE_STATUS.tutorialExamples || []).find((r) => r.tutorial === t.id);
  const status = run && run.kind === 'twin'
    ? (run.run === 'ran' && run.twinIdentical
      ? `${S.pill({ kind: 'ok', label: 'Python and C# run, same output' })} <span class="small muted">${S.esc(run.date)} by npm run verify:code. Output on this page ${run.sameOutput ? 'matches the run' : '<strong>differs from the run: needs checking</strong>'}.</span>`
      : `${S.pill({ kind: 'warn', label: 'Not verified' })} <span class="small muted">The Python program or its C# twin did not run with the same output.</span>`)
    : run && run.kind === 'python'
    ? (run.run === 'ran' && run.sameOutput
      ? `${S.pill({ kind: 'ok', label: 'Python run with the MCP SDK client' })} <span class="small muted">${S.esc(run.date)} by npm run verify:code in an isolated virtual environment${run.packages && run.packages.mcp ? ', mcp ' + S.esc(run.packages.mcp) : ''}. Output on this page matches the run.</span>`
      : `${S.pill({ kind: 'warn', label: 'Not verified' })} <span class="small muted">The Python program did not run, or its output differs from this page.</span>`)
    : run && run.result === 'compiled' && run.run === 'ran'
    ? `${S.pill({ kind: 'ok', label: 'C# compiled and run' })} <span class="small muted">${S.esc(run.date)} by npm run verify:code${Object.keys(run.packages || {}).length ? ', ' + Object.entries(run.packages).map(([n, v]) => `${S.esc(n)} ${S.esc(v)}`).join(', ') : ''}. Output on this page ${run.sameOutput ? 'matches the run' : '<strong>differs from the run: needs checking</strong>'}.</span>`
    : `${S.pill({ kind: 'warn', label: 'Not verified' })} <span class="small muted">Run npm run verify:code to compile and run the program.</span>`;
  const rel = t.related;
  const row = (dt, items) => (items.length ? `<dt>${dt}</dt><dd>${items.join(' · ')}</dd>` : '');
  const body = `
<header class="lesson-head"><p class="eyebrow-line">Practical tutorial</p><h1>${S.esc(t.title)}</h1>
<div class="meta-row"><span class="badge">${S.esc(t.language)}</span>${S.levelBadge(t.level)}<span class="meta">About ${S.fmtMinutes(t.minutes)} (estimate)</span></div>
${byline(ctx.root)}${pageDates(S, path)}
<p class="code-status">${status}</p></header>
<section aria-labelledby="summary" class="case-summary"><h2 id="summary">In short</h2>${S.md(parts.summary, ctx)}</section>
<section aria-labelledby="learn"><h2 id="learn">What you will learn and need</h2>
<h3>You will learn to</h3>${list(t.objectives, S.esc)}
<h3>Before you start</h3><ul>${t.knowledge.map((k) => `<li>${S.esc(k)}</li>`).join('')}${t.prereqs.map((id) => `<li>Lesson: ${S.lessonLink(id, ctx)}</li>`).join('')}</ul>
<h3>Tools (versions this guide was run with)</h3>${list(t.tools, S.esc)}
<nav aria-label="Steps in this tutorial"><h3>Steps</h3><ol>${sections.map((s) => `<li><a href="#${s.id}">${S.esc(s.title)}</a></li>`).join('')}</ol></nav></section>
${sections.map((s) => `<section aria-labelledby="${s.id}"><h2 id="${s.id}">${S.esc(s.title)}</h2>${S.md(s.md, ctx)}</section>`).join('\n')}
<section aria-labelledby="related"><h2 id="related">Related pages</h2><dl class="kv">
${row('Lessons', rel.lessons.map((id) => S.lessonLink(id, ctx)))}
${row('Try it live', rel.sims.map(([label, href]) => `<a href="${ctx.root}${href}">${S.esc(label)}</a>`))}
${row('Capstone projects', rel.projects.map((id) => `<a href="${ctx.root}projects/${id}.html">Capstone ${S.projectsById[id].n}: ${S.esc(S.projectsById[id].title)}</a>`))}
${row('Cheat sheets', rel.cheats.map((id) => { const c = S.CHEATSHEETS.find((x) => x.id === id); return `<a href="${ctx.root}cheat-${id}.html">${S.esc(c.short)} cheat sheet</a>`; }))}
${row('Calculators', S.CALCULATORS.filter((x) => x.related.tutorials.includes(t.id)).map((x) => `<a href="${ctx.root}calculators/${x.id}.html">${S.esc(x.title)}</a>`))}
</dl></section>
<section aria-labelledby="sources"><h2 id="sources">Sources</h2><p class="small muted">Official documentation and references used to check this tutorial. Each link opens an outside site, which is not part of this guide. The code and numbers on this page come from the program in this guide, not from these sources.</p><ul class="refs-list">${t.sources.map((id) => S.sourceItem(id)).join('')}</ul></section>`;
  return { path, title: t.title, description: t.description, body, crumbs: [['Tutorials', 'tutorials.html'], [t.title, path]], section: 'Tutorials',
    keywords: `${t.description} ${t.objectives.join(' ')}`,
    scripts: ctx.anims ? ['assets/anim.js'] : [],
    schema: ({ canonical, desc, org, picture, person }) => [{ '@type': 'TechArticle', headline: t.title, description: desc, url: canonical, inLanguage: 'en', isAccessibleForFree: true, image: picture, educationalLevel: t.level, timeRequired: `PT${t.minutes}M`, author: person, publisher: org, ...articleDates(S, path) }] };
}

// ---------- calculators (SEO-05A, SEO-05B) ----------
// The form and a worked result for the default inputs are rendered here from public/assets/calc-logic.js, the same
// file that public/assets/calc.js runs in the browser, so the page reads correctly without JavaScript.
function calculatorsIndex(S) {
  const body = `
<h1>AI calculators</h1>
<p class="lede">Small calculators for questions that come up when you plan an AI system. Each one shows its formula, its assumptions and worked examples, and runs entirely in your browser: nothing you type is sent anywhere or stored.</p>
<ul id="calculator-list" class="card-list two">${S.CALCULATORS.map((c) => `<li class="card">
  <p class="card-kicker"><span class="badge">Calculator</span> ${S.levelBadge(c.level)}</p>
  <h2 class="card-title"><a href="calculators/${c.id}.html">${S.esc(c.title)}</a></h2>
  <p>${S.esc(c.description)}</p>
</li>`).join('')}</ul>
<p class="small muted">Every result is an estimate. Each calculator page says what it includes and what it leaves out.</p>`;
  return { path: 'calculators.html', title: 'AI calculators', description: 'Free AI calculators for GPU memory, LoRA fine-tuning, forecast error, embedding storage and classification metrics, with formulas, assumptions and worked examples. Runs in your browser.', body, crumbs: [['Calculators', 'calculators.html']], wide: true, section: 'Practice',
    keywords: S.CALCULATORS.map((c) => `${c.title} ${c.description}`).join(' ') };
}

function calcField(S, id, f) {
  const fid = `c-${id}-${f.id}`, desc = [f.hint ? `${fid}-hint` : '', `${fid}-err`].filter(Boolean).join(' ');
  const hint = f.hint ? `<p class="calc-hint small muted" id="${fid}-hint">${S.esc(f.hint)}</p>` : '';
  const err = `<p class="calc-err" id="${fid}-err" hidden></p>`;
  const unit = f.unit ? ` <span class="calc-unit">(${S.esc(f.unit)})</span>` : '';
  if (f.type === 'list') return `<div class="calc-field calc-wide"><label for="${fid}">${S.esc(f.label)}${unit}</label><textarea id="${fid}" name="${f.id}" rows="3" spellcheck="false" autocomplete="off"${f.optional ? '' : ' required'} aria-describedby="${desc}">${S.esc(f.def)}</textarea>${hint}${err}</div>`;
  if (f.type === 'range') return `<div class="calc-field calc-wide calc-range"><label for="${fid}">${S.esc(f.label)}: <output for="${fid}" class="calc-range-value">${S.esc(String(f.def.toFixed(2)))}</output></label><input type="range" id="${fid}" name="${f.id}" value="${f.def}" min="${f.min}" max="${f.max}" step="${f.step}" aria-describedby="${desc}">${hint}${err}</div>`;
  if (f.type === 'check') return `<div class="calc-field calc-check"><input type="checkbox" id="${fid}" name="${f.id}"${f.def ? ' checked' : ''} aria-describedby="${desc}"><label for="${fid}">${S.esc(f.label)}</label>${hint}${err}</div>`;
  if (f.type === 'select') return `<div class="calc-field"><label for="${fid}">${S.esc(f.label)}${unit}</label><select id="${fid}" name="${f.id}" aria-describedby="${desc}">${f.options.map((o) => `<option value="${S.esc(String(o[0]))}"${String(o[0]) === String(f.def) ? ' selected' : ''}>${S.esc(o[1])}</option>`).join('')}</select>${hint}${err}</div>`;
  return `<div class="calc-field"><label for="${fid}">${S.esc(f.label)}${unit}</label><input type="number" id="${fid}" name="${f.id}" value="${f.def}" min="${f.min}" max="${f.max}" step="${f.int ? 1 : 'any'}" inputmode="${f.int ? 'numeric' : 'decimal'}" required aria-describedby="${desc}">${hint}${err}</div>`;
}

function calculatorWidget(S, c, defId = c.id) {
  const def = S.CALC.defs[defId], fields = def.fields, cid = defId;
  const plain = fields.filter((f) => !f.group).map((f) => calcField(S, cid, f)).join('');
  const groupIds = [...new Set(fields.filter((f) => f.group).map((f) => f.group))];
  const groups = groupIds.map((g) => {
    const fs = fields.filter((f) => f.group === g);
    const legend = def.groupLegends && def.groupLegends[g] ? def.groupLegends[g] : g === 'kv' ? 'Advanced: KV-cache estimate (from the model configuration)' : `Target matrix group ${g.slice(1)}`;
    return `<fieldset class="calc-group${g === 'kv' ? ' calc-adv' : ''}"><legend>${S.esc(legend)}</legend><div class="calc-grid">${fs.map((f) => calcField(S, cid, f)).join('')}</div></fieldset>`;
  }).join('');
  const out = S.CALC.run(cid, S.CALC.defaults(def));
  if (!out.ok) throw new Error(`calculator ${cid}: the default inputs do not validate: ${JSON.stringify(out.errors)}`);
  // Presets may come in groups: entry [label, values, group] with def.presetLabels[group]; data-preset is the index in def.presets.
  const labels = def.presetLabels || [def.presetLabel];
  const presets = labels.map((label, g) => {
    const items = def.presets.map((p, i) => [p, i]).filter(([p]) => (p[2] || 0) === g);
    return items.length ? `<div class="calc-presets" role="group" aria-labelledby="c-${cid}-presets${g}"><p class="calc-presets-label" id="c-${cid}-presets${g}">${S.esc(label)}:</p>${items.map(([p, i]) => `<button type="button" class="btn btn-small" data-preset="${i}">${S.esc(p[0])}</button>`).join('')}</div>` : '';
  }).join('');
  // Result tables (one or several): rows may start with a row header (confusion matrix axes).
  const tables = (list) => { const ts = [].concat(list || []); return `<div class="calc-table-wrap"${ts.length ? '' : ' hidden'}>${ts.map((t) => `<div class="table-wrap"><table class="calc-table${t.cls ? ' ' + t.cls : ''}"><caption>${S.esc(t.caption)}</caption><thead><tr>${t.head.map((h) => `<th scope="col">${S.esc(h)}</th>`).join('')}</tr></thead><tbody>${t.rows.map((r) => `<tr>${r.map((x, i) => (t.rowHeads && i === 0 ? `<th scope="row">${S.esc(x)}</th>` : `<td>${S.esc(x)}</td>`)).join('')}</tr>`).join('')}</tbody></table></div>`).join('')}</div>`; };
  return `<section class="calc" data-calc="${cid}" aria-labelledby="calc-h-${cid}"><h2 id="calc-h-${cid}">${S.esc(def.modeTitle || 'Calculator')}</h2>
<p class="small muted">Runs in your browser. Nothing you type is sent anywhere or saved.</p>
<div class="calc-layout">
<form class="calc-form" hidden novalidate aria-label="${S.esc(def.name)}: inputs">
${presets}<div class="calc-grid">${plain}</div>${groups}
<div class="calc-actions"><button type="button" class="btn" data-calc-reset>Reset</button><button type="button" class="btn btn-primary" data-calc-copy>Copy result</button></div>
</form>
<div class="calc-results" aria-labelledby="calc-res-h-${cid}">
<h3 class="calc-result-title" id="calc-res-h-${cid}">Worked result for the default inputs</h3>
<p class="calc-inputs small muted">${out.view.inputs.map(S.esc).join('; ')}</p>
<p class="calc-verdict" role="status" aria-live="polite" data-status="${out.view.status}">${S.esc(out.view.verdict)}</p>
<div class="calc-bars" hidden></div>
<dl class="calc-rows">${out.view.rows.map((r) => `<div><dt>${S.esc(r[0])}</dt><dd>${S.esc(r[1])}</dd></div>`).join('')}</dl>
${tables(out.view.table)}
<p class="calc-caveat small">${S.esc(out.view.caveat)}</p>
<p class="calc-copy-status small" role="status" aria-live="polite"></p>
</div></div></section>`;
}

function calculatorPage(S, c) {
  const path = `calculators/${c.id}.html`, ctx = S.ctxFor(path);
  const parts = S.calculatorParts(c.id);
  if (!parts.summary || !parts.body) throw new Error(`src/content/calculators/${c.id}.md: needs the parts "summary" and "body"`);
  const rel = c.related, row = (dt, items) => (items.length ? `<dt>${dt}</dt><dd>${items.join(' · ')}</dd>` : '');
  const others = S.CALCULATORS.filter((x) => x.id !== c.id);
  const body = `
<header class="lesson-head"><p class="eyebrow-line">Calculator</p><h1>${S.esc(c.title)}</h1>
<div class="meta-row"><span class="badge">Runs in your browser</span>${S.levelBadge(c.level)}</div>
${byline(ctx.root)}${pageDates(S, path)}</header>
<section aria-labelledby="summary" class="case-summary"><h2 id="summary">In short</h2>${S.md(parts.summary, ctx)}</section>
${calculatorWidget(S, c)}${(c.modes || []).map((m) => calculatorWidget(S, c, m)).join('')}
${sectionsHtml(S, parts.body, ctx)}
<section aria-labelledby="related"><h2 id="related">Related pages</h2><dl class="kv">
${row('Lessons', rel.lessons.map((id) => S.lessonLink(id, ctx)))}
${row('Tutorials', rel.tutorials.map((id) => `<a href="${ctx.root}tutorials/${id}.html">${S.esc(S.tutorialsById[id].title)}</a>`))}
${row('Capstone projects', rel.projects.map((id) => `<a href="${ctx.root}projects/${id}.html">Capstone ${S.projectsById[id].n}: ${S.esc(S.projectsById[id].title)}</a>`))}
${row('Cheat sheets', rel.cheats.map((id) => { const x = S.CHEATSHEETS.find((y) => y.id === id); return `<a href="${ctx.root}cheat-${id}.html">${S.esc(x.short)} cheat sheet</a>`; }))}
${row('Other calculators', others.map((x) => `<a href="${ctx.root}calculators/${x.id}.html">${S.esc(x.short)}</a>`))}
</dl></section>
<section aria-labelledby="sources"><h2 id="sources">Sources</h2><p class="small muted">Official documentation and papers used to check the formulas. Each link opens an outside site, which is not part of this guide. The worked numbers come from the calculator's own code, which automated tests check.</p><ul class="refs-list">${c.sources.map((id) => S.sourceItem(id)).join('')}</ul></section>`;
  return { path, title: c.title, description: c.description, body, crumbs: [['Calculators', 'calculators.html'], [c.short, path]], section: 'Calculators',
    keywords: `${c.description} ${parts.summary.slice(0, 400)}`,
    scripts: ['assets/calc-logic.js', 'assets/calc.js', ...(ctx.anims ? ['assets/anim.js'] : [])],
    schema: ({ canonical, desc, org, person }) => [{ '@type': 'WebApplication', name: c.title, description: desc, url: canonical, inLanguage: 'en', isAccessibleForFree: true, applicationCategory: 'EducationalApplication', operatingSystem: 'Any (runs in a web browser)', browserRequirements: 'Requires JavaScript for live results', author: person, publisher: org, ...articleDates(S, path) }] };
}

