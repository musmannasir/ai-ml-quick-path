// Time-series forecasting in C# with ML.NET: the complete program of the tutorial
// tutorials/mlnet-time-series-forecasting. The sales data is MADE UP (a fixed generator), so every run prints the same numbers.
// Run:  dotnet run        (needs the .NET SDK; NuGet packages Microsoft.ML and Microsoft.ML.TimeSeries 6.0.0)
using System.Globalization;
using Microsoft.ML;
using Microsoft.ML.Data;
using Microsoft.ML.Transforms.TimeSeries;

CultureInfo.DefaultThreadCurrentCulture = CultureInfo.InvariantCulture;
CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

// Step 1. Make the data: 16 weeks of daily sales with a slow rise, a weekly pattern and a little noise.
// Day 0 is Monday 5 January 2026. Saturdays are busy and Sundays are quiet.
int[] pattern = { -8, -4, 0, 4, 8, 20, -20 };
uint state = 2026;
int Noise() { state = unchecked(1664525u * state + 1013904223u); return (int)(state % 13) - 6; }
var start = new DateTime(2026, 1, 5);
var lines = new List<string> { "Date,Sales" };
for (int t = 0; t < 112; t++)
    lines.Add($"{start.AddDays(t):yyyy-MM-dd},{100 + t / 2 + pattern[t % 7] + Noise()}");
File.WriteAllLines("daily-sales.csv", lines);
Console.WriteLine($"Wrote daily-sales.csv: {lines.Count - 1} days, {lines[1]} to {lines[^1]}");

// Step 2. Load the file into an IDataView, then into a list so it can be split by date.
var ml = new MLContext(seed: 1);
IDataView all = ml.Data.LoadFromTextFile<DailySales>("daily-sales.csv", hasHeader: true, separatorChar: ',');
List<DailySales> rows = ml.Data.CreateEnumerable<DailySales>(all, reuseRowObject: false).ToList();

// Step 3. Chronological split: the first 14 weeks train, the last 2 weeks test. Never shuffle a time series.
const int horizon = 14;
var train = rows.Take(rows.Count - horizon).ToList();
var test = rows.Skip(rows.Count - horizon).ToList();
float[] actual = test.Select(r => r.Sales).ToArray();
Console.WriteLine($"Train: {train.Count} days ({train[0].Date} to {train[^1].Date}); test: {test.Count} days ({test[0].Date} to {test[^1].Date})");

// Step 4. Baselines: any model must beat these to be worth keeping.
float[] naive = Enumerable.Repeat(train[^1].Sales, horizon).ToArray();                        // last value, repeated
float[] seasonal = Enumerable.Range(0, horizon).Select(i => train[train.Count - 7 + i % 7].Sales).ToArray(); // same weekday, last week

// Step 5. Configure singular spectrum analysis (SSA).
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
SalesForecast Forecast(ITransformer m) => m.CreateTimeSeriesEngine<DailySales, SalesForecast>(ml).Predict();
static double Mae(float[] a, float[] p) => a.Zip(p, (x, y) => Math.Abs(x - y)).Average();
static double Rmse(float[] a, float[] p) => Math.Sqrt(a.Zip(p, (x, y) => (x - y) * (x - y)).Average());

// Step 6. Choose the window on a validation fortnight INSIDE the training data (days 85-98), never on the test set.
var fit = train.Take(train.Count - horizon).ToList();
float[] valid = train.Skip(train.Count - horizon).Select(r => r.Sales).ToArray();
float[] validSeasonal = Enumerable.Range(0, horizon).Select(i => fit[fit.Count - 7 + i % 7].Sales).ToArray();
Console.WriteLine();
Console.WriteLine($"Choosing the window on validation days {train[fit.Count].Date} to {train[^1].Date} (seasonal naive MAE {Mae(valid, validSeasonal):F2}):");
Console.WriteLine("window  validation MAE");
int best = 0; double bestMae = double.MaxValue;
foreach (int w in new[] { 3, 7, 14, 21 })
{
    double m = Mae(valid, Forecast(Ssa(w, 42, fit.Count, horizon).Fit(ml.Data.LoadFromEnumerable(fit))).Forecast);
    Console.WriteLine($"{w,6}  {m,14:F2}");
    if (m < bestMae) { bestMae = m; best = w; }
}
Console.WriteLine($"chosen window: {best}");

// Step 7. Train on all 98 training days with the chosen window, then forecast the 14 test days.
var model = Ssa(best, 42, train.Count, horizon).Fit(ml.Data.LoadFromEnumerable(train));
SalesForecast f = Forecast(model);

// Step 8. Evaluate once on the test fortnight with MAE and RMSE.
Console.WriteLine();
Console.WriteLine("test fortnight                        MAE   RMSE");
foreach (var (name, p) in new[] { ("naive (last value)", naive), ("seasonal naive (same day last week)", seasonal), ($"ML.NET SSA (window {best})", f.Forecast) })
    Console.WriteLine($"{name,-35} {Mae(actual, p),6:F2} {Rmse(actual, p),6:F2}");
double gain = (Mae(actual, seasonal) - Mae(actual, f.Forecast)) / Mae(actual, seasonal) * 100;
Console.WriteLine(gain > 0 ? $"SSA MAE is {gain:F1}% lower than seasonal naive on this test fortnight" : $"SSA does not beat seasonal naive here (MAE {-gain:F1}% higher)");

// Step 9. The forecast with its 95% bounds for the first test week, and how many actual values fell inside the bounds.
Console.WriteLine();
Console.WriteLine("date        day  actual  forecast  lower   upper");
for (int i = 0; i < 7; i++)
    Console.WriteLine($"{test[i].Date}  {DateTime.Parse(test[i].Date):ddd}  {actual[i],6:F0}  {f.Forecast[i],8:F1}  {f.Lower[i],6:F1}  {f.Upper[i],6:F1}");
int inside = Enumerable.Range(0, horizon).Count(i => actual[i] >= f.Lower[i] && actual[i] <= f.Upper[i]);
Console.WriteLine($"actual values inside the 95% bounds: {inside} of {horizon}");

// Step 10. Save the engine (model plus its current state), load it back and check it forecasts the same.
var engine = model.CreateTimeSeriesEngine<DailySales, SalesForecast>(ml);
engine.CheckPoint(ml, "ssa-model.zip");
ITransformer loaded = ml.Model.Load("ssa-model.zip", out _);
SalesForecast again = Forecast(loaded);
bool same = again.Forecast.Zip(f.Forecast, (a, b) => Math.Abs(a - b) < 1e-4).All(x => x);
Console.WriteLine();
Console.WriteLine($"Saved ssa-model.zip ({new FileInfo("ssa-model.zip").Length / 1024} KB); loaded model gives the same forecast: {same}");

// Step 11. Production use: retrain on all 112 days and forecast the next 7 days, which have no actual values yet.
var finalModel = ml.Forecasting.ForecastBySsa(nameof(SalesForecast.Forecast), nameof(DailySales.Sales), windowSize: best, seriesLength: 42,
    trainSize: rows.Count, horizon: 7, confidenceLevel: 0.95f,
    confidenceLowerBoundColumn: nameof(SalesForecast.Lower), confidenceUpperBoundColumn: nameof(SalesForecast.Upper)).Fit(all);
SalesForecast next = Forecast(finalModel);
var last = DateTime.Parse(rows[^1].Date);
Console.WriteLine();
Console.WriteLine("Next 7 days (no actual values yet):");
for (int i = 0; i < 7; i++)
    Console.WriteLine($"{last.AddDays(i + 1):yyyy-MM-dd} {last.AddDays(i + 1):ddd}  {next.Forecast[i],6:F1}  (95% bounds {next.Lower[i]:F1} to {next.Upper[i]:F1})");

// The row read from the file. Sales is a float because ForecastBySsa needs a Single column.
public class DailySales
{
    [LoadColumn(0)] public string Date { get; set; } = "";
    [LoadColumn(1)] public float Sales { get; set; }
}

// The forecast columns: one value per future day.
public class SalesForecast
{
    public float[] Forecast { get; set; } = Array.Empty<float>();
    public float[] Lower { get; set; } = Array.Empty<float>();
    public float[] Upper { get; set; } = Array.Empty<float>();
}
