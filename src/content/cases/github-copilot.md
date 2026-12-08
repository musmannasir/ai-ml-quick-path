=== headline ===
GitHub Copilot case study: measuring an AI coding assistant
=== summary ===
**GitHub Copilot** is an AI coding assistant that suggests code inside the editor. In GitHub's own controlled experiment (published September 2022), 95 professional developers wrote an HTTP server in JavaScript. The developers with Copilot finished **55% faster** on average (1 hour 11 minutes against 2 hours 41 minutes, 95% confidence interval 21% to 89%), and 78% of them finished the task against 70% without it. A 2024 GitHub study with Accenture reported more pull requests and more successful builds, with about 30% of suggestions accepted.

Both studies were run or published by GitHub and measure specific tasks over a short time. They do not show long-term code quality. This page keeps those published facts apart from a design written for learning, explains how the measurements work and where they stop, and lets you run the same kind of measurement in Python and C#.
=== evidence ===
### The 2022 controlled experiment

The developers were split at random into two groups. Both groups did the same task: write an HTTP server in JavaScript. GitHub measured two things: how many developers finished, and how long the finishers took. Source: [GitHub blog, 7 September 2022](source:copilot-research) and the research paper by Peng and others, [arXiv, February 2023](source:copilot-arxiv).

| Measure | With Copilot | Without Copilot |
|---|---|---|
| Developers who finished the task | 78% | 70% |
| Average time of those who finished | 1 h 11 min | 2 h 41 min |
| Reported speed-up | 55% faster (paper: 55.8%) | |
| 95% confidence interval of the speed-up | 21% to 89% | |

The same blog post reports a survey of more than 2,000 developers: 73% said Copilot helped them stay in the flow, and 87% said it saved mental effort on repetitive tasks. A survey records what people feel. It does not measure output.

```maths Time saved, from the published averages
situation: The published averages are 161 minutes without Copilot (2 h 41 min) and 71 minutes with it (1 h 11 min). These are GitHub's numbers, not made up.
find: What share of the time was saved, and how many times faster is that?
step: Minutes saved | 161 − 71 = 90
step: Share of the old time | 90 ÷ 161 ≈ 0.559
step: Speed ratio | 161 ÷ 71 ≈ 2.27
result: About 56% of the time was saved, so the work went about 2.3 times as fast. The paper's own estimate is 55.8%; the small gap comes from rounding the averages to whole minutes.
why: "55% faster" means the time fell by 55%. It does not mean the developers produced 55% more code, so always check which quantity a percentage describes.
```

**Why the interval matters.** With about 95 people, the true speed-up could plausibly be anywhere from 21% to 89%. The headline of 55% is the middle of a wide range.

**Limits of this study.** It used one small task in one language, done in one sitting. It measured time to finish, not the quality, security or upkeep of the code. It was run and published by GitHub, which sells the product.

### The 2024 enterprise study with Accenture

GitHub and Accenture ran a randomised controlled trial with Accenture developers. Source: [GitHub blog, 13 May 2024](source:copilot-accenture). The post reports:

- pull requests per developer up 8.69%, the pull request merge rate up 15%, and successful builds up 84%;
- about 30% of suggestions accepted, and 88% of the characters Copilot wrote kept in the editor;
- 90% of developers felt more fulfilled in their job, and 95% enjoyed coding more;
- 81.4% installed the IDE extension on the day they got a licence, and 67% used it on at least 5 days a week.

**Limits.** The post does not give the number of developers or confidence intervals. More pull requests and builds are activity measures: they are not the same as business value or fewer defects.

### Acceptance rate: a useful but partial signal

The *acceptance rate* is the share of shown suggestions that the developer keeps. GitHub reported that adding code from neighbouring open tabs to the prompt raised acceptance by a relative 5% ([GitHub blog, 17 May 2023](source:copilot-context)). A high acceptance rate can still hide wrong code, so pair it with tests that pass and with code review.

### Security research

Researchers tested an early version of Copilot on 89 security-relevant scenarios. About 40% of the 1,689 programs it produced contained a vulnerability ([Pearce and others, arXiv 2021, IEEE Symposium on Security and Privacy 2022](source:copilot-security-paper)). The product has changed a lot since then, so the figure is not a measure of today's tool. The lesson still holds: review and test suggested code like any other code.
=== design ===
> **Note:** This design is written for this guide so that you can build something similar. It is not GitHub's internal architecture. Only the points that cite a source come from GitHub.

```diagram flow Code assistant request path (educational design)
- Editor context | The current file, nearby open tabs and imports | input
- Prompt builder | Ranks snippets and adds the code before and after the cursor | process
- Code model | Fills the gap at the cursor | model
- Safety filters | Secret patterns and a public-code match check | warn
- Developer decision | Accept, edit or reject; nothing runs on its own | output
- Measurement | Acceptance, kept characters and passing tests | store
note: Written for this guide. The names and order are a teaching design, not GitHub's system.
```

**Context is the main lever.** GitHub describes three ideas in its 2023 post ([source](source:copilot-context)): a prompt library that picks the most useful snippets, *neighbouring tabs* (code from other open files), and *fill-in-the-middle*, where the model sees the code both before and after the cursor. Your own assistant can do the same with a symbol index (Roslyn for C#, tree-sitter for other languages) and a ranking step.

**Licences and public code.** GitHub's documentation describes *code referencing* ([GitHub Docs](source:copilot-code-ref)). For inline suggestions, it compares a suggestion and about 150 characters of the code around it with an index of public code on GitHub. When you accept a suggestion that matches, it records the matching files and any licences it detects; only accepted, unchanged suggestions are checked this way. The index leaves out private repositories and code hosted outside GitHub. GitHub says matches happen in less than 1% of inline suggestions. If you build your own tool, record where generated code may come from and let reviewers see it.

**Security.** Treat every suggestion as untrusted input. Run static analysis and the tests, and keep secrets out of prompts.

**Privacy.** Code sent to a hosted model leaves the developer's machine. Read your provider's data terms before you send private code. For sensitive code, use a model you host yourself.

**Cost.** Hosted assistants charge per seat or per use, and prices change, so none are given here. For your own build, estimate tokens per request × requests per developer per day × developers.

**How to measure your own assistant.** Repeat the 2022 method on a small scale. Split developers at random, give both groups the same task, and record completion and time. Report a confidence interval, not only the average, then add quality checks: tests passed, review comments and defects found later.
=== code ===
The program below repeats the 2022 method on **made-up** data. Twelve developers in each group is too few for a real study, which is exactly what the wide interval shows. The bootstrap resamples each group 1,000 times with a small repeatable random generator, so Python and C# print the same numbers.

```python examples/case-studies/copilot_study.py
@include examples/case-studies/copilot_study.py
```

```csharp examples/case-studies/copilot/Program.cs
@include examples/case-studies/copilot/Program.cs
```

```text Output of copilot_study.py (executed 2026-12-04; the C# program printed the same three lines)
average minutes: with 73.0, without 160.9; time saved 54.6%; speed ratio 2.20
bootstrap 95% interval for time saved: 48.8% to 59.7%
suggestions shown 10, accepted or edited 5, acceptance rate 50%
```

**What to notice.** The made-up groups differ a lot, so even 12 people give a fairly narrow interval. With noisier data the interval widens, as it did in GitHub's study (21% to 89%). The acceptance rate counts edited suggestions as kept. Say which rule you use, because it changes the number.
