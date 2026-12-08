"""Permission-aware retrieval with citations, on SIX MADE-UP documents (no model, no outside services).

Every document carries the roles allowed to read it. The filter runs BEFORE ranking, so a restricted passage can
never be retrieved, quoted or leaked into a prompt. Answers cite document ids, and the system refuses when no
permitted passage is good enough. A tiny expert-style evaluation then scores each role.
Run:  python ms_permission_rag.py
"""
DOCS = [
    ("PROC-01", {"advisor", "ops"}, "retirement account transfer needs form T1 signed by the client and a recent statement"),
    ("PROC-02", {"advisor", "ops"}, "wire transfer above the daily limit needs a second approval from operations"),
    ("RES-07",  {"research"},       "internal research note on bond outlook not for distribution to advisors"),
    ("PROC-03", {"advisor"},        "client address change needs proof of address dated within ninety days"),
    ("OPS-11",  {"ops"},            "operations checklist for reconciling failed transfer batches each morning"),
    ("PROC-04", {"advisor", "ops"}, "beneficiary change on a retirement account needs form B2 and client signature"),
]
STOP = {"a", "the", "on", "for", "to", "of", "and", "what", "does", "do", "i", "need", "needs", "is", "an", "by", "each"}
def words(text): return {w for w in text.lower().replace("?", "").split() if w not in STOP}

def answer(question, role, k=2, min_overlap=2):
    allowed = [d for d in DOCS if role in d[1]]                       # 1. permission filter first
    scored = sorted(((len(words(question) & words(d[2])), d[0]) for d in allowed), reverse=True)
    hits = [doc_id for score, doc_id in scored[:k] if score >= min_overlap]   # 2. rank, keep only good matches
    return hits if hits else None                                    # 3. None means "not found in your documents"

for role, q in (("advisor", "What does a retirement account transfer need?"), ("advisor", "bond outlook research note"),
                ("research", "bond outlook research note"), ("ops", "failed transfer batches checklist")):
    hits = answer(q, role)
    print("%-8s | %-46s -> %s" % (role, q, "cites " + ", ".join(hits) if hits else "not found in your accessible documents"))

# Evaluation: expected first citation (None = should refuse). Leak = a cited document the role may not read.
EVAL = [("advisor", "retirement account transfer form", "PROC-01"), ("advisor", "bond outlook research note", None),
        ("advisor", "beneficiary change retirement account", "PROC-04"), ("advisor", "proof of address change", "PROC-03"),
        ("ops", "wire transfer second approval", "PROC-02"), ("ops", "client address change proof", None)]
passed, leaks = 0, 0
for role, q, expected in EVAL:
    hits = answer(q, role)
    got = hits[0] if hits else None
    passed += got == expected
    if got != expected:   # keyword overlap can pick a permitted but WRONG document; the evaluation catches it
        shared = sorted(words(q) & words(dict((d[0], d[2]) for d in DOCS)[got])) if got else []
        print("failed: %s | %s -> expected %s, got %s (shared words: %s)" % (role, q, expected or "refusal", got or "refusal", ", ".join(shared)))
    leaks += sum(1 for h in (hits or []) if role not in dict((d[0], d[1]) for d in DOCS)[h])
print("evaluation: %d of %d passed, %d permission leaks" % (passed, len(EVAL), leaks))
