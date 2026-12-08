// From lesson 'llm-finetune' (llm). Code status: Python executed 2026-12-04 (examples/lora-budget/lora_budget.py) and 2026-11-02 (quickpath.py lora); the TRL and PEFT training code is not run (needs PyTorch, a GPU and a model download); technique snippets added 2026-11-05 are run by npm run verify:code (2026-12-07)
// Fine-tuning budget and checks, with no GPU and no downloads (C# twin of lora_budget.py; prints exactly the same lines).
// Trainable parameters for a MADE-UP model shape, LoRA scaling, weight memory, data checks, early stopping and a
// base-against-fine-tuned comparison on MADE-UP answers. Run: dotnet run
using System.Globalization;
using System.Text.Json;
CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

// 1. A made-up decoder shape: vocabulary, width, layers, feed-forward width, key/value width (grouped-query attention)
long V = 32000, D = 2048, L = 22, FF = 5632, KV = 256;
var mats = new (string Name, long In, long Out)[] { ("q", D, D), ("k", D, KV), ("v", D, KV), ("o", D, D), ("gate", D, FF), ("up", D, FF), ("down", FF, D) };
long perLayer = mats.Sum(m => m.In * m.Out);
long total = V * D + L * perLayer;
Console.WriteLine($"model: {L} layers, {total:N0} parameters in total ({V * D:N0} in the embedding)");

long LoraParams(string[] targets, long r) => L * mats.Where(m => targets.Contains(m.Name)).Sum(m => r * (m.In + m.Out));
var all = mats.Select(m => m.Name).ToArray();
foreach (var (name, targets) in new[] { ("q,v", new[] { "q", "v" }), ("all-linear", all) })
    foreach (var r in new long[] { 8, 16 })
    {
        long t = LoraParams(targets, r);
        Console.WriteLine($"LoRA r={r,-2} on {name,-10} trains {t.ToString("N0"),11} parameters = {100.0 * t / total:F3}% of the model; {total:N0} stay frozen");
    }

// 2. Scaling of the LoRA update
foreach (var (r, alpha) in new[] { (8, 8), (16, 32), (64, 16) })
    Console.WriteLine($"r={r,-2} lora_alpha={alpha,-2}  scaling alpha/r = {(double)alpha / r:F2}   rank-stabilised alpha/sqrt(r) = {alpha / Math.Sqrt(r):F2}");

// 3. Memory of the weights only (GB = 10^9 bytes)
long T = LoraParams(all, 16);
const double GB = 1e9;
foreach (var (label, b) in new[] { ("inference, 16-bit weights", total * 2.0), ("inference, 4-bit weights", total * 0.5),
    ("full fine-tuning (16 bytes per parameter)", total * 16.0), ("LoRA: 16-bit frozen base + adapter at 16 bytes", total * 2.0 + T * 16.0),
    ("QLoRA: 4-bit frozen base + adapter at 16 bytes", total * 0.5 + T * 16.0) })
    Console.WriteLine($"{label,-48} {b / GB,6:F2} GB");

// 4. Data checks on made-up rows
string[] required = { "intent", "order_id", "urgent" };
var train = new (string Input, string Output)[]
{
    ("Where is order A-1001?", "{\"intent\":\"delivery\",\"order_id\":\"A-1001\",\"urgent\":false}"),
    ("I was charged twice for A-1002!", "{\"intent\":\"billing\",\"order_id\":\"A-1002\",\"urgent\":true}"),
    ("Where is order A-1001?", "{\"intent\":\"delivery\",\"order_id\":\"A-1001\",\"urgent\":false}"),
    ("Cancel A-1003 please", "{\"intent\":\"cancel\",\"order_id\":\"A-1003\"}"),
    ("Refund for A-1004", "intent: refund, order A-1004"),
    ("Change address on A-1005", "{\"intent\":\"address\",\"order_id\":\"A-1005\",\"urgent\":false}"),
};
string[] testInputs = { "Change address on A-1005", "Is A-1006 shipped yet?" };
var problems = new List<string>(); var seen = new HashSet<string>();
for (int n = 1; n <= train.Length; n++)
{
    var (inp, outp) = train[n - 1];
    try
    {
        using var doc = JsonDocument.Parse(outp);
        var keys = doc.RootElement.EnumerateObject().Select(p => p.Name).ToHashSet();
        var missing = required.Where(f => !keys.Contains(f)).OrderBy(f => f, StringComparer.Ordinal).ToList();
        if (missing.Count > 0) problems.Add($"row {n}: missing field {string.Join(", ", missing)}");
    }
    catch (JsonException) { problems.Add($"row {n}: answer is not valid JSON"); }
    if (!seen.Add(inp)) problems.Add($"row {n}: duplicate input");
    if (testInputs.Contains(inp)) problems.Add($"row {n}: also in the test set (leak)");
}
Console.WriteLine($"data check: {train.Length} training rows, {problems.Count} problems");
foreach (var p in problems) Console.WriteLine("  " + p);

// 5. Early stopping
double[] trainLoss = { 1.92, 1.21, 0.84, 0.55, 0.31, 0.18 };
double[] valLoss = { 1.95, 1.34, 1.10, 1.12, 1.25, 1.41 };
int best = Array.IndexOf(valLoss, valLoss.Min());
Console.WriteLine($"best epoch {best + 1} (validation loss {valLoss[best]:F2}); after it training loss keeps falling to {trainLoss[^1]:F2} but validation rises to {valLoss[^1]:F2}: overfitting");

// 6. Same test set, same scoring code for both models (made-up answers)
var expected = new (string Intent, string OrderId, bool Urgent)[] { ("delivery", "A-2001", false), ("billing", "A-2002", true), ("cancel", "A-2003", false), ("refund", "A-2004", false), ("delivery", "A-2005", true) };
string[] baseAns = { "{\"intent\":\"delivery\",\"order_id\":\"A-2001\",\"urgent\":false}", "Sure! The intent is billing for A-2002.",
    "{\"intent\":\"cancellation\",\"order_id\":\"A-2003\",\"urgent\":false}", "{\"intent\":\"refund\",\"order\":\"A-2004\"}",
    "{\"intent\":\"delivery\",\"order_id\":\"A-2005\",\"urgent\":false}" };
string[] tunedAns = { "{\"intent\":\"delivery\",\"order_id\":\"A-2001\",\"urgent\":false}", "{\"intent\":\"billing\",\"order_id\":\"A-2002\",\"urgent\":true}",
    "{\"intent\":\"cancel\",\"order_id\":\"A-2003\",\"urgent\":false}", "{\"intent\":\"refund\",\"order_id\":\"A-2004\",\"urgent\":false}",
    "{\"intent\":\"delivery\",\"order_id\":\"A-2005\",\"urgent\":false}" };

(double Valid, double Acc) Score(string[] answers)
{
    int valid = 0, correct = 0;
    for (int i = 0; i < expected.Length; i++)
    {
        JsonElement root;
        try { root = JsonDocument.Parse(answers[i]).RootElement; } catch (JsonException) { continue; }
        valid++;
        var w = expected[i];
        if (root.TryGetProperty("intent", out var a) && a.ValueKind == JsonValueKind.String && a.GetString() == w.Intent) correct++;
        if (root.TryGetProperty("order_id", out var b) && b.ValueKind == JsonValueKind.String && b.GetString() == w.OrderId) correct++;
        if (root.TryGetProperty("urgent", out var c) && (c.ValueKind == JsonValueKind.True || c.ValueKind == JsonValueKind.False) && c.GetBoolean() == w.Urgent) correct++;
    }
    return ((double)valid / expected.Length, (double)correct / (expected.Length * required.Length));
}
foreach (var (name, answers) in new[] { ("base model + good prompt", baseAns), ("LoRA fine-tuned", tunedAns) })
{
    var (v, acc) = Score(answers);
    Console.WriteLine($"{name,-25} valid JSON {100 * v,3:F0}%, field accuracy {100 * acc,3:F0}% ({expected.Length} test examples)");
}
