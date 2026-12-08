---
id: ml-algorithms
title: "Machine learning algorithms: types, comparison and how to choose"
module: ml
level: Intermediate
minutes: 90
maths: basic arithmetic
goal: Explain in plain words how linear models, k-nearest neighbours, decision trees, random forests, gradient boosting, support vector machines, naive Bayes and clustering work, and choose between them by problem type, data size, explainability and accuracy.
prereqs: ml-regression, ml-classification
reviewed: 2026-11-02
updated: 2026-12-04
evidence: A cross-validated comparison of at least four algorithms on one dataset, with your choice explained by accuracy, speed and explainability.
code: Python executed 2026-11-02 (examples/ai-extras/ai_extras.py algos, gap_topics.py svm); technique snippets added 2026-11-05, run by npm run verify:code 2026-12-07
---
## In plain words
A **machine learning algorithm** is a method that learns a rule from examples and then applies the rule to new data. **In short:** first name the kind of problem, then start with the simplest algorithm that fits it, and keep a more complex one only if it beats the simple one on the same validation folds. On tables of data, gradient-boosted trees are usually the most accurate; logistic or linear regression is the baseline and the easiest to explain. You do not need dozens of algorithms: the nine below cover most industry work with tables of data.

**Three kinds of learning:**
- **Supervised learning:** every example comes with the right answer, called a **label**. **Classification** predicts a category (fraud or not fraud, which product type). **Regression** predicts a number (a price, next week's demand). Most algorithms in this lesson do both: there is a random forest classifier and a random forest regressor.
- **Unsupervised learning:** there are no labels, and the algorithm finds structure on its own, such as groups of similar customers (**clustering**) or unusual records. See [unsupervised learning](lesson:ml-unsupervised) and [clustering in depth](lesson:ml-clustering).
- **Reinforcement learning:** an agent learns by trial and error from rewards, such as a program learning to play a game. See [reinforcement learning](lesson:dl-rl).

| Algorithm | Task | How it works in one sentence | Scale the features? | Easy to explain? | Good at | Watch out |
|---|---|---|---|---|---|---|
| Linear / logistic regression | Regression / classification | Adds up weighted features | Helps; needed with regularisation | Yes: one weight per feature | Fast baseline, any data size | Only straight-line patterns unless you add features |
| k-nearest neighbours | Both | Copies the answer of the most similar stored examples | Yes | Partly: "these cases were similar" | Small data, few columns, no training | Slow predictions on big data; weak with many columns |
| Decision tree | Both | A flowchart of yes/no questions | No | Yes, while it is shallow | Rules that people must read | Overfits; a small change in the data can change the whole tree |
| Random forest | Both | Averages many trees, each trained on a random sample of rows and columns | No | Partly (feature importance) | Robust default with little tuning | Bigger model, slower predictions |
| Gradient boosting (HistGradientBoosting, XGBoost, LightGBM, CatBoost) | Both | Adds trees one by one, each correcting the errors so far | No | Partly (feature importance) | Usually the most accurate on tables | Needs tuning and early stopping |
| Support vector machine | Mostly classification | Draws the boundary with the widest gap between classes | Yes | Hard with curved (kernel) boundaries | Small and medium data | Training cost grows fast with the number of rows; no direct probabilities |
| Naive Bayes | Classification | Combines how likely each word or value is in each class | No (it uses counts) | Partly | Very fast text baseline | Its probabilities are poorly calibrated |
| k-means | Clustering (no labels) | Moves k centres until each point sits near its centre | Yes | Partly: each group has a centre | Round groups, large data | You must choose k |
| DBSCAN | Clustering (no labels) | Groups dense areas and marks lonely points as noise | Yes | Partly | Odd-shaped groups and outliers | Its two settings depend on the data |

The table is this guide's summary. The scikit-learn documentation supports its main warnings: decision trees can overfit and "can be unstable" ([Decision trees](source:sklearn-tree)); support vector machines are not scale invariant, their cost grows quickly with the number of training rows, and they give no direct probabilities ([Support vector machines](source:sklearn-svm)); naive Bayes is a decent classifier but its probability outputs "are not to be taken too seriously" ([Naive Bayes](source:sklearn-nb)); nearest-neighbour methods store the training data and lose power with many columns ([Nearest neighbours](source:sklearn-neighbors)); and k-means needs the number of clusters, while DBSCAN looks for dense areas ([Clustering](source:sklearn-clustering)).

For images, audio and free text, **neural networks** (Part 4) usually win. For tables, a 2022 benchmark study found that tree-based models remained state of the art on medium-sized data of about 10,000 rows, ahead of deep learning ([Grinsztajn, Oyallon and Varoquaux, 2022](source:tabular-trees-paper)). "Usually" is the honest word: test on your own data. The one-page [algorithm chooser cheat sheet](page:cheat-algorithms.html) repeats the key rules, and the deeper lessons cover [linear models](lesson:ml-linear-deeper), [trees and boosting](lesson:ml-trees-more) and [comparing models fairly](lesson:ml-model-compare).

```diagram compare Linear models, nearest neighbours and naive Bayes
## Linear / logistic regression | process
- Adds up weighted features
- Fast and explainable
- Only straight-line patterns
## k-nearest neighbours | input
- Copies the most similar past examples | Takes their answer
- No training, but slow on big data
## Naive Bayes | store
- Counts words or values in each class | How often each one appears
- Very fast text baseline
```

```visual Three nearest neighbours vote on a new point
file: knn-vote
alt: A scatter of circles and squares with a new diamond-shaped point in the middle. A dashed circle around the new point contains its three nearest neighbours: two circles and one square. The two circles outvote the square, so the new point is labelled a circle.
caption: k-nearest neighbours with k = 3: find the three closest known points and let them vote. There is no training step.
```

```diagram compare Three ways to use decision trees
## Decision tree | process
- A flowchart of yes/no questions
- Very explainable, overfits easily
## Random forest | model
- Averages many trees trained on random samples
- Robust default
## Gradient boosting | output
- Builds trees one by one
- Each fixes the last one's mistakes
- Usually the most accurate on tables
```

```visual A decision tree as a game of questions
file: decision-tree-questions
alt: A small tree. The top question is: has the person missed a payment before? If yes, decline the loan. If no, ask: is income above 30,000? If yes, approve the loan; if no, decline it. The example is made up.
caption: A decision tree is a flowchart of yes/no questions that ends in an answer. A random forest averages many such trees.
```

```diagram compare Support vector machine: the widest gap
note: Needs scaled features. It suits small and medium data and is slow on large data.
## Many lines could separate the classes | warn
- Some lines sit very close to one class
## The support vector machine picks one | output
- The boundary with the widest gap | Between the classes
```

```visual The widest margin and its support vectors
file: svm-margin
alt: Circles on one side and squares on the other, with a solid boundary line between them and two dashed lines marking the margin. The points closest to the line are circled and called support vectors. Text says a soft margin, set by C, lets some points sit on the wrong side.
caption: A support vector machine picks the boundary with the widest gap between the classes; the closest points are the support vectors.
```

```diagram matrix Which algorithm family for which data
x: Tables of data | Images, audio, free text
y: Usually best | Strong simple baseline
- Gradient boosting | Usually wins on tables | output
- Neural networks (Part 4) | Usually win here | model
- Linear / logistic regression | Fast and explainable | process
- Naive Bayes for text | Very fast text baseline | process
```

## Real-world example
An insurer predicts claim fraud. Gradient boosting is most accurate, but regulators require clear reasons for decisions, so the insurer uses logistic regression for the decision and the boosted model to discover useful features, then explains decisions with reason codes.

```diagram compare Insurer's two models
note: Matches the paragraph above: accuracy and explainability pull in different directions.
## Gradient boosting | model
- Most accurate
- Used to discover useful features
## Logistic regression | output
- Clear reasons, as regulators require
- Makes the decision, with reason codes
```

## How it works
1. Start with a simple baseline (logistic or linear regression).
2. Try a random forest and a gradient-boosting model.
3. Compare them with the same cross-validation folds and the same metric.
4. Weigh accuracy against speed, memory and explainability.
5. Tune the best one or two (see [Improving models](lesson:ml-improve)).

```diagram flow Choosing an algorithm
- Simple baseline | Logistic or linear regression | process
- Try stronger models | Random forest and gradient boosting | model
- Compare fairly | Same cross-validation folds, same metric | process
- Weigh the trade-offs | Accuracy, speed, memory, explainability | warn
- Tune the best one or two | See the lesson on improving models | output
```

### Decision guide: which algorithm to try first
These are this guide's rules of thumb, not laws. Each one tells you where to start; cross-validation on your own data decides. scikit-learn publishes a similar flowchart, [Choosing the right estimator](source:sklearn-map).

| Your situation | Start with | Then compare with |
|---|---|---|
| Every decision must be explained and audited (credit, insurance, medicine) | Logistic regression, or a shallow decision tree | Gradient boosting. Keep the simple model if the gap is inside the spread across folds |
| A table of data with thousands to millions of rows and mixed columns | Gradient boosting (HistGradientBoosting or LightGBM) | A random forest, which needs less tuning |
| A small table (hundreds of rows) | Regularised linear or logistic regression, or a random forest | A support vector machine, which is affordable at this size. Use cross-validation, not one split |
| Many missing values | HistGradientBoosting, which handles missing values itself | Other models after filling the gaps (imputation) |
| Short texts with little computing power | Naive Bayes or logistic regression on word counts | A pretrained language model (Part 5) |
| Images, audio or long free text | A neural network, usually a pretrained one (Part 4) | |
| No labels, and you want groups | k-means if the groups are round and you can choose k | DBSCAN for odd shapes and outliers. Ask a domain expert whether the groups make sense |
| The answer is a reward that comes after actions | Reinforcement learning | |
| Predictions must run in microseconds on a small device | A linear model or a small tree | Measure the speed on the real device |

The row on missing values comes from the scikit-learn guide, which says the histogram-based models "have built-in support for missing values" and can be orders of magnitude faster than plain gradient boosting beyond tens of thousands of rows ([Ensembles](source:sklearn-ensemble)). ML.NET gives similar advice for C#: linear trainers are fast and cheap, while tree trainers are generally more accurate but need more resources ([How to choose an ML.NET algorithm](source:mlnet-choose)).

```maths Is the stronger model really better?
situation: In the Python example below, five-fold cross-validation gives logistic regression 0.867 accuracy with a spread of 0.034 across folds, and the random forest 0.907 with a spread of 0.016. The data is made up.
find: Is the random forest's lead larger than the fold-to-fold wobble?
step: Gap between the two means | 0.907 − 0.867 = 0.04
step: Compare the gap with the larger spread | 0.04 ÷ 0.034 ≈ 1.18
step: Gap between k-nearest neighbours and the random forest | 0.908 − 0.907 = 0.001
step: Compare that gap with the random forest's spread | 0.001 ÷ 0.016 ≈ 0.06
result: The forest beats logistic regression by more than one full spread, a real lead on this curved data. k-nearest neighbours and the forest differ by about a twentieth of a spread: a tie.
why: Choosing an algorithm is a comparison. A lead smaller than the spread across folds is noise, so pick the simpler, faster or easier-to-explain model.
caution: One spread is a rough guide, not a statistical test. With few folds or a small gap, repeat the cross-validation with other random splits before deciding.
```

```maths Distance between two examples (k-nearest neighbours)
situation: Each customer is described by two numbers: visits per month and items per visit. A known customer is (1, 2). A new customer is (4, 6). The k-nearest-neighbours method needs to know how far apart they are.
find: What is the straight-line distance between the two customers?
step: Difference in visits | 4 − 1 = 3
step: Difference in items | 6 − 2 = 4
step: Square both differences and add them | 3^2 + 4^2 = 25
step: Take the square root | sqrt(25) = 5
result: The two customers are **5** units apart.
formula: distance = square root of (sum of squared differences)
why: k-nearest neighbours predicts by looking at the closest known examples. "Closest" means the smallest distance by this sum. The same idea of distance is used in clustering and in searching embeddings.
caution: If one column is measured in thousands and another in single units, the big column decides the distance alone. Scale the columns first (see the feature engineering lesson).
try: A third customer is (4, 2). How far is it from the known customer (1, 2), and which of the two is the nearer neighbour?
answer: Differences: 4 − 1 = 3 and 2 − 2 = 0. Distance: sqrt(9 + 0) = 3. That is smaller than 5, so (4, 2) is the nearer neighbour.
```

### Related concepts
Other problem types you will meet in industry:
- **Uplift modelling**: predicts who will change behaviour *because of* an action (for example a discount), not just who will buy. It needs data from an experiment with a control group.
- **Survival analysis**: predicts *when* something will happen (a customer leaves, a machine fails), handling cases where it has not happened yet.
- **Causal inference**: methods for estimating the effect of an action from data, beyond correlation. A/B tests are the simplest and most reliable form.
- **Ranking (learning to rank)**: ordering items such as search results; used in search engines and recommenders.

```diagram compare Other problem types in industry
## Uplift modelling | model
- Who changes behaviour because of an action
- Needs a control group
## Survival analysis | process
- When something will happen
- Handles cases not yet happened
## Causal inference | output
- Effect of an action, beyond correlation
- A/B tests are the simplest form
## Ranking | input
- Orders items such as search results
- Used in search and recommenders
```

#### Bagging (many models, one vote)
**Bagging** means "bootstrap aggregating". You train many models, each on its own random re-sample of the data, then let them vote (for classes) or average (for numbers). A **bootstrap sample** is a new data set of the same size, made by picking rows at random *with replacement*: a row that was picked goes back in the bag and can be picked again. Everyday example: ask five friends to guess how many sweets are in a jar. Each friend sees only a handful of sweets, so each guess is a little off in its own way. The average of the five guesses is usually closer than a single guess. A random forest is bagging with decision trees (plus random choice of columns).

```diagram flow Bagging: re-sample, train, combine
note: Each model sees a different random re-sample of the same data.
- Training data | All rows | input
- Random re-samples | Pick rows with replacement, many times | process
- One model per sample | Each model learns slightly different quirks | model
- Vote or average | Classes vote; numbers are averaged | output
```

```visual Three trees voting
file: forest-vote
alt: Three small decision trees, each trained on a different random re-sample. Trees 1 and 3 vote yes and tree 2 votes no. The forest answer is yes, two votes to one.
caption: A random forest trains many different trees and lets them vote. The three trees here are a made-up example.
```

```anim Watch bagging vote
scene: bagging
scenario: Three models vote | one is wrong | ok
step: Re-sample | Pick rows at random with replacement, three times.
step: Train | One model per sample.
step: Answer | Two say yes, one says no.
step: Vote | Yes wins; the wrong model is outvoted.
note: Made-up rows and answers.
```

#### Entropy and information gain (a second way to measure a mixed group)
A decision tree asks yes/no questions so that each answer leaves groups that are less mixed. The Applied Maths section shows one way to measure "mixed", Gini impurity. The other common way is **entropy**: a number that is 0 for a group with only one class and highest (1 for two classes) for an even mix. The **information gain** of a question is the entropy before the question minus the average entropy of the groups after it, weighted by group size. The tree picks the question with the largest gain. Both measures usually pick similar questions, so this is a detail you can try in the simulation below.

```maths Entropy and information gain of one split
situation: A group of 10 emails has 5 spam and 5 not spam. A question ("does it contain the word free?") splits it into two groups of 5: one with 4 spam and 1 not spam, the other with 1 spam and 4 not spam. The numbers are made up. Entropy in bits uses the base-2 logarithm; the two values needed are taken from a calculator: −log2(0.8) is about 0.322 and −log2(0.2) is about 2.322.
find: How much does the question reduce the mix (the information gain)?
step: Entropy of the 5 and 5 group, which is the most mixed | 0.5 × 1 + 0.5 × 1 = 1
step: Entropy of a 4 and 1 group (and, in the same way, a 1 and 4 group) | 0.8 × 0.322 + 0.2 × 2.322 = 0.722
step: Average entropy after the question, weighted by group size | (5 × 0.722 + 5 × 0.722) ÷ 10 = 0.722
step: Information gain is the drop | 1 − 0.722 = 0.278
result: The question gives an information gain of about **0.278** bits.
formula: entropy = − sum of (share × log2 of share); gain = entropy before − weighted entropy after
why: A tree tries every possible question and keeps the one with the highest gain, so each step makes the groups as pure as it can. Gini impurity does the same job with a simpler calculation: here the Gini of the 4 and 1 group is 1 − (0.8^2 + 0.2^2) = 0.32, down from 0.5.
caution: A tree that keeps splitting until every group is pure memorises the training data, so limit its depth (see the simulation).
try: A question splits the 5 and 5 group into one group of 5 spam and one group of 5 not spam. What is the information gain?
answer: Each new group has only one class, so its entropy is 0. The weighted entropy after is 0, and the gain is 1 − 0 = 1, the largest possible here.
```

```diagram flow Choosing a split by information gain
- Group before the question | Measure its entropy | input
- Try a possible question | Split the group in two | process
- Measure the two new groups | Weighted average of their entropy | process
- Gain is before minus after | Larger means purer groups | model
- Keep the question with the largest gain | Repeat on each new group | output
```

#### Support vector machine: the soft margin and the setting C
A support vector machine puts the boundary where the gap between the classes is widest. Real data rarely allows a perfectly clean gap: a few points sit on the wrong side or very close to the line. A **soft margin** lets some points break the rules, at a price. The setting **C** is that price. A **small C** is cheap: the model accepts some mistakes and keeps a wide gap, which usually generalises better and can underfit. A **large C** is expensive: the model works hard to classify every training point, the gap becomes narrow, and it can overfit to noise. Choose C on a validation set, as with any setting.

```diagram compare The setting C in a support vector machine
note: Both choose a boundary; they differ in how much they punish a point on the wrong side.
## Small C | process
- Wide gap, some points allowed on the wrong side
- Simpler boundary; may underfit
## Large C | warn
- Narrow gap, almost no mistakes allowed
- Follows the training points closely; may overfit
```

#### Naive Bayes, worked by hand
**Naive Bayes** gives each class a score and picks the highest. A class score is how common the class is, multiplied by how likely each word is within that class. It is **naive** because it treats the words as independent clues, as if seeing "free" told you nothing about whether "meeting" also appears. That is not true of real text, yet the method often works well as a fast baseline.

```maths Naive Bayes on two words
situation: Among 10 past emails, 5 were spam and 5 were not. The word "free" appeared in 4 of the 5 spam emails and in 1 of the 5 other emails. The word "meeting" appeared in 1 of the 5 spam emails and in 3 of the 5 other emails. A new email contains both "free" and "meeting". The counts are made up.
find: Is the new email more likely spam or not spam?
step: Spam score: how common spam is, times how common each word is in spam | 0.5 × 0.8 × 0.2 = 0.08
step: Not-spam score, built the same way | 0.5 × 0.2 × 0.6 = 0.06
step: Add the two scores | 0.08 + 0.06 = 0.14
step: Turn the spam score into a share | 0.08 ÷ 0.14 ≈ 0.571
result: The email is spam with a chance of about **57%** (and 43% not spam).
formula: score(class) = share of the class × chance of word 1 in the class × chance of word 2 in the class
why: The independence assumption lets the model multiply one simple count per word, so it trains in a single pass and works with thousands of words.
caution: A word never seen in a class would make its score 0. Real implementations add a small count to every word (smoothing) to avoid that.
try: The new email contains only "meeting". What are the two scores?
answer: Spam: 0.5 × 0.2 = 0.1. Not spam: 0.5 × 0.6 = 0.3. So this email looks like not spam.
```

```diagram flow Naive Bayes: score each class, pick the highest
- Share of each class | How common spam and not spam are | input
- Chance of each word in each class | From counts in past examples | store
- Multiply them per class | Treat the words as independent clues | process
- Compare the scores | Convert to shares if you want chances | model
- Pick the highest | The predicted class | output
```

## Live simulation
Four of the algorithms in this lesson, side by side on the same made-up points. Each is written out in the page, so you can change the data, change one setting, and see the decision boundary and the accuracy change.

```sim sup Supervised algorithms on the same points
question: Does one algorithm win on every kind of data?
watch: The background colour is what the chosen algorithm predicts at each place. Filled points were used for learning, hollow points are kept back to test.
watch: Change the pattern in the data and read the table: the best algorithm changes.
watch: With the decision tree chosen, switch between Gini impurity and entropy. The two measures usually draw nearly the same boundary.
watch: Push the main setting (k, or tree depth) to an extreme. Training accuracy goes up while test accuracy can go down.
try: moons | On the two-moons data, find an algorithm and a setting that reach at least 90% on the test points.
try: overfit | Make the training accuracy 100% while the test accuracy is at least 5 points lower. A small k or a deep tree will do it.
try: line | On the circle-in-a-ring data, show that logistic regression stays under 75% on the test points.
predict: On the circle-inside-a-ring data, which algorithm will do worst? | k-nearest neighbours | Logistic regression | Decision tree | Naive Bayes
answer: 2 | Logistic regression draws one straight boundary, and no straight line separates a circle from the ring around it. Here it gets about 52%, no better than guessing.
leaves-out: There are 100 learning points and 60 test points in two dimensions, so the pictures are clear. Real data has many more columns, and the settings are normally chosen with a separate validation set and cross-validation, not by looking at the test points. Other algorithms from this lesson (boosting, support vector machines) are not included.
reference: examples/sim-supervised/algorithms.py
```

## Python example
Five algorithms on curved, overlapping synthetic data ("two moons"), 5-fold cross-validation:
```text Output of ai_extras.py algos (executed)
logistic regression      accuracy 0.867 (+/- 0.034)
k-nearest neighbours     accuracy 0.908 (+/- 0.009)
decision tree (depth 5)  accuracy 0.892 (+/- 0.021)
random forest            accuracy 0.907 (+/- 0.016)
gradient boosting        accuracy 0.893 (+/- 0.019)
```
Logistic regression can only draw a straight line, so it trails on curved data. The others are within about 1.5 points of each other, which is inside the spread: no clear single winner.

Support vector machines on two rings of points, and why scaling matters:
```text Output of gap_topics.py svm (executed)
linear kernel  accuracy 0.543
RBF kernel     accuracy 1.000
badly scaled feature: without scaling 0.808, with StandardScaler 1.000
support vectors used: 39 of 400 points
```
```python compare models fairly
for name, model in models.items():
    s = cross_val_score(model, X, y, cv=5)          # same folds, same metric for every model
    print(f"{name:<24} accuracy {s.mean():.3f} (+/- {s.std():.3f})")
```

### More techniques in Python: bagging
A tiny bagging demo with plain numpy: each "model" is just the mean of its own bootstrap sample (a stand-in for a real model, to show the idea).
```python bagging_demo.py (run by npm run verify:code, 2026-12-07)
import numpy as np

rng = np.random.default_rng(0)
data = np.array([10, 12, 11, 13, 9, 14, 8, 12, 11, 10])   # ten made-up values

estimates = []
for _ in range(5):                                         # five "models"
    sample = rng.choice(data, size=len(data), replace=True)  # bootstrap: pick with replacement
    estimates.append(sample.mean())                        # each model learns from its own sample

print("each model says:", estimates)
print("bagged answer (the average):", np.mean(estimates))  # combine by averaging
# For classes, count the votes instead: np.bincount(votes).argmax()
```

## .NET (C#) example
Compare several ML.NET trainers with cross-validation (packages `Microsoft.ML`, `Microsoft.ML.FastTree`, `Microsoft.ML.LightGbm`):
```cs Program.cs
using Microsoft.ML;

var ml = new MLContext(seed: 0);
IDataView data = ml.Data.LoadFromTextFile<Row>("moons.csv", hasHeader: true, separatorChar: ',');
var prep = ml.Transforms.Concatenate("Features", nameof(Row.X1), nameof(Row.X2))
    .Append(ml.Transforms.NormalizeMeanVariance("Features"));

var trainers = new (string Name, IEstimator<ITransformer> Trainer)[]
{
    ("logistic regression", ml.BinaryClassification.Trainers.SdcaLogisticRegression()),
    ("linear SVM",          ml.BinaryClassification.Trainers.LinearSvm()),
    ("random forest",       ml.BinaryClassification.Trainers.FastForest()),
    ("boosted trees",       ml.BinaryClassification.Trainers.FastTree()),
    ("LightGBM",            ml.BinaryClassification.Trainers.LightGbm()),
};
foreach (var (name, trainer) in trainers)
{
    var results = ml.BinaryClassification.CrossValidateNonCalibrated(data, prep.Append(trainer), numberOfFolds: 5);
    Console.WriteLine($"{name,-20} accuracy {results.Average(r => r.Metrics.Accuracy):F3}");
}

public class Row
{
    [Microsoft.ML.Data.LoadColumn(0)] public float X1 { get; set; }
    [Microsoft.ML.Data.LoadColumn(1)] public float X2 { get; set; }
    [Microsoft.ML.Data.LoadColumn(2), Microsoft.ML.Data.ColumnName("Label")] public bool Label { get; set; }
}
```

### More techniques in C#: bagging
A tiny bagging demo in plain C#: the same idea as the Python snippet (each "model" is the mean of its own bootstrap sample).
```cs BaggingDemo.cs (compiled and run by npm run verify:code, 2026-12-07)
var data = new double[] { 10, 12, 11, 13, 9, 14, 8, 12, 11, 10 };  // ten made-up values
var rng = new Random(0);
var estimates = new List<double>();

for (int m = 0; m < 5; m++)                        // five "models"
{
    double sum = 0;
    for (int i = 0; i < data.Length; i++)
        sum += data[rng.Next(data.Length)];        // pick with replacement
    estimates.Add(sum / data.Length);              // each model learns from its own sample
}

Console.WriteLine("each model says: " + string.Join(", ", estimates));
Console.WriteLine("bagged answer (the average): " + estimates.Average());
// For classes, count the votes instead: votes.GroupBy(v => v).MaxBy(g => g.Count())!.Key
```

## Applied Maths - Statistics
Short, optional reading. Open a topic to see the formula, what it means and worked examples. The numbers are small, made-up values chosen so you can check them by hand.

### Distance (how similar two examples are, for k-nearest neighbours)
**Where it is used:** k-nearest neighbours finds the closest past examples and copies their answer.

```formula Straight-line distance
distance = sqrt( (a1 - b1)^2 + (a2 - b2)^2 + ... )
(a1, a2 are the features of one example; b1, b2 are those of another)
```
**In plain words:** subtract feature by feature, square, add up and take the square root. A small distance means similar examples.

**Example 1: two customers.** A = (age 30, monthly spend 40) and B = (age 34, monthly spend 43). Differences: 4 and 3. Squares: 16 and 9. Sum = 25. Distance = sqrt(25) = 5.

**Example 2: why scaling matters.** A = (age 30, salary 50,000) and B = (age 60, salary 50,100). Differences: 30 and 100. Squares: 900 and 10,000. Sum = 10,900. Distance = sqrt(10,900) = 104.4. Age contributes only 900 ÷ 10,900 = 8% of the sum, so salary swamps it. Scaling both columns first fixes this.

### Gini impurity (how mixed a tree node is)
**Where it is used:** a decision tree picks the yes/no question that makes the groups purer.

```formula Gini impurity
Gini = 1 - sum of (share of each class)^2
(0 = pure group; 0.5 = the worst mix for two classes)
```
**In plain words:** it measures how mixed a group is. The tree prefers splits that lower it.

**Example 1: a 50/50 node.** 10 examples, 5 of each class. Gini = 1 − (0.5^2 + 0.5^2) = 1 − (0.25 + 0.25) = 0.50, the most mixed.

**Example 2: a nearly pure node.** 9 of 10 examples are one class. Gini = 1 − (0.9^2 + 0.1^2) = 1 − (0.81 + 0.01) = 0.18. A node with all 10 of one class has Gini = 1 − (1 + 0) = 0.

### Mean and spread across folds (comparing models fairly)
**Where it is used:** the "accuracy 0.908 (+/- 0.009)" lines from 5-fold cross-validation.

```formula Mean and standard deviation of fold scores
mean = (s1 + s2 + ... + sk) ÷ k
standard deviation = square root of ( sum of (s - mean)^2 ÷ k )
```
**In plain words:** the mean is the typical score over the folds. The standard deviation shows how much it moves from fold to fold. A gap between two models smaller than that movement is not a clear win.

**Example 1: five fold scores.** 0.90, 0.92, 0.91, 0.89, 0.93. Mean = 4.55 ÷ 5 = 0.91. Distances: −0.01, 0.01, 0, −0.02, 0.02; squares: 0.0001, 0.0001, 0, 0.0004, 0.0004; sum = 0.001; ÷ 5 = 0.0002; square root = 0.014.

**Example 2: a close race.** k-nearest neighbours scored 0.908 (spread 0.009) and the random forest 0.907 (spread 0.016). The difference is 0.908 − 0.907 = 0.001, far smaller than either spread, so there is no clear winner.

### Bagging (bootstrap samples, voting and averaging)
**Where it is used:** random forests and any "many models, one answer" method.

```formula Bagging
chance a given row is NOT in a bootstrap sample = (1 - 1/n)^n   (about 0.37 for large n)
chance a given row IS in the sample = 1 - (1 - 1/n)^n          (about 0.63 for large n)
class answer = the class with the most votes
number answer = (p1 + p2 + ... + pm) ÷ m
(n = number of rows; m = number of models; p = one model's prediction)
```
**In plain words:** when you pick n rows out of n with replacement, each pick misses a given row with chance (1 − 1/n). You make n picks, so you multiply that n times. About a third of the rows are left out of each sample. Those left-out rows are a free test set for that model. Voting or averaging then cancels the quirks of single models.

**Example 1: 10 rows.** Each pick misses a given row with chance 1 − 1/10 = 0.9. After 10 picks: 0.9^10 = 0.3487. So about 35% of rows are left out and 65% are in.

**Example 2: 100 rows.** Each pick misses with chance 1 − 1/100 = 0.99. After 100 picks: 0.99^100 = 0.3660. The number is already close to 1 ÷ e = 0.3679, the limit for very large n.

**Example 3: voting.** Five models say: yes, no, yes, yes, no. Votes: 3 yes and 2 no. The bagged answer is yes (3 of 5 votes).

**Example 4: averaging.** Five models predict a price: 10, 12, 11, 13, 9. Sum = 10 + 12 + 11 + 13 + 9 = 55. Average = 55 ÷ 5 = 11. The single predictions are 9 to 13 apart, but the average, 11, sits in the middle.

## Maths behind it
- Linear models and logistic function
- Distance metrics (k-nearest neighbours)
- Entropy and Gini impurity (decision trees)
- Bagging and boosting (ensemble methods)
- Margins and kernels (support vector machines)
- Bayes' theorem (naive Bayes)
- Cluster centres and density (k-means, DBSCAN)

## Common mistakes
- Comparing models on different data splits, so luck decides the winner.
- Forgetting to scale features for kNN and SVMs.
- Choosing the most complex model when a simpler one is within the noise.
- Picking an algorithm before naming the problem: a category (classification), a number (regression) or no labels at all (clustering).
- Expecting a tree model to predict beyond the range it was trained on. Tree predictions are piecewise constant, so scikit-learn notes they are "not good at extrapolation"; a rising trend needs a linear part or a different target, such as the change from last period.

## Quick check
Q: Which algorithm family usually wins on tabular business data?
A: Gradient-boosted trees (such as XGBoost or LightGBM).

Q: Why might a bank choose logistic regression over a slightly more accurate model?
A: It is easy to explain and audit, which regulation may require.

Q: How does a random forest reduce overfitting compared with one tree?
A: It averages many trees trained on different random samples, which cancels out individual trees' quirks.

Q: A shop wants to predict next month's sales in euros. Is that classification or regression, and what is a sensible first model?
A: Regression, because the answer is a number. Start with linear regression as the baseline, then compare a gradient-boosting regressor on the same folds.

Q: You have no labels and want customer groups of irregular shape, with a few odd customers who fit no group. Which algorithm fits?
A: DBSCAN. It groups dense areas, needs no number of clusters and marks lonely points as noise. k-means assumes round groups and puts every point in a group.
