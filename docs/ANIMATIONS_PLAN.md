# Concept animations: plan

Status (2026-12-01): **all phases built, waiting for the owner's review before one consolidated pull request** (nothing committed yet).

| What | Count |
|---|---|
| Scene animations (the objects of the concept move) | 75, in 73 lessons |
| Sequence animations (a request between systems) | 6 |
| Auto animations (any other process diagram) | 225 |
| Hand-made scenarios in total | 129 |
| Lessons with at least one hand-made animation | 73 of 73 |

Every lesson's side panel lists its animations; `animations.html` (Animation gallery, in the sidebar under Reference) lists all of them by part; a link to an
animation opens its tab. Checks: `npm run check:anims` (part of `npm test`), static checks, and browser tests that step through every scenario of every
hand-made animation and check that no text leaves its picture or overlaps other text. Where a scene shows a computed number (k-means, errors, density, the
normal equation, Q-learning, softmax, Kalman gain and others) it is either computed in the scene code from the made-up data or worked out in the step text.

Differences from the plan below, decided while building: the catalogue filter was dropped because every lesson now has animations; the RAG lesson and the
LLM lessons have two hand-made animations each, so there are 81 instead of 79; on narrow screens a wide picture scrolls inside its own box; a single-scenario
animation may show only a failure (for example benchmark contamination); the Animation gallery is also the review page (no separate entries in visuals-sheet).
Not done: a real screen-reader session, Firefox and Safari runs, an independent subject review of the scenes.

Earlier status (kept for the record): Phase 0 was built on `lessons/app-llm-api` (one story with four scenarios and eight auto animations) and approved;  Changes made while building Phase 0: below about 640 px a wide picture scrolls sideways inside
its own box (the page itself never does) instead of switching to a vertical layout, and the LLM API story uses the failures the lesson describes (invalid reply
fixed by a retry, invalid twice so a person decides, stream breaks) instead of a rate-limit scenario, which the lesson does not explain.

**Owner feedback after Phase 0 (2026-12-01):** do not copy the reference report's actor-and-arrow style everywhere; explore other ways to show a concept.
Answer: a third kind, the **scene animation**, built on `lessons/app-rag` ("Watch the evidence travel"). There are no actors or arrows: the real objects of
the concept move and change. Document chunks are locked out by access rules, score bars grow, the cards re-sort past a threshold line, id chips fly into
the prompt, the answer writes itself and its citation is checked. It has four scenarios: answerable, documents silent, forbidden question, wrong citation.
A scene is drawn by a small module (`src/lib/scenes/<name>.mjs`) that gives every element one state per step (position, opacity, bar length, class, text);
`assets/anim.js` moves each element from state to state. Without the script the picture shows how the scenario ends, and the step list holds the text.

Other scene ideas for later phases, chosen because the moving objects *are* the concept:
- **k-means:** points change colour and centres glide to the middle of their group, round by round (ml-unsupervised).
- **Attention:** lines from "it" to every other word thicken by weight, then the words' meanings blend into a new vector (dl-transformers).
- **Training loop:** a line tilts towards the data while a loss curve draws itself beside it (ml-learning).
- **Tokenisation:** a sentence splits into pieces, and the most frequent pair merges, round by round (llm-tokens).
- **Gradient descent:** a ball rolls down a loss valley; a large learning rate makes it overshoot (dl-training).
- **Agent loop:** a task card moves round plan, act and observe, and a tool result card drops in each round (app-agents).
- **Model routing and cache:** request cards sort into a cache hit, a small model or a large model (ops-scale).

Plan written 2026-12-01. Owner request: animated, step-by-step pictures of each concept,
like the animated request path in section 03, "How a request is handled", of the owner's separate gateway report.
Nothing existing is removed: every diagram keeps its Boxes tab and, where it has one, its Visual tab.

---

## 1. What the reference animation does (and what we copy)

The reference animation shows **actors** (columns with a title and a subtitle) and **numbered steps** (an arrow from one actor to
another, or a loop back to the same actor). One **scenario** button is chosen at a time; the normal case is one scenario and each
failure case is another, coloured amber (warning) or red (stopped). The controls are Previous, Play/Pause, Next and Restart, plus a progress
bar, a "3 / 9" counter and a speed choice (Slow, Normal, Fast). While it plays:

- a dot (the "packet") moves along the current arrow;
- the current arrow, its number and its label are highlighted, and earlier steps stay drawn;
- the two actors involved get a highlight;
- a step list beside the picture marks steps as done, current or waiting, with a short label and one detail sentence, and
  clicking a step jumps to it;
- reduced motion: the dot jumps instead of moving.

**Copied:** actors, steps, scenarios that include failure cases, the synced step list, the controls, the speed setting and reduced motion.
**Changed to fit this site's rules:**

| Reference report | This guide |
|---|---|
| Builds the whole picture in the browser | The build writes the picture and step list into the page, so it can be read without the script, printed and found by search engines. The script only highlights and moves the dot |
| Hides the picture below 860 px | Never hides content. Below 640 px the actors are drawn top to bottom instead of left to right |
| Colours written in script | Colours come from new `--anim-*` tokens in `src/design/tokens.mjs` (light and dark), with contrast checked by e2e |
| Plays on its own when asked | Never starts on its own. One animation plays at a time, and it pauses when scrolled out of view |
| Inline style changes | No `style=""` and no inline script (CSP). The dot moves with the Web Animations API, which must be confirmed against the live CSP in Phase 0 |

---

## 2. Name and place in the interface

**Recommended name: an "Animated" tab** on each diagram, after the existing tabs: `Boxes | Visual | Animated`.
The diagrams already use tabs (section 4.10 of CLAUDE.md), so the animation sits beside the picture it animates, which keeps the
text and the animation in step. Short tab names fit narrow screens. ("Animation view", "Walkthrough" and "Watch it" were considered;
"Animated" is the shortest one that says what you get.)

Supporting places:

1. **Lesson rail:** an "Animations in this lesson" list with jump links (at 1200 px and wider, and under the lesson below that).
2. **New catalogue page `animations.html`, "Animation gallery":** generated from the lessons in the same way as `simulations.html`
   (the Simulation lab). It has cards grouped by part, filters for part and kind (Auto, Story), and each card links to the diagram in its lesson.
   It goes in the sidebar "Start here" group, next to the Simulation lab.
3. **Lesson catalogue:** an "Animated" badge, plus a filter on `lessons.html`.
4. **Visual review page:** `visuals-sheet.html` and `npm run list:visuals` also list the animations, so the owner can review them in one place.
5. **Remembered choice:** the existing `prefs.visualTab` gains the value `anim`. The speed is stored as `prefs.animSpeed`. Both are optional keys with
   defaults, so the stored shape stays version 2. `migrate()` needs no new case, but a test proves that old data still loads.

**Simulations and animations are different.** In a simulation the learner changes inputs and sees the numbers change. In an animation the learner
watches one fixed path step by step, including what happens when something fails. A lesson with both links them to each other, for example
"Now try it yourself in the simulation below."

### Panel layout

```
[ Boxes ] [ Visual ] [ Animated ]                                   ← existing tab bar plus one tab
┌───────────────────────────────────────────────────────────────────┐
│ Scenario: [ Normal request ] [ Rate limited ⚠ ] [ Invalid reply ✕ ] │
│ ┌──────────── picture (≈ 2/3) ────────────┐ ┌── steps (≈ 1/3) ──┐ │
│ │ actors, arrows, numbered chips, the dot │ │ 1 ✓ App → API      │ │
│ │                                          │ │ 2 ● API → Model    │ │
│ │                                          │ │ 3 ○ Model → App    │ │
│ └──────────────────────────────────────────┘ └────────────────────┘ │
│ ◀  ▶ Play  ▶  ↺   ▬▬▬▬▬▭▭▭  2 / 6     Speed [Normal]                 │
│ Narrator line (aria-live): "Step 2: the API passes the prompt…"   │
└───────────────────────────────────────────────────────────────────┘
```

At 1024 px and below the step list moves under the picture. At 640 px and below the actors stack vertically. The page never scrolls sideways
at any width from 320 to 1920 px.

---

## 3. Which concepts get an animation

The lessons hold **529 diagrams** (82 of them already have a Visual tab, and 52 lessons have a simulation). Two kinds of animation cover them.

### 3.1 Auto animations: every process diagram (306 diagrams, all 73 lessons)

A diagram that shows something moving or happening in order is animated **from its own data**, so no new text is written and the animation cannot
disagree with the boxes. The item label is the step, and the item detail is the step's sentence.

| Diagram type | Count | How it animates |
|---|---|---|
| `flow` | 153 | The dot travels box to box in order |
| `loop` | 36 | The dot travels the cycle, then shows the `loop:` label and goes round once more |
| `fan` | 37 | One source sends a dot to each output in turn |
| `merge` | 19 | Each input sends a dot into the result in turn |
| `layers` | 37 | The dot goes down through the layers, top to bottom |
| `lanes` | 24 | Lane by lane, the dot walks each lane's items |

Per part: Big picture 14, Data 9, Machine learning 51, Deep learning 53, Large language models 50, AI applications 95, Production 34.

**Not animated (223 diagrams):** `compare` (191), `nest` (15), `matrix` (11) and `bar` (6). They show things side by side, not something happening,
so movement would add nothing. A row-by-row reveal is listed as optional Phase 5.

### 3.2 Story animations: the main concept of every lesson (79 proposed)

Story animations are hand-written in the style of the reference: actors, numbered steps, and **failure scenarios** next to the normal one. They are added
as a ```` ```anim ```` block straight after the diagram they belong to, so they appear in that diagram's Animated tab. Where a diagram also has an auto
animation, the story replaces it. The list below is the proposal; the exact steps come from the lesson's own text when each one is written.

Legend for scenarios: ✓ normal path, ⚠ warning or recovery, ✕ stopped or wrong result.

#### Part 1: The big picture (5)

| Lesson | Story animation | Actors | Scenarios |
|---|---|---|---|
| s-what-is-ai | Rules versus a learned model | Email, Rule program, Trained model, Inbox | ✓ known spam phrase, both catch it · ⚠ new wording, rules miss and the model catches it · ✕ model flags a real email, which goes to review |
| s-lifecycle | One project from idea to production | Business goal, Data, Model, Release, Monitoring | ✓ full cycle · ⚠ baseline is good enough, so the project stops early · ⚠ drift after release goes back to Data |
| s-setup | Keeping an API key out of Git | Developer, Environment variable or user secrets, Code, Git | ✓ code reads the key at run time · ✕ key pasted into code, stopped by `.gitignore` and the check |
| s-python-refresher | Running a Python file | You, Virtual environment, Python, Packages | ✓ runs · ⚠ missing package, `pip install`, run again |
| s-csharp-refresher | Running a C# program | You, `dotnet` command, Compiler, NuGet, Program | ✓ restore, build, run · ✕ compile error stops before running |

#### Part 2: Data (4)

| Lesson | Story animation | Actors | Scenarios |
|---|---|---|---|
| d-basics | Train, validation and test sets | Data, Training set, Validation set, Test set, Model | ✓ correct use · ✕ test set used for tuning, so the score is too good · ⚠ split by time for dated data |
| d-clean-eda | A row through the cleaning routine | Raw table, Checks, Fix, Clean table | ✓ clean row · ⚠ missing value filled · ✕ impossible value flagged for a person |
| d-collect | From question to labelled data | Question, SQL query, Labellers, Agreement check, Dataset | ✓ labels agree · ⚠ labellers disagree, guideline updated, round again |
| d-features | Fit once, apply everywhere | Training data, Scaler (fit), Model, New row, Same scaler | ✓ new row uses the training settings · ✕ scaler refitted on test data (leak) |

#### Part 3: Machine learning (20)

| Lesson | Story animation | Actors | Scenarios |
|---|---|---|---|
| ai-search | Breadth-first search through a maze | Start, Frontier, Visited list, Goal | ✓ goal found · ⚠ dead end skipped · ✕ no path exists |
| ai-logic-plan | Backtracking a timetable | Next slot, Constraint check, Partial timetable | ✓ every check passes · ⚠ clash, step back and try the next value |
| ml-learning | The training loop | Data batch, Model, Loss, Optimiser, Validation | ✓ loss falls · ⚠ learning rate too big, loss jumps · ✕ overfitting caught by validation |
| ml-regression | One electricity-use prediction | Inputs, Features, Model, Prediction, Error check | ✓ normal day · ⚠ input outside the training range, warning shown |
| ml-classification | From probability to decision | Email, Model, Threshold, Action | ✓ above the threshold · ✓ below · ⚠ threshold moved, trade-off shown |
| ml-algorithms | Bagging: re-sample, train, combine | Data, Samples, Trees, Vote | ✓ trees agree · ⚠ one tree is wrong, the vote is still right |
| ml-bayes | Updating a belief with a test result | Prior, Test, Likelihood, Updated belief | ✓ positive test for a rare condition · ✓ negative test |
| ml-causal | How a confounder creates a false effect | Confounder, Treatment, Outcome, Analysis | ✕ naive comparison · ✓ comparison within groups |
| ml-clustering | How DBSCAN grows a cluster | Point, Neighbour check, Cluster, Noise | ✓ core point grows the cluster · ⚠ border point · ✕ noise point |
| ml-evaluation | Five-fold cross-validation | Data, Fold, Model, Scores | ✓ each fold held out once · ✕ scaling done before splitting (leak) |
| ml-generalisation | Reading two errors | Training error, Validation error, Diagnosis | ⚠ underfit · ⚠ overfit · ✓ good fit |
| ml-improve | Tuning without touching the test set | Training data, Validation, Tuner, Test (once) | ✓ test used once at the end · ✕ test checked during tuning |
| ml-linear-deeper | The normal equation in four steps | Data table, Combine, Solve, Weights | ✓ solved · ✕ duplicate column, cannot solve, use regularisation |
| ml-model-compare | Comparing two models fairly | Same split, Model A, Model B, Metric | ✓ same data for both · ✕ different splits, unfair result |
| ml-patterns | Scoring an anomaly | Transaction, Density model, Threshold, Alert | ✓ normal · ✕ anomaly alerted · ⚠ false alarm reviewed |
| ml-recommenders | From data to a user's list | User history, Taste numbers, Candidates, Filter, List | ✓ known user · ⚠ new user, popular items instead |
| ml-see-data | Checking a picture of high-dimensional data | Data, Projection, Picture, Check | ✓ groups confirmed · ⚠ groups caused only by settings |
| ml-timeseries | Walk-forward validation | History, Training window, Forecast, Actual, Next window | ✓ window slides forward · ✕ random split uses the future |
| ml-trees-more | The AdaBoost loop | Weighted examples, Weak learner, Errors, Re-weighting, Final vote | ✓ three rounds and a vote |
| ml-unsupervised | The bank's anomaly pipeline | Transactions, Features, Model, Analyst, Feedback | ✓ true fraud · ⚠ false alarm, feedback improves the model |

#### Part 4: Deep learning (15)

| Lesson | Story animation | Actors | Scenarios |
|---|---|---|---|
| dl-neural-nets | One training step | Input, Hidden layer, Output, Loss, Backward pass | ✓ weights nudged |
| dl-backprop | Forward pass, then backward pass | Input, Layers, Loss, Gradients | ✓ gradients reach every layer · ⚠ gradients vanish in a deep network |
| dl-training | Early stopping and clipping | Epoch, Training loss, Validation loss, Checkpoint | ✓ improves · ⚠ validation worsens, stop and restore the best · ⚠ huge gradient clipped |
| dl-vision | How a convolutional network sees an image | Image, Filters, Pooling, Classifier, Label | ✓ classified · ⚠ overlapping boxes cleaned up |
| dl-vision-more | Learning a space of similar images | Anchor, Similar image, Different image, Embedding space | ✓ similar pulled close, different pushed away |
| dl-sequences | A recurrent network reading a sentence | Word, Running state, Output | ✓ short sentence · ⚠ long sentence, early words fade |
| dl-nlp-classic | A classic text pipeline | Text, Tokens, TF-IDF, Classifier, Label | ✓ classified |
| dl-speech | Speech recognition pipeline | Audio, Spectrogram, Model, Text, Error rate | ✓ clear audio · ⚠ noisy audio, more errors |
| dl-transformers | Attention step by step | Word, Query, Keys, Weights, New meaning | ✓ "it" attends to the right word · ⚠ causal mask hides later words |
| dl-transformers | Through one transformer block | Input, Attention, Add and norm, Feed-forward, Output | ✓ one pass |
| dl-generative | GAN: generator against discriminator | Noise, Generator, Discriminator, Real data | ✓ both improve · ✕ mode collapse |
| dl-generative | Diffusion: training and generating | Image, Noise added, Denoiser, Result | ✓ training · ✓ generating |
| dl-gen-more | Why GANs can fail | Generator, Discriminator | ✕ discriminator wins too fast · ✕ collapse |
| dl-graphs | Message passing for one node | Neighbours, Messages, Combine, Update | ✓ layer 1 · ✓ layer 2 reach grows |
| dl-rl | The agent and environment loop | Agent, Environment, Reward, Policy | ✓ explore · ✓ exploit · ✕ badly designed reward |
| dl-rl-value | One Q-learning step | State, Action, Reward, Q-table | ✓ update |
| dl-rl-policy | The policy-gradient loop | Policy, Episode, Return, Baseline, Update | ✓ with a baseline · ⚠ without a baseline, noisy |

#### Part 5: Large language models (11)

| Lesson | Story animation | Actors | Scenarios |
|---|---|---|---|
| llm-how | Writing an answer one token at a time | Prompt, Model, Next-token scores, Sampler, Answer | ✓ answer written · ⚠ context window full, oldest messages dropped |
| llm-how | Two phases of answering one request | Prompt, Prefill, Cache, Decode | ✓ prefill once, decode per token |
| llm-tokens | From text to tokens, then sampling | Text, Tokeniser, Model, Sampler | ✓ low temperature · ⚠ high temperature |
| llm-design | Design workflow | Goal, Settings, Size, Memory and cost | ✓ fits the budget · ⚠ long context needs too much memory |
| llm-train-laptop | The laptop training loop | Characters in, Model, Prediction, Loss, Update | ✓ loss falls · ⚠ tiny data, overfits |
| llm-embed-train | Training an embedding model | Question, Right passage, Wrong passages, Model | ✓ right pulled close, wrong pushed away |
| llm-finetune | LoRA fine-tuning workflow | Data, Frozen base model, Adapter, Evaluation | ✓ improves · ✕ overfits · ✓ DPO with chosen and rejected answers |
| llm-eval | Evaluation workflow | Questions, Model, Scorer, Report | ✓ clean test · ✕ test questions leaked into training |
| llm-hardware | Putting a model on a GPU | Code, PyTorch, CUDA, GPU memory | ✓ fits · ⚠ does not fit, quantise and try again · ⚠ slow, checked in order |
| llm-local | Documents stay inside the building | User, Local app, Local model, Files | ✓ no data leaves · ✓ speculative decoding accepts and rejects draft tokens |
| llm-paradigms | Catastrophic forgetting and one remedy | Task A data, Task B data, Model | ✕ forgets task A · ✓ replay keeps it |
| llm-scale | Which scaling tool to reach for | Job, Memory check, Tool | ✓ one GPU is enough · ⚠ needs multiple GPUs |

#### Part 6: AI applications (12)

| Lesson | Story animation | Actors | Scenarios |
|---|---|---|---|
| app-llm-api | One request to an LLM API (**Phase 0 prototype**) | App, LLM API, Model, Validator | ✓ normal · ⚠ rate limited, wait and retry · ⚠ invalid JSON, retry · ✕ stream breaks mid-way |
| app-llm-api | Who does what in a tool call | App, Model, Tool | ✓ tool result returned · ✕ tool error reported to the model |
| app-prompting | Treat a prompt like code | Change, Eval set, Compare, Release | ✓ better, released · ✕ worse, rejected · ✓ repeated prefix reused from the cache |
| app-embeddings | Retrieval steps | Question, Embedding model, Vector database, Top matches | ✓ match found · ⚠ weak match, low score shown |
| app-rag | The answering path | User, App, Retriever, Index, LLM, Citation check | ✓ cited answer · ⚠ nothing relevant, "I don't know" · ✕ claim not in the sources, blocked |
| app-rag | Indexing your documents | Documents, Chunker, Embedding model, Index | ✓ indexed · ⚠ document changed, re-indexed |
| app-rag-advanced | Hybrid search and re-ranking | Query, Keyword search, Vector search, Fusion, Re-ranker, Prompt | ✓ both searches agree · ⚠ only keyword search finds a code · ✓ agentic RAG searches again |
| app-agents | Refund with human approval | Customer, Agent, Tools, Approver, Payment system | ✓ approved · ✕ rejected · ⚠ tool fails, re-plan · ✕ injection attempt blocked |
| app-agents | The agent loop | Goal, Plan, Act, Observe, Stop check | ✓ goal reached · ⚠ step limit reached, stops |
| app-frameworks | How a framework runs a tool call | App, Framework, MCP server, Tool | ✓ result · ✕ tool not allowed |
| app-genai-agentic | How generative AI becomes an agent | Prompt, Model, Tools, Memory, Agent loop | ✓ each rung added |
| app-multimodal | Car damage claim with a person in the loop | Photo, Vision model, Rules, Adjuster, Decision | ✓ clear damage · ⚠ unclear photo, sent to a person |
| app-evals | Regression gate before release | Change, Eval run, Judge, Gate | ✓ passes · ✕ fails, stays out · ⚠ judge checked against people |
| app-security | Prompt injection in the email example | Attacker email, Assistant, Guardrails, Tool | ✕ unprotected · ✓ blocked at each layer |
| app-responsible | The lender story | Applicant, Model, Fairness check, Human review, Explanation | ✓ approved with an explanation · ⚠ unfair pattern found, fixed |

#### Part 7: Production (6)

| Lesson | Story animation | Actors | Scenarios |
|---|---|---|---|
| ops-serving | The path of one prediction request | Client, API, Validation, Model, Response | ✓ prediction · ✕ bad input rejected · ⚠ model not loaded yet |
| ops-architecture | Retry with growing waits, then fall back | App, Main model, Backup model, Cache | ✓ first try · ⚠ retries then works · ⚠ falls back |
| ops-mlops | The promotion gate | Training run, Registry, Gate, Production | ✓ promoted · ✕ fails the gate · ⚠ rollback |
| ops-monitoring | One request recorded as a trace | Request, Steps, Trace store, Alert | ✓ normal · ⚠ drift alert, then action |
| ops-scale | Model routing | Request, Cache, Router, Small model, Large model | ✓ cache hit · ✓ easy question to the small model · ✓ hard question to the large model |
| ops-data-debt | Validate before training and serving | Data batch, Schema check, Training or serving | ✓ passes · ✕ bad batch stopped |

---

## 4. How it is built

### 4.1 Content format

A story animation is a fenced block placed straight after its diagram (or after that diagram's `visual` block):

````
```anim One request to an LLM API
actor: App | your program
actor: LLM API | the provider's service
actor: Model | writes the reply
actor: Validator | checks the JSON
scenario: Normal request | a reply that passes the check | ok
step: App -> LLM API | Send messages | The app sends the system and user messages with a model name.
step: LLM API -> Model | Run the model | ...
step: Model -> Validator | Reply arrives | ...
step: Validator -> Validator | Check the shape | ...
scenario: Rate limited | the API says "too many requests" | warn
step: ...
note: Made-up example; real APIs differ in names and limits.
```
````

Rules, enforced by the build and by `scripts/check-anims.mjs`:
- 2 to 6 actors, 1 to 5 scenarios, 2 to 12 steps per scenario; label at most 48 characters, detail at most 160;
- every step names actors that exist; tone is `ok`, `warn` or `bad`; the first scenario is `ok`;
- no formulas (as for diagrams); numbers are made up and labelled in a `note:`;
- the words must agree with the lesson text and the diagram they sit under. This is reviewed by a person, and the checker warns when an actor name
  matches no diagram label.

Auto animations need no content: `src/lib/diagram.mjs` already parses the items.

### 4.2 Code

| File | Change |
|---|---|
| `src/lib/anim.mjs` (new) | Parses `anim` blocks, builds the auto animation from diagram data, and writes the panel HTML: an SVG picture with `anim-*` classes, an ordered step list (`<ol>`, readable without script), a scenario group and controls |
| `src/lib/visual.mjs` | Adds the third tab to `.vz`. A diagram with no visual gets `Boxes \| Animated` |
| `src/lib/markdown.mjs` | Registers the block and validates it |
| `public/assets/anim.js` (new) | Small engine: play, pause, step, restart, speed, scenario switch, packet movement, narrator live region, pause when out of view, one animation at a time. Loaded only on pages that have an animation |
| `public/assets/app.js` | The tab code accepts `anim`; the arrow keys cycle three tabs; prefs `visualTab` and `animSpeed` |
| `public/assets/app.css` + `src/design/tokens.mjs` | Panel layout, `--anim-ok`, `--anim-warn`, `--anim-bad`, `--anim-dot`, `--anim-line` in light and dark, reduced-motion and print rules (print shows the step list and hides the controls) |
| `src/pages/pages.mjs` | `animations.html` (gallery), lesson rail list, catalogue badge and filter, sidebar link |
| `scripts/build.mjs` | Collects the animations for the gallery, the search index and the counts on the landing page |
| `scripts/check-anims.mjs` (new) + `npm run check:anims` | Format and rule checks, also part of `npm test` |
| `scripts/list-visuals.mjs`, `scripts/visual-sheet.mjs` | Include animations for review |
| `tests/static-checks.mjs` | Every animatable diagram has an Animated tab; ids are unique; no inline style; step lists are not empty |
| `tests/e2e.mjs` | Play, pause, next, previous, restart, scenario switch, keyboard, narrator text, reduced motion, no overlap of SVG text, no sideways scroll at 320 px, contrast in both themes, no console or CSP errors, only one animation playing at a time |

### 4.3 Accessibility (WCAG 2.2 AA)

- The step list is the text alternative and is complete without the script; the SVG has `role="img"` and a label.
- The controls are real buttons with names. Scenario buttons use `aria-pressed`. The narrator line uses `aria-live="polite"` and announces only on
  manual steps (not every automatic tick, which would flood screen readers).
- Keyboard: Tab reaches every control. Space or Enter on Play toggles it, and the arrow keys step when the step list has focus.
- Nothing moves on its own (WCAG 2.2.2). Reduced motion turns off the travelling dot and the smooth scrolling. Highlights never rely on colour alone:
  done, current and failed steps also get a ✓, ● or ✕ mark.

### 4.4 Performance and privacy

No libraries and nothing from other sites. `anim.js` is expected to stay well under 10 KB and is only loaded where needed. No progress
tracking for animations in the first release.

---

## 5. Delivery plan

Each phase is one pull request. Every phase passes `npm run build`, `check:maths`, `check:diagrams`, `check:sims`, the new `check:anims`,
`test:static` and `test:e2e:edge`, then the local IIS deploy, as for every change.

### 5.1 Style decision (owner, 2026-12-01)

**Scenes lead.** Every story in section 3.2 is built as a **scene** (the objects of the concept move and change), except the few that really are a
request travelling between separate systems, which keep the **sequence** style (actors and numbered arrows). Sequence style is used only for:

| Lesson | Animation | Status |
|---|---|---|
| app-llm-api | One request to an LLM API, and what can go wrong | Done (Phase 0) |
| app-llm-api | Who does what in a tool call | To do |
| app-frameworks | How a framework runs a tool call (MCP) | To do |
| app-agents | Refund with human approval | To do |
| ops-serving | The path of one prediction request | To do |
| ops-architecture | Retry with growing waits, then fall back | To do |

All other 73 stories are scenes. The first one, RAG in app-rag, is done. Auto animations stay on every process diagram that has no story or scene.

**Full screen (owner, 2026-12-01).** On screens 1200 px and wider the lesson column now takes all the space next to the side panel, and in focus
mode the whole screen. Prose keeps its reading width (72ch); diagrams, animations, code and tables use the rest. An animation whose box is 1000 px or wider shows
the picture and the step list side by side, and the picture is never taller than about three quarters of the screen, so the whole animation fits on one screen.

### 5.2 Phases

| Phase | Content | Size | Owner check |
|---|---|---|---|
| **0. Prototype** ✓ | Engine, tab, tokens, the LLM API sequence story and 8 auto animations | small | Approved 2026-12-01 |
| **0b. Scene prototype** ✓ | Scene kind, the RAG scene with four scenarios, full-screen lesson layout | small | Approved 2026-12-01 |
| 1. Scene toolkit and auto animations everywhere ✓ | Shared scene parts so each new scene is short: cards, score bars, a point plot with moving points, a drawing curve, a token strip, a ball on a curve, chips that fly between boxes, a typed answer. Turn auto animations on for all 306 process diagrams (remove `AUTO_LESSONS`). `check:anims` script, review page entries | medium | Spot-check on the review page |
| 2. Parts 6 and 7 ✓ | 15 scenes and the 5 remaining sequence stories (application and production lessons) | large | Review |
| 3. Parts 4 and 5 ✓ | 29 scenes (deep learning and language models: attention, training loops, tokenisation, LoRA, GPU memory and others) | large | Review |
| 4. Parts 1 to 3 ✓ | 29 scenes (big picture, data, machine learning: splits, cleaning, k-means, cross-validation, decision thresholds and others) | large | Review |
| 5. Gallery and polish ✓ | `animations.html` (Animation gallery), rail lists, catalogue badge and filter, landing page count, docs | small | Final review |

Phases 2 to 4 can each be split into one pull request per part if the review gets too long.

Documents updated along the way: CLAUDE.md (a new section 4.11 and the page count), `docs/DESIGN_SYSTEM.md`, README, QA_REPORT.md,
PROJECT_PLAN.md and IMPLEMENTATION_PROGRESS.md.

## 6. Risks and open points

- **CSP:** the dot moves with `element.animate()`. If the deployed CSP blocks it, the fallback is CSS classes per step (no movement between boxes, only
  highlighting). This is tested in Phase 0.
- **Agreement with the text:** auto animations reuse the diagram's own words; stories are checked against their lesson by a person before merging.
- **Too much movement:** nothing plays on its own, and Boxes stays the default tab unless the learner chose another one.
- **Small screens:** a vertical actor layout is needed for 5 or 6 actors at 320 px; it is designed and tested in Phase 0.
- **No independent subject review** of the stories, the same limit as the rest of the lesson text.
