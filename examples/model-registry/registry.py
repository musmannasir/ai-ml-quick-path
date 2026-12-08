"""A simplified, educational model registry (standard library only).

It shows the ideas behind a model registry: immutable versions, lineage, checksums, an approval gate, aliases and
rollback. It is NOT a production registry and not a replacement for MLflow or Azure Machine Learning: it keeps
everything in memory, has no users, permissions or storage, and the "models" are short made-up strings.
Every metric, date, commit and package pin below is MADE UP for the tutorial tutorials/model-versioning-and-registry.
A C# twin in dotnet/Program.cs prints exactly the same lines.
Run:  python registry.py
"""
import hashlib

def sha(text):
    """First 12 hex characters of the SHA-256 checksum of a text (UTF-8)."""
    return hashlib.sha256(text.encode("utf-8")).hexdigest()[:12]

# ---- 1. The acceptance criteria (written before any candidate is trained) ----
MIN_AUC = 0.80           # absolute floor on the frozen test set
MIN_GAIN = 0.005         # must beat the current champion by at least this much
MAX_FAIRNESS_GAP = 0.05  # largest allowed difference in recall between customer groups
MAX_P95_MS = 50          # 95th percentile prediction time in milliseconds

class Registry:
    def __init__(self, name):
        self.name = name
        self.versions = []      # immutable records, one per registered version
        self.artifacts = {}     # version -> artifact bytes, standing in for the artifact store
        self.tags = {}          # version -> {key: value}; tags may change, the record may not
        self.aliases = {}       # alias -> version number
        self.audit = []         # append-only audit trail

    def record(self, when, text):
        self.audit.append(f"{when}  {text}")

    def register(self, when, artifact, data_snapshot, commit, deps, params, auc, gap, p95):
        version = len(self.versions) + 1
        entry = (("version", version), ("checksum", sha(artifact)), ("data", sha(data_snapshot)), ("commit", commit),
                 ("deps", deps), ("params", params), ("auc", auc), ("gap", gap), ("p95", p95))
        self.versions.append(entry)     # a tuple: the record cannot be changed after registration
        self.artifacts[version] = artifact
        self.tags[version] = {"validation_status": "pending"}
        self.record(when, f"registered version {version} (checksum {sha(artifact)})")
        return version

    def get(self, version):
        return dict(self.versions[version - 1])

    def update(self, version, field, value):
        if field != "description":
            raise PermissionError(f"version {version} is immutable: '{field}' cannot change; register a new version")

    def set_tag(self, when, version, key, value):
        self.tags[version][key] = value
        self.record(when, f"tag version {version}: {key}={value}")

    def set_alias(self, when, alias, version):
        old = self.aliases.get(alias)
        self.aliases[alias] = version
        self.record(when, f"alias {alias}: {'none' if old is None else 'v' + str(old)} -> v{version}")

    def resolve(self, alias):
        """Return the version an alias points to, after checking that its artifact is unchanged."""
        version = self.aliases[alias]
        if sha(self.artifacts[version]) != self.get(version)["checksum"]:
            raise ValueError(f"checksum mismatch for version {version}: refusing to load a changed artifact")
        return version

    def last_approved_before(self, version):
        for v in range(version - 1, 0, -1):
            if self.tags[v].get("validation_status") == "approved":
                return v
        return None

def gate(candidate, champion):
    """Return the list of failed criteria (empty means the candidate passes)."""
    fails = []
    if candidate["auc"] < MIN_AUC:
        fails.append(f"AUC {candidate['auc']:.3f} below {MIN_AUC:.3f}")
    if champion is not None and candidate["auc"] < champion["auc"] + MIN_GAIN:
        fails.append(f"AUC {candidate['auc']:.3f} does not beat champion {champion['auc']:.3f} by {MIN_GAIN:.3f}")
    if candidate["gap"] > MAX_FAIRNESS_GAP:
        fails.append(f"fairness gap {candidate['gap']:.2f} above {MAX_FAIRNESS_GAP:.2f}")
    if candidate["p95"] > MAX_P95_MS:
        fails.append(f"p95 {candidate['p95']} ms above {MAX_P95_MS} ms")
    return fails

reg = Registry("churn-classifier")
print("Simplified educational registry: in memory, made-up models and metrics. Not a replacement for MLflow.")

# ---- 2. Register four versions with their lineage and evaluation results ----
OCT, NOV = "customers-2026-10.csv rows=48210", "customers-2026-11.csv rows=51877"
DEPS = "python 3.12, scikit-learn 1.6.1"
candidates = [
    ("2026-11-02", "logreg weights=0.42,-1.30,0.07 bias=0.10", OCT, "a1c9e04", DEPS, "logistic C=1.0", 0.861, 0.03, 12),
    ("2026-11-09", "gboost trees=300 depth=4 seed=7", OCT, "b7d21f3", DEPS, "gboost n=300 depth=4", 0.874, 0.08, 34),
    ("2026-11-16", "gboost trees=200 depth=3 seed=7", NOV, "c3e8a10", DEPS, "gboost n=200 depth=3", 0.879, 0.04, 31),
    ("2026-11-23", "gboost trees=120 depth=3 seed=11", NOV, "d90b6c2", DEPS, "gboost n=120 depth=3", 0.876, 0.03, 22),
]
rows, decisions = [], []
for when, art, data, commit, deps, params, auc, gap, p95 in candidates:
    v = reg.register(when, art, data, commit, deps, params, auc, gap, p95)
    e = reg.get(v)
    rows.append(f"  v{v}     {e['checksum']}  {e['data']}  {e['commit']}  {e['params']:<21}  {auc:.3f}  {gap:.2f}  {p95:>3} ms")

    # ---- 3. Validate the candidate against the champion, then promote or reject it ----
    champion = reg.get(reg.aliases["champion"]) if "champion" in reg.aliases else None
    reg.set_alias(when, "candidate", v)
    fails = gate(e, champion)
    if fails:
        reg.set_tag(when, v, "validation_status", "rejected")
        decisions.append(f"  v{v}: REJECTED, " + "; ".join(fails))
    else:
        reg.set_tag(when, v, "validation_status", "approved")
        reg.set_alias(when, "champion", v)
        decisions.append(f"  v{v}: approved and promoted to champion")

print()
print("version  checksum      data          commit   params                 AUC    gap   p95")
for row in rows:
    print(row)
print()
print(f"Gate: AUC >= {MIN_AUC:.2f}, gain over champion >= {MIN_GAIN}, fairness gap <= {MAX_FAIRNESS_GAP}, p95 <= {MAX_P95_MS} ms")
for line in decisions:
    print(line)

# ---- 4. Serving code loads by alias, never by a hard-coded version ----
v = reg.resolve("champion")
e = reg.get(v)
print()
print(f"champion -> v{v}: checksum {e['checksum']} verified, data {e['data']}, commit {e['commit']}, {e['deps']}")

# ---- 5. A version is immutable: changing its metrics is refused ----
try:
    reg.update(2, "auc", 0.90)
except PermissionError as err:
    print(f"edit refused: {err}")

# ---- 6. Monitoring finds a problem with v3 in production: roll back the alias ----
when = "2026-11-25"
reg.record(when, "monitoring: v3 recall for new customers fell from 0.71 to 0.58 (alert)")
back = reg.last_approved_before(reg.aliases["champion"])
reg.set_tag(when, 3, "validation_status", "rolled_back")
reg.set_alias(when, "champion", back)
print(f"rollback: champion -> v{reg.resolve('champion')} (last approved version before v3); no retraining, no redeploy of code")

# ---- 7. Someone overwrites the v1 file in the artifact store: the checksum catches it ----
reg.artifacts[1] = reg.artifacts[1].replace("bias=0.10", "bias=0.15")
try:
    reg.resolve("champion")
except ValueError as err:
    print(f"load refused: {err}")

# ---- 8. The audit trail ----
print()
print("Audit trail")
for line in reg.audit:
    print("  " + line)
print()
print("Tags: " + ", ".join(f"v{v}={t['validation_status']}" for v, t in reg.tags.items()))
