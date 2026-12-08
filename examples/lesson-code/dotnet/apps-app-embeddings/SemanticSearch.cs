// From lesson 'app-embeddings' (apps). Code status: Python executed 2026-12-04 (examples/embed-search/semantic_search.py) and 2026-11-02 (applied_basics.py cosine); embedding-model calls not run (no model in the build environment)
// Semantic search on a tiny MADE-UP set, with no model and no downloads (C# twin of semantic_search.py; same output).
// Hand-made 4-number "embeddings" ranked by cosine similarity, dot product and Euclidean distance, before and after
// normalising every vector to length 1. Run: dotnet run
using System.Globalization;
CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

var docs = new (string Id, string Text, double[] V)[]
{
    ("D1", "Annual leave: 25 days a year", new[] { 0.9, 0.1, 0.0, 0.2 }),
    ("D2", "Request holiday in the HR portal", new[] { 0.8, 0.0, 0.3, 0.1 }),
    ("D3", "Claim travel expenses", new[] { 0.1, 0.8, 0.0, 0.6 }),
    ("D4", "Reset your laptop password", new[] { 0.0, 0.0, 1.0, 0.0 }),
    ("D5", "Wi-Fi will not connect", new[] { 0.0, 0.1, 0.9, 0.1 }),
    ("D6", "Long FAQ: leave, pay, travel and IT", new[] { 1.6, 1.4, 1.3, 1.4 }),
};
var (questionText, q) = ("How many vacation days do I get?", new[] { 0.9, 0.0, 0.1, 0.1 });

double Dot(double[] a, double[] b) { double s = 0; for (int i = 0; i < a.Length; i++) s += a[i] * b[i]; return s; }
double Length(double[] a) => Math.Sqrt(Dot(a, a));
double Cosine(double[] a, double[] b) => Dot(a, b) / (Length(a) * Length(b));
double Euclid(double[] a, double[] b) { double s = 0; for (int i = 0; i < a.Length; i++) s += Math.Pow(a[i] - b[i], 2); return Math.Sqrt(s); }
double[] Unit(double[] a) { double n = Length(a); return a.Select(x => x / n).ToArray(); }
string Num(double x) => x == Math.Floor(x) ? x.ToString("F1") : x.ToString("R");

void Show(string title, double[] qv, (string Id, string Text, double[] V)[] ds)
{
    Console.WriteLine(title);
    var rows = ds.Select(d => (d.Id, d.Text, Cos: Cosine(qv, d.V), Dot: Dot(qv, d.V), Dist: Euclid(qv, d.V))).ToList();
    foreach (var r in rows) Console.WriteLine($"  {r.Id} {r.Text,-36} cosine {r.Cos:F3}  dot {r.Dot:F3}  distance {r.Dist:F3}");
    Console.WriteLine($"  top 3 by {"cosine",-8}: {string.Join(", ", rows.OrderByDescending(r => r.Cos).Take(3).Select(r => r.Id))}");
    Console.WriteLine($"  top 3 by {"dot",-8}: {string.Join(", ", rows.OrderByDescending(r => r.Dot).Take(3).Select(r => r.Id))}");
    Console.WriteLine($"  top 3 by {"distance",-8}: {string.Join(", ", rows.OrderBy(r => r.Dist).Take(3).Select(r => r.Id))}");
}

Console.WriteLine($"question: {questionText}  vector [{string.Join(", ", q.Select(Num))}]  length {Length(q):F3}");
Console.WriteLine($"length of D6 (the long FAQ): {Length(docs[5].V):F3}");
Show("raw vectors", q, docs);
Show("after normalising every vector to length 1", Unit(q), docs.Select(d => (d.Id, d.Text, Unit(d.V))).ToArray());
