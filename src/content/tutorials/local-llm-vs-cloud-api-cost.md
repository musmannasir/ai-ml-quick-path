=== summary ===
Running your own language model is cheaper than paying an API per token only when your volume is high enough to cover the fixed costs: the hardware, the electricity it uses even when idle, and the hours someone spends keeping it running. To decide, work out the API cost of one request (input and output tokens priced separately, with any cache or batch discount), the fixed monthly cost of local hosting, and divide one by the other to get the break-even volume. With the made-up prices in this guide, an own GPU breaks even at about 157,000 requests a month. A 30,000-request team tool never pays back the purchase, and a 300,000-request workload pays it back in 7.5 months. That only holds if the local model passes the same quality tests as the API model. Tested Python and C# programs let you redo the sums with your own prices.

=== body ===
## Local inference or an API: what you are comparing

**API-based inference** means you send each request to a provider's model and pay per token. You pay nothing when nobody uses it, and the provider runs the hardware.

**Local inference** means an open-weight model runs on hardware you control: a workstation GPU, a server in your data centre, or a cloud GPU you rent by the hour. You pay for the hardware whether it is busy or not, and you also do the work the provider used to do.

A fair comparison holds three things equal:

1. **The same task at the same quality.** A small local model that fails your tests is not a cheaper version of a large API model; it is a different product. Run the same evaluation set on both (see the [lifecycle tutorial](tutorial:generative-ai-project-lifecycle) and [Evaluating AI applications](lesson:app-evals)) and compare costs only between options that pass.
2. **The same workload.** The same number of requests, the same prompt and answer lengths, the same speed target.
3. **All the costs.** Not only the GPU price, but also electricity, upkeep time and the spare capacity you need for busy hours.

```diagram compare Where the money goes
note: The API cost grows with every request. Local hosting is mostly fixed: you pay it even when the GPU is idle.
## Cloud API | process
- Input tokens, priced per million
- Output tokens, usually priced higher
- Discounts for cached prompts and batch jobs
- Nothing to pay when there is no traffic
## Own GPU | model
- Purchase, spread over its lifetime
- Electricity, busy and idle
- Upkeep hours: updates, monitoring, fixes
- A capacity limit: more traffic needs more GPUs
```

How to run models locally is covered in [Running language models on your own machine](lesson:llm-local). This guide is only about the money, and about the limits that change the money.

## Token pricing: input, output, cached and batch

Providers price tokens per million, and **input and output tokens have different prices**. Input tokens are everything you send (system prompt, retrieved documents, the question). Output tokens are what the model writes, and they usually cost several times more per token, because the model produces them one at a time.

Two discounts change the bill a lot:

- **Cached input.** If many requests start with the same long prefix (a system prompt, a policy document), some providers charge less for the repeated part. Anthropic's pricing page, for example, lists cache reads at 0.1 times the base input price on most models, and cache *writes* at 1.25 or 2 times, depending on how long the cache lasts ([Anthropic pricing](source:anthropic-pricing)). Azure OpenAI's price tables have a separate "Cached Input" column ([Azure OpenAI pricing](source:azure-openai-pricing)).
- **Batch jobs.** If the answer can wait, batch processing is cheaper. OpenAI's Batch API states a 50% discount, with results within 24 hours ([OpenAI Batch API](source:openai-batch)); Anthropic and Azure also list a 50% batch discount on their pricing pages.

> **Note:** These pricing mechanisms were checked on the providers' own pages on 7 December 2026. Prices and rules change often, so this guide quotes no provider's per-token prices. Every calculation below uses **made-up prices** that you replace with the current ones from your provider's pricing page.

The made-up prices: $1.00 per million input tokens, $4.00 per million output tokens, cached input at 10% of the input price, batch at 50% off. One request has 1,500 input tokens (1,000 of them a repeated prefix that can be cached) and 300 output tokens.

```maths The API cost of one request
situation: A made-up price list: $1 per million input tokens, $4 per million output tokens, cached input at a tenth of the input price. One request sends 1,500 input tokens, 1,000 of them a cached prefix, and gets 300 output tokens back.
find: The cost of one request without and with the cache.
step: Input tokens at the full price | 1500 × 0.000001 = 0.0015
step: Output tokens | 300 × 0.000004 = 0.0012
step: Standard cost | 0.0015 + 0.0012 = 0.0027
step: With the cache: 500 new input tokens | 500 × 0.000001 = 0.0005
step: 1,000 cached tokens at a tenth of the price | 1000 × 0.0000001 = 0.0001
step: Cost with the cache | 0.0005 + 0.0001 + 0.0012 = 0.0018
result: $0.0027 a request without the cache and $0.0018 with it. Output tokens are only 300 of the 1,800 tokens but $0.0012 of the cost.
why: Long answers cost more than long prompts per token, and a cached prefix cuts the input part. Measure your real token counts per request before you compare anything.
```

```python llm_cost.py: cost per request (run by npm run verify:code)
def per_million(tokens, price):
    return tokens / 1_000_000 * price

standard = per_million(IN_TOKENS, API_IN) + per_million(OUT_TOKENS, API_OUT)
cached = per_million(IN_TOKENS - CACHED_TOKENS, API_IN) + per_million(CACHED_TOKENS, API_IN * CACHED_SHARE) + per_million(OUT_TOKENS, API_OUT)
batch = standard * (1 - BATCH_DISCOUNT)
```

```text Output of examples/llm-cost/llm_cost.py (executed)
API cost per request (1,500 input and 300 output tokens)
  standard:                 $0.00270
  with 1,000 cached tokens: $0.00180
  batch, no cache:          $0.00135
  output tokens are 44% of the standard cost, from 17% of the tokens
```

The program ignores the cache-write premium, which is fair only when the same prefix is reused many times while the cache lasts. If your prompts change every time, use the standard cost.

## Hardware: what you buy, and what fits in memory

The first hardware question is not the price but whether the model fits. A GPU must hold:

- **the model weights**: the number of parameters times the bytes per parameter (2 bytes at 16-bit, half a byte at 4-bit);
- **the KV cache**: the keys and values the model stores for every token of every conversation it is serving at once. It grows with context length and with the number of parallel requests;
- **runtime overhead**: the inference engine, temporary buffers and so on (1 GB is assumed here; measure yours).

So the weights are only part of the memory. A model whose weights just fit will fail once real conversations arrive. [Hardware for AI](lesson:llm-hardware) explains these parts in detail.

```cs Program.cs: weights versus total memory (compiled and run by npm run verify:code)
double weights = paramsB * 1e9 * bits / 8 / 1e9;
double kvCache = 2.0 * layers * kvDim * context * 2 * sequences / 1e9;   // keys and values, 16-bit, per layer
return (weights, kvCache, weights + kvCache + overheadGb);
```

```text Output of examples/llm-cost/llm_cost.py (executed)
Memory on a 16 GB GPU (weights + KV cache for 4 sequences of 8,192 tokens + 1 GB overhead)
  8B model, 4-bit   weights   4.0 GB + KV cache  4.3 GB + 1.0 =   9.3 GB  fits
  8B model, 16-bit  weights  16.0 GB + KV cache  4.3 GB + 1.0 =  21.3 GB  does not fit
  70B model, 4-bit  weights  35.0 GB + KV cache 10.7 GB + 1.0 =  46.7 GB  does not fit
```

The model shapes are typical of models with grouped-query attention (a key and value width of 1,024 per layer). Read the real numbers from your model's configuration file, or try other sizes in the [LLM GPU memory calculator](calculator:llm-vram-calculator).

**Quantization** (storing weights in 4 or 8 bits instead of 16) is what makes an 8B model fit on a 16 GB card. File formats such as GGUF offer many quantization levels ([GGUF quantization types](source:hf-gguf)). Lower bits save memory but can lower quality, so the quantized model must pass your evaluation again; do not assume it matches the 16-bit model.

## Running costs: electricity and upkeep

A GPU uses power even when idle. The program assumes a machine that is on all month (730 hours): 0.35 kW while answering and 0.06 kW while idle, at $0.25 per kWh. It also measures **busy time per request** (1.5 seconds here, with several requests batched together). This figure decides both the electricity and the capacity, so measure it on your hardware with your prompts. A guess is not enough.

Upkeep is the cost most comparisons leave out: installing updates, watching for failures, restarting the service, re-testing after a model change. The program assumes 4 hours a month at $50 an hour, which is $200 a month. For one small GPU, that is larger than the electricity and the purchase spread over three years put together.

## Renting a cloud GPU instead

Renting a GPU by the hour removes the purchase but not the upkeep. At a made-up $1.20 an hour, kept running all month, the rent alone is $876 a month. Renting only pays off when the GPU is busy most of the time, or when you can switch it off outside working hours. **Utilisation** (the share of hours the GPU is busy) is the number to watch: an idle rented GPU costs as much as a busy one.

## Cost per request and per month

With all assumptions in place, the program prices three made-up workloads. One own GPU can serve 730 × 3,600 ÷ 1.5 = 1,752,000 requests a month at most, so all three fit on one card.

```text Output of examples/llm-cost/llm_cost.py (executed)
Monthly cost (own GPU capacity: 1,752,000 requests a month)
  workload          requests   API cached   own GPU   rented GPU   GPU busy
  small team tool     30,000        54.00    278.52     1,076.00     1.7%
  department         300,000       540.00    286.68     1,076.00    17.1%
  high volume      1,500,000     2,700.00    322.93     1,076.00    85.6%
```

The own-GPU cost barely moves with volume, because most of it is fixed. The API cost grows in a straight line. At 85.6% busy, the high-volume workload has little room for peaks: in practice you would add a second GPU, which roughly doubles the fixed cost.

## Break-even and payback

The **break-even volume** is the number of requests a month at which both options cost the same. Below it, the API is cheaper; above it, local hosting is.

```maths The break-even volume
situation: The made-up figures from this guide: a $2,400 GPU spread over 36 months, 4 upkeep hours at $50, 0.06 kW idle power around the clock at $0.25 per kWh, 1.5 busy seconds per request at 0.29 kW extra power, and an API cost of $0.0018 per request.
find: How many requests a month make the own GPU as cheap as the API?
step: Fixed cost a month: purchase, upkeep and idle power | 2400 ÷ 36 + 4 × 50 + 730 × 0.06 × 0.25 ≈ 277.62
step: Extra electricity for one request | 1.5 ÷ 3600 × 0.29 × 0.25 ≈ 0.0000302
step: What each request saves against the API | 0.0018 − 0.0000302 = 0.0017698
step: Requests needed to cover the fixed cost | 277.62 ÷ 0.0017698 ≈ 156865
result: About 156,900 requests a month. The program, which uses unrounded numbers, prints 156,864.
why: Break-even is a fixed cost divided by a saving per request. Halve the upkeep hours or double the API price and the break-even volume falls a lot; that is why your own figures matter more than these.
```

```python llm_cost.py: the break-even volume (run by npm run verify:code)
marginal = GPU_SECONDS_PER_REQUEST / 3600 * (POWER_BUSY_KW - POWER_IDLE_KW) * ELECTRICITY
fixed_with_idle = fixed_own + HOURS * POWER_IDLE_KW * ELECTRICITY
break_even = fixed_with_idle / (cached - marginal)
```

```text Output of examples/llm-cost/llm_cost.py (executed)
Break-even: own GPU fixed cost $277.62 a month / (API $0.00180 - local $0.00003 per request)
  = 156,864 requests a month; below that the API is cheaper
```

**Payback** asks a different question: the purchase is paid on day one, so how many months of savings does it take to earn it back? The monthly saving is the API bill minus the local running costs (everything except the purchase). If the saving is zero or negative, local hosting **never** pays back, however long you wait.

```cs Program.cs: payback for each workload (compiled and run by npm run verify:code)
double saving = n * cached - (own - GpuPrice / LifetimeMonths);
Console.WriteLine($"  {name,-16} saving {saving,9:N2} a month  " + (saving > 0 ? $"payback in {GpuPrice / saving:F1} months" : "never pays back"));
```

```text Output of examples/llm-cost/llm_cost.py (executed)
Payback of the $2,400 purchase (monthly saving = API cost - running cost without the purchase)
  small team tool  saving   -157.86 a month  never pays back
  department       saving    319.99 a month  payback in 7.5 months
  high volume      saving  2,443.74 a month  payback in 1.0 months
```

## Three workloads, worked through

The cumulative cost shows the same thing over time for the department workload. Local hosting starts $2,400 behind and catches up month by month:

```text Output of examples/llm-cost/llm_cost.py (executed)
Cumulative cost, department workload (300,000 requests a month)
  month      API   own GPU
      0        0     2,400
      3    1,620     3,060
      6    3,240     3,720
      9    4,860     4,380
     12    6,480     5,040
     24   12,960     7,680
     36   19,440    10,320
```

- **Small team tool (30,000 requests a month).** The API costs $54 a month. The own GPU's upkeep alone is $200. It never pays back: use the API, and use batch for anything that can wait.
- **Department (300,000 a month).** Local hosting is cheaper after about 7.5 months, *if* a model that fits the GPU passes your quality tests and someone can really look after it for 4 hours a month. If either is uncertain, the API with caching is still a reasonable choice.
- **High volume (1.5 million a month).** Local hosting is far cheaper on paper, but one GPU would be 85.6% busy. Budget for a second GPU for peaks and failures, and re-run the numbers.

## Quality, latency, privacy, reliability and maintenance

Cost is one column of the decision. The others can outweigh it:

| Factor | Cloud API | Local model |
|---|---|---|
| Quality | Access to the largest models | Limited to models that fit your hardware; must pass your tests |
| Latency | Network round trip; varies with provider load | No network hop, but a busy GPU queues requests |
| Privacy | Data leaves your network; check the provider's data terms | Data stays on hardware you control |
| Reliability | The provider runs it; outages and rate limits are outside your control | You handle failures, spare capacity and restarts |
| Maintenance | Model updates arrive from the provider, sometimes changing behaviour | You choose when to update, and you re-test every time |
| Cost shape | Grows with every request | Mostly fixed; cheap only when busy |

Speed figures are not interchangeable either: tokens per second on one GPU with one user are very different from throughput with many users batched together. Compare at the load you expect, as described in [Speed, cost and scaling](lesson:ops-scale).

## A decision guide

```diagram flow Choosing between a local model and an API
note: Stop at the first step that rules an option out.
- Must data stay inside? | Contract or regulation forbids sending it out: local, or a private cloud deployment | warn
- Does a model that fits pass? | Run your evaluation set on the local candidate and the API model | process
- Above break-even? | Monthly volume against the break-even volume from your own figures | model
- Who looks after it? | Someone with time for updates, monitoring and re-tests | process
- Decide and re-check | Re-run the numbers when prices, volume or models change | output
```

1. **If data may not leave your network**, the decision is made: run locally (or in a private cloud deployment) and use this guide only to size it.
2. **If no model that fits your hardware passes your evaluation**, use the API; local hosting is not an option yet.
3. **If your volume is below break-even**, use the API, with caching and batch where they apply.
4. **If you are above break-even**, local hosting saves money only if someone can look after it. Count the upkeep hours honestly.
5. **Many teams use both:** the API for hard or rare requests, a local model for a high-volume, well-tested task.

## Run it with your own numbers

The complete programs, as stored in the repository. Both print exactly the same lines, which `npm run verify:code` checks on every run. Change the assumptions at the top and run again; nothing is downloaded and no API is called.

```python llm_cost.py (examples/llm-cost; run by npm run verify:code)
@include examples/llm-cost/llm_cost.py
```

```cs Program.cs (examples/llm-cost/dotnet; compiled and run by npm run verify:code, same output as the Python program)
@include examples/llm-cost/dotnet/Program.cs
```

```text Output of examples/llm-cost/llm_cost.py (executed)
@include examples/llm-cost/expected-output.txt
```
