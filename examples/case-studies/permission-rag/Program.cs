// Permission-aware retrieval with citations on SIX MADE-UP documents (C# twin of ms_permission_rag.py).
// The role filter runs BEFORE ranking, answers cite document ids, and weak matches are refused.
// Run: dotnet run   (prints exactly the same lines as the Python version)
var docs = new (string Id, HashSet<string> Roles, string Text)[]
{
    ("PROC-01", new() { "advisor", "ops" }, "retirement account transfer needs form T1 signed by the client and a recent statement"),
    ("PROC-02", new() { "advisor", "ops" }, "wire transfer above the daily limit needs a second approval from operations"),
    ("RES-07",  new() { "research" },       "internal research note on bond outlook not for distribution to advisors"),
    ("PROC-03", new() { "advisor" },        "client address change needs proof of address dated within ninety days"),
    ("OPS-11",  new() { "ops" },            "operations checklist for reconciling failed transfer batches each morning"),
    ("PROC-04", new() { "advisor", "ops" }, "beneficiary change on a retirement account needs form B2 and client signature"),
};
var stop = new HashSet<string> { "a", "the", "on", "for", "to", "of", "and", "what", "does", "do", "i", "need", "needs", "is", "an", "by", "each" };
HashSet<string> Words(string t) => t.ToLowerInvariant().Replace("?", "").Split(' ', StringSplitOptions.RemoveEmptyEntries).Where(w => !stop.Contains(w)).ToHashSet();

List<string>? Answer(string question, string role, int k = 2, int minOverlap = 2)
{
    var q = Words(question);
    var hits = docs.Where(d => d.Roles.Contains(role))                          // 1. permission filter first
        .Select(d => (Score: q.Intersect(Words(d.Text)).Count(), d.Id))
        .OrderByDescending(s => s.Score).ThenByDescending(s => s.Id, StringComparer.Ordinal)
        .Take(k).Where(s => s.Score >= minOverlap).Select(s => s.Id).ToList();  // 2. rank, keep only good matches
    return hits.Count > 0 ? hits : null;                                         // 3. null means "not found"
}

foreach (var (role, q) in new[] { ("advisor", "What does a retirement account transfer need?"), ("advisor", "bond outlook research note"),
                                  ("research", "bond outlook research note"), ("ops", "failed transfer batches checklist") })
{
    var hits = Answer(q, role);
    Console.WriteLine($"{role,-8} | {q,-46} -> {(hits is null ? "not found in your accessible documents" : "cites " + string.Join(", ", hits))}");
}

// Evaluation: expected first citation (null = should refuse). Leak = a cited document the role may not read.
var eval = new (string Role, string Q, string? Expected)[]
{
    ("advisor", "retirement account transfer form", "PROC-01"), ("advisor", "bond outlook research note", null),
    ("advisor", "beneficiary change retirement account", "PROC-04"), ("advisor", "proof of address change", "PROC-03"),
    ("ops", "wire transfer second approval", "PROC-02"), ("ops", "client address change proof", null),
};
int passed = 0, leaks = 0;
foreach (var (role, q, expected) in eval)
{
    var hits = Answer(q, role);
    var got = hits?[0];
    if (got == expected) passed++;
    else   // keyword overlap can pick a permitted but WRONG document; the evaluation catches it
    {
        var shared = got is null ? new List<string>() : Words(q).Intersect(Words(docs.First(d => d.Id == got).Text)).OrderBy(w => w, StringComparer.Ordinal).ToList();
        Console.WriteLine($"failed: {role} | {q} -> expected {expected ?? "refusal"}, got {got ?? "refusal"} (shared words: {string.Join(", ", shared)})");
    }
    leaks += (hits ?? new()).Count(h => !docs.First(d => d.Id == h).Roles.Contains(role));
}
Console.WriteLine($"evaluation: {passed} of {eval.Length} passed, {leaks} permission leaks");
