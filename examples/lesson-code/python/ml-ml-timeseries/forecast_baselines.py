# From lesson 'ml-timeseries' (ml). Code status: Python executed 2026-12-04 (examples/forecasting/forecast_baselines.py) and 2026-11-02 (gap_topics.py timeseries); statsmodels and scikit-learn snippets not run
"""Forecasting baselines, a lag-feature model and walk-forward validation on MADE-UP daily sales (standard library only).

The series has a rising trend, a weekly pattern and a little noise. Five methods forecast the next 7 days from
four cut-off dates (walk-forward validation), and are scored with MAE, RMSE and MAPE. A last check shows how a
rolling feature that includes the day being predicted (leakage) makes a model look better than it can ever be.
A C# twin in dotnet/Program.cs prints exactly the same lines.
Run:  python forecast_baselines.py
"""
import math

# 1. Made-up series: 16 weeks of daily sales, day 0 is a Monday. Whole numbers, so every value is exact.
PATTERN = [-8, -4, 0, 4, 8, 20, -20]          # Monday ... Sunday: busy Saturday, quiet Sunday
state = 2026
def noise():                                   # repeatable random whole numbers from -6 to 6 (a simple LCG)
    global state
    state = (1664525 * state + 1013904223) % 2**32
    return state % 13 - 6
y = [100 + t // 2 + PATTERN[t % 7] + noise() for t in range(112)]
print("series: %d days of made-up daily sales; first week %s" % (len(y), y[:7]))

# 2. Five ways to forecast the next h days, using only the history before the cut-off.
def naive(hist, h): return [hist[-1]] * h                                 # the last value, repeated
def seasonal_naive(hist, h): return [hist[-7 + i % 7] for i in range(h)]  # the same weekday last week
def moving_average(hist, h): return [sum(hist[-7:]) / 7] * h              # the mean of the last 7 days
def exp_smoothing(hist, h, alpha=0.3):                                    # simple exponential smoothing
    level = hist[0]
    for v in hist[1:]:
        level = alpha * v + (1 - alpha) * level
    return [level] * h

def mean7(series, end):                        # the mean of the 7 days that end on day `end`
    return sum(series[end - 6:end + 1]) / 7

def week_ahead(series, t):
    # Lag features for a forecast made 7 days ahead: the value 7 days earlier and the mean of the 7 days that end
    # 7 days earlier (a rolling mean shifted by 7). Both are known a week in advance.
    return [1.0, series[t - 7], mean7(series, t - 7)]

def solve(a, b):                               # Gaussian elimination with partial pivoting (3 x 3 here)
    n = len(b)
    for c in range(n):
        p = max(range(c, n), key=lambda r: abs(a[r][c]))
        a[c], a[p], b[c], b[p] = a[p], a[c], b[p], b[c]
        for r in range(c + 1, n):
            f = a[r][c] / a[c][c]
            for k in range(c, n):
                a[r][k] -= f * a[c][k]
            b[r] -= f * b[c]
    x = [0.0] * n
    for r in range(n - 1, -1, -1):
        x[r] = (b[r] - sum(a[r][k] * x[k] for k in range(r + 1, n))) / a[r][r]
    return x

def fit(series, end, feat):                    # least squares on the rows before the cut-off
    n = len(feat(series, 14))
    xtx = [[0.0] * n for _ in range(n)]; xty = [0.0] * n
    for t in range(14, end):
        f = feat(series, t)
        for i in range(n):
            xty[i] += f[i] * series[t]
            for j in range(n):
                xtx[i][j] += f[i] * f[j]
    return solve(xtx, xty)

def predict(w, f): return sum(wi * fi for wi, fi in zip(w, f))

def lag_model(series, cut, h):
    w = fit(series, cut, week_ahead)
    return [predict(w, week_ahead(series, t)) for t in range(cut, cut + h)]

# 3. Walk-forward validation: four cut-offs, each one week later; forecast the 7 days after each cut-off.
CUTS, H = [84, 91, 98, 105], 7
METHODS = [("naive (last value)", lambda c: naive(y[:c], H)),
           ("seasonal naive (same day last week)", lambda c: seasonal_naive(y[:c], H)),
           ("moving average (last 7 days)", lambda c: moving_average(y[:c], H)),
           ("exponential smoothing (alpha 0.3)", lambda c: exp_smoothing(y[:c], H)),
           ("linear model on lag features", lambda c: lag_model(y, c, H))]

def scores(method):
    errors, actuals = [], []
    for c in CUTS:
        errors += [f - a for f, a in zip(method(c), y[c:c + H])]
        actuals += y[c:c + H]
    mae = sum(abs(e) for e in errors) / len(errors)
    rmse = math.sqrt(sum(e * e for e in errors) / len(errors))
    mape = 100 * sum(abs(e) / a for e, a in zip(errors, actuals)) / len(errors)
    return mae, rmse, mape

print("walk-forward: cut-offs at days %s, each forecasting the next %d days (%d forecasts per method)" % (", ".join(map(str, CUTS)), H, len(CUTS) * H))
print("%-37s %6s %6s %6s" % ("method", "MAE", "RMSE", "MAPE"))
results = []
for name, m in METHODS:
    mae, rmse, mape = scores(m)
    results.append((mae, name))
    print("%-37s %6.2f %6.2f %5.1f%%" % (name, mae, rmse, mape))
base = scores(METHODS[1][1])[0]
best = min(results)
print("best by MAE: %s, %.1f%% lower than seasonal naive" % (best[1], 100 * (base - best[0]) / base))

# 4. Leakage, in a one-day-ahead forecast. The honest features are known the evening before: the value a week
#    earlier and the 7-day rolling mean that ends yesterday. The leaky version adds a rolling mean that ends ON the
#    day being predicted (a rolling mean computed without a shift). Together with the other two features it lets
#    the model rebuild the answer exactly, because sales today = 7 x (mean ending today - mean ending yesterday)
#    + sales a week ago. The test then looks perfect, but that feature does not exist when the forecast is made.
def day_ahead(series, t): return [1.0, series[t - 7], mean7(series, t - 1)]
def day_ahead_leaky(series, t): return day_ahead(series, t) + [mean7(series, t)]
def day_ahead_mae(feat):
    errors = []
    for c in CUTS:
        for t in range(c, c + H):                  # refit each day on everything before it
            errors.append(abs(predict(fit(y, t, feat), feat(y, t)) - y[t]))
    return sum(errors) / len(errors)
print("leakage check, one day ahead: honest features MAE %.2f; adding a rolling mean that ends on the target day MAE %.2f (too good to be true)" % (day_ahead_mae(day_ahead), day_ahead_mae(day_ahead_leaky)))
