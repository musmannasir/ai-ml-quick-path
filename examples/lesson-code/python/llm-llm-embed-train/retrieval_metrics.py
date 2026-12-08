# From lesson 'llm-embed-train' (llm). Code status: Python executed 2026-11-19 (examples/embed-train/embed_train.py, NumPy only) and 2026-12-04 (examples/embed-train/retrieval_metrics.py, standard library); no embedding model was trained and no neural framework was run; the C# version prints the same output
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
