// A/B test and difference-in-differences on made-up data (no packages).
// Every number is MADE UP for the tutorial tutorials/causal-inference-ab-testing.
// The uncertainty uses the normal approximation for proportions: independent visitors, randomly assigned, and enough
// conversions in each group. It is not valid for tiny samples or rates near 0 or 1.
// Twin of ../causal_ab.py: it prints exactly the same lines (checked by npm run verify:cases).
using System.Globalization;

CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

const double Z95 = 1.96;        // two-sided 95% normal quantile
const double Z80Power = 0.84;   // normal quantile for 80% power (rounded, as in most planning tables)

static string Pct(double x, int digits = 2) => (x * 100).ToString("F" + digits) + "%";
static string Signed(double x, int digits) => x.ToString("+0." + new string('0', digits) + ";-0." + new string('0', digits) + ";+0." + new string('0', digits));
static double Mean(IEnumerable<double> xs) => xs.Average();

void AbTest(string label, int nA, int convA, int nB, int convB, double worthwhile)
{
    double pA = (double)convA / nA, pB = (double)convB / nB;
    double diff = pB - pA;
    double se = Math.Sqrt(pA * (1 - pA) / nA + pB * (1 - pB) / nB);            // unpooled, for the interval
    double low = diff - Z95 * se, high = diff + Z95 * se;
    double pooled = (double)(convA + convB) / (nA + nB);
    double z = diff / Math.Sqrt(pooled * (1 - pooled) * (1.0 / nA + 1.0 / nB));  // pooled, for the test of no difference
    Console.WriteLine();
    Console.WriteLine(label);
    Console.WriteLine($"  control (A):   {convA,5:N0} of {nA,6:N0} converted = {Pct(pA)}");
    Console.WriteLine($"  treatment (B): {convB,5:N0} of {nB,6:N0} converted = {Pct(pB)}");
    Console.WriteLine($"  absolute effect: {Signed(diff * 100, 2)} percentage points; relative effect: {Signed(diff / pA * 100, 1)}%");
    Console.WriteLine($"  95% interval for the absolute effect: {Signed(low * 100, 2)} to {Signed(high * 100, 2)} points (standard error {se * 100:F3})");
    Console.WriteLine($"  z = {z:F2}; " + (Math.Abs(z) > Z95 ? "|z| > 1.96, so a difference this large is unlikely if B had no effect"
                                                         : "|z| <= 1.96, so the data cannot rule out no effect (and does not prove no effect)"));
    string verdict = low > worthwhile ? "the whole interval is above the worthwhile effect"
                   : high < worthwhile ? "the whole interval is below the worthwhile effect"
                   : "the interval includes effects below and above the worthwhile effect";
    Console.WriteLine($"  worthwhile effect {worthwhile * 100:F2} points: {verdict}");
}

Console.WriteLine("All data is made up for the tutorial.");

// ---- 1. Plan the sample size before the test ----
double baseRate = 0.042, target = 0.048;   // expected control rate and the smallest rate worth detecting
double varSum = baseRate * (1 - baseRate) + target * (1 - target);
double nNeeded = Math.Pow(Z95 + Z80Power, 2) * varSum / Math.Pow(target - baseRate, 2);
Console.WriteLine();
Console.WriteLine($"Sample size to detect {Pct(baseRate)} -> {Pct(target)} (95% confidence, 80% power): {Math.Ceiling(nNeeded):N0} visitors per group");

// ---- 2. The A/B test: a new checkout page, visitors randomly assigned ----
AbTest("A/B test, 20,000 visitors per group", 20_000, 840, 20_000, 960, 0.005);

// ---- 3. Similar rates with far too few visitors ----
AbTest("Similar rates, only 400 visitors per group", 400, 17, 400, 19, 0.005);
Console.WriteLine($"  this test has 400 of the {Math.Ceiling(nNeeded):N0} visitors per group it needs: it cannot answer the question either way");

// ---- 4. Difference-in-differences: a feature launched in region North only ----
string[] weeks = { "pre 1", "pre 2", "pre 3", "pre 4", "post 1", "post 2", "post 3", "post 4" };
double[] north = { 94, 96, 98, 100, 112, 114, 116, 118 };   // treated region: average weekly orders per store
double[] south = { 84, 86, 88, 90, 96, 98, 100, 102 };      // comparison region: no launch
Console.WriteLine();
Console.WriteLine("Weekly orders per store (feature launched in North after week pre 4)");
Console.WriteLine("  week     " + string.Join(" ", weeks.Select(w => $"{w,6}")));
Console.WriteLine("  North    " + string.Join(" ", north.Select(x => $"{x,6}")));
Console.WriteLine("  South    " + string.Join(" ", south.Select(x => $"{x,6}")));

double nPre = Mean(north[..4]), nPost = Mean(north[4..]);
double sPre = Mean(south[..4]), sPost = Mean(south[4..]);
Console.WriteLine();
Console.WriteLine($"  averages: North {nPre:F1} -> {nPost:F1}, South {sPre:F1} -> {sPost:F1}");
Console.WriteLine($"  before/after in North only:        {nPost:F1} - {nPre:F1} = {Signed(nPost - nPre, 1)} orders (misleading: includes the season)");
Console.WriteLine($"  North vs South after launch only:  {nPost:F1} - {sPost:F1} = {Signed(nPost - sPost, 1)} orders (misleading: includes the old gap)");
Console.WriteLine($"  difference-in-differences:         ({nPost:F1} - {nPre:F1}) - ({sPost:F1} - {sPre:F1}) = {Signed((nPost - nPre) - (sPost - sPre), 1)} orders");

// ---- 5. Checks on the pre-launch weeks ----
static double Slope(double[] ys)
{
    double mx = (ys.Length - 1) / 2.0, my = ys.Average(), num = 0, den = 0;
    for (int x = 0; x < ys.Length; x++) { num += (x - mx) * (ys[x] - my); den += (x - mx) * (x - mx); }
    return num / den;
}

Console.WriteLine();
Console.WriteLine($"  pre-launch trend: North {Signed(Slope(north[..4]), 1)} per week, South {Signed(Slope(south[..4]), 1)} per week");
double placebo = (Mean(north[2..4]) - Mean(north[0..2])) - (Mean(south[2..4]) - Mean(south[0..2]));
Console.WriteLine($"  placebo test (pretend the launch was after pre 2): estimate {Signed(placebo, 1)} orders");
Console.WriteLine("  similar pre-trends and a zero placebo support parallel trends; they do not prove it");
