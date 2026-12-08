=== summary ===
To forecast a time series in C# with ML.NET, load the data in date order, keep the most recent days back as a test set, and train `ForecastBySsa` from the `Microsoft.ML.TimeSeries` package. Then compare its error with simple baselines such as "same day last week". This guide builds that console app from an empty folder, using 16 weeks of made-up daily sales. On this data, a window of 21 days (chosen on validation days, not on the test set) gives a test MAE of 3.91 against 6.50 for the seasonal naive baseline. A 7-day window does worse than the baseline. Every number on this page comes from a real run of the complete program.

=== body ===
## What you will build

A console program that:

1. writes a small CSV file of daily sales (made up by a fixed generator, so your numbers match this page),
2. loads it with ML.NET and splits it by date into training and test days,
3. scores two baselines,
4. chooses the main setting of singular spectrum analysis (SSA) on validation days, trains the model and forecasts the test fortnight,
5. measures the forecast with MAE and RMSE and checks its 95% confidence bounds,
6. saves the model, loads it again, and forecasts the next 7 days.

**Singular spectrum analysis (SSA)** is a forecasting method that finds the repeating shapes in a series (a trend, a weekly rhythm) by sliding a window along it, keeps the strongest shapes, and extends them into the future. You do not need its maths to use it well. You do need to set its window sensibly, and this guide shows how.

This page is about building and testing the program. For the ideas behind forecasting (trend, seasonality, walk-forward validation and the other methods), read the lesson [Time-series forecasting in machine learning](lesson:ml-timeseries) first or alongside.

```diagram flow The program, step by step
note: Each box is one section of this guide.
- Make and load data | 112 days of made-up sales in a CSV file | input
- Split by date | 98 training days, 14 test days | process
- Baselines | Last value, and same day last week | process
- Choose the window | On validation days inside the training data | model
- Train and forecast | ForecastBySsa on all 98 training days | model
- Evaluate | MAE, RMSE and 95% bounds on the test days | output
- Save and forecast ahead | Reload the model, forecast the next 7 days | output
```

## Prerequisites and package versions

- The .NET SDK. This guide was run with .NET SDK 10.0.400 on Windows; the project targets `net10.0`.
- Two NuGet packages: `Microsoft.ML` 6.0.0 and `Microsoft.ML.TimeSeries` 6.0.0 ([package page](source:nuget-mlnet-timeseries)). Both were restored and run for this page.
- No database, no GPU and no API key. The program runs in a few seconds on a laptop.
- Basic C#: classes, lists and LINQ. If you come from Python, [C# in a nutshell](lesson:s-csharp-refresher) covers what you need.

> **Note:** The [ForecastBySsa API reference](source:mlnet-ssa-api) lists package versions only up to a 5.0 preview when this guide was checked (7 December 2026). The method and its parameters are unchanged in 6.0.0: the program below compiles and runs with it.

## Create the console project

Run these commands in an empty folder. They create the project and add the two packages at the tested versions.

```text Shell (run for this guide on 7 December 2026, finished without error)
dotnet new console -n SalesForecast
cd SalesForecast
dotnet add package Microsoft.ML --version 6.0.0
dotnet add package Microsoft.ML.TimeSeries --version 6.0.0
```

Your project file then holds the two package references. The repository copy of this project (`examples/mlnet-forecasting/MlnetForecasting.csproj`) also sets `InvariantGlobalization`, so dates and decimal points print the same on every machine.

Replace the contents of `Program.cs` with the code in the steps below, or copy [the complete program](#the-complete-program-and-its-output) at the end.

## The dataset

The data is 16 weeks (112 days) of daily sales for one made-up shop, starting on Monday 5 January 2026. Each value is a base of 100, plus a slow rise of one sale every two days, plus a weekly pattern (busy Saturdays, quiet Sundays), plus a little repeatable noise. Because the noise comes from a fixed generator, every run produces the same file.

```cs Program.cs, step 1: write the data file (compiled and run by npm run verify:code)
int[] pattern = { -8, -4, 0, 4, 8, 20, -20 };
uint state = 2026;
int Noise() { state = unchecked(1664525u * state + 1013904223u); return (int)(state % 13) - 6; }
var start = new DateTime(2026, 1, 5);
var lines = new List<string> { "Date,Sales" };
for (int t = 0; t < 112; t++)
    lines.Add($"{start.AddDays(t):yyyy-MM-dd},{100 + t / 2 + pattern[t % 7] + Noise()}");
File.WriteAllLines("daily-sales.csv", lines);
```

The file has one row per day and two columns: `Date` (as text, `yyyy-MM-dd`) and `Sales`. ML.NET reads it into a class whose properties match the columns. `Sales` must be a `float`: SSA works only on a column of type `Single`.

```cs Program.cs: the input and output classes (compiled and run by npm run verify:code)
public class DailySales
{
    [LoadColumn(0)] public string Date { get; set; } = "";
    [LoadColumn(1)] public float Sales { get; set; }
}

public class SalesForecast
{
    public float[] Forecast { get; set; } = Array.Empty<float>();
    public float[] Lower { get; set; } = Array.Empty<float>();
    public float[] Upper { get; set; } = Array.Empty<float>();
}
```

`SalesForecast` has arrays because one prediction returns a value for every future day. With your own data, sort the rows by date, check that no day is missing (fill gaps on purpose, for example with zero sales for a closed day), and use one row per time step.

## Split by date, not at random

A forecast is always made from the past about the future, so the test must copy that. Keep the last 14 days as the test set and train on everything before them. Never shuffle a time series: a random split lets the model see days on both sides of the ones it is tested on.

```cs Program.cs, steps 2 and 3: load and split (compiled and run by npm run verify:code)
var ml = new MLContext(seed: 1);
IDataView all = ml.Data.LoadFromTextFile<DailySales>("daily-sales.csv", hasHeader: true, separatorChar: ',');
List<DailySales> rows = ml.Data.CreateEnumerable<DailySales>(all, reuseRowObject: false).ToList();

const int horizon = 14;
var train = rows.Take(rows.Count - horizon).ToList();
var test = rows.Skip(rows.Count - horizon).ToList();
```

```text Output of examples/mlnet-forecasting (dotnet run, executed)
Wrote daily-sales.csv: 112 days, 2026-01-05,87 to 2026-04-26,134
Train: 98 days (2026-01-05 to 2026-04-12); test: 14 days (2026-04-13 to 2026-04-26)
```

## Baselines first

A baseline is the simplest forecast you could make without any model. If ML.NET cannot beat it, the model is not worth running. Two baselines are standard ([Hyndman and Athanasopoulos](source:fpp3-accuracy) describe both):

- **Naive:** every future day equals the last known day.
- **Seasonal naive:** every future day equals the same weekday in the last known week.

```cs Program.cs, step 4: two baselines (compiled and run by npm run verify:code)
float[] naive = Enumerable.Repeat(train[^1].Sales, horizon).ToArray();                        // last value, repeated
float[] seasonal = Enumerable.Range(0, horizon).Select(i => train[train.Count - 7 + i % 7].Sales).ToArray(); // same weekday, last week
```

Their scores appear with the model's in the evaluation step below.

## Configure ForecastBySsa

`ForecastBySsa` is an extension method in the `Microsoft.ML.TimeSeries` package ([API reference](source:mlnet-ssa-api)). The program wraps it in a small function so it can try several windows.

```cs Program.cs, step 5: the SSA settings (compiled and run by npm run verify:code)
SsaForecastingEstimator Ssa(int window, int length, int trainRows, int steps) => ml.Forecasting.ForecastBySsa(
    outputColumnName: nameof(SalesForecast.Forecast),
    inputColumnName: nameof(DailySales.Sales),
    windowSize: window,          // the length of the patterns SSA looks for, in days
    seriesLength: length,        // how many recent points the model keeps in its buffer
    trainSize: trainRows,        // how many points it learns from
    horizon: steps,              // how many days to forecast
    confidenceLevel: 0.95f,
    confidenceLowerBoundColumn: nameof(SalesForecast.Lower),
    confidenceUpperBoundColumn: nameof(SalesForecast.Upper));
```

What each setting means, in plain words:

| Setting | What it controls | Rule of thumb from this guide's runs |
|---|---|---|
| `windowSize` | The length of the stretch SSA slides along the series to find repeating shapes | Make it clearly longer than the cycle you expect. For a weekly cycle, 14 or 21 days beat 7 here |
| `seriesLength` | How many of the most recent points the model keeps for forecasting | Must be greater than `windowSize`; 42 days is used here |
| `trainSize` | How many points, from the start, the model learns from | Set it to the real number of training rows (see Common errors) |
| `horizon` | How many future values one prediction returns | The number of days you need, here 14 for the test and 7 for the final forecast |
| `confidenceLevel` with the two bound columns | Adds a lower and an upper bound to every forecast value | 0.95 asks for 95% bounds. Leave the bound columns out and no bounds are computed |

Other parameters (`rank`, `maxRank`, `isAdaptive`, `shouldStabilize`) keep their defaults here. With `rank` left empty, ML.NET chooses how many shapes to keep by itself.

## Choose the window on validation days, then train

The window is the setting that matters most, and the right value depends on your data. Choosing it by looking at the test score would leak the test into your decisions, and the final score would look better than it is. So the program holds back the last 14 *training* days as validation days, tries four windows on them, and only then trains on all 98 training days with the winner. This is the same idea as the time-series validation in [scikit-learn's TimeSeriesSplit](source:sklearn-tss) and in the [forecasting textbook](source:fpp3-tscv).

```cs Program.cs, step 6: choose the window (compiled and run by npm run verify:code)
var fit = train.Take(train.Count - horizon).ToList();
float[] valid = train.Skip(train.Count - horizon).Select(r => r.Sales).ToArray();
```

```cs Program.cs, step 6: the loop over windows (compiled and run by npm run verify:code)
foreach (int w in new[] { 3, 7, 14, 21 })
{
    double m = Mae(valid, Forecast(Ssa(w, 42, fit.Count, horizon).Fit(ml.Data.LoadFromEnumerable(fit))).Forecast);
    Console.WriteLine($"{w,6}  {m,14:F2}");
    if (m < bestMae) { bestMae = m; best = w; }
}
```

```text Output of examples/mlnet-forecasting (dotnet run, executed)
Choosing the window on validation days 2026-03-30 to 2026-04-12 (seasonal naive MAE 8.07):
window  validation MAE
     3           10.34
     7           11.42
    14            4.39
    21            4.21
chosen window: 21
```

A window of 7 days is exactly one weekly cycle, and here it does worse than the seasonal naive baseline. Windows of 14 and 21 days contain the weekly shape at least twice and do much better. Then the program trains on all 98 training days with the chosen window:

```cs Program.cs, step 7: train and forecast (compiled and run by npm run verify:code)
var model = Ssa(best, 42, train.Count, horizon).Fit(ml.Data.LoadFromEnumerable(train));
SalesForecast f = Forecast(model);
```

`Forecast` creates a **time-series prediction engine** (`CreateTimeSeriesEngine`) and calls `Predict()` with no input: the engine already holds the recent history, so it returns the next `horizon` values.

## Forecast and evaluate with MAE and RMSE

Both measures compare the forecast with what really happened, in the same unit as the data (sales per day):

- **MAE (mean absolute error):** the average size of the error.
- **RMSE (root mean squared error):** squares the errors before averaging, so one big miss counts more.

To check your own numbers, paste them into the [forecast error calculator](calculator:forecast-error-calculator), which also gives MAPE, MASE and the bias.

```maths MAE and RMSE on three test days
situation: The first three test days, with the forecasts rounded to one decimal as in the table below. Actual sales were 144, 148 and 145; the forecasts were 146.4, 146.9 and 149.7.
find: The MAE and RMSE of these three forecasts.
step: Size of the day 1 error | 146.4 − 144 = 2.4
step: Size of the day 2 error | 148 − 146.9 = 1.1
step: Size of the day 3 error | 149.7 − 145 = 4.7
step: MAE: average of the sizes | (2.4 + 1.1 + 4.7) ÷ 3 ≈ 2.73
step: Sum of the squared errors | 2.4^2 + 1.1^2 + 4.7^2 = 29.06
step: Average of the squares | 29.06 ÷ 3 ≈ 9.69
step: RMSE: square root of that average | sqrt(9.69) ≈ 3.11
result: MAE 2.73 and RMSE 3.11 sales per day on these three days.
why: RMSE is larger than MAE because the one bigger miss (4.7) counts more once squared. When RMSE is much larger than MAE, a few days are badly wrong; look at them before you trust the average.
```

The program computes both for every method on all 14 test days:

```cs Program.cs, step 8: the two measures (compiled and run by npm run verify:code)
static double Mae(float[] a, float[] p) => a.Zip(p, (x, y) => Math.Abs(x - y)).Average();
static double Rmse(float[] a, float[] p) => Math.Sqrt(a.Zip(p, (x, y) => (x - y) * (x - y)).Average());
```

```text Output of examples/mlnet-forecasting (dotnet run, executed)
test fortnight                        MAE   RMSE
naive (last value)                   25.21  27.82
seasonal naive (same day last week)   6.50   7.22
ML.NET SSA (window 21)                3.91   4.75
SSA MAE is 39.8% lower than seasonal naive on this test fortnight
```

On this made-up series and this one fortnight, SSA beats both baselines. That is one test period on clean synthetic data: with real sales, check several periods (walk-forward validation) before you trust a gain, and expect the gap to be smaller.

## Confidence bounds

Because the estimator was given the two bound columns, every forecast comes with a lower and an upper value at the 95% level.

```text Output of examples/mlnet-forecasting (dotnet run, executed)
date        day  actual  forecast  lower   upper
2026-04-13  Mon     144     146.4   140.2   152.6
2026-04-14  Tue     148     146.9   140.7   153.2
2026-04-15  Wed     145     149.7   143.5   155.9
2026-04-16  Thu     157     159.5   153.3   165.7
2026-04-17  Fri     162     163.7   157.5   169.9
2026-04-18  Sat     165     171.7   165.5   177.9
2026-04-19  Sun     138     129.9   123.6   136.3
actual values inside the 95% bounds: 11 of 14
```

If the bounds were truly 95%, about 13 of 14 actual values would fall inside them on average. Here 11 of 14 did, so the bounds are somewhat too narrow for this series. Treat them as a rough guide to uncertainty, and count how often real values fall inside them before you use them for decisions such as safety stock.

## Save and load the model

A forecasting engine holds the model *and* the recent history it forecasts from. `CheckPoint` saves both to a file; `ml.Model.Load` reads it back.

```cs Program.cs, step 10: save, load and compare (compiled and run by npm run verify:code)
var engine = model.CreateTimeSeriesEngine<DailySales, SalesForecast>(ml);
engine.CheckPoint(ml, "ssa-model.zip");
ITransformer loaded = ml.Model.Load("ssa-model.zip", out _);
SalesForecast again = Forecast(loaded);
```

```text Output of examples/mlnet-forecasting (dotnet run, executed)
Saved ssa-model.zip (2 KB); loaded model gives the same forecast: True
```

In a real application you would train on a schedule, save the file, and load it in the service that answers forecast requests. The lesson [Serving a model as an API](lesson:ops-serving) shows that pattern.

## Forecast the future

For the real forecast, retrain on all 112 days (training and test) with the chosen window, and ask for the next 7 days. These have no actual values yet, so the only check is the one you ran before: the method beat the baselines on held-back days.

```cs Program.cs, step 11: retrain on all days and forecast a week ahead (compiled and run by npm run verify:code)
var finalModel = ml.Forecasting.ForecastBySsa(nameof(SalesForecast.Forecast), nameof(DailySales.Sales), windowSize: best, seriesLength: 42,
    trainSize: rows.Count, horizon: 7, confidenceLevel: 0.95f,
    confidenceLowerBoundColumn: nameof(SalesForecast.Lower), confidenceUpperBoundColumn: nameof(SalesForecast.Upper)).Fit(all);
SalesForecast next = Forecast(finalModel);
```

```text Output of examples/mlnet-forecasting (dotnet run, executed)
Next 7 days (no actual values yet):
2026-04-27 Mon   154.4  (95% bounds 148.2 to 160.6)
2026-04-28 Tue   152.6  (95% bounds 146.4 to 158.9)
2026-04-29 Wed   157.9  (95% bounds 151.7 to 164.1)
2026-04-30 Thu   166.9  (95% bounds 160.6 to 173.1)
2026-05-01 Fri   167.0  (95% bounds 160.8 to 173.3)
2026-05-02 Sat   179.4  (95% bounds 173.2 to 185.7)
2026-05-03 Sun   141.6  (95% bounds 135.2 to 148.0)
```

The forecast keeps the weekly shape (a busy Saturday, a quiet Sunday) and the slow rise.

## Common errors and troubleshooting

Each message below was produced on purpose with ML.NET 6.0.0 for this guide.

| Symptom | Cause | Fix |
|---|---|---|
| `Schema mismatch for feature column 'Sales': expected Single, got Double` | The input property is a `double` | Declare `Sales` as `float` |
| `The input size for training should be greater than twice the window size.` | `trainSize` is not more than twice `windowSize` (for example window 50 with 98 training rows) | Use a smaller window or more training data |
| `The series length should be greater than the window size.` | `seriesLength` is not larger than `windowSize` | Raise `seriesLength` (42 is used here) |
| `Can't bind the IDataView column 'Forecast' of type 'Vector<Single, 14>' ...` (shown with your column name) | The output property is a single `float` | Make the forecast and bound properties `float[]` |
| No error, but the model learns from fewer rows than you think | `trainSize` larger than the number of rows is accepted without a warning | Pass the real row count, as the program does with `train.Count` |
| Forecast is a flat line, or worse than seasonal naive | The window is too short to contain the cycle (7 days for a weekly cycle here) | Try windows of two or three cycles and choose on validation days |
| Dates or decimals parse wrongly on another machine | Culture settings differ | Use `yyyy-MM-dd` dates and invariant culture, as the program does |

## Limitations and next steps

- **Made-up data.** The series is clean: one shop, one product, a steady weekly rhythm and small noise. Real sales have holidays, promotions, stock-outs and missing days, and SSA does not take outside information such as a planned promotion.
- **One test period.** The 39.8% gain comes from one fortnight. Use walk-forward validation over several cut-offs, as in the [forecasting lesson](lesson:ml-timeseries), before you report a gain.
- **One series at a time.** SSA forecasts one series. For many products or stores, you train one model per series or move to a feature-based model with lag features; the capstone [Store demand forecasting](project:c02-forecast) takes that route.
- **Bounds are approximate.** Here they were too narrow (11 of 14 inside the 95% bounds).

Next steps: run walk-forward validation over four cut-offs, add a model with lag and calendar features (the lesson's linear model on lag features is a good start), and compare the three on the [metrics cheat sheet](page:cheat-metrics.html) measures. Microsoft's own [bike rental tutorial](source:mlnet-forecast) and its [code sample](source:mlnet-forecast-sample) apply the same method to a public dataset stored in a database.

## The complete program and its output

The whole program, as it is stored in the repository and run by `npm run verify:code`. It writes `daily-sales.csv` and `ssa-model.zip` into the folder it runs in.

```cs Program.cs (examples/mlnet-forecasting; compiled and run by npm run verify:code)
@include examples/mlnet-forecasting/Program.cs
```

```text Output of examples/mlnet-forecasting (dotnet run, executed)
Wrote daily-sales.csv: 112 days, 2026-01-05,87 to 2026-04-26,134
Train: 98 days (2026-01-05 to 2026-04-12); test: 14 days (2026-04-13 to 2026-04-26)

Choosing the window on validation days 2026-03-30 to 2026-04-12 (seasonal naive MAE 8.07):
window  validation MAE
     3           10.34
     7           11.42
    14            4.39
    21            4.21
chosen window: 21

test fortnight                        MAE   RMSE
naive (last value)                   25.21  27.82
seasonal naive (same day last week)   6.50   7.22
ML.NET SSA (window 21)                3.91   4.75
SSA MAE is 39.8% lower than seasonal naive on this test fortnight

date        day  actual  forecast  lower   upper
2026-04-13  Mon     144     146.4   140.2   152.6
2026-04-14  Tue     148     146.9   140.7   153.2
2026-04-15  Wed     145     149.7   143.5   155.9
2026-04-16  Thu     157     159.5   153.3   165.7
2026-04-17  Fri     162     163.7   157.5   169.9
2026-04-18  Sat     165     171.7   165.5   177.9
2026-04-19  Sun     138     129.9   123.6   136.3
actual values inside the 95% bounds: 11 of 14

Saved ssa-model.zip (2 KB); loaded model gives the same forecast: True

Next 7 days (no actual values yet):
2026-04-27 Mon   154.4  (95% bounds 148.2 to 160.6)
2026-04-28 Tue   152.6  (95% bounds 146.4 to 158.9)
2026-04-29 Wed   157.9  (95% bounds 151.7 to 164.1)
2026-04-30 Thu   166.9  (95% bounds 160.6 to 173.1)
2026-05-01 Fri   167.0  (95% bounds 160.8 to 173.3)
2026-05-02 Sat   179.4  (95% bounds 173.2 to 185.7)
2026-05-03 Sun   141.6  (95% bounds 135.2 to 148.0)
```
