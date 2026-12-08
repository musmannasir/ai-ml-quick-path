// Contextual internal links (SEO-02 M5, 2026-12-04). The one place that decides which cheat sheets, capstones, company cases and
// simulations a page points to. Templates call the helpers below; they never hard-code these links.
//
// Rules: link only what genuinely teaches or applies the topic; keep each list short (limits below); anchor text is the target's own
// title. Hand-picked relations live in CHEAT_PARTS and CASE_LINKS; everything else is derived from data that already exists
// (cheat-sheet panels list their lessons, capstones list their prerequisite lessons, lessons hold their own simulations).

// Which part(s) of the course each cheat sheet summarises.
export const CHEAT_PARTS = {
  'big-picture': ['start'], data: ['data'], ml: ['ml'], 'deep-learning': ['dl'], llm: ['llm'], apps: ['apps'], production: ['ops'],
  hardware: ['llm'], 'llm-maths': ['llm'], algorithms: ['ml'], metrics: ['ml', 'ops'], 'rag-agents': ['apps'], checklist: ['ops'],
};

// The lessons that teach each company case's concept, and the capstone that rebuilds the same pattern (only where it really does).
export const CASE_LINKS = {
  'morgan-stanley': { lessons: ['app-rag', 'app-security'], project: 'c04-rag-assistant' },
  klarna: { lessons: ['app-agents', 'app-evals'], project: 'c05-agent' },
  indeed: { lessons: ['llm-finetune', 'app-evals'], project: 'c08-lora-finetune' },
  duolingo: { lessons: ['app-prompting', 'app-responsible'] },
  'john-deere': { lessons: ['dl-vision', 'ops-scale'], project: 'c03-vision' },
  'deepmind-cooling': { lessons: ['ml-timeseries', 'ml-regression'], project: 'c02-forecast' },
  'intercom-fin': { lessons: ['app-rag', 'app-evals'], project: 'c04-rag-assistant' },
  moderna: { lessons: ['app-agents', 'app-responsible'] },
  lowes: { lessons: ['app-rag', 'app-multimodal'], project: 'c04-rag-assistant' },
  'github-copilot': { lessons: ['app-llm-api', 'app-evals'] },
  toyota: { lessons: ['dl-vision', 'ops-mlops'], project: 'c03-vision' },
};

// Lessons that already show search visibility (Search Console, 2026-11/12): listed first when a list must be cut short.
export const PRIORITY = ['dl-rl', 'dl-rl-value', 'dl-rl-policy', 'llm-finetune', 'app-embeddings', 'llm-embed-train'];
const byPriority = (ids) => [...ids].sort((a, b) => (PRIORITY.includes(b) - PRIORITY.includes(a)));

export const LIMITS = { cheats: 3, projects: 2, cases: 3, sims: 4 };

const lessonsOfSheet = (c) => [...new Set(c.panels.flatMap((p) => p.lessons || []))];
const hasSim = (S, id) => S.lessons[id].sections.some((s) => s.title === 'Live simulation');

// Cheat sheets for a lesson: sheets whose panels cite it (most citations first), then its own part's sheet.
export function cheatsForLesson(S, id, moduleId) {
  const scored = S.CHEATSHEETS.map((c) => ({ c, n: c.panels.filter((p) => (p.lessons || []).includes(id)).length })).filter((x) => x.n);
  scored.sort((a, b) => b.n - a.n);
  const out = scored.map((x) => x.c);
  const own = S.CHEATSHEETS.find((c) => CHEAT_PARTS[c.id]?.[0] === moduleId && c.title.startsWith('Part '));
  if (own && !out.includes(own)) out.push(own);
  return out.slice(0, LIMITS.cheats);
}
export const projectsForLesson = (S, id) => S.PROJECTS.filter((p) => p.prereqs.includes(id)).slice(0, LIMITS.projects);
export const casesForLesson = (S, id) => S.CASES.filter((c) => CASE_LINKS[c.id]?.lessons.includes(id)).slice(0, LIMITS.cases);
export const cheatsForPart = (S, moduleId) => S.CHEATSHEETS.filter((c) => (CHEAT_PARTS[c.id] || []).includes(moduleId));
export const casesForProject = (S, pid) => S.CASES.filter((c) => CASE_LINKS[c.id]?.project === pid);

// What a cheat sheet leads to: its part pages, simulations in its lessons, capstones and cases that use its lessons.
export function relatedForCheat(S, c) {
  const ids = lessonsOfSheet(c);
  const parts = (CHEAT_PARTS[c.id] || []).map((m) => S.MODULES.find((x) => x.id === m)).filter(Boolean);
  const sims = byPriority(ids.filter((id) => hasSim(S, id))).slice(0, LIMITS.sims);
  const rank = (list, key) => list.map((x) => ({ x, n: key(x).filter((l) => ids.includes(l)).length })).filter((y) => y.n).sort((a, b) => b.n - a.n).map((y) => y.x);
  const projects = rank(S.PROJECTS, (p) => p.prereqs).slice(0, LIMITS.projects + 1);
  const cases = rank(S.CASES, (k) => CASE_LINKS[k.id]?.lessons || []).slice(0, LIMITS.cases);
  return { parts, sims, projects, cases };
}

// Build-time validation: every id named here must exist. Returns a list of problems.
export function checkLinkMap(S) {
  const problems = [];
  for (const [id, parts] of Object.entries(CHEAT_PARTS)) {
    if (!S.CHEATSHEETS.some((c) => c.id === id)) problems.push(`link-map: unknown cheat sheet ${id}`);
    for (const m of parts) if (!S.MODULES.some((x) => x.id === m)) problems.push(`link-map: unknown part ${m}`);
  }
  for (const c of S.CHEATSHEETS) if (!CHEAT_PARTS[c.id]) problems.push(`link-map: cheat sheet ${c.id} has no part in CHEAT_PARTS`);
  for (const [id, v] of Object.entries(CASE_LINKS)) {
    if (!S.CASES.some((c) => c.id === id)) problems.push(`link-map: unknown case ${id}`);
    for (const l of v.lessons) if (!S.lessons[l]) problems.push(`link-map: case ${id} names unknown lesson ${l}`);
    if (v.project && !S.PROJECTS.some((p) => p.id === v.project)) problems.push(`link-map: case ${id} names unknown capstone ${v.project}`);
  }
  for (const c of S.CASES) if (!CASE_LINKS[c.id]) problems.push(`link-map: case ${c.id} has no entry in CASE_LINKS`);
  return problems;
}
