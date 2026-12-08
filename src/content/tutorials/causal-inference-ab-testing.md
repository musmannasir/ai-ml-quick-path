=== summary ===
To learn whether a change caused a result, compare what happened with what would have happened without the change, the **counterfactual**. The best way to estimate it is a randomised A/B test: a coin decides who sees the change, so both groups are alike apart from it. Report the absolute and relative effect with a 95% confidence interval, choose the sample size before the test, and judge the result against the smallest effect worth having, not only against zero. When you cannot randomise, **difference-in-differences** compares the change in a treated group with the change in a comparison group. It relies on parallel trends, an assumption that pre-launch checks can support but never prove. This guide works through a made-up checkout test and a regional feature launch in Python, with a C# twin that prints the same numbers. It also shows why a plain before/after comparison misleads.

=== body ===
## Correlation is not causation

Customers who use a new feature often buy more. That does not mean the feature made them buy more. Keen customers try new features first, and keen customers buy more anyway. A link between two things is a **correlation**. A **causal effect** is what changes when you act.

The lesson [Cause and effect, an introduction to causal inference](lesson:ml-causal) explains confounders and Simpson's paradox. This tutorial is the practical follow-up: two methods you can run on real business data, with tested code and the checks that keep you honest.

> **Note:** A positive difference between two groups, on its own, never proves that the change caused it. The design of the comparison does that work: random assignment, or a credible comparison group with checked assumptions.

## Treatment, control and the counterfactual

- **Treatment group:** the people or units that get the change (a new checkout page, a feature, a price).
- **Control group:** comparable units that do not.
- **Counterfactual:** what would have happened to the treated units without the change. You can never observe it directly, because each customer either saw the new page or did not.

Every causal method is a way to estimate the counterfactual. The control group stands in for it.

```diagram flow From question to causal estimate
note: The control group plays the part of the missing counterfactual.
- Write the question as an effect | outcome with the change against without it | input
- Pick a design | random A/B test, or a comparison group over time | process
- Estimate the effect | difference between groups, with uncertainty | model
- Check the assumptions | balance, sample size, parallel trends | warn
- Decide | is the effect real and big enough to matter? | output
```

## Confounding and selection bias

A **confounder** affects both who gets the treatment and the outcome. **Selection bias** is the common case where people choose the treatment themselves. Customers who opt in to a beta, regions picked because they were doing well, and users who stayed long enough to see a feature all make the treated group different before anything happens.

Comparing such groups mixes the effect of the change with the difference that already existed. Adjusting for measured factors helps, but it cannot fix a factor you did not record. That is why a randomised test comes first whenever it is possible.

## A randomised A/B test

In an **A/B test**, each visitor is assigned to A (control) or B (treatment) at random, for example by hashing their user id. Randomisation makes the groups alike on everything, measured or not, so the difference in outcomes estimates the causal effect of B. The [MLOps lesson](lesson:ops-mlops) shows the same idea for releasing models.

The made-up example: an online shop tests a new checkout page. The outcome is **conversion**, the share of visitors who buy.

```text Output of examples/causal-ab/causal_ab.py (executed)
A/B test, 20,000 visitors per group
  control (A):     840 of 20,000 converted = 4.20%
  treatment (B):   960 of 20,000 converted = 4.80%
  absolute effect: +0.60 percentage points; relative effect: +14.3%
```

## Absolute and relative effect

Report both, and say which is which:

- **Absolute effect:** the difference in rates, in percentage points (4.80% − 4.20% = 0.60 points).
- **Relative effect:** the absolute effect divided by the control rate (+14.3%).

```maths Absolute and relative effect of the new checkout
situation: Made-up test: 840 of 20,000 control visitors and 960 of 20,000 treatment visitors bought something.
find: The absolute and the relative effect.
step: Control conversion rate | 840 ÷ 20,000 = 0.042
step: Treatment conversion rate | 960 ÷ 20,000 = 0.048
step: Absolute effect | 0.048 − 0.042 = 0.006
step: Relative effect | 0.006 ÷ 0.042 ≈ 0.143
result: The absolute effect is 0.006, or 0.6 percentage points. The relative effect is about 14.3%.
why: "Conversion up 14%" sounds large, but on a 4.2% base it is 0.6 points. Revenue follows the absolute change, so always show it next to the relative one.
```

## Sample size and statistical uncertainty

Two groups of random visitors never convert at exactly the same rate, even with no real effect. **Statistical uncertainty** says how far chance alone could move the difference. A bigger sample means less uncertainty.

Decide the sample size **before** the test, from the smallest effect worth detecting. A common approximation for two proportions, at 95% confidence and 80% power (an 80% chance of detecting the effect if it is real), is:

```maths Visitors needed per group
situation: We expect 4.2% conversion and want to detect a rise to 4.8%. We use 1.96 for 95% confidence and 0.84 for 80% power.
find: How many visitors each group needs.
step: Variance part, one term per group | 0.042 × 0.958 + 0.048 × 0.952 = 0.085932
step: Square of the effect to detect | 0.006^2 = 0.000036
step: Visitors per group | (1.96 + 0.84)^2 × 0.085932 ÷ 0.000036 ≈ 18714
result: About 18,714 visitors per group; the program rounds up to 18,715. The test above used 20,000.
why: Smaller effects need far more data: halving the effect to detect roughly quadruples the sample. Stopping a test early because it "looks significant" breaks this plan.
deeper: The formula is the normal approximation for comparing two proportions. Experiment platforms often add corrections, for example for several metrics or for checking results repeatedly.
```

## Confidence intervals and significance

A **95% confidence interval** gives a range of effects that fit the data. The method used here is the normal approximation for proportions. It assumes independent visitors, random assignment and enough conversions in each group, which hundreds of conversions satisfy. The NIST handbook warns that this approximation may not be accurate enough for very small samples ([Confidence intervals for a proportion](source:nist-proportion-ci)).

```python causal_ab.py: interval and test (run by npm run verify:code)
se = math.sqrt(p_a * (1 - p_a) / n_a + p_b * (1 - p_b) / n_b)       # unpooled, for the interval
low, high = diff - Z95 * se, diff + Z95 * se
pooled = (conv_a + conv_b) / (n_a + n_b)
z = diff / math.sqrt(pooled * (1 - pooled) * (1 / n_a + 1 / n_b))  # pooled, for the test of no difference
```

The interval uses each group's own rate. The **z-score** tests "no difference" with the pooled rate, as in the NIST handbook's comparison of two proportions ([Comparing two proportions](source:nist-two-proportions)). A |z| above 1.96 corresponds to a two-sided p-value below 0.05, conventionally called **statistically significant**.

```maths The 95% interval for the checkout test
situation: Rates 0.042 and 0.048, each from 20,000 visitors; absolute effect 0.006.
find: The standard error and the 95% interval of the effect.
step: Standard error | sqrt(0.042 × 0.958 ÷ 20,000 + 0.048 × 0.952 ÷ 20,000) ≈ 0.00207
step: Margin | 1.96 × 0.00207 ≈ 0.00406
step: Lower end | 0.006 − 0.00406 = 0.00194
step: Upper end | 0.006 + 0.00406 = 0.01006
result: The effect is between about 0.19 and 1.01 percentage points. The program prints the same, from unrounded values.
why: Zero is outside the interval, so chance alone is an unlikely explanation. But the interval is wide: the true effect could be small or large.
```

```text Output of examples/causal-ab/causal_ab.py (executed)
  95% interval for the absolute effect: +0.19 to +1.01 points (standard error 0.207)
  z = 2.89; |z| > 1.96, so a difference this large is unlikely if B had no effect
  worthwhile effect 0.50 points: the interval includes effects below and above the worthwhile effect
```

## Practical versus statistical significance

**Statistically significant** means the effect is unlikely to be zero. **Practically significant** means the effect is big enough to matter. Set the second threshold before the test, from the business case. Here, say the new page costs enough that it pays only if it adds at least 0.5 points.

The interval runs from 0.19 to 1.01 points and contains 0.5. So the test shows a real effect, but not whether it is worth the cost. Sensible next steps: run longer for a tighter interval, or decide with the cost of being wrong in mind.

The opposite trap is a tiny test. With similar rates but only 400 visitors per group, the interval is enormous:

```text Output of examples/causal-ab/causal_ab.py (executed)
Similar rates, only 400 visitors per group
  control (A):      17 of    400 converted = 4.25%
  treatment (B):    19 of    400 converted = 4.75%
  absolute effect: +0.50 percentage points; relative effect: +11.8%
  95% interval for the absolute effect: -2.37 to +3.37 points (standard error 1.466)
  z = 0.34; |z| <= 1.96, so the data cannot rule out no effect (and does not prove no effect)
  worthwhile effect 0.50 points: the interval includes effects below and above the worthwhile effect
  this test has 400 of the 18,715 visitors per group it needs: it cannot answer the question either way
```

With 17 and 19 buyers, the normal approximation is also rough. The right conclusion is "no evidence either way". It is not "the page does not work", and it is certainly not "+11.8%".

## When you cannot randomise: difference-in-differences

Sometimes a change goes to everyone in one place at once: a feature launched in one region, a price change in one store chain. **Difference-in-differences** (DiD) compares the change over time in the treated group with the change over time in a comparison group:

```formula Difference-in-differences
effect = (treated after − treated before) − (comparison after − comparison before)
```

Cunningham's chapter writes the estimator the same way, as "four averages and three subtractions" ([Difference-in-Differences](source:mixtape-did)). The second bracket estimates what would have happened to the treated group anyway: the season, the economy, a marketing campaign that hit both groups.

The made-up example: a faster reorder feature launches in region North after week "pre 4". Region South does not get it.

```text Output of examples/causal-ab/causal_ab.py (executed)
Weekly orders per store (feature launched in North after week pre 4)
  week      pre 1  pre 2  pre 3  pre 4 post 1 post 2 post 3 post 4
  North        94     96     98    100    112    114    116    118
  South        84     86     88     90     96     98    100    102
```

```maths Difference-in-differences by hand
situation: Average weekly orders per store, four weeks before and four after the launch. North averages 97 before and 115 after. South averages 87 before and 99 after. Made-up numbers.
find: The effect of the feature on North's orders.
step: Change in North | 115 − 97 = 18
step: Change in South, the season and everything else | 99 − 87 = 12
step: Difference-in-differences | 18 − 12 = 6
result: The feature added about 6 orders per store per week, not 18.
why: Twelve of North's 18 extra orders would have come anyway, as South shows. Only the remaining 6 are credited to the feature.
```

## Why a before/after comparison misleads

```text Output of examples/causal-ab/causal_ab.py (executed)
  averages: North 97.0 -> 115.0, South 87.0 -> 99.0
  before/after in North only:        115.0 - 97.0 = +18.0 orders (misleading: includes the season)
  North vs South after launch only:  115.0 - 99.0 = +16.0 orders (misleading: includes the old gap)
  difference-in-differences:         (115.0 - 97.0) - (99.0 - 87.0) = +6.0 orders
```

Three answers from one dataset:

- **Before/after in North** (+18) credits the feature with a seasonal rise that also happened in South.
- **North against South after launch** (+16) credits the feature with a gap of 10 orders that existed before the launch.
- **DiD** (+6) removes both, if its key assumption holds.

```diagram compare Three ways to read the same launch
note: Only the comparison of changes removes both the season and the old gap between regions.
## Before/after only | bad
- North after minus North before
- Includes the season: +18
## After only | bad
- North minus South after launch
- Includes the old gap: +16
## Difference-in-differences | output
- Change in North minus change in South
- Removes both: +6
```

## Parallel trends, pre-trends and placebo checks

DiD rests on **parallel trends**: without the launch, North would have changed by the same amount as South. That statement is about North's counterfactual, so it can never be observed or tested directly. You can only look for evidence against it:

- **Pre-trends:** before the launch, did the two groups move in step?
- **Placebo test:** pretend the launch happened earlier, inside the pre-period, and estimate an "effect". A real nonzero placebo effect is a warning.

```python causal_ab.py: the placebo test (run by npm run verify:code)
placebo = (mean(north[2:4]) - mean(north[0:2])) - (mean(south[2:4]) - mean(south[0:2]))
```

```text Output of examples/causal-ab/causal_ab.py (executed)
  pre-launch trend: North +2.0 per week, South +2.0 per week
  placebo test (pretend the launch was after pre 2): estimate +0.0 orders
  similar pre-trends and a zero placebo support parallel trends; they do not prove it
```

> **Warning:** A pre-trend check that finds no difference does not prove parallel trends. Four weeks may be too few to see a difference, and something new may hit one region exactly at launch time, such as a competitor closing in North. Say what could break the assumption, and look for it.

This made-up example is built to be clean. Real data is noisy: use many stores per region, and estimate the uncertainty with a regression and standard errors clustered by store or region. The averages here show the logic, not a full analysis.

## Common experimentation mistakes

| Mistake | Why it misleads | Do this instead |
|---|---|---|
| Comparing before and after only | Seasons and trends get credited to the change | Use a control group: A/B or DiD |
| Letting users choose the treatment | Keen users differ from the rest before anything happens | Assign at random |
| Stopping when the result looks significant | Repeated looks make false positives likely | Fix the sample size first, or use a method built for repeated looks |
| Reporting only the relative effect | "+14%" hides that the change is 0.6 points | Report absolute and relative, with an interval |
| Reading "not significant" as "no effect" | A small test cannot see a real effect | Check the interval and the planned sample size |
| Checking many metrics and reporting the winner | One will look significant by chance | Choose one primary metric in advance |
| Taking a flat pre-trend as proof | Absence of evidence is not evidence | State the assumption and its threats |

## Business and software examples

- **Product:** a new onboarding flow, tested as an A/B test on new sign-ups, with 30-day retention as the primary metric.
- **Pricing:** a price change rolled out in one country first; DiD against similar countries, with a check of the pre-launch months.
- **Machine learning:** a new recommendation model served to a random 50% of users; business outcomes, not offline accuracy, decide. [Measuring models honestly](lesson:ml-evaluation) covers why offline scores can disagree with live results, and [Model versioning and a model registry](tutorial:model-versioning-and-registry) shows how to keep the old model ready if the test goes badly.
- **Operations:** a new support macro introduced in one team; DiD on resolution time against teams that did not get it yet.

For a broader, formal treatment of causal questions, [Thinking in probabilities](lesson:ml-bayes) covers the probability background, and the book *Causal Inference: What If* goes much deeper ([What If](source:whatif-book)).

## The complete program

The program as stored in the repository. The Python program and its C# twin print exactly the same lines, checked by `npm run verify:code`. Replace the made-up counts with your own data.

```python causal_ab.py (examples/causal-ab; run by npm run verify:code)
@include examples/causal-ab/causal_ab.py
```

```cs Program.cs (examples/causal-ab/dotnet; compiled and run by npm run verify:code, same output as the Python program)
@include examples/causal-ab/dotnet/Program.cs
```
