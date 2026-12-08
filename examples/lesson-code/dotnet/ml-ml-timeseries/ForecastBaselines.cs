// From lesson 'ml-timeseries' (ml). Code status: Python executed 2026-12-04 (examples/forecasting/forecast_baselines.py) and 2026-11-02 (gap_topics.py timeseries); statsmodels and scikit-learn snippets not run
// Forecasting baselines, a lag-feature model and walk-forward validation on MADE-UP daily sales (no packages).
// The C# twin of ../forecast_baselines.py: it prints exactly the same lines.
// Run:  dotnet run   (in a folder with a console project file targeting net10.0)

// 1. Made-up series: 16 weeks of daily sales, day 0 is a Monday. Whole numbers, so every value is exact.
int[] pattern = [-8, -4, 0, 4, 8, 20, -20];            // Monday ... Sunday: busy Saturday, quiet Sunday
ulong state = 2026;
int Noise()                                            // repeatable random whole numbers from -6 to 6 (a simple LCG)
{
    state = (1664525UL * state + 1013904223UL) % 4294967296UL;
    return (int)(state % 13) - 6;
}
var y = new int[112];
for (int t = 0; t < y.Length; t++) y[t] = 100 + t / 2 + pattern[t % 7] + Noise();
Console.WriteLine($"series: {y.Length} days of made-up daily sales; first week [{string.Join(", ", y.Take(7))}]");

// 2. Five ways to forecast the next h days, using only the history before the cut-off.
double[] Naive(int cut, int h) => Enumerable.Repeat((double)y[cut - 1], h).ToArray();
double[] SeasonalNaive(int cut, int h) => Enumerable.Range(0, h).Select(i => (double)y[cut - 7 + i % 7]).ToArray();
double[] MovingAverage(int cut, int h)
{
    int sum = 0;
    for (int t = cut - 7; t < cut; t++) sum += y[t];
    return Enumerable.Repeat(sum / 7.0, h).ToArray();
}
double[] ExpSmoothing(int cut, int h, double alpha = 0.3)
{
    double level = y[0];
    for (int t = 1; t < cut; t++) level = alpha * y[t] + (1 - alpha) * level;
    return Enumerable.Repeat(level, h).ToArray();
}

double Mean7(int end)                                  // the mean of the 7 days that end on day `end`
{
    int sum = 0;
    for (int t = end - 6; t <= end; t++) sum += y[t];
    return sum / 7.0;
}
// Lag features for a forecast made 7 days ahead: the value 7 days earlier and the 7-day rolling mean shifted by 7.
double[] WeekAhead(int t) => [1.0, y[t - 7], Mean7(t - 7)];

double[] Solve(double[][] a, double[] b)               // Gaussian elimination with partial pivoting
{
    int n = b.Length;
    for (int c = 0; c < n; c++)
    {
        int p = c;
        for (int r = c + 1; r < n; r++) if (Math.Abs(a[r][c]) > Math.Abs(a[p][c])) p = r;
        (a[c], a[p]) = (a[p], a[c]); (b[c], b[p]) = (b[p], b[c]);
        for (int r = c + 1; r < n; r++)
        {
            double f = a[r][c] / a[c][c];
            for (int k = c; k < n; k++) a[r][k] -= f * a[c][k];
            b[r] -= f * b[c];
        }
    }
    var x = new double[n];
    for (int r = n - 1; r >= 0; r--)
    {
        double s = 0;
        for (int k = r + 1; k < n; k++) s += a[r][k] * x[k];
        x[r] = (b[r] - s) / a[r][r];
    }
    return x;
}

double[] Fit(int end, Func<int, double[]> feat)        // least squares on the rows before the cut-off
{
    int n = feat(14).Length;
    var xtx = Enumerable.Range(0, n).Select(_ => new double[n]).ToArray();
    var xty = new double[n];
    for (int t = 14; t < end; t++)
    {
        var f = feat(t);
        for (int i = 0; i < n; i++)
        {
            xty[i] += f[i] * y[t];
            for (int j = 0; j < n; j++) xtx[i][j] += f[i] * f[j];
        }
    }
    return Solve(xtx, xty);
}
double Predict(double[] w, double[] f) { double s = 0; for (int i = 0; i < w.Length; i++) s += w[i] * f[i]; return s; }
double[] LagModel(int cut, int h)
{
    var w = Fit(cut, WeekAhead);
    return Enumerable.Range(cut, h).Select(t => Predict(w, WeekAhead(t))).ToArray();
}

// 3. Walk-forward validation: four cut-offs, each one week later; forecast the 7 days after each cut-off.
int[] cuts = [84, 91, 98, 105];
const int H = 7;
var methods = new (string Name, Func<int, double[]> F)[]
{
    ("naive (last value)", c => Naive(c, H)),
    ("seasonal naive (same day last week)", c => SeasonalNaive(c, H)),
    ("moving average (last 7 days)", c => MovingAverage(c, H)),
    ("exponential smoothing (alpha 0.3)", c => ExpSmoothing(c, H)),
    ("linear model on lag features", c => LagModel(c, H)),
};

(double Mae, double Rmse, double Mape) Scores(Func<int, double[]> method)
{
    var errors = new List<double>(); var actuals = new List<int>();
    foreach (var c in cuts)
    {
        var f = method(c);
        for (int i = 0; i < H; i++) { errors.Add(f[i] - y[c + i]); actuals.Add(y[c + i]); }
    }
    double sa = 0, sq = 0, sp = 0;
    for (int i = 0; i < errors.Count; i++) { sa += Math.Abs(errors[i]); sq += errors[i] * errors[i]; sp += Math.Abs(errors[i]) / actuals[i]; }
    return (sa / errors.Count, Math.Sqrt(sq / errors.Count), 100 * sp / errors.Count);
}

Console.WriteLine($"walk-forward: cut-offs at days {string.Join(", ", cuts)}, each forecasting the next {H} days ({cuts.Length * H} forecasts per method)");
Console.WriteLine($"{"method",-37} {"MAE",6} {"RMSE",6} {"MAPE",6}");
var results = new List<(double Mae, string Name)>();
foreach (var (name, m) in methods)
{
    var (mae, rmse, mape) = Scores(m);
    results.Add((mae, name));
    Console.WriteLine($"{name,-37} {mae,6:F2} {rmse,6:F2} {mape,5:F1}%");
}
double baseMae = Scores(methods[1].F).Mae;
var best = results.MinBy(r => r.Mae);
Console.WriteLine($"best by MAE: {best.Name}, {100 * (baseMae - best.Mae) / baseMae:F1}% lower than seasonal naive");

// 4. Leakage, in a one-day-ahead forecast. A rolling mean that ends ON the day being predicted lets the model
//    rebuild the answer exactly (sales today = 7 x (mean ending today - mean ending yesterday) + sales a week ago).
double[] DayAhead(int t) => [1.0, y[t - 7], Mean7(t - 1)];
double[] DayAheadLeaky(int t) => [.. DayAhead(t), Mean7(t)];
double DayAheadMae(Func<int, double[]> feat)
{
    double sum = 0; int n = 0;
    foreach (var c in cuts)
        for (int t = c; t < c + H; t++) { sum += Math.Abs(Predict(Fit(t, feat), feat(t)) - y[t]); n++; }
    return sum / n;
}
Console.WriteLine($"leakage check, one day ahead: honest features MAE {DayAheadMae(DayAhead):F2}; adding a rolling mean that ends on the target day MAE {DayAheadMae(DayAheadLeaky):F2} (too good to be true)");
