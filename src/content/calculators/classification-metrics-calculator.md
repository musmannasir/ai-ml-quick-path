=== summary ===
A binary classifier's results fit in a **confusion matrix** of four counts: true positives (TP), false negatives (FN), false positives (FP) and true negatives (TN). Every common metric is a ratio of these counts. **Precision** = TP ÷ (TP + FP) says how many alerts were right. **Recall** = TP ÷ (TP + FN) says how many real positives were found. **F1** = 2TP ÷ (2TP + FP + FN) balances the two. **Accuracy** = (TP + TN) ÷ all can mislead when one class is rare: in the lesson's fraud example the model scores 0.965, but "never fraud" scores 0.98 and catches nothing. The calculator has two modes: enter the four counts, or paste labels and predicted probabilities and move a **threshold** to see the matrix and the metrics change. A metric whose formula divides by zero is shown as **not defined**, which is different from 0.

=== body ===
## Positive and negative: the convention

The **positive class** is the class you want to find: fraud, churn, a defect, a disease. It is not "good" or "bad"; it is the one the alerts are about. Everything else is negative. Swapping the two swaps precision with negative predictive value and recall with specificity, so decide first and say which class is positive.

In the matrix, rows are the **actual** class and columns the **predicted** class, the same layout as scikit-learn's confusion matrix ([metrics and scoring](source:sklearn-metrics)):

| | Predicted positive | Predicted negative |
|---|---|---|
| **Actual positive** | TP: found | FN: missed |
| **Actual negative** | FP: false alarm | TN: correctly left alone |

## How to use the two modes

- **Mode 1, confusion matrix:** enter TP, FN, FP and TN as whole numbers of 0 or more. Use it when you already have the counts, for example from a report or `confusion_matrix`.
- **Mode 2, threshold explorer:** paste the actual labels (1 for positive, 0 for negative) and the predicted probability of the positive class for each case, in the same order. A case is predicted positive when its probability is **greater than or equal to** the threshold. Move the slider and watch the matrix, the metrics and the comparison table change. Optionally give a cost to each false positive and false negative.

Invalid entries are never skipped: a label other than 0 or 1, a probability outside 0 to 1, or lists of different lengths stop the calculation with a message that names the position.

## The formulas

```formula Metrics from the confusion matrix
accuracy            = (TP + TN) ÷ (TP + TN + FP + FN)
precision           = TP ÷ (TP + FP)
recall (sensitivity) = TP ÷ (TP + FN)
specificity         = TN ÷ (TN + FP)
F1                  = 2TP ÷ (2TP + FP + FN)
balanced accuracy   = (recall + specificity) ÷ 2
false positive rate = FP ÷ (FP + TN) = 1 − specificity
false negative rate = FN ÷ (FN + TP) = 1 − recall
negative predictive value = TN ÷ (TN + FN)
MCC = (TP × TN − FP × FN) ÷ √((TP + FP)(TP + FN)(TN + FP)(TN + FN))
```

F1 written as 2TP ÷ (2TP + FP + FN) is the same as the harmonic mean of precision and recall, and it is the form scikit-learn documents. The Matthews correlation coefficient (MCC) runs from −1 (always wrong) through 0 (no better than chance) to 1 (perfect), and it uses all four cells ([metrics and scoring](source:sklearn-metrics)).

**Not defined is not zero.** Each formula has a denominator that can be 0. Precision is not defined when the model predicts no positives at all, recall when there are no actual positives, and MCC when any row or column of the matrix is empty. The calculator says "not defined" and gives the reason. Libraries choose a value for these cases (scikit-learn has a `zero_division` setting), so check what yours reports before you compare numbers.

```maths The lesson's fraud model
situation: 1,000 made-up payments, 20 of them fraud. The model catches 15 frauds (TP = 15), misses 5 (FN = 5), raises 30 false alarms (FP = 30) and leaves 950 normal payments alone (TN = 950). The same example is in the evaluation lesson.
find: Accuracy, precision, recall, specificity, F1 and balanced accuracy.
step: Accuracy | (15 + 950) ÷ 1,000 = 0.965
step: Precision: share of alerts that were fraud | 15 ÷ 45 ≈ 0.333
step: Recall: share of frauds caught | 15 ÷ 20 = 0.75
step: Specificity: share of normal payments left alone | 950 ÷ 980 ≈ 0.969
step: F1 | 30 ÷ 65 ≈ 0.462
step: Balanced accuracy | (0.75 + 0.969) ÷ 2 ≈ 0.86
result: Accuracy 0.965 looks excellent, but only one alert in three is real fraud (precision 0.333) and a quarter of frauds are missed (recall 0.75).
why: These are the calculator's default counts. Precision and recall show the rare-class story that accuracy hides.
```

## Why accuracy misleads on imbalanced data

```maths "Always not fraud" on the same payments
situation: A rule that never flags anything, on the same 1,000 payments: TP = 0, FN = 20, FP = 0, TN = 980.
find: Accuracy, recall, precision and balanced accuracy.
step: Accuracy | 980 ÷ 1,000 = 0.98
step: Recall | 0 ÷ 20 = 0
step: Balanced accuracy, with specificity 980 ÷ 980 = 1 | (0 + 1) ÷ 2 = 0.5
result: Accuracy 0.98 beats the real model, recall is 0, balanced accuracy is 0.5 (chance level), and precision is not defined because the rule makes no positive predictions.
why: When 98% of cases are negative, predicting "negative" every time already scores 0.98. The calculator warns when positives are under 10% or over 90% of the observations and shows that baseline.
```

Balanced accuracy, recall, precision, F1 and MCC all expose this rule. scikit-learn's guide describes balanced accuracy as a way to avoid inflated scores on imbalanced data ([metrics and scoring](source:sklearn-metrics)).

## Precision against recall

Precision and recall usually pull in opposite directions. Flag more cases and you find more positives (recall up) but raise more false alarms (precision down). Which matters more depends on the cost of each mistake:

- **Missing a positive is expensive** (a fraud, a disease, a safety defect): favour recall and accept more alerts.
- **A false alarm is expensive** (blocking a good customer, a costly manual check): favour precision.
- **Both matter about equally:** F1 is a common single number, but it ignores true negatives.

```diagram compare Precision or recall first?
note: The costs decide, not the metric. Agree them with the people who handle the alerts.
## Favour recall | warn
- Missed positives are costly
- Lower the threshold
- More alerts to review
## Favour precision | model
- False alarms are costly
- Raise the threshold
- Some positives slip through
```

## The threshold

Most classifiers output a probability or score, and a **threshold** turns it into a decision. scikit-learn's `predict` uses 0.5 for probabilities by default, and its guide says such defaults are usually not ideal ([tuning the decision threshold](source:sklearn-threshold)). Moving the threshold does **not** retrain the model: the probabilities stay the same, only the cut-off changes. That is why scikit-learn describes threshold tuning as a step after the model has been trained.

```maths Two thresholds on the synthetic example
situation: The mode 2 example has 20 made-up cases, 8 positive and 12 negative. At threshold 0.50 the counts are TP = 6, FN = 2, FP = 3, TN = 9. At 0.30 they are TP = 8, FN = 0, FP = 6, TN = 6. Two cases, one positive and one negative, have a probability of exactly 0.30, so both count as positive at 0.30.
find: Precision, recall and F1 at each threshold, and the cost if a false negative costs 5 and a false positive 1.
step: Precision at 0.50 | 6 ÷ 9 ≈ 0.667
step: Recall at 0.50 | 6 ÷ 8 = 0.75
step: F1 at 0.50 | 12 ÷ 17 ≈ 0.706
step: Precision at 0.30 | 8 ÷ 14 ≈ 0.571
step: Recall at 0.30 | 8 ÷ 8 = 1
step: F1 at 0.30 | 16 ÷ 22 ≈ 0.727
step: Cost at 0.50 | 3 × 1 + 2 × 5 = 13
step: Cost at 0.30 | 6 × 1 + 0 × 5 = 6
result: Lowering the threshold finds every positive (recall 1) at the price of three more false alarms. With these made-up costs the total cost falls from 13 to 6.
why: With equal costs (1 and 1) the cost would be 5 at 0.50 and 6 at 0.30, and 0.50 would win. The best threshold depends on the costs and the data; there is no universal value.
```

## Choosing a threshold in practice

1. Split the data into training, **validation** and **test** sets.
2. Train the model on the training set only.
3. Choose the threshold on the validation set, using the costs or the metric that matches the decision. scikit-learn's `TunedThresholdClassifierCV` does this with internal cross-validation, and the guide warns never to use the same data for training the classifier and tuning the threshold ([tuning the decision threshold](source:sklearn-threshold)).
4. Measure the chosen threshold **once** on the untouched test set and report that result.
5. Re-check the threshold when the share of positives or the costs change.

Choosing the threshold on the test set makes the test result look better than the model will do on new data. The [evaluation lesson](lesson:ml-evaluation) builds a threshold table on a larger example.

## Assumptions and limitations

- Binary classification only: one positive class and one negative class. Multi-class problems need one matrix per class or a full multi-class matrix.
- The metrics describe one data set. A small test set gives unstable numbers: with 20 positives, one more catch moves recall by 0.05.
- The threshold explorer accepts up to 5,000 cases; counts in mode 1 go up to 1,000,000,000,000 each, with a total that stays an exact whole number.
- Costs are your own estimates and the same for every case. Real costs often vary by case.
- ROC curves and ROC-AUC, which summarise all thresholds at once, are explained in the evaluation lesson rather than calculated here.

## Common mistakes

| Mistake | Why it misleads | Do this instead |
|---|---|---|
| Reporting accuracy alone on rare classes | "Always negative" scores high | Add recall, precision or balanced accuracy |
| Treating "not defined" as 0 | Hides that no positives were predicted | Report it as not defined, with the reason |
| Mixing up which class is positive | Swaps precision with NPV, recall with specificity | Name the positive class first |
| Tuning the threshold on the test set | The test score becomes optimistic | Tune on validation data, test once |
| Copying 0.5 from the library default | Ignores the costs of each mistake | Choose from costs on validation data |
| Retraining to change the threshold | The threshold is a separate step | Keep the model; move the cut-off |

The [classification lesson](lesson:ml-classification) explains probabilities and the threshold, the [model comparison lesson](lesson:ml-model-compare) compares classifiers, and [Capstone 1](project:c01-churn) builds a churn model with a chosen threshold.
