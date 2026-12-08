// From lesson 'llm-embed-train' (llm). Code status: Python executed 2026-11-19 (examples/embed-train/embed_train.py, NumPy only) and 2026-12-04 (examples/embed-train/retrieval_metrics.py, standard library); no embedding model was trained and no neural framework was run; the C# version prints the same output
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
