=== summary ===
A forecast error is **actual minus forecast**. Paste the actual values and the forecasts for the same periods, and the calculator returns the standard accuracy measures. **MAE** is the average size of a miss, in the units of the series. **RMSE** squares each miss first, so big misses count more. **MAPE** is the average miss as a percentage of the actual value, and it is undefined when an actual value is 0. **MASE** divides MAE by the naive forecast's average error on the training history: below 1 means smaller errors than that baseline. The **mean error** shows bias: positive means the forecasts were too low on average. For the default example (actual 14, 18, 12, 16; forecast 13, 17, 13, 14), MAE is 1.25, RMSE about 1.32, MAPE about 8.38% and MASE 0.625.

=== body ===
## How to use the calculator

1. Paste the **actual values** of the test period, in time order. Separate them with commas, spaces or new lines, and use a dot for decimals.
2. Paste the **forecasts** for the same periods, in the same order. Both lists must have the same length; the calculator says so if they do not.
3. For MASE, paste the **training history**: the values the model was fitted on, before the test period. Leave it empty if you only need MAE, RMSE and MAPE.
4. Choose the **seasonal period** m: 1 for the plain naive forecast ("same as last time"), 7 for daily data with a weekly pattern, 12 for monthly data with a yearly pattern, 4 for quarterly data.

The chart shows the history and the actual values as a solid line and the forecasts as a dashed line. The table lists the error of every test point, so you can see which points drive each measure.

## The formulas

The definitions follow *Forecasting: Principles and Practice* ([forecast accuracy](source:fpp3-accuracy)). Each error is e = actual − forecast, for n test points.

```formula Forecast accuracy measures
MAE   = (|e1| + |e2| + ... + |en|) ÷ n
MSE   = (e1² + e2² + ... + en²) ÷ n
RMSE  = square root of MSE
MAPE  = (|100 × e1 ÷ y1| + ... + |100 × en ÷ yn|) ÷ n
scale = mean of |y(t) − y(t−m)| over the training series, t = m+1 to T
MASE  = MAE ÷ scale
bias  = (e1 + e2 + ... + en) ÷ n
```

- **Units:** MAE, RMSE and the bias are in the units of the series (items, kWh, euros). MSE is in squared units, which is why RMSE is usually reported instead. MAPE is a percentage, and MASE has no unit.
- **Sign convention:** the error is actual minus forecast. A positive mean error means the forecasts were too low on average (under-forecasting); a negative one means they were too high. Some tools use forecast minus actual, so check before you compare numbers.

```maths MAE, RMSE, MAPE and bias for four quarters
situation: A shop's made-up sales for four quarters were 14, 18, 12 and 16 units. The forecasts were 13, 17, 13 and 14, so the errors (actual − forecast) are 1, 1, −1 and 2.
find: MAE, MSE, RMSE, MAPE and the mean error.
step: MAE: the average size of the misses | (1 + 1 + 1 + 2) ÷ 4 = 1.25
step: MSE: the average squared miss | (1 + 1 + 1 + 4) ÷ 4 = 1.75
step: RMSE: the square root of MSE | sqrt(1.75) ≈ 1.32
step: Percentage error, quarter 1 | 1 ÷ 14 × 100 ≈ 7.14
step: Percentage error, quarter 2 | 1 ÷ 18 × 100 ≈ 5.56
step: Percentage error, quarter 3 | 1 ÷ 12 × 100 ≈ 8.33
step: Percentage error, quarter 4 | 2 ÷ 16 × 100 = 12.5
step: MAPE: their average | (7.14 + 5.56 + 8.33 + 12.5) ÷ 4 ≈ 8.38
step: Mean error (bias) | (1 + 1 − 1 + 2) ÷ 4 = 0.75
result: MAE 1.25 units, RMSE about 1.32 units, MAPE about 8.38%, and a bias of +0.75: on average the forecasts were 0.75 units too low.
why: These are the calculator's default inputs. RMSE is above MAE because the single miss of 2 counts four times as much once squared.
```

## MASE and the training history

MAE alone does not say whether a forecast is good: an MAE of 1.25 is excellent for a series that swings by 50 and poor for one that hardly moves. MASE compares the test errors with the error of the naive or seasonal-naive forecast **on the training data**. The scale comes from the training data, not the test values ([forecast accuracy](source:fpp3-accuracy)). It is fixed before the test begins, so even a short test period gets a meaningful MASE. The naive methods themselves are explained in [simple forecasting methods](source:fpp3-simple).

```maths MASE with a seasonal period of 4
situation: The training history is two made-up years of quarterly sales: 10, 14, 8, 12, 12, 16, 10, 14. The seasonal period is 4, so each value is compared with the same quarter one year earlier. The test MAE from the example above is 1.25.
find: The seasonal-naive training error and MASE.
step: Quarter 1, second year against first | 12 − 10 = 2
step: Quarter 2 | 16 − 14 = 2
step: Quarter 3 | 10 − 8 = 2
step: Quarter 4 | 14 − 12 = 2
step: Scale: the average of those differences | (2 + 2 + 2 + 2) ÷ 4 = 2
step: MASE | 1.25 ÷ 2 = 0.625
result: MASE is 0.625: the test errors are about 62.5% of the size of the seasonal-naive errors on the training data.
why: Below 1 means the forecast does better than repeating last year's quarter did on the history. Above 1 means a one-line baseline would have done as well or better.
try: The training history is 12, 12, 12, 12 with a seasonal period of 1. What is MASE?
answer: Every difference is 0, so the scale is 0 and MASE is not defined (it would divide by zero). The calculator says so instead of showing a number.
```

The calculator does not compute MASE when the history is empty, when it has m values or fewer (there is no difference at lag m to average), or when the scale is 0 because the history repeats exactly at lag m.

## Zero, negative and near-zero values

```maths One zero in the actual values
situation: Made-up daily sales of a slow product were 0, 3, 5 and 2 units, and the forecasts were 1, 2, 5 and 3. The errors are −1, 1, 0 and −1.
find: MAE, and whether MAPE exists.
step: MAE | (1 + 1 + 0 + 1) ÷ 4 = 0.75
result: MAE is 0.75 units. MAPE is not defined: the first percentage error divides −1 by an actual value of 0.
why: Dropping the zero day would hide the very day the forecast was wrong about a product that sold nothing, so the calculator reports MAPE as undefined and keeps every point in the other measures.
```

- **Zero actual values:** MAPE divides by the actual value, so one zero makes it undefined (even when the forecast was also 0). Use MAE or MASE for series with zeros, such as slow-selling products.
- **Values near zero:** MAPE exists but is dominated by them. A miss of 1 on an actual value of 2 is 50%, while the same miss on 200 is 0.5%. The calculator adds a caution when an actual value is below a tenth of the average size.
- **Negative values:** MAE, RMSE and MASE work normally. A percentage only makes sense when zero means "nothing", as with sales; it does not for temperatures in Celsius, so the calculator adds a caution when an actual value is negative. *Forecasting: Principles and Practice* makes the same points, and adds that MAPE punishes negative errors more heavily than positive ones ([forecast accuracy](source:fpp3-accuracy)).

```diagram flow Which error measure to report
note: A guide, not a rule. Report more than one measure when readers care about different costs.
- Errors in the series' own units | MAE: every unit of miss costs the same | process
- Big misses hurt most | RMSE: squaring weights large errors more | warn
- Compare across series | MASE: scaled by the training naive error | model
- Percentages for a report | MAPE only if no zeros or near-zeros | output
```

## Assumptions and limitations

- One test period gives one set of numbers. Walk-forward validation (several cut-off dates, see [time series cross-validation](source:fpp3-tscv)) shows how stable they are.
- The measures treat every point alike. Weighted or cost-based measures (for example a stock-out costing more than overstock) need your own formula.
- Inputs are limited to 5,000 test values and 20,000 history values, each between −1,000,000,000,000 and 1,000,000,000,000. Results that would overflow are refused, never shown as "Infinity" or "NaN".
- The table shows the first 24 points; the measures always use all of them.

## Common mistakes

| Mistake | Why it misleads | Do this instead |
|---|---|---|
| Scaling MASE by the test values | The baseline then sees the answers | Use the training history only |
| Dropping zero days from MAPE | Hides the misses on quiet days | Report MAE or MASE instead |
| Comparing MSE with MAE | Squared units versus plain units | Compare RMSE with MAE |
| Reading the sign of bias backwards | Tools define the error differently | Check: here it is actual − forecast |
| Judging a model on one test week | One period can be lucky | Use walk-forward validation |
| Skipping the naive baseline | An MAE has no meaning on its own | Check that MASE is below 1 |

The [time-series lesson](lesson:ml-timeseries) explains baselines and walk-forward validation, the [ML.NET forecasting tutorial](tutorial:mlnet-time-series-forecasting) computes MAE and RMSE in C#, and [Capstone 2](project:c02-forecast) builds a full demand forecast.
