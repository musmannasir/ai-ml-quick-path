# From lesson 'app-embeddings' (apps). Code status: Python executed 2026-12-04 (examples/embed-search/semantic_search.py) and 2026-11-02 (applied_basics.py cosine); embedding-model calls not run (no model in the build environment)
"""Semantic search on a tiny MADE-UP set, with no model and no downloads (standard library only).

Each passage has a hand-made 4-number "embedding". The four positions loosely mean leave, money, IT and travel, so
you can read the numbers; real embeddings have hundreds of positions with no readable meaning. The program ranks the
passages for a question by cosine similarity, dot product and Euclidean distance, first on the raw vectors and then
after scaling every vector to length 1 (normalising). The C# version in dotnet/Program.cs prints exactly the same lines.
Run:  python semantic_search.py
"""
import math

DOCS = [("D1", "Annual leave: 25 days a year", [0.9, 0.1, 0.0, 0.2]),
        ("D2", "Request holiday in the HR portal", [0.8, 0.0, 0.3, 0.1]),
        ("D3", "Claim travel expenses", [0.1, 0.8, 0.0, 0.6]),
        ("D4", "Reset your laptop password", [0.0, 0.0, 1.0, 0.0]),
        ("D5", "Wi-Fi will not connect", [0.0, 0.1, 0.9, 0.1]),
        ("D6", "Long FAQ: leave, pay, travel and IT", [1.6, 1.4, 1.3, 1.4])]
QUESTION = ("How many vacation days do I get?", [0.9, 0.0, 0.1, 0.1])

def dot(a, b): return sum(x * y for x, y in zip(a, b))
def length(a): return math.sqrt(dot(a, a))
def cosine(a, b): return dot(a, b) / (length(a) * length(b))
def euclid(a, b): return math.sqrt(sum((x - y) ** 2 for x, y in zip(a, b)))
def unit(a): return [x / length(a) for x in a]

def show(title, q, docs):
    print(title)
    rows = [(d, t, cosine(q, v), dot(q, v), euclid(q, v)) for d, t, v in docs]
    for d, t, c, p, e in rows:
        print("  %s %-36s cosine %.3f  dot %.3f  distance %.3f" % (d, t, c, p, e))
    for name, key, rev in (("cosine", 2, True), ("dot", 3, True), ("distance", 4, False)):
        order = sorted(rows, key=lambda r: r[key], reverse=rev)
        print("  top 3 by %-8s: %s" % (name, ", ".join(r[0] for r in order[:3])))

q = QUESTION[1]
print("question: %s  vector %s  length %.3f" % (QUESTION[0], q, length(q)))
print("length of D6 (the long FAQ): %.3f" % length(DOCS[5][2]))
show("raw vectors", q, DOCS)
show("after normalising every vector to length 1", unit(q), [(d, t, unit(v)) for d, t, v in DOCS])
