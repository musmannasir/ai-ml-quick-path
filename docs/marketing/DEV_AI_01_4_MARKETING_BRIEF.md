# DEV-AI-01.4 marketing brief: Structured LLM outputs and conversation history

Repository documentation for the marketing work. It is never served by the website. Written 2026-12-18.

- **Website status: PENDING_RELEASE** (2026-12-18, DEV-AI-REL-02A/02B: the owner accepted the milestone; release branch `release/structured-outputs-history`, draft pull request to `main`; not merged or deployed). **Social status: PLANNED.** Do not post about the new sections until `docs/MARKETING_RELEASES.md` shows this row as LIVE_VERIFIED. The page itself is already live with its older content, so a post may link to it only after the release that carries these sections.
- **Page:** https://www.aimlquickpath.com/lessons/app-llm-api ("Calling an LLM from your application"). This milestone extends an existing page; it adds no new address, so it does not compete with another page for the same searches.
- **Search title (unchanged):** "Call an LLM from Python and C# (.NET)". The owner decided on 2026-12-18 to keep it and the address.

## New and extended learning content
1. **Structured outputs in depth:** ordinary text against structured output; JSON mode (valid JSON only) against schema-constrained output; JSON Schema (required and optional fields, types, enumerations, nested objects, no extra fields); typed models (Python dataclass with enums, C# record DTO with enums); structured output against function calling and MCP; four checks on every reply (complete, valid JSON, schema, business rules); schema-valid is not correct; malformed, refused and incomplete replies; one bounded retry; a safe fallback.
2. **Conversation history and the context window:** system, user and assistant messages; single-turn against multi-turn; the API is stateless and the application keeps the history per session; session isolation; context window and token budget; sliding window trimming against a summary of dropped turns; reset and deletion; privacy; prompt injection; conversation history against persistent memory, RAG and agent state.
3. **Worked example:** a multi-turn customer support assistant for a made-up shop, in Python and C#, with one shared reply contract (intent, order ID, response, order status, next action, clarification required).

## Target audiences
- Developers who already call a model and now get broken JSON or forgetful follow-ups.
- .NET developers who want typed results from a model (records, enums, `System.Text.Json`).
- Python developers who validate model output by hand or with Pydantic.
- Beginners from the earlier lessons who want to build a real assistant safely.

## Search-intent keywords (demand not measured)
- Primary: LLM structured output; JSON schema LLM; LLM conversation history.
- Long tail: JSON mode vs structured outputs; validate LLM JSON output Python; LLM JSON output C#; System.Text.Json LLM response; LLM retry invalid JSON; chatbot conversation memory; context window token budget; trim chat history LLM; LLM follow-up question context; multi-turn chatbot Python C#; prevent LLM hallucinated order status.
- Search-demand evidence: none available (no Keyword Planner account; Google Trends refused automated requests earlier). Do not quote volumes, rankings or traffic.

## Organic SEO opportunities
- The page already exists at its own address; the new sections answer follow-up searches on that page instead of creating a competing page.
- New glossary terms link back to the lesson: JSON mode, JSON Schema, conversation history, sliding window (conversation), token budget.
- Contextual links added from the lesson to MCP explained, RAG and AI agents, and four new registered sources (JSON Schema specification, OpenAI structured outputs and conversation state guides, Microsoft Learn structured output quickstart) plus the OWASP Top 10 for LLM Applications.
- After release, watch the Search Console queries for "structured output" and "conversation history" for four weeks before changing the title (private figures stay out of this repository).

## Python and C# code examples
- `examples/support-assistant/support_assistant.py`: Python standard library only; no packages to install.
- `examples/support-assistant/dotnet/Program.cs`: C# with `System.Text.Json` only; .NET 10 SDK.
- Lesson excerpts: the business-rule check and history trimming (Python), and a short self-contained C# reply check with a typed record.
- No additional dependencies, so no new versions to pin and no new licences or known vulnerabilities to review.

## Actual testing evidence (2026-12-18, Windows 11)
- Python 3.12.10: 20 of 20 checks passed (normal reply, follow-up through history, missing order number, malformed JSON, missing fields, wrong types and enum values, refusal and cut-off reply, one bounded retry, safe fallback, reset, history trimming, independent sessions, unauthorized order access, fabricated order status, and since DEV-AI-REL-02C: a question too long to send, a retry inside the context budget, customer text that looks like a retry note, a correct status with an invented delivery date, wrong facts in the free text, and a correct reply shown as the record states it).
- C# (.NET SDK 10.0.400): built with no warnings, 20 of 20 checks passed, output identical to Python line by line; the build's code verification compares the two outputs on every run.
- The quoted output in the lesson (35 lines since DEV-AI-REL-02C) was compared with a real run: every line appears in it, in order.
- Each of the six new checks was shown to fail when its fix is removed (Python mutation runs, 2026-12-18).
- **What is simulated:** the "model" is a rule-based stand-in that reads only the messages it is sent. No hosted or local language model was called. Hosted-provider calls shown elsewhere in the lesson are labelled as not run. Never describe the example as a test of a real LLM.

## Visual simulations and animations
- Simulation "Checking a structured reply": choose one of eight made-up replies, turn the retry on or off, and see which of the four checks fails, how many model calls it costs and what the customer sees.
- Simulation "Conversation history and the context window": turn the history off, lower the context limit or keep a summary, and see whether "When will it arrive?" is still understood. Token numbers are labelled estimates (characters ÷ 4), not tokenizer counts.
- Story animation "A follow-up question, with and without history": three scenarios (history sent, history reset, another customer's session).
- Diagrams: four checks on every model reply (flow, also animated), who keeps what in a conversation (lanes), what one request holds (layers); one maths moment, "Does the history fit?".

## Hardware learning points
- Measured: both programs ran on Windows 11, Intel Core i5-1135G7, 31.7 GB RAM, Intel Iris Xe graphics, no NVIDIA GPU, with Python 3.12.10 and .NET SDK 10.0.400.
- Expected compatibility, not tested: macOS and Linux (Python and the .NET 10 SDK are available there).
- Not applicable: GPU, VRAM, paid API, account. The example validates text and manages messages; it runs no model.
- Not measured: RAM and disk use.
- Teaching point: a hosted model needs only an internet connection and an API key on your side; a local model needs the RAM or VRAM its size requires (link the GPU memory calculator, https://www.aimlquickpath.com/calculators/llm-vram-calculator).

## Facebook post suggestions (use only after LIVE_VERIFIED)
1. "Your model replied with perfect JSON. It was still wrong. A schema checks the shape of a reply, not the facts: in our free lesson the model says order A-1002 has shipped, the order record says processing, and the application refuses to show it. Four checks every reply should pass, with Python and C# code. Link: https://www.aimlquickpath.com/lessons/app-llm-api"
2. "Why does your chatbot forget what 'it' means? The API remembers nothing between calls: your application sends the history. See what happens to 'When will it arrive?' when the history is reset or trimmed, in a free interactive lesson with Python and C# examples. Link: https://www.aimlquickpath.com/lessons/app-llm-api"

## Instagram captions
- "Schema-valid is not the same as correct. 4 checks before you trust a model's JSON. Free lesson with Python and C#. Link in bio."
- "The model remembers nothing between calls. Your app keeps the history, and it has a budget. Free interactive lesson. Link in bio."

## Carousel outlines with alt text
**Carousel 1: "4 checks before you trust a model's JSON" (6 slides, 1080x1080)**
| Slide | Text | Alt text |
|---|---|---|
| 1 | 4 checks before you trust a model's JSON | Title card reading "4 checks before you trust a model's JSON" on a plain background. |
| 2 | 1. Is it complete? Not refused, not cut off | A reply bubble cut off mid-word next to a red "incomplete" label. Made-up example. |
| 3 | 2. Is it JSON? No "Sure! Here is..." | The text "Sure! Here is the answer:" before a JSON object, crossed out. |
| 4 | 3. Does it match the schema? | A JSON reply with "order_status": "on_the_way" highlighted as not allowed, beside the allowed list processing, shipped, delivered, cancelled. |
| 5 | 4. Is it true for this customer? | A reply saying order A-1002 has shipped next to an order record saying processing; the reply is rejected. Made-up data. |
| 6 | Retry once. Then fall back safely. | A flow from "rejected" to "one retry" to "hand to a person", with the site name. |

**Carousel 2: "Why your chatbot forgets" (5 slides)**
| Slide | Text | Alt text |
|---|---|---|
| 1 | Why your chatbot forgets | Title card reading "Why your chatbot forgets". |
| 2 | Each API call starts from nothing | Two separate request boxes with no line between them. |
| 3 | Your app sends the history | A request box holding a system message, two earlier turns and a new question. |
| 4 | The budget runs out: old turns drop first | A bar split into system, history, question and answer room, with the oldest turn falling out. Estimated tokens, made-up limit. |
| 5 | Keep the fact, not every word | A one-line summary "the customer asked about order A-1001" replacing two dropped turns. |

## Reel concepts (20 to 40 seconds)
- Screen recording of the "Checking a structured reply" simulation: step through "Text around the JSON" (retried and accepted), "A refusal" (not retried) and "A status that contradicts the record" (fallback). Cover text: "Valid JSON. Still rejected."
- Screen recording of the history simulation: history on (answered), history off (asks which order), limit 200 (asks which order), summary on (answered). Cover text: "Why 'it' stopped working".
- Split screen: the Python and C# programs both ending with "20 of 20 checks passed". Say clearly that the model is simulated.

## Related live pages (LIVE_VERIFIED, safe to link now)
- https://www.aimlquickpath.com/lessons/app-llm-api (older content until the release)
- https://www.aimlquickpath.com/lessons/app-mcp
- https://www.aimlquickpath.com/lessons/app-rag
- https://www.aimlquickpath.com/lessons/app-agents
- https://www.aimlquickpath.com/calculators/llm-vram-calculator

## Diversified content mix (for the marketing ledger)
Rotate pillars so no topic runs twice in a row. Every link below was LIVE_VERIFIED on 2026-12-18 (HTTP 200 and a self-referencing canonical tag).
| Pillar | Live page to lead with | Angle |
|---|---|---|
| MCP | https://www.aimlquickpath.com/lessons/app-mcp | Next posts A to E in `docs/MARKETING_RELEASES.md` |
| LLM engineering | https://www.aimlquickpath.com/lessons/app-llm-api | This brief, after release |
| RAG | https://www.aimlquickpath.com/simulations/rag-chunking | Chunk size changes what is found |
| AI agents | https://www.aimlquickpath.com/lessons/app-agents | Why long agent chains fail more often |
| GPU and VRAM | https://www.aimlquickpath.com/calculators/llm-vram-calculator | What fits in 8, 12, 16 or 24 GB (made-up model sizes labelled) |
| Fine-tuning | https://www.aimlquickpath.com/calculators/lora-parameter-calculator | How few parameters LoRA trains |
| Real-world applications | https://www.aimlquickpath.com/cases | What companies' public sources actually say |

## Known limitations
- The model in the example is simulated; no real LLM was called, so nothing here shows how often a real model gets the format right.
- Token numbers in the lesson and simulations are illustrative estimates (characters ÷ 4), not tokenizer counts.
- Order facts shown to the customer are built from the application's records; the check of the model's free text recognises only dates, the four status words and order numbers, and is used for logging, not for approval. Replies that name no order are shown as the model wrote them.
- Tested on Windows 11 only; macOS and Linux were not run.
- The summary of dropped turns is one line written by the application; summaries written by a model were not built or tested.
- Persistent memory across conversations is explained but not built.
- No manual screen-reader session; Firefox checked by screenshots only in earlier milestones, Safari untested.
- Search demand was not measured.

## Campaign priorities
1. After release: Carousel 1 ("4 checks"), the strongest practical angle and distinct from the MCP posts.
2. Then the history Reel.
3. Then the Python and C# split-screen, aimed at .NET groups.
4. Keep the MCP posts A to E in their own weeks; do not merge the two campaigns.

## Claude's additional organic marketing suggestions
- A "reply contract" cheat card: the six fields of `SupportReply` with one line each, saved and shared by developers.
- A quiz post: "Should the app retry this?" with four made-up replies (broken JSON, refusal, wrong status, another customer's order); answers in the first comment.
- A short answer template for developer forums on "LLM returns invalid JSON": the four checks plus one retry, linking the lesson.
- Later milestone: a lesson on persistent memory and context engineering, which this lesson now points towards without covering.

## Owner decisions
Decided 2026-12-18 (DEV-AI-REL-02A/02B):
- The lesson address and search title stay unchanged.
- The MCP hardware accuracy and phone-layout corrections go out in the same release as DEV-AI-01.4.
- No separate support-assistant tutorial for now.
- No social media post is edited or published; Post 06 stays as published.

Still open:
- The release date (after the owner reviews the draft pull request).
