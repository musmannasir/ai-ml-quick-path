---
id: llm-embed-train
title: How embedding models are trained
module: llm
level: Advanced
minutes: 60
maths: algebra
goal: Explain how an embedding model learns to place related texts close together, work out cosine similarity and the contrastive loss for a small batch by hand, and say why the choice of negatives and the temperature matter.
prereqs: app-embeddings, llm-how
reviewed: 2026-11-19
updated: 2026-12-04
evidence: The cosine similarity table for a batch of three question and answer pairs before and after training, with the contrastive loss and top-1 accuracy for each, and a sentence on what changed.
code: Python executed 2026-11-19 (examples/embed-train/embed_train.py, NumPy only) and 2026-12-04 (examples/embed-train/retrieval_metrics.py, standard library); no embedding model was trained and no neural framework was run; the C# version prints the same output
---
## In plain words
An **embedding model** turns a piece of text into a short list of numbers so that texts with similar meaning get similar lists. The earlier lesson on embeddings used such a model. This lesson shows how one is made. A transformer reads the text and produces one vector per token. A **pooling** step, usually the average of the token vectors, turns them into one vector for the whole text. Training then needs examples of what should be close: a question and its answer, a title and its article, two paraphrases. In a batch of such pairs, every other answer is treated as a wrong answer, called a **negative**. The **contrastive loss** (often called InfoNCE) rewards the model when each question is closest to its own answer and far from the others. A setting called the **temperature** controls how sharply the loss punishes a wrong ranking.

```diagram flow Training an embedding model
note: The model only ever sees which pairs belong together. Everything else follows from that.
- Collect pairs that should be close | Question and answer, title and article | input
- Embed both sides with the same network | Pool the token vectors to one vector | model
- Compare every question with every answer | A table of cosine similarities | process
- Update the network to raise the diagonal | Own answers closer, others farther | output
```

```visual Matching pairs pulled together
file: embedding-pull
alt: Two panels of dots labelled Q1, A1, Q2 and A2. Before training, each question is far from its answer. After training, each question sits next to its own answer and apart from the others.
caption: Training pulls matching question and answer pairs together and pushes the rest apart. The map is two-dimensional and made up.
```

```anim Watch the diagonal rise
scene: embed-train
scenario: Contrastive training | own answers closer | ok
step: Pairs | Each question with its own answer.
step: Compare every pair | A table of cosine similarities.
step: The goal | Own answers should score higher. | warn
step: After training | The diagonal is high, the rest low.
note: Made-up questions and similarities.
```

```diagram compare Easy and hard negatives
note: Hard negatives teach the model fine differences. Too hard, and they may be real matches.
## Easy negatives | process
- Answers to unrelated questions
- Quickly learned, teach little after that
## Hard negatives | warn
- Answers that look close but are wrong
- Teach fine differences
- May include unlabelled true matches
```

```diagram compare What the temperature does
note: A small temperature makes the loss look at the gap between the best and the rest.
## Low temperature | warn
- Sharp: a wrong ranking is punished hard
- Can make training unstable
## High temperature | process
- Gentle: all answers share the probability
- Learns slowly and less sharply
```

## Real-world example
A company wants search over its support articles. A general embedding model finds articles on the right topic but often ranks the wrong one first, because many articles are alike. The team collects pairs of real customer questions and the article that solved each, and fine-tunes the embedding model on them with a contrastive loss, using the other articles in each batch as negatives and a few look-alike articles as hard negatives. They measure how often the right article is first (top-1 accuracy) on questions the model did not see, and compare with the general model. They also check that the fine-tuned model still handles questions about topics that were not in the training pairs.

## How it works
1. **Embed.** Pass each text through the network and average the token vectors to get one vector. Scale each vector to length one.
2. **Compare.** The cosine similarity of two unit vectors is their dot product. Compute it for every question against every answer in the batch.
3. **Loss.** Divide the similarities by the temperature, turn each row into probabilities with a softmax, and take minus the logarithm of the probability given to the right answer. Average over the batch.
4. **Update.** Gradient descent changes the network so that the right answers' similarities rise and the others fall.
5. **Use.** At search time, embed the query once, compare with stored vectors, and return the nearest. Larger batches mean more negatives, which usually helps.

```maths Cosine similarity of one pair
situation: A question vector is (1.0, 0.2, 0.0) and its answer from an untrained model is (0.4, 0.9, 0.1).
find: How similar are they by cosine similarity?
step: Dot product, multiplying matching numbers and adding | 1.0 × 0.4 + 0.2 × 0.9 + 0 × 0.1 = 0.58
step: Length of the question vector | sqrt(1 + 0.04) ≈ 1.0198
step: Length of the answer vector | sqrt(0.16 + 0.81 + 0.01) ≈ 0.99
step: Dot product divided by the two lengths | 0.58 ÷ (1.0198 × 0.99) ≈ 0.5745
result: The cosine similarity is about 0.57. One means pointing the same way, 0 unrelated, minus one opposite.
formula: cosine similarity = dot product ÷ (length of a × length of b)
why: Dividing by the lengths means only direction counts, so a long text and a short text on the same subject can still match.
try: What is the cosine similarity of (1, 0) with (0, 1)?
answer: The dot product is 1 × 0 + 0 × 1 = 0, so the similarity is 0. The two lists are unrelated.
```

```maths The contrastive loss for one question, before and after training
situation: One question is compared with three answers, and the first answer is the right one. Before training the similarities (from the table below, rounded) are 0.57, 0.97 and 0.31. After training they are 0.99, 0.38 and 0.13. The temperature is 0.1, so each similarity is divided by 0.1.
find: How large is the loss before and after?
step: Before: the three scores divided by 0.1, then exponentiated, first answer | exp(5.7) ≈ 298.9
step: Before: second answer | exp(9.7) ≈ 16318
step: Before: third answer | exp(3.1) ≈ 22.2
step: Before: total | 298.9 + 16318 + 22.2 = 16639.1
step: Before: probability given to the right answer | 298.9 ÷ 16639.1 ≈ 0.01796
step: Before: loss for this question | -ln(0.01796) ≈ 4.02
step: After: the right answer's score and the total | exp(9.9) ≈ 19930
step: After: total of the three | 19930 + 44.7 + 3.67 ≈ 19978.4
step: After: probability given to the right answer | 19930 ÷ 19978.4 ≈ 0.99758
step: After: loss for this question | -ln(0.99758) ≈ 0.00242
result: Before training the model gives the right answer only 1.8% of the probability, a loss of about 4.02. After training it gives 99.8% and the loss is about 0.0024.
why: The loss falls as the right answer's similarity pulls ahead of the others. This one number is what gradient descent tries to push down.
```

```maths The temperature
situation: Take the same three untrained similarities and use a temperature of 1 instead of 0.1.
find: What probability does the right answer get now?
step: First answer | exp(0.57) ≈ 1.768
step: Second answer | exp(0.97) ≈ 2.638
step: Third answer | exp(0.31) ≈ 1.363
step: Share given to the first answer | 1.768 ÷ (1.768 + 2.638 + 1.363) ≈ 0.3065
result: At temperature 1 the right answer gets 30.7% of the probability. At temperature 0.1 it got only 1.8%.
why: A low temperature makes the model pay for every wrong ranking, so it learns fast and can become unstable. A high temperature spreads the probability and learns slowly. Typical embedding training uses a small value.
```

### Positives, negatives and hard negatives
A **positive** is a text that should be close to the query: the right answer, the article that solved the question, a paraphrase. A **negative** should be far away. **In-batch negatives** come for free: in a batch of pairs, every other pair's answer is a negative. They are usually easy, because a random answer is on a different topic. A **hard negative** looks similar but is wrong: the article about *changing* a password when the question is about a *forgotten* password. Hard negatives give the strongest learning signal, because the model cannot separate them by topic alone.

The program below shows this with one question whose correct answer has similarity 0.80. With easy negatives at 0.10 and 0.20, the contrastive loss is almost zero (0.000007), so there is almost nothing left to learn. Adding one hard negative at 0.75 raises the loss to 0.313, and the gradient now pushes that look-alike away.

> **Warning:** A "negative" that is really a correct answer (a **false negative**) teaches the model the wrong thing. This happens easily with hard negatives taken from search results, so check a sample by hand.

### Training objectives
The [Sentence Transformers losses page](source:sbert-losses) lists many objectives. Three common ones:

| Objective | Training data | What it does |
|---|---|---|
| Multiple negatives ranking loss (InfoNCE) | (query, positive) pairs, optionally with hard negatives | Each query must pick its own positive from everything in the batch; the default scale of 20 equals a temperature of 0.05 |
| Triplet loss | (anchor, positive, negative) triplets | Pushes the negative at least a margin further away than the positive |
| CoSENT loss | Pairs with a similarity score | Ranks pairs so that higher-scored pairs get higher similarity |

```maths The triplet loss with a margin
situation: An anchor text is at distance 0.6 from its positive. The margin is 0.5. A hard negative is at distance 0.9, and an easy negative is at distance 1.4. Made-up distances.
find: What does the triplet loss, max(positive distance − negative distance + margin, 0), give for each negative?
step: Hard negative, inside the brackets | 0.6 − 0.9 + 0.5 = 0.2
step: Easy negative, inside the brackets | 0.6 − 1.4 + 0.5 = −0.3
result: The hard negative gives a loss of 0.2. The easy negative gives max(−0.3, 0) = 0: it is already far enough away, so it teaches nothing.
why: The margin asks for a clear gap, not just "further away". Only triplets that break the gap produce a gradient, which is why choosing good hard negatives matters so much.
```

### Measuring retrieval: recall@k, MRR and nDCG
Training loss says little about search quality. Evaluate on questions the model has not seen, with the right passages marked:
- **Recall@k:** the share of the relevant passages that appear in the top k results.
- **MRR (mean reciprocal rank):** 1 divided by the position of the first relevant passage, averaged over the questions (0 if none is found).
- **nDCG@k:** gives more credit to relevant passages near the top, scaled so that a perfect ranking scores 1.

Sentence Transformers' `InformationRetrievalEvaluator` reports these, by default at cut-offs such as 10 ([evaluation documentation](source:sbert-eval)).

```maths Mean reciprocal rank for four questions
situation: A made-up retriever answers four questions. The first relevant passage is at position 3, 3 and 2, and for the fourth question it is not in the list at all.
find: What is the mean reciprocal rank?
step: Reciprocal rank, question 1 | 1 ÷ 3 ≈ 0.333
step: Reciprocal rank, question 3 | 1 ÷ 2 = 0.5
step: Add all four (question 2 is also 1 ÷ 3; question 4 is 0) | 0.333 + 0.333 + 0.5 + 0 ≈ 1.167
step: Average over 4 questions | 1.167 ÷ 4 ≈ 0.292
result: MRR is about 0.292. The program below prints the same value for the model before fine-tuning, and 0.875 after.
why: MRR rewards putting the right passage first, which is what a RAG system needs when it passes only the top few passages to the model.
```

### Practical limits
- **Forgetting.** Fine-tuning on one domain can make other topics worse. In the program, the made-up scores on the training domain rise (MRR 0.292 to 0.875), while questions on a topic without training pairs fall (0.750 to 0.167). Always keep an evaluation set outside the training domain.
- **Data.** You need real queries with their correct passages. A few thousand good pairs are often more useful than many noisy ones.
- **Re-embedding.** A new or fine-tuned model produces vectors that are not comparable with the old ones, so every stored passage must be embedded again ([embeddings and vector search](lesson:app-embeddings)).
- **Batch size.** In-batch negatives grow with the batch, and larger batches need more memory.

## Live simulation
An embedding is a set of numbers learned so that related items sit close together. You can watch that learning happen.

```sim emb Training embeddings: pull together, push apart
question: How does a model learn to place related words close together without anyone telling it what the words mean?
watch: Each dot is a word on a 2-D map. Each word is pulled toward one partner from its topic and pushed away from words of other topics.
watch: The readout counts how many words have a nearest neighbour from their own topic. It starts near chance.
watch: Change the temperature. A low value makes the loss care mostly about the closest wrong word; a high value spreads its care over all wrong words.
try: all | Train until every word's nearest neighbour is from its own topic.
predict: Related words are pulled together. What stops every word from collapsing onto one point? | Nothing does | Words from other topics are pushed apart | The pairs are chosen at random
answer: 2 | The loss rewards a word for being closer to its partner than to words of other topics, so pushing the other-topic words away lowers it just as pulling the partner in does.
leaves-out: Twelve words and two numbers per word; the pairs come from the topics we wrote down. Real embedding models have hundreds of numbers per word, learn from pairs found in large amounts of text or from labelled examples, and use other words in the same batch as the wrong ones.
reference: examples/sim-llm/llm.py
```

## Python example
Mean pooling of three token vectors, then the cosine similarity table and the contrastive loss for three question and answer pairs, before and after training. The vectors are fixed by hand, so this shows the loss, not a trained network. No neural framework was run.

```python embed_train.py
"""How an embedding model is trained: mean pooling, cosine similarity and the contrastive (InfoNCE) loss.

Three question and answer pairs are turned into short vectors. The loss is low when each question is closest to its own
answer and far from the other answers in the batch. The vectors are fixed by hand so the numbers repeat.
Run:  python embed_train.py   (needs numpy)
"""
import numpy as np

print("mean pooling of three token vectors:", np.mean([[1, 2], [3, 4], [5, 0]], axis=0).tolist())

Q = np.array([[1.0, 0.2, 0.0], [0.1, 1.0, 0.3], [0.0, 0.3, 1.0]])             # question vectors
A_before = np.array([[0.4, 0.9, 0.1], [0.9, 0.3, 0.2], [0.2, 0.5, 0.8]])      # answer vectors from an untrained model
A_after = np.array([[1.0, 0.3, 0.1], [0.2, 1.0, 0.2], [0.1, 0.2, 1.0]])       # the same answers after training

def unit(M):
    return M / np.linalg.norm(M, axis=1, keepdims=True)

def report(name, A, tau=0.1):
    sim = unit(Q) @ unit(A).T                                  # cosine similarity of every question with every answer
    logits = sim / tau
    probs = np.exp(logits) / np.exp(logits).sum(axis=1, keepdims=True)
    loss = float(-np.log(np.diag(probs)).mean())               # InfoNCE: each question should pick its own answer
    hits = float(np.mean(sim.argmax(axis=1) == np.arange(3)))
    print(name + ": similarity of question i with answer j")
    for row in sim:
        print("   " + "  ".join("%.2f" % v for v in row))
    print("   loss %.3f, top-1 accuracy %.2f" % (loss, hits))

report("before training", A_before)
report("after training ", A_after)
```
```text Output of embed_train.py (executed)
mean pooling of three token vectors: [3.0, 2.0]
before training: similarity of question i with answer j
   0.57  0.97  0.31
   0.93  0.44  0.75
   0.36  0.29  0.94
   loss 3.020, top-1 accuracy 0.33
after training : similarity of question i with answer j
   0.99  0.38  0.13
   0.39  0.99  0.47
   0.17  0.46  0.99
   loss 0.005, top-1 accuracy 1.00
```
Before training, the first question is most similar to the second answer (0.97), not its own (0.57), and only one question in three finds its own answer (accuracy 0.33). The loss is 3.020. After training, every question is closest to its own answer (accuracy 1.00) and the loss is 0.005.

Hard negatives, the triplet loss and retrieval metrics, before and after fine-tuning, on made-up numbers. Standard library only:
```python retrieval_metrics.py
"""Hard negatives, the triplet loss and retrieval metrics, on MADE-UP numbers (standard library only).

1. One question's contrastive (InfoNCE) loss with easy negatives only, then with one hard negative added.
2. The triplet loss with a margin, for a hard and an easy negative.
3. Recall@3, MRR and nDCG@3 for a made-up retriever before and after fine-tuning, on in-domain questions
   and on questions from a topic that was not in the training pairs.
The C# version in metrics/Program.cs prints exactly the same lines.
Run:  python retrieval_metrics.py
"""
import math

# 1. InfoNCE for one question: similarities to its positive and to negatives, divided by the temperature 0.05
#    (a scale of 20, the Sentence Transformers default for MultipleNegativesRankingLoss)
tau = 0.05
def info_nce(pos, negs):
    logits = [pos / tau] + [n / tau for n in negs]
    return -math.log(math.exp(logits[0]) / sum(math.exp(x) for x in logits))
print("InfoNCE, easy negatives 0.10 and 0.20      : loss %.6f" % info_nce(0.80, [0.10, 0.20]))
print("InfoNCE, plus a hard negative at 0.75     : loss %.6f" % info_nce(0.80, [0.10, 0.20, 0.75]))

# 2. Triplet loss = max(distance to positive - distance to negative + margin, 0)
margin = 0.5
for name, d_pos, d_neg in (("hard negative", 0.6, 0.9), ("easy negative", 0.6, 1.4)):
    print("triplet loss, %s: max(%.1f - %.1f + %.1f, 0) = %.1f" % (name, d_pos, d_neg, margin, max(d_pos - d_neg + margin, 0)))

# 3. Ranked passage ids returned for each question, and the ids that are truly relevant
def metrics(runs):
    rec = mrr = ndcg = 0.0
    for ranked, relevant in runs:
        rec += len(set(ranked[:3]) & relevant) / len(relevant)
        first = next((i for i, d in enumerate(ranked) if d in relevant), None)
        mrr += 0 if first is None else 1 / (first + 1)
        dcg = sum(1 / math.log2(i + 2) for i, d in enumerate(ranked[:3]) if d in relevant)
        ideal = sum(1 / math.log2(i + 2) for i in range(min(3, len(relevant))))
        ndcg += dcg / ideal
    n = len(runs)
    return rec / n, mrr / n, ndcg / n

in_domain_before = [(["p7", "p2", "p1"], {"p1"}), (["p4", "p9", "p5"], {"p5"}), (["p3", "p8", "p6"], {"p8"}), (["p2", "p6", "p7"], {"p11"})]
in_domain_after = [(["p1", "p7", "p2"], {"p1"}), (["p5", "p4", "p9"], {"p5"}), (["p8", "p3", "p6"], {"p8"}), (["p6", "p11", "p2"], {"p11"})]
other_before = [(["x1", "x4", "x2"], {"x1"}), (["x3", "x5", "x6"], {"x5"})]
other_after = [(["x4", "x2", "x1"], {"x1"}), (["x3", "x6", "x7"], {"x5"})]
for name, runs in (("in-domain, before", in_domain_before), ("in-domain, after ", in_domain_after),
                   ("other topic, before", other_before), ("other topic, after ", other_after)):
    r, m, g = metrics(runs)
    print("%-19s recall@3 %.3f  MRR %.3f  nDCG@3 %.3f  (%d questions)" % (name, r, m, g, len(runs)))
```
```text Output of retrieval_metrics.py (executed 2026-12-04)
InfoNCE, easy negatives 0.10 and 0.20      : loss 0.000007
InfoNCE, plus a hard negative at 0.75     : loss 0.313267
triplet loss, hard negative: max(0.6 - 0.9 + 0.5, 0) = 0.2
triplet loss, easy negative: max(0.6 - 1.4 + 0.5, 0) = 0.0
in-domain, before   recall@3 0.750  MRR 0.292  nDCG@3 0.408  (4 questions)
in-domain, after    recall@3 1.000  MRR 0.875  nDCG@3 0.908  (4 questions)
other topic, before recall@3 1.000  MRR 0.750  nDCG@3 0.815  (2 questions)
other topic, after  recall@3 0.500  MRR 0.167  nDCG@3 0.250  (2 questions)
```

## .NET (C#) example
The same pooling, similarity and loss written from scratch in C#, with no packages, printing the same output. To use an embedding model from C#, call a hosted embedding service through Microsoft.Extensions.AI, or run an exported ONNX model with ONNX Runtime. Training an embedding model is done in Python.

```cs Program.cs
// Mean pooling, cosine similarity and the contrastive (InfoNCE) loss, from scratch. Same output as embed_train.py. No packages.
using System.Globalization;
CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

double[][] tokens = { new[] { 1.0, 2.0 }, new[] { 3.0, 4.0 }, new[] { 5.0, 0.0 } };
var pooled = Enumerable.Range(0, 2).Select(k => tokens.Average(t => t[k])).ToArray();
Console.WriteLine("mean pooling of three token vectors: [" + string.Join(", ", pooled.Select(v => v.ToString("0.0"))) + "]");

double[][] Q = { new[] { 1.0, 0.2, 0.0 }, new[] { 0.1, 1.0, 0.3 }, new[] { 0.0, 0.3, 1.0 } };                       // question vectors
double[][] aBefore = { new[] { 0.4, 0.9, 0.1 }, new[] { 0.9, 0.3, 0.2 }, new[] { 0.2, 0.5, 0.8 } };                 // untrained answers
double[][] aAfter = { new[] { 1.0, 0.3, 0.1 }, new[] { 0.2, 1.0, 0.2 }, new[] { 0.1, 0.2, 1.0 } };                  // after training

double[] Unit(double[] v) { double n = Math.Sqrt(v.Sum(x => x * x)); return v.Select(x => x / n).ToArray(); }
void Report(string name, double[][] A, double tau = 0.1)
{
    var q = Q.Select(Unit).ToArray(); var a = A.Select(Unit).ToArray();
    var sim = q.Select(qi => a.Select(aj => qi.Zip(aj, (x, y) => x * y).Sum()).ToArray()).ToArray();      // cosine similarity of every question with every answer
    double loss = 0; int hits = 0;
    for (int i = 0; i < 3; i++)
    {
        var e = sim[i].Select(s => Math.Exp(s / tau)).ToArray();
        loss += -Math.Log(e[i] / e.Sum());                                                                // InfoNCE: each question should pick its own answer
        if (Array.IndexOf(sim[i], sim[i].Max()) == i) hits++;
    }
    Console.WriteLine(name + ": similarity of question i with answer j");
    foreach (var row in sim) Console.WriteLine("   " + string.Join("  ", row.Select(v => v.ToString("F2"))));
    Console.WriteLine($"   loss {loss / 3:F3}, top-1 accuracy {hits / 3.0:F2}");
}
Report("before training", aBefore);
Report("after training ", aAfter);
```

The same hard-negative, triplet and retrieval-metric calculations in C#. It prints exactly the same lines as the Python program (compared automatically by `npm run verify:cases`).
```cs RetrievalMetrics.cs
// Hard negatives, the triplet loss and retrieval metrics on MADE-UP numbers (C# twin of retrieval_metrics.py; same output).
// Run: dotnet run
using System.Globalization;
CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

// 1. InfoNCE for one question, temperature 0.05 (scale 20)
const double tau = 0.05;
double InfoNce(double pos, double[] negs)
{
    var logits = new[] { pos / tau }.Concat(negs.Select(n => n / tau)).ToArray();
    return -Math.Log(Math.Exp(logits[0]) / logits.Sum(Math.Exp));
}
Console.WriteLine($"InfoNCE, easy negatives 0.10 and 0.20      : loss {InfoNce(0.80, new[] { 0.10, 0.20 }):F6}");
Console.WriteLine($"InfoNCE, plus a hard negative at 0.75     : loss {InfoNce(0.80, new[] { 0.10, 0.20, 0.75 }):F6}");

// 2. Triplet loss = max(distance to positive - distance to negative + margin, 0)
const double margin = 0.5;
foreach (var (name, dPos, dNeg) in new[] { ("hard negative", 0.6, 0.9), ("easy negative", 0.6, 1.4) })
    Console.WriteLine($"triplet loss, {name}: max({dPos:F1} - {dNeg:F1} + {margin:F1}, 0) = {Math.Max(dPos - dNeg + margin, 0):F1}");

// 3. Recall@3, MRR and nDCG@3
(double, double, double) Metrics((string[] Ranked, string[] Relevant)[] runs)
{
    double rec = 0, mrr = 0, ndcg = 0;
    foreach (var (ranked, relevant) in runs)
    {
        rec += (double)ranked.Take(3).Distinct().Count(relevant.Contains) / relevant.Length;
        int first = Array.FindIndex(ranked, relevant.Contains);
        mrr += first < 0 ? 0 : 1.0 / (first + 1);
        double dcg = 0; for (int i = 0; i < Math.Min(3, ranked.Length); i++) if (relevant.Contains(ranked[i])) dcg += 1 / Math.Log2(i + 2);
        double ideal = 0; for (int i = 0; i < Math.Min(3, relevant.Length); i++) ideal += 1 / Math.Log2(i + 2);
        ndcg += dcg / ideal;
    }
    int n = runs.Length;
    return (rec / n, mrr / n, ndcg / n);
}
(string[], string[]) R(string a, string b, string c, string rel) => (new[] { a, b, c }, new[] { rel });
var sets = new (string Name, (string[], string[])[] Runs)[]
{
    ("in-domain, before", new[] { R("p7", "p2", "p1", "p1"), R("p4", "p9", "p5", "p5"), R("p3", "p8", "p6", "p8"), R("p2", "p6", "p7", "p11") }),
    ("in-domain, after ", new[] { R("p1", "p7", "p2", "p1"), R("p5", "p4", "p9", "p5"), R("p8", "p3", "p6", "p8"), R("p6", "p11", "p2", "p11") }),
    ("other topic, before", new[] { R("x1", "x4", "x2", "x1"), R("x3", "x5", "x6", "x5") }),
    ("other topic, after ", new[] { R("x4", "x2", "x1", "x1"), R("x3", "x6", "x7", "x5") }),
};
foreach (var (name, runs) in sets)
{
    var (r, m, g) = Metrics(runs);
    Console.WriteLine($"{name,-19} recall@3 {r:F3}  MRR {m:F3}  nDCG@3 {g:F3}  ({runs.Length} questions)");
}
```

## Maths behind it
- Averages of vectors (mean pooling)
- Dot product, vector length and cosine similarity (linear algebra)
- Softmax and the negative logarithm of a probability (probability)
- Exponentials with a temperature scale (algebra)
- Triplet loss with a margin
- Retrieval metrics: recall@k, mean reciprocal rank and nDCG

## Common mistakes
- Using negatives that are really true matches, which teaches the model the wrong thing.
- Training with very small batches, so there are too few negatives.
- Using different pooling or normalisation at search time than at training time.
- Judging the model on the training pairs. Use questions it has not seen.
- Forgetting to check that a fine-tuned model has not lost its general ability.
- Mining hard negatives from search results without checking them, so some "negatives" are really correct answers.
- Reporting only the training loss instead of recall@k, MRR or nDCG on held-out questions.

## Quick check
Q: What does pooling do in an embedding model?
A: It turns the many token vectors of a text into one vector, most often by taking their average.

Q: What are the "negatives" in a batch of question and answer pairs?
A: Every answer that belongs to a different question. The loss pushes each question away from them.

Q: Why divide similarities by a small temperature in the loss?
A: It sharpens the softmax, so the model is punished hard when a wrong answer outranks the right one.

Q: The loss fell from 3.020 to 0.005 in the example. What else changed?
A: Top-1 accuracy rose from 0.33 to 1.00, because every question became closest to its own answer.

Q: Why does a hard negative teach the model more than a random one?
A: A random negative is usually far away already, so its loss is near zero. A look-alike that is wrong sits close to the query, so the loss is high and the gradient pushes it away.
