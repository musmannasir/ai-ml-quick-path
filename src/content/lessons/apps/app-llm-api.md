---
id: app-llm-api
title: Calling an LLM from your application
module: apps
level: Beginner
minutes: 75
maths: basic arithmetic
goal: Call a language model from Python and C#, request structured JSON, validate it, handle failures, stream answers and control cost.
prereqs: llm-how
reviewed: 2026-11-02
updated: 2026-11-24
evidence: The same support-email summarizer working in Python and C#, rejecting invalid output, with token use and latency logged for 20 test emails.
code: Python validator executed 2026-11-02 (examples/llm-summarizer/python, offline mode and 4 unit tests); live model calls not run (no API key)
---
## In plain words
Your application talks to an LLM through an **API**: you send **messages** and get text back. A **system message** sets the rules ("You summarise support emails. Reply with JSON only."); **user messages** carry the content. You pay per **token** in and out, so long prompts and long answers cost more. For anything a program will use, ask for **structured output** (JSON with named fields) and **validate** it like any untrusted input: the model can still return broken JSON or values you did not allow. Plan for failure: timeouts, rate limits, invalid output. **Streaming** shows the answer word by word so users are not left waiting. Keep API keys in configuration, never in code, and only send data you are allowed to share with the provider.

```diagram flow One request to an LLM API
note: Your application sends messages and gets text back. You pay for the tokens in both directions.
- Your application | Builds the messages and keeps the API key in configuration | input
- Messages | A system message with the rules plus user messages with the content | input
- LLM API | Receives the request and counts tokens in | process
- Model | Writes the reply one token at a time | model
- Reply text | Ideally JSON with named fields; tokens out are counted | output
```

```visual A request and a streamed reply
file: api-sequence
alt: A sequence picture with your application on the left and the LLM API on the right. An arrow carries the request, a system message plus user messages, to the API, and several small arrows carry the reply back in pieces. Notes say tokens in and out are counted and the first piece marks the time to first token.
caption: Your application sends messages and receives the reply in small pieces. You pay for tokens in both directions.
```

```anim One request to an LLM API, and what can go wrong
actor: Your application | builds messages, keeps the key
actor: LLM API | the provider's service
actor: Model | writes the reply
actor: Validator | your own checking code
scenario: Normal request | a valid JSON reply | ok
step: Your application -> Your application | Build the messages | A system message with the rules ("Reply with JSON only") and a user message with the support email. The API key comes from configuration.
step: Your application -> LLM API | Send the request | The messages go out with a timeout and a low temperature.
step: LLM API -> LLM API | Count the tokens in | You pay for every input token, so a long email costs more.
step: LLM API -> Model | Pass the prompt to the model | The model reads the system message and the email.
step: Model -> Model | Write the reply token by token | The reply should be JSON with summary, priority and next_action.
step: Model -> Your application | Reply text arrives | The output tokens are counted too.
step: Your application -> Validator | Parse and validate | Your code checks the fields and the allowed values; the model is never trusted.
step: Validator -> Your application | Valid: priority is "high" | All fields are present, so the summary goes to the agent's queue.
step: Your application -> Your application | Log tokens and latency | Log the numbers and failures, not the full email text.
scenario: Invalid reply, fixed by retry | first reply breaks a rule | warn
step: Your application -> LLM API | Send the request | Same messages, timeout and low temperature as a normal call.
step: LLM API -> Model | Pass the prompt to the model | The model writes a reply.
step: Model -> Your application | Reply text arrives | This time the priority field says "urgent".
step: Your application -> Validator | Parse and validate | Only low, medium or high are allowed.
step: Validator -> Your application | Unknown priority "urgent" | The reply is rejected, like any bad input. | warn
step: Your application -> LLM API | Retry once, with the error | The new request says what was wrong: priority must be low, medium or high. | warn
step: LLM API -> Model | Pass the prompt to the model | The model writes a second reply.
step: Model -> Your application | Second reply arrives | The priority is now "medium".
step: Your application -> Validator | Parse and validate | Every field passes the checks.
step: Validator -> Your application | Valid on the second try | The summary goes to the queue, and the retry is logged.
scenario: Invalid twice, a person decides | the retry also fails | bad
step: Your application -> LLM API | Send the request | Same messages as a normal call.
step: Model -> Your application | Reply text arrives | The JSON has prose written around it.
step: Your application -> Validator | Parse and validate | Extra text before or after the JSON is not allowed.
step: Validator -> Your application | Rejected: prose around the JSON | First failure. | warn
step: Your application -> LLM API | Retry once, with the error | The request says: reply with JSON only. | warn
step: Model -> Your application | Second reply arrives | The JSON cannot be parsed at all.
step: Your application -> Validator | Parse and validate | The second check also fails.
step: Validator -> Your application | Rejected again: broken JSON | Never loop forever: one retry is the limit. | bad
step: Your application -> Your application | Send the email to a person | A person sorts this email by hand, and the failure is logged. | bad
scenario: Stream breaks half way | streaming reply stops early | warn
step: Your application -> LLM API | Send the request with streaming | Same messages as a normal call, asking for the reply in pieces.
step: LLM API -> Model | Pass the prompt to the model | The model reads the prompt; this is most of the wait.
step: Model -> Your application | First token arrives | The wait so far is the time to first token.
step: Model -> Your application | Pieces keep arriving | Show them to the user as they come.
step: LLM API -> Your application | Stream breaks | The connection drops before the reply is finished. | bad
step: Your application -> Your application | Keep the partial text | Mark it incomplete, and do not parse half-finished JSON. | warn
step: Your application -> LLM API | Retry, or show a clear message | Try again, or tell the user the answer is incomplete. | warn
note: A made-up example built from the support-email summarizer in this lesson. Real APIs differ in names, limits and error codes.
```

```diagram layers What goes into the messages
note: The system message sets the rules. User messages carry the content to work on.
- System message | Rules, for example "Reply with JSON only" | input
- User message | The content, for example the support email | input
- Reply | Text that your code must treat as untrusted | output
```

```diagram compare Waiting versus streaming
## Without streaming | bad
- User waits with nothing on screen
- Whole answer appears at the end
## With streaming | output
- Answer appears word by word
- User can start reading at once
```

## Real-world example
A support team receives hundreds of emails a day. Each one is summarised with a priority and a suggested next action, so agents sort their queue faster. A person still reads the email before replying; the model saves triage time, it does not make the decision.

## How it works
1. Define the output contract: `summary`, `priority` (low, medium or high) and `next_action`.
2. Write a system message with the fields, allowed values and "do not invent details".
3. Call the model with a timeout and low temperature.
4. Parse and validate; reject unknown priorities, missing fields and prose around the JSON.
5. On failure retry once, then send the email to a person.
6. Log tokens, latency and validation failures (not full email text).

```diagram flow The summarizer step by step
note: A person is the fallback when validation fails twice.
- Output contract | summary, priority, next_action | input
- System message | Fields, allowed values, "do not invent details" | input
- Call the model | With a timeout and low temperature | model
- Parse and validate | Reject unknown values, missing fields and prose | process
- Retry once, then a person | Never loop forever | warn
- Log | Tokens, latency and failures, not full email text | store
```

```diagram fan Validating the model reply
note: Treat the reply like any untrusted input.
- Model reply | JSON text from the model | model
- Valid | All fields present and priority is low, medium or high | output
- Broken JSON | Cannot be parsed | bad
- Unknown priority | A value you did not allow | bad
- Prose around the JSON | Extra text before or after | bad
```

```maths What does one model call cost?
situation: A call sends 1,000 input tokens and gets 500 output tokens back. Use invented prices for the sum: 2 per million input tokens and 10 per million output tokens (in any currency). Real prices differ by provider and change often.
find: What does one call cost, and what do 10,000 calls cost?
step: Input cost | 1,000 ÷ 1,000,000 × 2 = 0.002
step: Output cost | 500 ÷ 1,000,000 × 10 = 0.005
step: One call | 0.002 + 0.005 = 0.007
step: Ten thousand calls | 0.007 × 10,000 = 70
result: One call costs **0.007**, and 10,000 calls cost **70**.
formula: cost = input tokens ÷ 1,000,000 × input price + output tokens ÷ 1,000,000 × output price
why: Hosted models charge per token, so cost depends on how much you send and how much you ask for. Doing this sum before launch avoids surprises on the first invoice.
caution: The prices here are made up for arithmetic practice. Always read the provider's current price list. Output tokens usually cost several times more than input tokens.
try: You shorten the answers so each call returns 100 output tokens instead of 500. What does one call cost now?
answer: Output: 100 ÷ 1,000,000 × 10 = 0.001. One call: 0.002 + 0.001 = 0.003. Asking for shorter answers cut the cost by more than half, because output was the expensive part.
```

### Related concepts

#### System prompts
A system prompt is the standing instruction text that comes before the user's message. It sets the role, the rules and the output format for every turn. The user message is the changing request that the rules apply to. Models usually give the system prompt more weight, but it is not a security boundary: a determined user can sometimes talk the model around it. Never put secrets in it, and enforce real limits in your own code.

```diagram compare System prompt versus user message
note: Both are part of the same input. Neither one is a lock.
## System prompt | input
- Standing rules, role and format
- Written by you, the developer
- Same on every request
## User message | process
- The changing request or content
- Comes from the person or the data
- Different on every request
```

#### Structured outputs
Structured output means asking the model for JSON that matches a schema you define: named fields, allowed values and types. Some providers can enforce a schema while the model writes, and others only follow it as an instruction. Either way, validate the reply in your own code. If it is invalid, retry once with the error message, then hand the item to a person.

```diagram loop Structured output with a retry
note: Validation always runs in your code, never inside the model.
- Ask for JSON | Describe the schema and allowed values | input
- Model replies | Text that should be JSON | model
- Validate | Check fields, types and allowed values | process
- Retry with the error | Say what was wrong, once | warn
loop: If still invalid, send to a person
```

#### Tool calling
Tool calling lets the model ask your code to do something it cannot do alone, such as look up an order. You describe each function (name, purpose, inputs). The model replies with a request to call one with specific inputs. Your code runs the function, checks that the request is allowed, and sends the result back. The model then uses that result to write its answer. The model never runs code itself. See [Agents](lesson:app-agents) for loops of many tool calls.

```diagram lanes Who does what in a tool call
## The model
- Reads the question and the tool list | Decides a tool is needed | model
- Writes a tool request | Function name and inputs | model
- Writes the final answer | Uses the tool result | output
## Your code
- Checks the request is allowed | Validate the inputs | process
- Runs the function | For example an order lookup | process
- Returns the result to the model | As a new message | store
```

```anim A tool call, step by step
actor: Model | decides and writes
actor: Your code | checks and runs
actor: Order system | the real function
scenario: Allowed tool call | the order lookup runs | ok
step: Model -> Model | Read the question and the tool list | "Where is my order A-1001?" The model decides the order-lookup tool is needed.
step: Model -> Your code | Write a tool request | The reply is not text but a request: call the order lookup with order A-1001.
step: Your code -> Your code | Check the request is allowed | The inputs are valid and this user owns order A-1001.
step: Your code -> Order system | Run the function | Your code calls the real order lookup.
step: Order system -> Your code | Order data comes back | Status: shipped, arriving tomorrow.
step: Your code -> Model | Return the result as a new message | The model never ran any code itself.
step: Model -> Model | Write the final answer | It uses the tool result: "Your order has shipped and arrives tomorrow."
scenario: Request not allowed | the order belongs to someone else | bad
step: Model -> Model | Read the question and the tool list | The user asks about order A-2002.
step: Model -> Your code | Write a tool request | Call the order lookup with order A-2002.
step: Your code -> Your code | Check the request is allowed | Order A-2002 belongs to another customer. | bad
step: Your code -> Model | Return a refusal as the result | The function is never run, so no data leaks. | warn
step: Model -> Model | Write the final answer | "I can only look up orders on your own account." | warn
note: A made-up order example. Real tool calls use the function names and inputs you describe to the model.
```

#### Streaming
Streaming sends the reply to your application in small pieces as the model writes it. The user can start reading at once. The key measure is time to first token: how long before the first piece arrives. A stream can fail half way, so keep what has arrived, show that the answer is incomplete, and offer a retry. Do not act on half-finished JSON: parse only after the stream ends.

```diagram flow Streaming and a failure mid-stream
- Request sent | Same messages as a normal call | input
- First token arrives | Time to first token is the wait so far | model
- Pieces keep arriving | Show them as they come | output
- Stream breaks | Keep the partial text and mark it incomplete | warn
- Retry or fall back | Try again or show a clear message | process
```

Two numbers describe the speed of a stream. **Time to first token (TTFT)** is the wait until the first piece arrives; it is mostly the model reading your prompt (prefill, see [How LLMs work](lesson:llm-how)), so longer prompts raise it. **Inter-token latency (ITL)** is the average gap between one piece and the next; it is mostly the model writing (decode), so it does not depend on prompt length as much. Someone reading a stream feels TTFT as "is it working?" and ITL as "how fast does it type?".

```maths Time to first token and inter-token latency
situation: A streamed reply has 101 tokens. The first token arrives 0.5 seconds after the request. The last token arrives 5.5 seconds after the request. These times are made up.
find: What is the inter-token latency?
step: Time between the first and the last token | 5.5 − 0.5 = 5
step: Number of gaps between 101 tokens | 101 − 1 = 100
step: Average gap | 5 ÷ 100 = 0.05
result: Time to first token is **0.5 s**. Inter-token latency is **0.05 s**, which is 50 milliseconds per token.
formula: ITL = (time of last token − time of first token) ÷ (tokens − 1)
why: The two numbers answer different questions and are fixed by different work, so you measure and improve them separately: shorten the prompt to cut TTFT; use a smaller model or faster serving to cut ITL.
caution: Real systems report averages and percentiles over many requests; one request tells you little.
try: The same reply is 201 tokens long and the last token arrives at 10.5 seconds, with the first still at 0.5. What is the ITL?
answer: (10.5 − 0.5) ÷ (201 − 1) = 10 ÷ 200 = 0.05 s. The pace stayed the same; the reply was just twice as long.
```

#### Picking a model
There is no single best model, only the best fit for your task. Compare candidates on these points.
- Task difficulty: easy tasks rarely need the largest model.
- Quality on your own evaluation set, not on general claims.
- Latency and cost for your real traffic.
- Context length: can it hold your documents?
- Privacy and where it can run: hosted, private cloud or your own hardware.
- Licence, for open-weight models.
- Ability to follow a structure and to call tools.

Start with a strong model to find the best quality you can get, then try cheaper and smaller ones against the same test set. Re-test when a provider changes or retires a model.

```diagram flow Choosing a model step by step
- Build an evaluation set | Real inputs with the answers you expect | input
- Try a strong model first | This shows the quality ceiling | model
- Try cheaper models | Same test set, same prompt | process
- Check cost, speed and privacy | Does it fit your limits? | process
- Pick the smallest that passes | Write down why | output
- Re-test on model changes | Providers update models | warn
```

#### Cost and latency
Cost grows with the tokens you send and receive. Latency is the time the user waits. Both depend on input tokens, output tokens, model size, the number of calls per task and retries. Levers: shorter prompts, prompt caching (see [Prompt engineering](lesson:app-prompting)), smaller models for easy steps, streaming (does not shorten the work, but feels faster), and batching of work that is not urgent. Measure first: log tokens and time per call. See [Scaling and cost](lesson:ops-scale).

```diagram fan What drives cost and latency
note: Change the biggest driver first. Measure before guessing.
- Cost and latency | What your user and your bill feel | output
- Input tokens | Long prompts and documents | input
- Output tokens | Long answers | input
- Model size | Larger models are slower and cost more | model
- Number of calls | Chains and agents multiply calls | process
- Retries | Each retry pays again | bad
```

## Live simulation
A call to a language-model service is a request, a streamed answer, and a plan for when it fails.

```sim api A call to a language-model service
question: What happens in a call to a hosted language model, and what do failures and retries cost?
watch: The request names a model, sends messages and asks for a streamed answer. Nothing is sent anywhere here.
watch: Set how often a call fails and how many retries are allowed. The table shows how the 20 calls ended.
watch: The costs use made-up prices of $3 and $15 per million tokens.
try: rescue | Set the failure rate to 60% or more and raise the retries until all 20 calls succeed.
predict: A call fails 30% of the time and you allow 3 retries. About how many of 20 calls end up succeeding? | About 14 | All or nearly all 20 | About 6
answer: 2 | A call has to fail four times in a row to be lost, which has a chance of about 1 in 100 at 30%. Here all 20 succeed, after 31 attempts.
leaves-out: No model or service is called. The failures, waits and costs are simulated, and the prices and speeds are placeholders, not any provider's. Real services also return other errors (invalid requests, rate limits) that should not simply be retried.
reference: examples/sim-apps/apps.py
```

## Python example
```python summarize.py (excerpt; any OpenAI-compatible endpoint, configured by environment variables)
response = client.chat.completions.create(
    model=os.environ["LLM_MODEL"],
    messages=[{"role": "system", "content": SYSTEM}, {"role": "user", "content": email}],
    response_format={"type": "json_object"}, temperature=0, timeout=30)
result = parse_summary(response.choices[0].message.content or "")   # raises on invalid output
```
```text Output of summarize.py --offline (executed: validates a sample model reply without calling a model)
summary:     Customer received order 55812 with a cracked glass panel and needs a replacement before a client visit next Tuesday.
priority:    high
next_action: Confirm the damage with a photo and arrange express replacement shipping.
```
The validator has 4 unit tests (valid reply, unknown priority, missing field, prose instead of JSON), all passing.

## .NET (C#) example
`Microsoft.Extensions.AI` gives one interface, `IChatClient`, for any provider. `GetResponseAsync<T>` asks for JSON matching a C# type and turns it into an object (packages `Microsoft.Extensions.AI` and `Microsoft.Extensions.AI.OpenAI`, or `OllamaSharp` for a local model):
```cs Program.cs (ASP.NET Core minimal API)
using Microsoft.Extensions.AI;
using OpenAI;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddChatClient(sp =>
{
    var config = sp.GetRequiredService<IConfiguration>();
    return new OpenAIClient(config["Llm:ApiKey"]).GetChatClient(config["Llm:Model"]).AsIChatClient();
});
var app = builder.Build();

app.MapPost("/summaries", async (SummaryRequest request, IChatClient chat, CancellationToken ct) =>
{
    var messages = new List<ChatMessage>
    {
        new(ChatRole.System, "Summarise the support email. priority must be low, medium or high. Do not invent details."),
        new(ChatRole.User, request.EmailText),
    };
    ChatResponse<EmailSummary> response = await chat.GetResponseAsync<EmailSummary>(messages, cancellationToken: ct);
    if (!response.TryGetResult(out var s) || s is null || s.Priority is not ("low" or "medium" or "high"))
        return Results.Problem("Invalid model output; route this email to a person.", statusCode: 502);
    Console.WriteLine($"tokens in {response.Usage?.InputTokenCount}, out {response.Usage?.OutputTokenCount}");
    return Results.Ok(s);
});
app.Run();

public record SummaryRequest(string EmailText);
public record EmailSummary(string Summary, string Priority, string NextAction);
```
Store the key with `dotnet user-secrets set "Llm:ApiKey" "<key>"` locally and a secret store in production.

## Applied Maths - Statistics
Short, optional reading. Open a topic to see the formula, what it means and two worked examples. The numbers are small, made-up values chosen so you can check them by hand.

### Token cost (what a call costs)
**Where it is used:** budgeting calls to an LLM API, which bills input and output tokens separately.

```formula Cost of one call
cost = input tokens × input price + output tokens × output price
```
Prices are per token. Below, the made-up prices are 2 units per million input tokens and 8 units per million output tokens. They are not real prices.

**In plain words:** count the tokens in and out, and multiply each by its price. Output tokens usually cost more.

**Example 1: one call.** 1,500 input tokens and 300 output tokens. Input = 1,500 × 2 ÷ 1,000,000 = 0.0030. Output = 300 × 8 ÷ 1,000,000 = 0.0024. Total = 0.0054 units.

**Example 2: one day of traffic.** 10,000 such calls: 10,000 × 0.0054 = 54 units per day. Halving the input tokens saves 10,000 × 0.0015 = 15 units per day.

### Expected attempts with retries (when calls sometimes fail)
**Where it is used:** planning retries for rate-limit or timeout errors.

```formula Expected attempts
expected attempts = 1 ÷ (1 - p)
```
p is the chance that one attempt fails (between 0 and 1), assuming retries continue until one works.

**In plain words:** the more often a call fails, the more tries you need on average, and the more you pay in time.

**Example 1: occasional failures.** p = 0.2. Expected attempts = 1 ÷ 0.8 = 1.25. If one attempt takes 2 seconds, the average is 2 × 1.25 = 2.5 seconds.

**Example 2: a bad hour.** p = 0.5. Expected attempts = 1 ÷ 0.5 = 2, so the average is 2 × 2 = 4 seconds. That is why you cap retries and back off.

## Maths behind it
- Probability and sampling (temperature)
- Tokenisation (byte-pair encoding)
- None needed for validation: it is ordinary software engineering

## Common mistakes
- Trusting model output without validation.
- Hard-coding API keys or logging full customer emails.
- No timeout, so one slow call blocks the whole request pipeline.
- Ignoring cost: long prompts sent thousands of times a day add up.
- Treating the system prompt as a security boundary or putting secrets in it.
- Choosing a model by reputation instead of testing it on your own evaluation set.
- Acting on half-finished streamed JSON instead of waiting for the end of the stream.

```diagram compare Risky and safe habits
## Risky | bad
- Output used without validation
- API key written in code
- Full customer emails in logs
- No timeout on the call
## Safe | output
- Output validated first
- Key kept in configuration
- Log tokens and latency only
- Timeout set on every call
```

## Quick check
Q: Why validate JSON you asked the model to produce?
A: The model can still return broken JSON, missing fields or values outside the allowed set; treat output as untrusted input.

Q: What should happen when validation fails twice?
A: Stop retrying, route the item to a person and log the reason.

Q: What is the benefit of `IChatClient` in .NET?
A: Business code does not depend on one provider; you can switch providers or use a local model by configuration.

Q: How should you choose between a strong model and a cheaper one?
A: Test a strong model first to find the best quality, then try cheaper models on the same evaluation set and keep the smallest one that passes.
