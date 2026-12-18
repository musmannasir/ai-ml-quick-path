=== headline ===
Intercom Fin case study: AI support agent and resolution metrics
=== summary ===
**Fin** is Intercom's AI agent. It answers customer questions from a company's help content and hands the conversation to a person when needed. Intercom's Fin site, read on 17 December 2026, reports a **76% average resolution rate across 12,000+ customers**, and Intercom's pricing page gives a price of **$0.99 per outcome**. An earlier Intercom blog post reported 41%. These resolution rates are vendor-reported claims: Intercom measures them itself, and nobody has checked them independently.

The most useful lesson is how Intercom defines "resolved". The count includes *assumed* resolutions: conversations closed automatically after 3 minutes with no request for a person and no negative reply. This page explains the published definitions, computes them on a made-up month in Python and C#, and shows how a looser definition would inflate the number.
=== evidence ===
### Intercom's published metric definitions

From [Intercom's help article on reporting metrics](source:intercom-metrics), read 4 December 2026:

- **Involvement rate:** the share of new conversations that Fin took part in.
- **Resolution rate:** (confirmed resolutions + assumed resolutions) ÷ conversations Fin was involved in. *Confirmed* means the customer gave a positive reply, such as "Yes", to Fin's last answer. *Assumed* means the conversation was closed automatically after 3 minutes, with no request for a person and no negative reply such as "No".
- **Automation rate:** involvement rate × resolution rate, which is the same as resolved conversations ÷ all conversations.
- **Deflection rate:** a wider measure that also counts customers who left before an answer, or left after reacting negatively. That is why it is higher than the resolution rate, and why the two must not be mixed.

```maths From involvement to automation
situation: A made-up month: 1,000 new conversations. Fin is involved in 800 of them, and 480 of those end as resolved (300 confirmed and 180 assumed).
find: What are the involvement, resolution and automation rates, and how much of the resolution rests on assumption?
step: Involvement rate | 800 ÷ 1000 = 0.8
step: Resolution rate | 480 ÷ 800 = 0.6
step: Automation rate, as a product | 0.8 × 0.6 = 0.48
step: The same, counted directly | 480 ÷ 1000 = 0.48
step: Share of resolutions that are only assumed | 180 ÷ 480 = 0.375
result: Involvement 80%, resolution 60% and automation 48%. Over a third of the resolutions are assumed, not confirmed.
why: A resolution rate is only as good as its definition. Always ask what counts as resolved and what the denominator is before you compare two numbers.
```

### How to read the published numbers

| Claim | Source and date | Caveat |
|---|---|---|
| 41% average resolution rate, some customers up to 50% (vendor-reported) | [Intercom blog](source:intercom-blog), earlier post | Vendor claim; older product version |
| Beta customers' resolution rates rose by 10 percentage points with answers drawn from several sources | [Intercom blog](source:intercom-blog) | Beta customers only |
| 76% average across 12,000+ customers (vendor-reported) | [Intercom's Fin site](source:intercom-fin-site), read 2026-12-17 | Vendor claim, not independently verified; the customer count beside it has changed over time |
| $0.99 per outcome; for Intercom helpdesk customers it is usage-based pricing on top of seats; with another helpdesk a minimum monthly commitment applies | [Intercom pricing page](source:intercom-pricing), read 2026-12-17 | Prices change; check before you rely on them |

**Limits.** All of these are Intercom's own numbers, and none has been checked independently. The mix of customers and the product change over time, so 41% and 76% are not a like-for-like trend. Pricing per resolution also means the definition of "resolved" affects the bill.
=== design ===
> **Note:** This design is written for this guide so that you can build something similar. It is not Intercom's internal architecture. Only the metric definitions and published figures come from Intercom.

```diagram flow Support agent with handoff and measurement (educational design)
- Customer question | A message in the help chat | input
- Retrieve help content | Searches approved articles and snippets | process
- Grounded answer | Answers with links to the articles used | model
- Confidence check | Low confidence, or the customer asks for a person | warn
- Handoff to a person | Ticket with a short summary of the chat | output
- Outcome label | Confirmed, assumed, escalated or left | store
note: Written for this guide. Label every conversation's outcome so that the metrics can be recomputed.
```

**Ground every answer.** Answer only from approved content and link the article used. If nothing relevant is found, say so and offer a person. Do not let the model improvise steps.

**Make handoff cheap.** A person should get a summary of the conversation so the customer does not have to repeat it. The handoff rate is a quality signal, not a failure to hide.

**Label outcomes explicitly.** Store one outcome per conversation (confirmed, assumed, escalated, left before an answer, left after a negative reply). Then any rate can be recomputed and checked. Review a weekly sample of *assumed* resolutions by hand, because they are the least certain.

**Security and privacy.** Chats contain personal data, so mask it in logs and keep it only as long as needed. Treat customer messages as untrusted input: a message can try to change the agent's instructions (prompt injection). Any action that changes an account needs its own permission check.

**Cost.** With per-resolution pricing, the bill is resolved conversations × price. With your own build, it is tokens per conversation × conversations × price per token, plus the cost of the people who handle handoffs.
=== code ===
The program uses a **made-up** month of 1,000 conversations and Intercom's published definitions. It also shows the number you would get by wrongly counting customers who left before an answer as resolved. The prices are made up too.

```python examples/case-studies/fin_metrics.py
@include examples/case-studies/fin_metrics.py
```

```csharp examples/case-studies/fin-metrics/Program.cs
@include examples/case-studies/fin-metrics/Program.cs
```

```text Output of fin_metrics.py (executed 2026-12-04; the C# program printed the same five lines)
conversations 1000, AI involved 800, resolved 480 (confirmed 300, assumed 180)
involvement 80.0%, resolution 60.0%, automation 48.0% (= 0.800 x 0.600)
share of resolutions that are only assumed: 37.5%
if 'left before answer' were counted as resolved: resolution 67.5% (inflated by 7.5 points)
made-up cost: AI 480.00 for 480 resolutions, people 3120.00 for 520 conversations, total 3600.00
```

**What to notice.** Counting abandoned conversations as resolved adds 7.5 points with no real improvement. When you compare your agent with a vendor's number, recompute both with the same definition.
