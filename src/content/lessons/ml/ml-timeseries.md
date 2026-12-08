---
id: ml-timeseries
title: "Time-series forecasting in machine learning: methods, validation and metrics"
module: ml
level: Intermediate
minutes: 75
maths: basic arithmetic
goal: Forecast values over time with trend and seasonality, choose between baselines, exponential smoothing, ARIMA and lag-feature models, test with walk-forward validation and read MAE, RMSE and MAPE correctly.
prereqs: ml-regression, ml-evaluation
reviewed: 2026-11-02
updated: 2026-12-04
evidence: A forecast for a series you choose, compared with naive and seasonal-naive baselines on a later period, with MAE for each.
code: Python executed 2026-12-04 (examples/forecasting/forecast_baselines.py) and 2026-11-02 (gap_topics.py timeseries); statsmodels and scikit-learn snippets not run
---
## In plain words
A **time series** is a measurement repeated over time: daily sales, hourly website visits, monthly energy use. **Forecasting** predicts the next values. **In short:** split by time, beat the naive and seasonal-naive baselines first, then add exponential smoothing, ARIMA or a model with lag features, and trust the result only after walk-forward validation. Most series mix a **trend** (slowly going up or down), **seasonality** (patterns that repeat, like busy weekends or December), and random **noise**. Some also show **cycles**: rises and falls without a fixed length, such as a business cycle that lasts a few years. Seasonality always has a fixed, known period; a cycle does not ([time series patterns](source:fpp3-patterns)). Because order matters, you train on the past and test on the future, never with a random split. Every forecast must beat two simple **baselines**: "same as yesterday" (**naive**) and "same as the same day last week" (**seasonal naive**). Models then use **lag features** (the value 7 or 14 days ago), calendar features (weekday, holidays) and outside signals (weather, promotions). Common methods are exponential smoothing, ARIMA, gradient-boosted trees with lag features and, for many related series, neural forecasting models.

```diagram merge What a time series is made of
note: Most series mix these three parts.
- The series | Daily sales, hourly visits, monthly energy use | output
- Trend | Slowly going up or down | process
- Seasonality | Patterns that repeat, like busy weekends or December | model
- Noise | Random ups and downs | warn
```

```visual Trend, season and noise add up to the series
file: ts-parts
alt: Four stacked curves. The first is a slow upward trend, the second a repeating seasonal wave, the third random noise, and the fourth is their sum, the series you see.
caption: Most series mix a trend, a repeating seasonal pattern and noise. The curves are made up.
```

```diagram compare Random split and time split
note: Order matters, so you train on the past and test on the future.
## Random split | bad
- Mixes past and future rows
- The model peeks at the future
## Time split | output
- Train before a date
- Test after it
```

```diagram compare The two baselines every forecast must beat
## Naive | process
- Same as yesterday
## Seasonal naive | model
- Same as the same day last week
```

```diagram fan Features for a forecasting model
- Forecasting model | Predicts the next values | model
- Lag features | The value 7 or 14 days ago | input
- Calendar features | Weekday, holidays | input
- Outside signals | Weather, promotions | input
```

```diagram layers Common forecasting methods
note: From simple to heavier. Gradient-boosted trees use lag features.
- Exponential smoothing | Simple method | process
- ARIMA | Classic statistical method | process
- Gradient-boosted trees with lag features | Tables of features built from the past | model
- Neural forecasting models | For many related series | model
```

## Real-world example
A grocery chain forecasts daily demand for each product in each store to order fresh food. Too much means waste; too little means empty shelves. Weekday, holiday and promotion features beat last year's spreadsheet rule, measured on the most recent months.

The same pattern appears across industries. The examples below are typical uses described for teaching, not reports about named companies:

| Application | What is forecast | Typical seasonality | What the forecast decides |
|---|---|---|---|
| Retail and groceries | Units per product per store per day | Weekday, holidays, promotions | Orders and stock levels |
| Energy | Electricity demand per hour | Time of day, weekday, weather | How much power to generate or buy |
| Contact centres | Calls per half hour | Time of day, Monday peaks | How many staff to schedule |
| Finance | Cash coming in and going out per week | Month end, pay days | How much cash to keep available |
| Web services | Requests per minute | Daily cycle, launches | How many servers to run |

```diagram fan Grocery demand forecast
note: Too much stock means waste. Too little means empty shelves.
- Weekday, holiday and promotion features | Past demand plus calendar signals | input
- Daily demand forecast | One per product per store | output
- Order of fresh food | Avoids waste and empty shelves | output
```

## How it works
1. Plot the series; look for trend, seasonality, gaps and outliers.
2. Split by time: train before a date, test after it.
3. Compute naive and seasonal-naive forecasts.
4. Build features from the past only: lags, rolling averages, calendar features.
5. Train, forecast the test period, compare MAE with the baselines.
6. Repeat at several cut-off dates (walk-forward validation) before trusting it.

```diagram flow Forecasting steps
- Plot the series | Trend, seasonality, gaps, outliers | input
- Split by time | Train before a date, test after | store
- Baselines | Naive and seasonal naive | process
- Build features | Lags, rolling averages, calendar, from the past only | process
- Train and forecast | Then compare MAE with the baselines | model
- Walk-forward check | Repeat at several cut-off dates | output
```

```diagram loop Walk-forward validation
note: Trust the forecast only after it holds up at several cut-off dates.
- Choose a cut-off date | Train only on data before it | store
- Forecast after the date | Compare with what really happened | model
- Record MAE | Next to the baselines | output
loop: Move the cut-off date later and repeat
```

```anim Watch walk-forward validation
scene: walk-forward
scenario: Walk forward | the cut-off moves later | ok
step: First cut-off | Train to September, forecast October.
step: Move later | Train to October, forecast November.
step: Again | Train to November, forecast December.
step: Average the errors | Next to the baselines.
scenario: A random split | the future leaks | bad
step: Random months held out | Past and future are mixed. | warn
step: Too good | Training already saw later months. | bad
note: Made-up months and errors.
```

### Forecasting methods, from simple to advanced
Start at the top of this table and move down only when the simpler method is clearly beaten on the same walk-forward test.

| Method | The idea | When it fits | In code |
|---|---|---|---|
| Naive | Repeat the last value | Series that wander with no pattern, such as a share price | One line |
| Seasonal naive | Repeat the value from the same season last time | A strong, steady weekly or yearly pattern | One line |
| Moving average | The mean of the last k values | A stable level; it lags behind a trend | One line |
| Simple exponential smoothing | A weighted average whose weights fall as the values get older | No clear trend or seasonal pattern | statsmodels `ExponentialSmoothing` |
| Holt-Winters | Smooths a level, a trend and a seasonal part separately | A trend plus a fixed season. Additive when the seasonal swings stay the same size, multiplicative when they grow with the level | statsmodels `ExponentialSmoothing(trend="add", seasonal="add", seasonal_periods=7)` |
| ARIMA(p, d, q) | AR: a combination of past values. I: differencing d times. MA: past forecast errors | One series whose pattern stays stable after differencing | statsmodels `SARIMAX(order=(p, d, q))` |
| SARIMA (p, d, q)(P, D, Q)m | ARIMA plus the same three parts at the seasonal lag m (7 for daily data with a weekly pattern, 12 for monthly data) | One series with a fixed season | statsmodels `SARIMAX(seasonal_order=(P, D, Q, m))` |
| Machine learning on lag features | A regression or gradient-boosting model on past values, rolling means, calendar and outside signals | Many related series, promotions, weather | scikit-learn, LightGBM, ML.NET |
| Neural forecasting | One network learns from many related series | Thousands of series and a lot of history | Specialised libraries |

**ARIMA in plain words.** ARIMA stands for AutoRegressive Integrated Moving Average. "Autoregressive" means the forecast is a weighted sum of the series' own past values; "moving average" here means a weighted sum of past forecast errors (not the smoothing average above); "integrated" means the model works on the differences between neighbouring values, d times, until the series is **stationary**: its statistical properties do not depend on when you look at it. A series with a trend is not stationary; the day-to-day changes often are. SARIMA adds seasonal terms, written in capital letters, at the season length m ([ARIMA models](source:fpp3-arima), [seasonal ARIMA](source:fpp3-seasonal-arima)). In statsmodels, `seasonal_order` is (P, D, Q, s), where s is the number of periods in a season ([SARIMAX reference](source:statsmodels-sarimax)).

**Exponential smoothing in plain words.** Simple exponential smoothing averages the past with weights that fall off exponentially, and suits data "with no clear trend or seasonal pattern" ([simple exponential smoothing](source:fpp3-ses)). Holt-Winters adds a smoothed trend and a smoothed seasonal part ([methods with seasonality](source:fpp3-holt-winters), [ExponentialSmoothing reference](source:statsmodels-ets)). The worked formula is in the Applied Maths section below.

The naive, seasonal naive and mean methods are meant as benchmarks rather than the method of choice ([simple forecasting methods](source:fpp3-simple)). Managed tools follow the same ladder: Azure Machine Learning's automated ML lists naive, seasonal naive, ARIMA and exponential smoothing next to regression models such as LightGBM with lag features ([AutoML forecasting methods](source:azure-automl-forecast)), and ML.NET forecasts one series with singular spectrum analysis ([ML.NET forecasting tutorial](source:mlnet-forecast)).

```python smoothing_arima.py (sketch, not run here: requires statsmodels and a pandas Series `train` with a daily index)
from statsmodels.tsa.holtwinters import ExponentialSmoothing
from statsmodels.tsa.statespace.sarimax import SARIMAX

hw = ExponentialSmoothing(train, trend="add", seasonal="add", seasonal_periods=7).fit()
sarima = SARIMAX(train, order=(1, 1, 1), seasonal_order=(1, 1, 1, 7)).fit(disp=False)
print(hw.forecast(14))        # the next two weeks
print(sarima.forecast(14))
```

### Lag and rolling features without leakage
A model with lag features turns the series into a table: one row per day, with columns built from earlier days. The rule that prevents **leakage** (the model seeing information it will not have when the forecast is made) is: **for a forecast h days ahead, every feature must use values from at least h days before the target day.** In pandas, shift first, then roll: `s.shift(7).rolling(7).mean()` is the mean of the 7 days that end a week before the target. `s.rolling(7).mean()` without the shift includes the target day itself. The program below shows what that mistake does: the test error drops to zero, which is impossible in real use.

For walk-forward validation in scikit-learn, `TimeSeriesSplit` makes successive training sets that each contain the earlier ones, with test indices always later than the training ones; its `gap` setting leaves out rows between training and test ([TimeSeriesSplit](source:sklearn-tss)). This is "evaluation on a rolling forecasting origin" ([time series cross-validation](source:fpp3-tscv)).

```python walk_forward.py (sketch, not run here: requires pandas and scikit-learn and a pandas Series `s` with a daily index)
import pandas as pd
from sklearn.ensemble import HistGradientBoostingRegressor
from sklearn.model_selection import TimeSeriesSplit

X = pd.DataFrame({"lag7": s.shift(7), "lag14": s.shift(14),
                  "mean7_lag7": s.shift(7).rolling(7).mean(),      # shift first, then roll
                  "weekday": s.index.dayofweek}).dropna()
y = s.loc[X.index]
for train_idx, test_idx in TimeSeriesSplit(n_splits=4, test_size=7).split(X):
    model = HistGradientBoostingRegressor().fit(X.iloc[train_idx], y.iloc[train_idx])
    print((model.predict(X.iloc[test_idx]) - y.iloc[test_idx]).abs().mean())   # MAE for this cut-off
```

```maths The naive forecast and its error
situation: A shop sold 10, 12 and 11 items on three days. The simplest forecast says "tomorrow will be the same as today".
find: How wrong is that simple forecast on average?
table: Day | Sold | Naive forecast (yesterday's sales) | Size of mistake
row: 1 | 10 | none | none
row: 2 | 12 | 10 | 2
row: 3 | 11 | 12 | 1
step: Mistake on day 2 | 12 − 10 = 2
step: Mistake on day 3 (forecast minus actual, to keep it positive) | 12 − 11 = 1
step: Average mistake (MAE) | (2 + 1) ÷ 2 = 1.5
result: The naive forecast is off by **1.5 items** per day on average.
why: This is the baseline every forecasting model must beat. If a complex model has an error of 1.4, it has barely earned its keep. If it has 1.6, it is worse than doing nothing clever.
try: A model's mistakes on the same two days are 1 and 1. What is its MAE, and what share better than the baseline is it?
answer: (1 + 1) ÷ 2 = 1. Improvement: (1.5 − 1) ÷ 1.5 ≈ 0.33 = 33%. The model's error is a third smaller than the baseline's.
```

### Choosing the error measure: MAE, RMSE and MAPE
- **MAE** (mean absolute error) is the average size of the miss, in the units of the series. It is easy to explain.
- **RMSE** (root mean squared error) squares each miss before averaging, so one large miss weighs much more. A method that minimises MAE forecasts the median; one that minimises RMSE forecasts the mean ([forecast accuracy](source:fpp3-accuracy)).
- **MAPE** (mean absolute percentage error) divides each miss by the actual value. It compares series of different sizes, but it is infinite or undefined when an actual value is zero, extreme when values are close to zero, assumes a meaningful zero, and puts a heavier penalty on negative errors than on positive ones (same source).
- **MASE** (mean absolute scaled error) divides the error by the training-set error of the naive or seasonal-naive forecast. A value below 1 means the method beats that baseline. The [metrics cheat sheet](page:cheat-metrics.html) puts these next to the classification measures, and [evaluating models](lesson:ml-evaluation) explains validation in general. The [forecast error calculator](calculator:forecast-error-calculator) computes all four, plus the bias, from your own actual and forecast values.

```maths When MAE, RMSE and MAPE disagree
situation: A forecast misses by 1, 1, 1 and 9 units on four days. On another product, the actual sales were 2 and 200 units, and each forecast was 1 unit too high. All numbers are made up.
find: How do MAE and RMSE treat the one big miss, and why can MAPE mislead?
step: MAE of the four misses | (1 + 1 + 1 + 9) ÷ 4 = 3
step: Square the misses and add them | 1^2 + 1^2 + 1^2 + 9^2 = 84
step: Average of the squares | 84 ÷ 4 = 21
step: RMSE is the square root | sqrt(21) ≈ 4.58
step: Percentage miss when 2 were sold | 1 ÷ 2 = 0.5
step: Percentage miss when 200 were sold | 1 ÷ 200 = 0.005
step: MAPE of the two days, in per cent | (50 + 0.5) ÷ 2 = 25.25
result: MAE says 3 and RMSE says about 4.58, because squaring makes the single miss of 9 count much more. On the second product both misses were 1 unit, yet MAPE is about 25%, driven almost entirely by the day with 2 sales.
why: Pick the measure that matches the cost. Use RMSE when big misses are what hurt, MAE when every unit counts the same, and avoid MAPE for products that sometimes sell zero or very few.
try: A third product sold 0 units on one day and the forecast was 1. What is the percentage miss for that day?
answer: 1 ÷ 0 is undefined, so MAPE cannot be computed at all. Use MAE or MASE instead.
```

## Live simulation
Forecasting is tested on time-ordered data. Compare three simple methods on one made-up series.

```sim ts Forecasting a monthly series
question: How do we test a forecast fairly, and which simple methods beat which?
watch: The line is four years of monthly values. The last year is held back: methods are fitted on the first three years and tested on the last.
watch: Compare the three methods over the same months. The miss is the average size of the gap between the forecast and what happened.
watch: Smoothing with a moving average makes the trend easier to see. It is not a forecast.
try: trend | Choose "Trend plus yearly pattern" and forecast 12 months ahead with an average miss below 3.
try: worse | Choose "Repeat the same month last year" and see it do worse than repeating the last value.
predict: A series has a clear upward trend and a yearly pattern. Over the next 12 months, which simple method should do best? | Repeat the last value | Repeat the same month last year | Trend plus yearly pattern
answer: 3 | It is the only method that follows both the trend and the yearly pattern. Repeating last year's month ignores the trend, so it falls behind a little more each year.
leaves-out: A made-up series with a known steady trend, a yearly pattern and a little noise, so the right answer is clear. Real series change character over time. One split is shown; real forecasting is tested on several time-ordered splits. The trend-and-pattern method is a plain straight-line fit plus average monthly differences.
reference: examples/sim-ai/ai.py
```

## Python example
A complete program with no packages beyond the standard library. It builds 16 weeks of made-up daily sales, forecasts the next 7 days from four cut-off dates with five methods, scores each with MAE, RMSE and MAPE, and then shows the leakage mistake:
```python forecast_baselines.py (executed 2026-12-04)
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
```

```text Output of forecast_baselines.py (executed 2026-12-04)
series: 112 days of made-up daily sales; first week [87, 90, 96, 108, 109, 128, 85]
walk-forward: cut-offs at days 84, 91, 98, 105, each forecasting the next 7 days (28 forecasts per method)
method                                   MAE   RMSE   MAPE
naive (last value)                     24.21  27.34  15.7%
seasonal naive (same day last week)     5.93   6.95   3.9%
moving average (last 7 days)           10.56  13.22   6.9%
exponential smoothing (alpha 0.3)      10.82  13.61   7.1%
linear model on lag features            4.73   5.76   3.1%
best by MAE: linear model on lag features, 20.2% lower than seasonal naive
leakage check, one day ahead: honest features MAE 4.71; adding a rolling mean that ends on the target day MAE 0.00 (too good to be true)
```
How to read it: the naive forecast fails because every cut-off falls on a Monday, so it repeats a quiet Sunday across the whole next week. Seasonal naive already captures the weekly pattern. Moving average and exponential smoothing flatten the weekly pattern into one level, so they lose to seasonal naive here. The lag model beats seasonal naive by about a fifth, because it also follows the trend. The last line is the leakage check: with a rolling mean that ends on the target day, the model can rebuild the answer exactly, so the error falls to 0.00. That perfect score is the warning sign. The data is made up, so these numbers show the method, not what you will get on real data. To build a full forecasting project with these steps, follow the [demand forecasting capstone](project:c02-forecast).

The same comparison with pandas and scikit-learn, on a year of synthetic daily sales with a rising trend and a weekend peak; the last 60 days are the test period:
```text Output of gap_topics.py timeseries (executed)
naive (yesterday)                  MAE  27.45
seasonal naive (last week)         MAE   5.93
linear model with lags + weekday   MAE   5.60
test period: 2025-11-01 to 2025-12-30 (60 days)
```
"Yesterday" fails because Friday differs from Saturday. "Same day last week" already captures the weekly pattern and is hard to beat; the model improves on it a little, which is normal.
```python lag and weekday features (excerpt)
feats = pd.DataFrame({"lag7": s.shift(7), "lag14": s.shift(14), "t": np.arange(364)}, index=days)
feats = pd.concat([feats, pd.get_dummies(days.dayofweek, prefix="dow").set_index(days).astype(float)], axis=1).dropna()
```

## .NET (C#) example
ML.NET forecasting with singular spectrum analysis (package `Microsoft.ML.TimeSeries`):
```cs Program.cs
using Microsoft.ML;
using Microsoft.ML.Transforms.TimeSeries;

var ml = new MLContext(seed: 0);
var history = LoadDailySales();                      // oldest first
IDataView data = ml.Data.LoadFromEnumerable(history);

var pipeline = ml.Forecasting.ForecastBySsa(
    outputColumnName: nameof(SalesForecast.Forecast), inputColumnName: nameof(DailySales.Sales),
    windowSize: 7, seriesLength: 56, trainSize: history.Count, horizon: 14,
    confidenceLevel: 0.95f,
    confidenceLowerBoundColumn: nameof(SalesForecast.Lower), confidenceUpperBoundColumn: nameof(SalesForecast.Upper));
var model = pipeline.Fit(data);

var engine = model.CreateTimeSeriesEngine<DailySales, SalesForecast>(ml);
var f = engine.Predict();
for (int day = 0; day < f.Forecast.Length; day++)
    Console.WriteLine($"day +{day + 1}: {f.Forecast[day]:F0} (range {f.Lower[day]:F0}–{f.Upper[day]:F0})");

static List<DailySales> LoadDailySales() => /* your data */ new();
public class DailySales { public float Sales { get; set; } }
public class SalesForecast { public float[] Forecast { get; set; } = []; public float[] Lower { get; set; } = []; public float[] Upper { get; set; } = []; }
```
Always compare this forecast's MAE with "same day last week" on the most recent weeks. The ML.NET tutorial uses the same `ForecastBySsa` call ([ML.NET forecasting tutorial](source:mlnet-forecast)); this snippet is compiled only, because it needs your data. For a complete program that runs on made-up data, chooses the window on validation days and saves the model, follow the step-by-step tutorial [Time-series forecasting in C# with ML.NET](tutorial:mlnet-time-series-forecasting).

The C# twin of `forecast_baselines.py`. It needs no packages and prints exactly the same lines as the Python program (checked by `npm run verify:cases`):
```cs ForecastBaselines.cs (C# twin of forecast_baselines.py)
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
```

## Applied Maths - Statistics
Short, optional reading. Open a topic to see the formula, what it means and worked examples. The numbers are small, made-up values chosen so you can check them by hand.

### MAE of a forecast (comparing baselines)
**Where it is used:** the MAE of "same as yesterday" and "same as last week" on the test period.

```formula Mean absolute error (MAE)
MAE = (sum of |actual - forecast|) ÷ number of forecasts
naive forecast for a day          = value of the previous day
seasonal naive forecast for a day = value of the same weekday last week
```
**In plain words:** the average size of the forecast mistake, in the units of the series (units sold).

**Example 1: naive.** Actual sales: Thu 100, Fri 120, Sat 200, Sun 190. Naive forecasts for Fri, Sat, Sun are 100, 120, 200. Mistakes: 20, 80, 10. MAE = 110 ÷ 3 = 36.7.

**Example 2: seasonal naive.** The same days last week were Fri 118, Sat 205, Sun 185. Mistakes: 2, 5, 5. MAE = 12 ÷ 3 = 4.0. Using the weekly pattern cuts the mistake from 36.7 to 4.0 in this made-up week.

### Exponential smoothing (a forecast that fades old data)
**Where it is used:** the simple smoothing method listed with the common forecasting methods.

```formula Simple exponential smoothing
new forecast = α × latest actual value + (1 - α) × old forecast
(α, "alpha", is between 0 and 1)
```
**In plain words:** the forecast moves toward the latest value. A large α reacts fast; a small α changes slowly and smooths noise.

**Example 1: α = 0.5.** Old forecast 100, latest actual 120. New forecast = 0.5 × 120 + 0.5 × 100 = 60 + 50 = 110.

**Example 2: α = 0.1.** The same numbers: 0.1 × 120 + 0.9 × 100 = 12 + 90 = 102. The forecast barely moves, which is useful when the latest value may be noise.

### Percentage improvement over a baseline
**Where it is used:** reading the lesson's MAE table honestly.

```formula Improvement
improvement = (baseline MAE - new MAE) ÷ baseline MAE
```
**In plain words:** how much of the baseline's mistake the new method removes, as a share.

**Example 1: seasonal naive against naive.** (27.45 − 5.93) ÷ 27.45 = 21.52 ÷ 27.45 = 0.784, so 78% lower error.

**Example 2: the model against seasonal naive.** (5.93 − 5.60) ÷ 5.93 = 0.33 ÷ 5.93 = 0.056, only about 6% lower. A small gain over a strong baseline is normal.

## Maths behind it
- Trend and seasonal decomposition
- Autocorrelation and lag features
- Exponential smoothing, ARIMA (time-series statistics)
- Singular spectrum analysis
- Prediction intervals (statistics)
- Error measures: MAE, RMSE, MAPE and MASE
- Differencing and stationarity (ARIMA)

## Common mistakes
- Random train/test splits, which let the model see the future.
- A rolling average that includes the day being predicted (leakage).
- Forgetting holidays and promotions, which explain many spikes.
- Using yesterday's value as a feature in a forecast made a week ahead: on the day the forecast is made, that value does not exist yet.
- Judging products that sometimes sell zero with MAPE, which is undefined or explodes near zero.
- Reporting a model without the naive and seasonal-naive baselines next to it.

## Quick check
Q: Why must the test period come after the training period?
A: In real use you only know the past; a random split leaks future information into training.

Q: What is a seasonal naive forecast?
A: Predicting each value with the value one season earlier, such as the same weekday last week.

Q: Why show a forecast range, not only one number?
A: Planners need to know the uncertainty to decide safety stock or staffing.

Q: How does a cycle differ from seasonality?
A: Seasonality repeats with a fixed, known period, such as every week or every December. A cycle rises and falls without a fixed length, such as a business cycle of a few years.

Q: Two forecasts have the same MAE, but one has a much higher RMSE. What does that tell you?
A: Its errors include a few large misses, because RMSE squares each miss before averaging. If big misses are costly, prefer the forecast with the lower RMSE.
