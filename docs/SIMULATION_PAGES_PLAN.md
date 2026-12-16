# Plan: own pages for five simulations (proposed SEO-07A)

Date: 2026-12-16. Status: **all five pages are built and approved for release on 2026-12-16**.

## 1. Goal

Today every simulation sits inside a long lesson. A person who searches for, say, "k-means visualization" has no page here that is mainly about that. Each of the five simulations below gets a page of its own, which people can find, bookmark and link to. The simulation also stays in its lesson.

Nobody can promise rankings. No search-volume data was available for this plan.

## 2. The five simulations

Nine topics were checked with one web search each on 2026-12-16 (the tool is not Google and gives no rank; the pages found were not opened). This changed the first idea: the neural network playground, the tokenizer and gradient descent are left out, because strong free tools already cover them.

| Order | Page | Lesson it comes from | What others offer | What is different here |
|---|---|---|---|---|
| 1 | `simulations/k-means-dbscan` | ml-unsupervised (`km`) | Mostly k-means alone, code repositories, an academic tool | Both methods on the same points, with an elbow chart and a case where k-means fails |
| 2 | `simulations/q-learning-grid-world` | dl-rl (`rl`, preset `grid`) | Several demos, some of them old | Values spread backwards from the goal, with a goal to reach. It also supports the reinforcement learning lessons |
| 3 | `simulations/rag-chunking` | app-rag (`rag`) | Terminal tools, a few chunking apps | Shows whether the answer is still in what the model receives |
| 4 | `simulations/attention` | dl-transformers (`attn`) | University demos, one of which says its weights are random | Uses a tiny model that was really trained, so the weights mean something |
| 5 | `simulations/temperature-top-p` | llm-tokens (`gen`) | Several visualizers | Writes text word by word, not only a bar chart. The weakest case of the five |

### Left out for now

| Simulation | Reason |
|---|---|
| Neural network playground | TensorFlow Playground and Google's course dominate the results |
| Tokenizer (BPE) | Ten or more tools already exist |
| Gradient descent | Many tools, including Google's course |
| Backpropagation | Many step-by-step tools |
| LoRA | A few tools exist. A good candidate for the next batch, beside the LoRA calculator |

### Proposed search titles (60 characters or fewer)

1. K-means and DBSCAN clustering visualization, step by step
2. Q-learning grid world simulator: watch an agent learn
3. RAG chunking simulator: chunk size, overlap and top-k
4. Attention visualization: queries, keys and values
5. Temperature, top-k and top-p simulator for LLM text

## 3. What each page contains

1. **In short:** what the tool does, in two or three sentences.
2. **The simulation**, near the top, with its question, goals and "What this leaves out" note.
3. **How to use it:** each control in one line.
4. **Three experiments:** exact settings, what happens and why. Every number comes from a real run of the simulation's own calculation.
5. **One worked calculation** by hand (a maths moment), where it helps.
6. **When it goes wrong:** for example k-means on curved groups, or chunks that are too small.
7. **Related pages:** the lesson, other simulations, calculators, tutorials.

The text must be **new**. It must not repeat the lesson, or the two pages will compete for the same searches. The lesson explains the theory; the page explains the tool and the experiments.

## 4. How it will be built

Follow the calculator pages, which already solve most of this.

| Piece | Change |
|---|---|
| `src/data/sim-pages.mjs` (new) | One entry per page: id, title, description, level, lesson, module, preset, related pages |
| `src/content/simulations/<id>.md` (new) | Parts `summary` and `body`, read by `src/lib/parts.mjs` |
| Simulation block | Read from the lesson when the site is built, so there is **one copy** of its question, goals and notes. The build fails if the lesson has no matching block |
| `src/pages/pages.mjs` | A page function like `calculatorPage`; scripts come from `simScripts()` |
| `simulations.html` | The five appear first, under "Open on their own page". The full list stays |
| Links | New link form `[text](simulation:id)`. The lesson's simulation section links to the page, and the page links back |
| Search and dates | Entries in `seo.mjs`, `llms.txt` and `PAGE_DATES` (with `pending: true` until the pages go live), plus `WebApplication` structured data |
| Tests | Fixed page counts updated. New checks: each page loads without errors, its controls work, the text is readable without JavaScript, and nothing scrolls sideways from 320 to 1920 px |

No new packages, no outside requests, no stored personal data. The simulation calculations do not change.

The site grows from 146 to 151 pages.

## 5. Order of work

1. **Framework and page 1 (k-means and DBSCAN).** Build, test, deploy to the local site. The owner reviews the layout.
2. **Pages 2 to 5**, using the approved layout.
3. **Full checks:** `npm test`, the Edge browser tests, `npm run test:iis`. Update QA_REPORT.md, PROJECT_PLAN.md, CLAUDE.md and the migration files.
4. **Release**, only with the owner's approval: set the publication dates, then deploy.
5. **After release:** the owner requests indexing for the five addresses.

## 6. Risks

| Risk | What we do |
|---|---|
| Google sees the page and the lesson as near copies | New text on the page, its own title, links both ways |
| Google is slow to index new pages | Only five pages in this batch. Some pages released on 8 December were still waiting on 15 December |
| The pages get no visitors | Review after at least four weekly reports. Build more only if some of these appear in searches |
| Nobody links to them | They are made to be shared, but sharing starts only when the owner lifts the marketing hold |

## 7. Not in this batch

- A link that carries the chosen settings ("share this experiment"). Useful, but every simulation module would need a change.
- A way to embed a simulation in other sites. It needs a decision on security headers.
- C# versions of the simulation calculations.

## 8. Decision for the owner

The owner approved the release on 2026-12-16. Next: request indexing for the five addresses, then review after four weekly reports.
