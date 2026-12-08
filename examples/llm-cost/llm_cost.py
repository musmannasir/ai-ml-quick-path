"""Local LLM vs cloud API: cost per request, memory fit, monthly cost and break-even (standard library only).

Every price and hardware figure below is MADE UP for the tutorial tutorials/local-llm-vs-cloud-api-cost.
Replace them with your own quotes and measurements; the formulas stay the same.
A C# twin in dotnet/Program.cs prints exactly the same lines.
Run:  python llm_cost.py
"""

# ---- 1. Assumptions (all hypothetical) ----
API_IN = 1.00            # $ per 1M input tokens
API_OUT = 4.00           # $ per 1M output tokens
CACHED_SHARE = 0.10      # cached input tokens cost 10% of the normal input price
BATCH_DISCOUNT = 0.50    # batch jobs cost 50% less, answers within hours instead of seconds
IN_TOKENS, CACHED_TOKENS, OUT_TOKENS = 1500, 1000, 300   # one request: 1,000 of the 1,500 input tokens are a repeated prefix

GPU_PRICE = 2400.0       # $ for a workstation GPU with 16 GB of memory, paid once
LIFETIME_MONTHS = 36     # spread the purchase over 3 years
POWER_BUSY_KW, POWER_IDLE_KW = 0.35, 0.06
ELECTRICITY = 0.25       # $ per kWh
GPU_SECONDS_PER_REQUEST = 1.5   # measured busy time per request with batching (yours will differ)
OPS_HOURS, OPS_RATE = 4, 50.0   # monthly upkeep: updates, monitoring, fixes
RENT_PER_HOUR = 1.20     # $ per hour for a rented cloud GPU, kept running all month
HOURS = 730              # hours in an average month
D = "$"                  # currency sign used in the printed lines

print("All prices and hardware figures are made up; replace them with your own.")

# ---- 2. API cost per request ----
def per_million(tokens, price):
    return tokens / 1_000_000 * price

standard = per_million(IN_TOKENS, API_IN) + per_million(OUT_TOKENS, API_OUT)
cached = per_million(IN_TOKENS - CACHED_TOKENS, API_IN) + per_million(CACHED_TOKENS, API_IN * CACHED_SHARE) + per_million(OUT_TOKENS, API_OUT)
batch = standard * (1 - BATCH_DISCOUNT)
print()
print("API cost per request (1,500 input and 300 output tokens)")
print(f"  standard:                 {D}{standard:.5f}")
print(f"  with 1,000 cached tokens: {D}{cached:.5f}")
print(f"  batch, no cache:          {D}{batch:.5f}")
print(f"  output tokens are {per_million(OUT_TOKENS, API_OUT) / standard:.0%} of the standard cost, from {OUT_TOKENS / (IN_TOKENS + OUT_TOKENS):.0%} of the tokens")

# ---- 3. Does the model fit? Weights are only part of the memory ----
def memory_gb(params_b, bits, layers, kv_dim, context, sequences, overhead_gb=1.0):
    weights = params_b * 1e9 * bits / 8 / 1e9
    kv_cache = 2 * layers * kv_dim * context * 2 * sequences / 1e9   # keys and values, 16-bit, per layer
    return weights, kv_cache, weights + kv_cache + overhead_gb

print()
print("Memory on a 16 GB GPU (weights + KV cache for 4 sequences of 8,192 tokens + 1 GB overhead)")
for name, p, bits, layers, kv in [("8B model, 4-bit", 8, 4, 32, 1024), ("8B model, 16-bit", 8, 16, 32, 1024), ("70B model, 4-bit", 70, 4, 80, 1024)]:
    w, kv_gb, total = memory_gb(p, bits, layers, kv, 8192, 4)
    print(f"  {name:<17} weights {w:5.1f} GB + KV cache {kv_gb:4.1f} GB + 1.0 = {total:5.1f} GB  {'fits' if total <= 16 else 'does not fit'}")

# ---- 4. Monthly cost for three workloads ----
fixed_own = GPU_PRICE / LIFETIME_MONTHS + OPS_HOURS * OPS_RATE
capacity = HOURS * 3600 / GPU_SECONDS_PER_REQUEST

def own_monthly(requests):
    busy = requests * GPU_SECONDS_PER_REQUEST / 3600
    energy = (busy * POWER_BUSY_KW + (HOURS - busy) * POWER_IDLE_KW) * ELECTRICITY
    return fixed_own + energy, busy / HOURS

def rented_monthly():
    return RENT_PER_HOUR * HOURS + OPS_HOURS * OPS_RATE

print()
print(f"Monthly cost (own GPU capacity: {capacity:,.0f} requests a month)")
print("  workload          requests   API cached   own GPU   rented GPU   GPU busy")
workloads = [("small team tool", 30_000), ("department", 300_000), ("high volume", 1_500_000)]
for name, n in workloads:
    own, busy = own_monthly(n)
    print(f"  {name:<16} {n:>9,}  {n * cached:>11,.2f} {own:>9,.2f} {rented_monthly():>12,.2f}   {busy:>6.1%}")

# ---- 5. Break-even volume: where the own GPU costs the same as the API ----
marginal = GPU_SECONDS_PER_REQUEST / 3600 * (POWER_BUSY_KW - POWER_IDLE_KW) * ELECTRICITY
fixed_with_idle = fixed_own + HOURS * POWER_IDLE_KW * ELECTRICITY
break_even = fixed_with_idle / (cached - marginal)
print()
print(f"Break-even: own GPU fixed cost {D}{fixed_with_idle:,.2f} a month / (API {D}{cached:.5f} - local {D}{marginal:.5f} per request)")
print(f"  = {break_even:,.0f} requests a month; below that the API is cheaper")

# ---- 6. Payback: months until the purchase is earned back ----
print()
print("Payback of the $2,400 purchase (monthly saving = API cost - running cost without the purchase)")
for name, n in workloads:
    own, _ = own_monthly(n)
    saving = n * cached - (own - GPU_PRICE / LIFETIME_MONTHS)
    print(f"  {name:<16} saving {saving:>9,.2f} a month  " + (f"payback in {GPU_PRICE / saving:.1f} months" if saving > 0 else "never pays back"))

# ---- 7. Cumulative cost for the department workload ----
n = 300_000
own, _ = own_monthly(n)
running = own - GPU_PRICE / LIFETIME_MONTHS
print()
print("Cumulative cost, department workload (300,000 requests a month)")
print("  month      API   own GPU")
for m in [0, 3, 6, 9, 12, 24, 36]:
    print(f"  {m:>5} {m * n * cached:>8,.0f} {GPU_PRICE + m * running:>9,.0f}")
