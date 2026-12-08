=== headline ===
Morgan Stanley AI case study: RAG assistant and evals for advisors
=== summary ===
**Morgan Stanley** Wealth Management built **AI @ Morgan Stanley Assistant**, an internal chatbot on GPT-4 that answers financial advisors' questions from the firm's own documents. It later added **AI @ Morgan Stanley Debrief**, a meeting-summary tool that uses Whisper and GPT-4. OpenAI's case study (read 4 December 2026) says that an evaluation framework tested every AI use case before deployment. It also says that over 98% of advisor teams use the Assistant and that access to documents rose from 20% to 80%.

These figures are statements by the firm and its vendor, and no method behind them is published. This page sets out the verified facts, how the evaluations worked, a permission-aware RAG design written for learning, and a small program in Python and C# that you can run.
=== evidence ===
### What the evaluation framework did

Everything in this list comes from [OpenAI's case study](source:ms-openai):

- **Summarisation evals:** advisors and prompt engineers graded the model's summaries for accuracy and coherence, and the team refined the prompts from those grades.
- **Translation evals** were added for clients who speak other languages.
- **Retrieval** methods were tuned together with OpenAI as the document library grew. A Morgan Stanley leader is quoted: the system went from answering 7,000 questions to answering any question from a corpus of 100,000 documents.
- **A daily regression suite** of sample questions looked for weak spots and helped keep outputs compliant.
- **Debrief** was tested on evaluation datasets of different meeting types. It works from Zoom recordings made with client consent, and advisors review and adjust its notes before they are saved.
- **Zero data retention:** OpenAI agreed not to keep the firm's data. The case study cites this as the answer to the question of whether client data would train public models.

### How to read the numbers

| Claim | Source and date | What it does not tell you |
|---|---|---|
| Over 98% of advisor teams use the Assistant | OpenAI case study, read 2026-12-04; InvestmentNews, 28 June 2024 (as stated by the firm) | How often teams use it, or how accurate its answers are |
| Access to documents rose from 20% to 80% | OpenAI case study, read 2026-12-04 | How "access" was measured, or over what period |
| From 7,000 answerable questions to a 100,000-document corpus | OpenAI case study (a quote) | An accuracy rate on that corpus |

**Limits.** The case study is vendor marketing. It shows no date, and it publishes no accuracy figures, sample sizes or definitions. Adoption shows that people use a tool. It does not show that the answers are correct; that is what the evaluation suite exists to check.
=== design ===
> **Note:** This design is written for this guide so that you can build something similar. It is not Morgan Stanley's internal architecture. Only the evaluation practices listed above come from the published case study.

```diagram flow Permission-aware RAG with evaluation (educational design)
- Advisor question | A signed-in user with a known role | input
- Entitlement filter | Keeps only documents this role may read | warn
- Retriever | Ranks the permitted passages and keeps good matches | process
- Model answer | Writes an answer that cites passage ids | model
- Refusal path | No good permitted passage: says not found | bad
- Regression suite | Daily expert questions: pass rate and leak count | store
note: Written for this guide. The order of the filter and the retriever is the key design choice.
```

**Filter before you rank.** If a restricted passage is never retrieved, it can never be quoted, summarised or leaked into the prompt. Filtering after generation is too late, because the model has already read the passage.

**Cite or refuse.** Every answer names the passages it used, so an advisor can check them. When no permitted passage is good enough, the assistant answers "not found in your accessible documents" instead of guessing.

**Evaluate like the firm describes.** Keep a versioned set of expert-written questions with expected sources. Run it every day and after every change to prompts, retrieval or the model. Track the pass rate and, separately, any permission leak (which must stay at zero).

**Privacy and security.** Log questions without client personal data where you can. Record meetings only with consent, as Debrief does. Agree data retention terms with any model provider, and keep audit logs of who saw which document.

**Cost.** The cost per answer is roughly (prompt tokens + answer tokens) × price per token, plus search. Retrieving fewer, better passages lowers both cost and errors. Prices change, so none are given here.
=== code ===
The program below uses six **made-up** documents and simple word overlap in place of embeddings, so it runs anywhere without a model. It filters by role first, cites document ids, refuses weak matches, and then runs a six-question evaluation.

```python examples/case-studies/ms_permission_rag.py
@include examples/case-studies/ms_permission_rag.py
```

```csharp examples/case-studies/permission-rag/Program.cs
@include examples/case-studies/permission-rag/Program.cs
```

```text Output of ms_permission_rag.py (executed 2026-12-04; the C# program printed the same six lines)
advisor  | What does a retirement account transfer need?  -> cites PROC-01, PROC-04
advisor  | bond outlook research note                     -> not found in your accessible documents
research | bond outlook research note                     -> cites RES-07
ops      | failed transfer batches checklist              -> cites OPS-11
failed: ops | client address change proof -> expected refusal, got PROC-04 (shared words: change, client)
evaluation: 5 of 6 passed, 0 permission leaks
```

**What the failure teaches.** The operations role may not read PROC-03, the address-change procedure, so the right answer is a refusal. Word overlap instead found PROC-04, a beneficiary-change form, because it shares the words "change" and "client". There was no leak, because the filter ran first. But the answer was wrong, and only the evaluation caught it. That is why the firm tests every change against expert questions. Better retrieval (embeddings or hybrid search) or a stricter match threshold would fix this case. Re-run the evaluation to prove it.
