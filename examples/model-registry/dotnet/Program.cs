// A simplified, educational model registry (no packages).
// It shows immutable versions, lineage, checksums, an approval gate, aliases and rollback. It is NOT a production
// registry and not a replacement for MLflow or Azure Machine Learning: everything is in memory and the "models" are
// short made-up strings. Every metric, date, commit and package pin is MADE UP for tutorials/model-versioning-and-registry.
// Twin of ../registry.py: it prints exactly the same lines (checked by npm run verify:cases).
using System.Globalization;
using System.Security.Cryptography;
using System.Text;

CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

// ---- 1. The acceptance criteria (written before any candidate is trained) ----
const double MinAuc = 0.80;          // absolute floor on the frozen test set
const double MinGain = 0.005;        // must beat the current champion by at least this much
const double MaxFairnessGap = 0.05;  // largest allowed difference in recall between customer groups
const int MaxP95Ms = 50;             // 95th percentile prediction time in milliseconds

List<string> Gate(ModelVersion c, ModelVersion? champion)
{
    var fails = new List<string>();
    if (c.Auc < MinAuc) fails.Add($"AUC {c.Auc:F3} below {MinAuc:F3}");
    if (champion is not null && c.Auc < champion.Auc + MinGain)
        fails.Add($"AUC {c.Auc:F3} does not beat champion {champion.Auc:F3} by {MinGain:F3}");
    if (c.Gap > MaxFairnessGap) fails.Add($"fairness gap {c.Gap:F2} above {MaxFairnessGap:F2}");
    if (c.P95 > MaxP95Ms) fails.Add($"p95 {c.P95} ms above {MaxP95Ms} ms");
    return fails;
}

var reg = new Registry("churn-classifier");
Console.WriteLine("Simplified educational registry: in memory, made-up models and metrics. Not a replacement for MLflow.");

// ---- 2. Register four versions with their lineage and evaluation results ----
const string Oct = "customers-2026-10.csv rows=48210", Nov = "customers-2026-11.csv rows=51877";
const string Deps = "python 3.12, scikit-learn 1.6.1";
var candidates = new (string When, string Art, string Data, string Commit, string Params, double Auc, double Gap, int P95)[]
{
    ("2026-11-02", "logreg weights=0.42,-1.30,0.07 bias=0.10", Oct, "a1c9e04", "logistic C=1.0", 0.861, 0.03, 12),
    ("2026-11-09", "gboost trees=300 depth=4 seed=7", Oct, "b7d21f3", "gboost n=300 depth=4", 0.874, 0.08, 34),
    ("2026-11-16", "gboost trees=200 depth=3 seed=7", Nov, "c3e8a10", "gboost n=200 depth=3", 0.879, 0.04, 31),
    ("2026-11-23", "gboost trees=120 depth=3 seed=11", Nov, "d90b6c2", "gboost n=120 depth=3", 0.876, 0.03, 22),
};
var rows = new List<string>();
var decisions = new List<string>();
foreach (var c in candidates)
{
    int v = reg.Register(c.When, c.Art, c.Data, c.Commit, Deps, c.Params, c.Auc, c.Gap, c.P95);
    var e = reg.Get(v);
    rows.Add($"  v{v}     {e.Checksum}  {e.Data}  {e.Commit}  {e.Params,-21}  {c.Auc:F3}  {c.Gap:F2}  {c.P95,3} ms");

    // ---- 3. Validate the candidate against the champion, then promote or reject it ----
    var champion = reg.Aliases.TryGetValue("champion", out int ch) ? reg.Get(ch) : null;
    reg.SetAlias(c.When, "candidate", v);
    var fails = Gate(e, champion);
    if (fails.Count > 0)
    {
        reg.SetTag(c.When, v, "validation_status", "rejected");
        decisions.Add($"  v{v}: REJECTED, " + string.Join("; ", fails));
    }
    else
    {
        reg.SetTag(c.When, v, "validation_status", "approved");
        reg.SetAlias(c.When, "champion", v);
        decisions.Add($"  v{v}: approved and promoted to champion");
    }
}

Console.WriteLine();
Console.WriteLine("version  checksum      data          commit   params                 AUC    gap   p95");
foreach (var row in rows) Console.WriteLine(row);
Console.WriteLine();
Console.WriteLine($"Gate: AUC >= {MinAuc:F2}, gain over champion >= {MinGain}, fairness gap <= {MaxFairnessGap}, p95 <= {MaxP95Ms} ms");
foreach (var line in decisions) Console.WriteLine(line);

// ---- 4. Serving code loads by alias, never by a hard-coded version ----
int cv = reg.Resolve("champion");
var ce = reg.Get(cv);
Console.WriteLine();
Console.WriteLine($"champion -> v{cv}: checksum {ce.Checksum} verified, data {ce.Data}, commit {ce.Commit}, {ce.Deps}");

// ---- 5. A version is immutable: changing its metrics is refused ----
try { reg.Update(2, "auc", 0.90); }
catch (UnauthorizedAccessException err) { Console.WriteLine($"edit refused: {err.Message}"); }

// ---- 6. Monitoring finds a problem with v3 in production: roll back the alias ----
const string When = "2026-11-25";
reg.Record(When, "monitoring: v3 recall for new customers fell from 0.71 to 0.58 (alert)");
int back = reg.LastApprovedBefore(reg.Aliases["champion"]) ?? throw new InvalidOperationException("no approved version");
reg.SetTag(When, 3, "validation_status", "rolled_back");
reg.SetAlias(When, "champion", back);
Console.WriteLine($"rollback: champion -> v{reg.Resolve("champion")} (last approved version before v3); no retraining, no redeploy of code");

// ---- 7. Someone overwrites the v1 file in the artifact store: the checksum catches it ----
reg.Artifacts[1] = reg.Artifacts[1].Replace("bias=0.10", "bias=0.15");
try { reg.Resolve("champion"); }
catch (InvalidDataException err) { Console.WriteLine($"load refused: {err.Message}"); }

// ---- 8. The audit trail ----
Console.WriteLine();
Console.WriteLine("Audit trail");
foreach (var line in reg.Audit) Console.WriteLine("  " + line);
Console.WriteLine();
Console.WriteLine("Tags: " + string.Join(", ", reg.Tags.Select(t => $"v{t.Key}={t.Value["validation_status"]}")));

// A record type with init-only properties: once registered, a version cannot be changed.
record ModelVersion(int Version, string Checksum, string Data, string Commit, string Deps, string Params, double Auc, double Gap, int P95);

class Registry(string name)
{
    public string Name { get; } = name;
    public List<ModelVersion> Versions { get; } = new();
    public Dictionary<int, string> Artifacts { get; } = new();          // stands in for the artifact store
    public SortedDictionary<int, Dictionary<string, string>> Tags { get; } = new();  // tags may change, the record may not
    public Dictionary<string, int> Aliases { get; } = new();
    public List<string> Audit { get; } = new();                         // append-only audit trail

    public static string Sha(string text) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(text))).ToLowerInvariant()[..12];

    public void Record(string when, string text) => Audit.Add($"{when}  {text}");

    public int Register(string when, string artifact, string dataSnapshot, string commit, string deps, string prms, double auc, double gap, int p95)
    {
        int version = Versions.Count + 1;
        Versions.Add(new ModelVersion(version, Sha(artifact), Sha(dataSnapshot), commit, deps, prms, auc, gap, p95));
        Artifacts[version] = artifact;
        Tags[version] = new Dictionary<string, string> { ["validation_status"] = "pending" };
        Record(when, $"registered version {version} (checksum {Sha(artifact)})");
        return version;
    }

    public ModelVersion Get(int version) => Versions[version - 1];

    public void Update(int version, string field, object value)
    {
        if (field != "description")
            throw new UnauthorizedAccessException($"version {version} is immutable: '{field}' cannot change; register a new version");
    }

    public void SetTag(string when, int version, string key, string value)
    {
        Tags[version][key] = value;
        Record(when, $"tag version {version}: {key}={value}");
    }

    public void SetAlias(string when, string alias, int version)
    {
        string old = Aliases.TryGetValue(alias, out int o) ? "v" + o : "none";
        Aliases[alias] = version;
        Record(when, $"alias {alias}: {old} -> v{version}");
    }

    // Return the version an alias points to, after checking that its artifact is unchanged.
    public int Resolve(string alias)
    {
        int version = Aliases[alias];
        if (Sha(Artifacts[version]) != Get(version).Checksum)
            throw new InvalidDataException($"checksum mismatch for version {version}: refusing to load a changed artifact");
        return version;
    }

    public int? LastApprovedBefore(int version)
    {
        for (int v = version - 1; v >= 1; v--)
            if (Tags[v].GetValueOrDefault("validation_status") == "approved") return v;
        return null;
    }
}
