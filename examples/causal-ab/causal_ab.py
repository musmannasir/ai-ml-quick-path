"""A/B test and difference-in-differences on made-up data (standard library only).

Every number below is MADE UP for the tutorial tutorials/causal-inference-ab-testing.
The uncertainty uses the normal approximation for proportions: independent visitors, randomly assigned,
and enough conversions in each group (here hundreds). It is not valid for tiny samples or rates near 0 or 1.
A C# twin in dotnet/Program.cs prints exactly the same lines.
Run:  python causal_ab.py
"""
import math

Z95 = 1.96          # two-sided 95% normal quantile
Z80_POWER = 0.84    # normal quantile for 80% power (rounded, as in most planning tables)

def pct(x, digits=2):
    return f"{x * 100:.{digits}f}%"

def ab_test(label, n_a, conv_a, n_b, conv_b, worthwhile):
    p_a, p_b = conv_a / n_a, conv_b / n_b
    diff = p_b - p_a
    se = math.sqrt(p_a * (1 - p_a) / n_a + p_b * (1 - p_b) / n_b)       # unpooled, for the interval
    low, high = diff - Z95 * se, diff + Z95 * se
    pooled = (conv_a + conv_b) / (n_a + n_b)
    z = diff / math.sqrt(pooled * (1 - pooled) * (1 / n_a + 1 / n_b))  # pooled, for the test of no difference
    print()
    print(label)
    print(f"  control (A):   {conv_a:>5,} of {n_a:>6,} converted = {pct(p_a)}")
    print(f"  treatment (B): {conv_b:>5,} of {n_b:>6,} converted = {pct(p_b)}")
    print(f"  absolute effect: {diff * 100:+.2f} percentage points; relative effect: {diff / p_a:+.1%}")
    print(f"  95% interval for the absolute effect: {low * 100:+.2f} to {high * 100:+.2f} points (standard error {se * 100:.3f})")
    print(f"  z = {z:.2f}; " + ("|z| > 1.96, so a difference this large is unlikely if B had no effect" if abs(z) > Z95
                               else "|z| <= 1.96, so the data cannot rule out no effect (and does not prove no effect)"))
    if low > worthwhile:
        verdict = "the whole interval is above the worthwhile effect"
    elif high < worthwhile:
        verdict = "the whole interval is below the worthwhile effect"
    else:
        verdict = "the interval includes effects below and above the worthwhile effect"
    print(f"  worthwhile effect {worthwhile * 100:.2f} points: {verdict}")

print("All data is made up for the tutorial.")

# ---- 1. Plan the sample size before the test ----
base, target = 0.042, 0.048   # expected control rate and the smallest rate worth detecting
var_sum = base * (1 - base) + target * (1 - target)
n_needed = (Z95 + Z80_POWER) ** 2 * var_sum / (target - base) ** 2
print()
print(f"Sample size to detect {pct(base)} -> {pct(target)} (95% confidence, 80% power): {math.ceil(n_needed):,} visitors per group")

# ---- 2. The A/B test: a new checkout page, visitors randomly assigned ----
ab_test("A/B test, 20,000 visitors per group", 20_000, 840, 20_000, 960, 0.005)

# ---- 3. Similar rates with far too few visitors ----
ab_test("Similar rates, only 400 visitors per group", 400, 17, 400, 19, 0.005)
print(f"  this test has 400 of the {math.ceil(n_needed):,} visitors per group it needs: it cannot answer the question either way")

# ---- 4. Difference-in-differences: a feature launched in region North only ----
weeks = ["pre 1", "pre 2", "pre 3", "pre 4", "post 1", "post 2", "post 3", "post 4"]
north = [94, 96, 98, 100, 112, 114, 116, 118]   # treated region: average weekly orders per store
south = [84, 86, 88, 90, 96, 98, 100, 102]      # comparison region: no launch
print()
print("Weekly orders per store (feature launched in North after week pre 4)")
print("  week     " + " ".join(f"{w:>6}" for w in weeks))
print("  North    " + " ".join(f"{x:>6}" for x in north))
print("  South    " + " ".join(f"{x:>6}" for x in south))

def mean(xs):
    return sum(xs) / len(xs)

n_pre, n_post = mean(north[:4]), mean(north[4:])
s_pre, s_post = mean(south[:4]), mean(south[4:])
print()
print(f"  averages: North {n_pre:.1f} -> {n_post:.1f}, South {s_pre:.1f} -> {s_post:.1f}")
print(f"  before/after in North only:        {n_post:.1f} - {n_pre:.1f} = {n_post - n_pre:+.1f} orders (misleading: includes the season)")
print(f"  North vs South after launch only:  {n_post:.1f} - {s_post:.1f} = {n_post - s_post:+.1f} orders (misleading: includes the old gap)")
print(f"  difference-in-differences:         ({n_post:.1f} - {n_pre:.1f}) - ({s_post:.1f} - {s_pre:.1f}) = {(n_post - n_pre) - (s_post - s_pre):+.1f} orders")

# ---- 5. Checks on the pre-launch weeks ----
def slope(ys):
    xs = range(len(ys))
    mx, my = mean(list(xs)), mean(ys)
    return sum((x - mx) * (y - my) for x, y in zip(xs, ys)) / sum((x - mx) ** 2 for x in xs)

print()
print(f"  pre-launch trend: North {slope(north[:4]):+.1f} per week, South {slope(south[:4]):+.1f} per week")
placebo = (mean(north[2:4]) - mean(north[0:2])) - (mean(south[2:4]) - mean(south[0:2]))
print(f"  placebo test (pretend the launch was after pre 2): estimate {placebo:+.1f} orders")
print("  similar pre-trends and a zero placebo support parallel trends; they do not prove it")
