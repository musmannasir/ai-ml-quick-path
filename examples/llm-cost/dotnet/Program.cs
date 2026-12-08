// Local LLM vs cloud API: cost per request, memory fit, monthly cost and break-even (no packages).
// Every price and hardware figure is MADE UP for the tutorial tutorials/local-llm-vs-cloud-api-cost.
// Twin of ../llm_cost.py: it prints exactly the same lines (checked by npm run verify:cases).
using System.Globalization;

CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

// ---- 1. Assumptions (all hypothetical) ----
const double ApiIn = 1.00;            // $ per 1M input tokens
const double ApiOut = 4.00;           // $ per 1M output tokens
const double CachedShare = 0.10;      // cached input tokens cost 10% of the normal input price
const double BatchDiscount = 0.50;    // batch jobs cost 50% less, answers within hours instead of seconds
const int InTokens = 1500, CachedTokens = 1000, OutTokens = 300;

const double GpuPrice = 2400.0;       // $ for a workstation GPU with 16 GB of memory, paid once
const int LifetimeMonths = 36;        // spread the purchase over 3 years
const double PowerBusyKw = 0.35, PowerIdleKw = 0.06;
const double Electricity = 0.25;      // $ per kWh
const double GpuSecondsPerRequest = 1.5;   // measured busy time per request with batching (yours will differ)
const int OpsHours = 4; const double OpsRate = 50.0;
const double RentPerHour = 1.20;      // $ per hour for a rented cloud GPU, kept running all month
const double Hours = 730;             // hours in an average month
const string D = "$";                 // currency sign used in the printed lines

Console.WriteLine("All prices and hardware figures are made up; replace them with your own.");

// ---- 2. API cost per request ----
static double PerMillion(double tokens, double price) => tokens / 1_000_000 * price;
static string Pct(double x, int digits) => (x * 100).ToString("F" + digits) + "%";

double standard = PerMillion(InTokens, ApiIn) + PerMillion(OutTokens, ApiOut);
double cached = PerMillion(InTokens - CachedTokens, ApiIn) + PerMillion(CachedTokens, ApiIn * CachedShare) + PerMillion(OutTokens, ApiOut);
double batch = standard * (1 - BatchDiscount);
Console.WriteLine();
Console.WriteLine("API cost per request (1,500 input and 300 output tokens)");
Console.WriteLine($"  standard:                 {D}{standard:F5}");
Console.WriteLine($"  with 1,000 cached tokens: {D}{cached:F5}");
Console.WriteLine($"  batch, no cache:          {D}{batch:F5}");
Console.WriteLine($"  output tokens are {Pct(PerMillion(OutTokens, ApiOut) / standard, 0)} of the standard cost, from {Pct((double)OutTokens / (InTokens + OutTokens), 0)} of the tokens");

// ---- 3. Does the model fit? Weights are only part of the memory ----
static (double W, double Kv, double Total) MemoryGb(double paramsB, int bits, int layers, int kvDim, int context, int sequences, double overheadGb = 1.0)
{
    double weights = paramsB * 1e9 * bits / 8 / 1e9;
    double kvCache = 2.0 * layers * kvDim * context * 2 * sequences / 1e9;   // keys and values, 16-bit, per layer
    return (weights, kvCache, weights + kvCache + overheadGb);
}

Console.WriteLine();
Console.WriteLine("Memory on a 16 GB GPU (weights + KV cache for 4 sequences of 8,192 tokens + 1 GB overhead)");
foreach (var (name, p, bits, layers, kv) in new[] { ("8B model, 4-bit", 8.0, 4, 32, 1024), ("8B model, 16-bit", 8.0, 16, 32, 1024), ("70B model, 4-bit", 70.0, 4, 80, 1024) })
{
    var (w, kvGb, total) = MemoryGb(p, bits, layers, kv, 8192, 4);
    Console.WriteLine($"  {name,-17} weights {w,5:F1} GB + KV cache {kvGb,4:F1} GB + 1.0 = {total,5:F1} GB  {(total <= 16 ? "fits" : "does not fit")}");
}

// ---- 4. Monthly cost for three workloads ----
double fixedOwn = GpuPrice / LifetimeMonths + OpsHours * OpsRate;
double capacity = Hours * 3600 / GpuSecondsPerRequest;

(double Cost, double Busy) OwnMonthly(double requests)
{
    double busy = requests * GpuSecondsPerRequest / 3600;
    double energy = (busy * PowerBusyKw + (Hours - busy) * PowerIdleKw) * Electricity;
    return (fixedOwn + energy, busy / Hours);
}
double rented = RentPerHour * Hours + OpsHours * OpsRate;

Console.WriteLine();
Console.WriteLine($"Monthly cost (own GPU capacity: {capacity:N0} requests a month)");
Console.WriteLine("  workload          requests   API cached   own GPU   rented GPU   GPU busy");
var workloads = new[] { ("small team tool", 30_000), ("department", 300_000), ("high volume", 1_500_000) };
foreach (var (name, n) in workloads)
{
    var (own, busy) = OwnMonthly(n);
    Console.WriteLine($"  {name,-16} {n,9:N0}  {n * cached,11:N2} {own,9:N2} {rented,12:N2}   {Pct(busy, 1),6}");
}

// ---- 5. Break-even volume: where the own GPU costs the same as the API ----
double marginal = GpuSecondsPerRequest / 3600 * (PowerBusyKw - PowerIdleKw) * Electricity;
double fixedWithIdle = fixedOwn + Hours * PowerIdleKw * Electricity;
double breakEven = fixedWithIdle / (cached - marginal);
Console.WriteLine();
Console.WriteLine($"Break-even: own GPU fixed cost {D}{fixedWithIdle:N2} a month / (API {D}{cached:F5} - local {D}{marginal:F5} per request)");
Console.WriteLine($"  = {breakEven:N0} requests a month; below that the API is cheaper");

// ---- 6. Payback: months until the purchase is earned back ----
Console.WriteLine();
Console.WriteLine("Payback of the $2,400 purchase (monthly saving = API cost - running cost without the purchase)");
foreach (var (name, n) in workloads)
{
    var (own, _) = OwnMonthly(n);
    double saving = n * cached - (own - GpuPrice / LifetimeMonths);
    Console.WriteLine($"  {name,-16} saving {saving,9:N2} a month  " + (saving > 0 ? $"payback in {GpuPrice / saving:F1} months" : "never pays back"));
}

// ---- 7. Cumulative cost for the department workload ----
const int Dept = 300_000;
double running = OwnMonthly(Dept).Cost - GpuPrice / LifetimeMonths;
Console.WriteLine();
Console.WriteLine("Cumulative cost, department workload (300,000 requests a month)");
Console.WriteLine("  month      API   own GPU");
foreach (int m in new[] { 0, 3, 6, 9, 12, 24, 36 })
    Console.WriteLine($"  {m,5} {m * Dept * cached,8:N0} {GpuPrice + m * running,9:N0}");
