// Pages for single simulations (SEO-07A; plan in docs/SIMULATION_PAGES_PLAN.md). The simulation itself stays in its lesson: the
// page takes the ```sim block from the lesson's "## Live simulation" section when the site is built (`lesson`, `module` and
// `preset` choose it), so there is one copy of its question, goals and notes. The build fails if the lesson has no such block.
// The page's own text lives in src/content/simulations/<id>.md with the parts "=== summary ===" and "=== body ===". It explains
// the tool and its experiments; it must not repeat the lesson, which explains the theory.
// Rules: every number quoted comes from the simulation's own calculation and is printed by its Python program
// (npm run check:sims); add the page to PAGE_DATES (pending until it goes live) with evidence.
import { loadParts } from '../lib/parts.mjs';

export const SIM_PAGE_PARTS = ['summary', 'body'];

export const SIM_PAGES = [
  {
    id: 'k-means-dbscan',
    title: 'K-means and DBSCAN clustering simulator',
    short: 'K-means and DBSCAN',
    description: 'Watch k-means and DBSCAN group the same points step by step. Change k, the starting centres and the neighbour distance, and see where each method fails.',
    level: 'Beginner',
    lesson: 'ml-unsupervised', module: 'km', preset: '',
    related: { lessons: ['ml-unsupervised', 'ml-clustering', 'ml-algorithms'], tutorials: [], projects: [], calculators: [], cheats: ['ml'] },
    sources: ['sklearn-clustering'],
  },
  {
    id: 'q-learning-grid-world',
    title: 'Q-learning grid world simulator',
    short: 'Q-learning grid world',
    description: 'Watch a Q-learning agent find its way through a grid. Train it step by step, change epsilon and the discount, and see the value of each square spread back.',
    level: 'Intermediate',
    lesson: 'dl-rl', module: 'rl', preset: 'grid',
    related: { lessons: ['dl-rl', 'dl-rl-value', 'dl-rl-policy'], tutorials: [], projects: [], calculators: [], cheats: ['deep-learning'] },
    sources: ['spinningup-intro', 'gymnasium'],
  },
  {
    id: 'rag-chunking',
    title: 'RAG chunking simulator',
    short: 'RAG chunking',
    description: 'See how chunk size, overlap and top-k decide whether a RAG system finds the answer. Try four questions on one small document and count the words sent.',
    level: 'Intermediate',
    lesson: 'app-rag', module: 'rag', preset: '',
    related: { lessons: ['app-rag', 'app-embeddings', 'app-rag-advanced'], tutorials: [], projects: ['c04-rag-assistant'], calculators: ['embedding-storage-calculator'], cheats: ['rag-agents'] },
    sources: ['ms-rag-guide'],
  },
  {
    id: 'attention',
    title: 'Attention simulator: queries, keys and values',
    short: 'Attention',
    description: 'See how attention works inside a tiny trained Transformer: every query-key score, the softmax weights, two heads, the causal mask and the next-word result.',
    level: 'Intermediate',
    lesson: 'dl-transformers', module: 'attn', preset: '',
    related: { lessons: ['dl-transformers', 'llm-how'], tutorials: [], projects: ['c06-tiny-llm'], calculators: [], cheats: ['deep-learning', 'llm-maths'] },
    sources: ['attention-paper'],
  },
  {
    id: 'temperature-top-p',
    title: 'Temperature, top-k and top-p simulator',
    short: 'Temperature and top-p',
    description: 'Change temperature, top-k and top-p and watch the next-word chances move. Then write text word by word and compare greedy choice with random sampling.',
    level: 'Beginner',
    lesson: 'llm-tokens', module: 'gen', preset: '',
    related: { lessons: ['llm-tokens', 'llm-how'], tutorials: [], projects: ['c06-tiny-llm'], calculators: [], cheats: ['llm'] },
    sources: ['nucleus-paper', 'hf-llm-course'],
  },
];

export const simPagesById = Object.fromEntries(SIM_PAGES.map((p) => [p.id, p]));
// The page of a lesson's simulation, if it has one.
export const simPageFor = (lesson, module, preset) => SIM_PAGES.find((p) => p.lesson === lesson && p.module === module && p.preset === preset);

export function simPageParts(id) {
  return loadParts('simulations', id, SIM_PAGE_PARTS);
}

// The ```sim block of a page, read from its lesson.
export function simBlock(p, lessons) {
  const sec = lessons[p.lesson] && lessons[p.lesson].sections.find((x) => x.title === 'Live simulation');
  const blocks = sec ? sec.body.match(/```sim\s[\s\S]*?\n```/g) || [] : [];
  const hit = blocks.filter((b) => new RegExp(`^\`\`\`sim\\s+${p.module}\\s`).test(b) && ((b.match(/^preset:\s*(\S+)/m) || [])[1] || '') === p.preset);
  if (hit.length !== 1) throw new Error(`src/data/sim-pages.mjs: ${p.id} needs exactly one "sim ${p.module}" block${p.preset ? ` with preset ${p.preset}` : ''} in lesson ${p.lesson}, found ${hit.length}`);
  return hit[0];
}
