---
id: app-embeddings
title: Embeddings and vector search
module: apps
level: Intermediate
minutes: 75
maths: basic arithmetic
goal: Explain embeddings, find similar text by cosine similarity, and store and search vectors in a vector database from Python and C#.
prereqs: app-llm-api, dl-sequences
reviewed: 2026-11-02
updated: 2026-12-04
evidence: Twenty passages embedded with a real embedding model, five differently worded questions, and the rank of the correct passage for each.
code: Python executed 2026-12-04 (examples/embed-search/semantic_search.py) and 2026-11-02 (applied_basics.py cosine); embedding-model calls not run (no model in the build environment)
---
## In plain words
An **embedding** is a list of numbers (a vector) that represents the **meaning** of a piece of text, an image or a product. An embedding model is trained so that similar meanings get similar vectors: "vacation days" and "annual leave" end up close even though they share no words. **Cosine similarity** measures how close two vectors point (1 means same direction, 0 unrelated). **Vector search** embeds all your passages once, stores them, embeds each question, and returns the passages with the highest similarity. A **vector database** (pgvector in PostgreSQL, Azure AI Search, Qdrant, Elasticsearch and others) stores vectors with their text and metadata, and uses **approximate nearest-neighbour (ANN)** indexes such as **HNSW** to search millions of vectors quickly. Always embed questions and documents with the **same model**.

```diagram flow Text becomes a vector
note: Real vectors have hundreds or thousands of numbers.
- Text | For example "vacation days" | input
- Embedding model | Trained so similar meanings get similar vectors | model
- Vector | A list of numbers that represents the meaning | output
```

```diagram compare Close and far in meaning
note: Toy 3-number vectors from the executed demo below. 1 means the same direction, 0 means unrelated.
## Close | output
- "vacation days" and "annual leave policy" | 0.984 although they share no words
- "vacation days" and "vacation days" | 1.000
## Far | bad
- "vacation days" and "printer is jammed" | 0.170
```

```visual A question and its nearest pieces on a map
file: vector-search-map
alt: A map of document pieces as dots with a diamond for the question How do I return headphones. A dashed circle around the question contains the three closest pieces: Return policy, Refund steps and Damaged item claim. Shipping times, Store opening hours and Gift cards are far away. The closest pieces are sent to the model as evidence.
caption: Vector search turns the question into a point and finds the closest document pieces, even when no words match. The pieces and positions are made up.
```

```diagram layers What a vector database holds
- Vector | The numbers for each passage | store
- Text | The passage itself | store
- Metadata | Source, permissions, date, used for filtering | store
- ANN index | Approximate nearest-neighbour index such as HNSW for fast search over millions of vectors | process
```

```diagram lanes Embed once, then search for every question
note: Both lanes must use the same embedding model.
## Prepare once
- Documents | Your passages | input
- Embed each passage | With the embedding model | model
- Store | Vector, text and metadata | store
## For each question
- Question | The user's words | input
- Embed the question | Same model | model
- Search | Highest similarity, filtered by metadata | process
- Top passages | Returned with their text | output
```

## Real-world example
An IT help desk wants "my laptop won't connect to wifi" to find the article "Troubleshooting wireless network access". Keyword search misses it; vector search finds it because the meanings are close.

## How it works
1. Choose an embedding model (hosted API or a local model).
2. Split documents into passages; embed each; store vector + text + metadata (source, permissions, date).
3. Embed the user's question with the same model.
4. Find the most similar passages (top k), filtered by metadata.
5. Measure: for real questions, is the right passage in the top 3?

```diagram compare Keyword search and vector search
note: For the help-desk example above.
## Keyword search | bad
- Looks for the same words
- Misses the wireless article | "my laptop won't connect to wifi" shares no words with it
## Vector search | output
- Compares meaning
- Finds the article because the meanings are close
```

```diagram flow Retrieval steps
- Choose a model | Hosted API or local model | model
- Embed passages | Split documents first | process
- Store | Vector, text and metadata | store
- Embed the question | Same model | model
- Top k, filtered | Most similar passages the user may see | process
- Measure | Is the right passage in the top 3? | output
```

```anim Watch a question find its passages
scene: embed-search
scenario: Search with a filter | top 3 the user may see | ok
step: Passages become points | Each passage is embedded once; similar meanings land close together.
step: Embed the question | The question goes through the same model, so it lands on the same map.
step: Find the nearest passages | The closest points are the most similar meanings.
step: Filter by permission | Holiday pay is HR only, so it is removed for this user. | warn
step: Keep the top 3 | The three most similar passages the user may see, with their scores.
step: Measure | Is the right passage in the top 3? Here it is first.
note: A two-number map for the picture; real embeddings have hundreds of numbers. Passages and scores are made up.
```

```maths Comparing two embeddings with a dot product
situation: An embedding is a list of numbers that stands for a piece of text. Take two very short toy embeddings: a = [1, 2] and b = [3, 4]. Real embeddings have hundreds of numbers.
find: What is the dot product of a and b?
step: Multiply the numbers in the same position, then add | 1 × 3 + 2 × 4 = 11
result: The dot product is **11**.
formula: dot product = a₁ × b₁ + a₂ × b₂ + … (one product per position)
why: Vector search finds the stored texts whose embeddings give the highest score with the embedding of your question. For embeddings scaled to length 1, that score is the dot product.
caution: A dot product also grows when the lists simply contain bigger numbers, so 11 on its own does not mean "very similar". Real systems divide by the lengths of the two lists (cosine similarity) or scale every embedding to length 1 first. These toy numbers are not a measured similarity between two texts.
widget: dot 1,2,3,4
try: Compare a = [1, 2] with c = [2, −1]. What is the dot product, and what does it suggest?
answer: 1 × 2 + 2 × (−1) = 2 − 2 = 0. A dot product of 0 means the two lists point in unrelated directions: knowing one tells you nothing about the other.
```

### Cosine similarity, dot product and Euclidean distance
An embedding places a text as a point (or an arrow from zero) in a space with hundreds of dimensions. Three numbers are used to say how close two embeddings are:

| Measure | What it looks at | Higher or lower is closer? | Changes if a vector gets longer? |
|---|---|---|---|
| Cosine similarity | Only the angle between the two arrows | Higher (1 is the same direction) | No |
| Dot product | The angle and the two lengths | Higher | Yes |
| Euclidean distance | The straight-line gap between the two points | Lower (0 is the same point) | Yes |

```maths Three measures for the same two vectors
situation: Two toy embeddings, a = [3, 4] and b = [4, 3]. Real embeddings have hundreds of numbers; these are made up so you can check them in your head.
find: What are the dot product, the cosine similarity and the Euclidean distance, and what happens after normalising?
step: Dot product | 3 × 4 + 4 × 3 = 24
step: Length of a (b has the same length) | sqrt(3^2 + 4^2) = 5
step: Cosine similarity | 24 ÷ (5 × 5) = 0.96
step: Euclidean distance | sqrt((3 − 4)^2 + (4 − 3)^2) ≈ 1.414
step: Normalise a to length 1 (b becomes [0.8, 0.6]) | 3 ÷ 5 = 0.6
step: Dot product of the two unit vectors | 0.6 × 0.8 + 0.8 × 0.6 = 0.96
result: Cosine 0.96, dot product 24 and distance about 1.41. After normalising, the dot product equals the cosine similarity (0.96).
why: Most vector databases let you choose cosine, dot product or Euclidean distance. If every vector is normalised to length 1, all three give the same ranking, and the dot product is the cheapest to compute.
try: Double b to [8, 6]. Which of the three numbers change?
answer: The dot product doubles to 48 and the distance grows to sqrt(25 + 4) ≈ 5.39, but the cosine stays 0.96, because the direction did not change.
```

### Why normalising matters
A **normalised** vector has been divided by its own length, so its length is 1. Without normalising, a long vector can win on the dot product just because it is long. In the program below, a long catch-all FAQ passage comes first by dot product, even though two short passages match the question better. After normalising every vector, the three measures agree. Many embedding models already return normalised vectors; check the model card, and use the same setting for documents and questions.

### Where vector search falls short
- **Exact words and codes.** Product codes, names and error numbers can be missed. Combine vector search with keyword search ([Advanced RAG](lesson:app-rag-advanced)).
- **Negation and small details.** "Refund allowed" and "refund not allowed" can get very similar vectors.
- **A different domain.** A general model may not separate your company's look-alike documents well. Test it on your own questions, or fine-tune it ([how embedding models are trained](lesson:llm-embed-train)).
- **Similar is not correct.** The nearest passage may be on topic but out of date or wrong. Store dates and owners as metadata.
- **Approximate indexes** (such as HNSW) trade a little accuracy for speed, so a rare true match can be skipped.

### From vector search to RAG
Vector search finds passages; **retrieval-augmented generation (RAG)** then gives those passages to a language model, which writes an answer that cites them ([RAG lesson](lesson:app-rag)). A **vector database** stores the vectors with their text and metadata and searches them quickly. The [Live simulation](#live-simulation) below lets you move a question and watch the nearest passages change, and the [RAG and agents cheat sheet](page:cheat-rag-agents.html) summarises the choices.

### Related concepts

#### Embedding models
An **embedding model** is a trained model that turns text into a vector. Different models make different vectors, so vectors from two models cannot be compared. To choose one, consider which languages your documents use, the length of text it accepts, how many numbers each vector has (which affects storage), whether it is hosted or runs locally, and cost. Then test two or three candidates on your own questions. The [embedding storage calculator](calculator:embedding-storage-calculator) shows what the vector length and the number format mean for storage. Whatever you choose, embed documents and questions with that same model. If you change it later, you must re-embed everything.

```diagram fan Choosing an embedding model
note: Test candidates on your own questions before deciding.
- Your embedding model | One model for documents and questions | model
- Languages | Does it handle the languages you have? | process
- Text length | How much text can it take at once? | process
- Hosted or local | Data rules, cost and speed | warn
- Your own test | Is the right passage found? | output
```

#### Vector databases
A **vector database** stores vectors together with their text and metadata, and is built to find the nearest vectors quickly. Instead of comparing the question with every vector, it uses an **approximate nearest-neighbour (ANN)** index, which gives very close answers much faster than checking everything. It also applies metadata filters and handles inserts, updates and deletes.

```diagram flow What a vector database does for a query
- Query vector | The embedded question | input
- Metadata filter | Keep only allowed rows | warn
- ANN index | Jump to likely neighbours instead of scanning all | process
- Top k rows | Vector, text and metadata | output
```

#### pgvector
**pgvector** is an extension for the PostgreSQL database. It adds a vector column type and similarity search. Teams that already run PostgreSQL can keep vectors beside their other data, in the same tables, with the same backups, access control and queries. A dedicated vector database may still be chosen when vector search is the main workload, or when you need features that a general database lacks. Compare both on your own data and your own questions.

```diagram nest Vectors inside PostgreSQL
note: One system holds both kinds of data.
- PostgreSQL | The database you already run | store
- Table of passages | Text, source, permissions, date | store
- Vector column | Added by pgvector, with a similarity index | model
```

#### Metadata filters
**Metadata** is information about a passage rather than its text: source, date, language, permissions or product. A **metadata filter** limits the search to passages that match, for example only the current product, in the user's language, that the user may read. Filtering can happen before the vector search or during it. Permission filters must never be left to the model, so apply them in the search itself.

```diagram compare Without and with metadata filters
## No filter | bad
- Old versions and other products compete
- Restricted passages can be returned
## With filter | output
- Only matching source, date, language and product
- Only passages this user may read
```

## Live simulation
Search by meaning is a search for the nearest points on a map of embeddings.

```sim vs Embeddings and vector search
question: How does a search by meaning find related items, and what changes when you fetch more of them?
watch: Every word has a position. The query is a point on the same map, and search returns the closest stored points.
watch: Fetch more neighbours and the results soon reach other topics. Move the query between two topics and the results mix.
watch: Compare the two ways to measure closeness. Cosine similarity looks at direction only; distance also looks at how far away a point is.
try: mix | Move the query so that the results come from at least two topics with k of 6 or less.
predict: You ask for 12 neighbours, and each topic has 6 words. What happens to the results? | They stay in one topic | They begin to include other topics | They become more accurate
answer: 2 | Only 6 words belong to the nearest topic, so neighbours 7 to 12 must come from somewhere else. Fetching more always trades relevance for coverage.
leaves-out: The positions are made-up numbers on a 2-D map, grouped by topic on purpose. Real embeddings have hundreds of dimensions and come from a trained model, and large collections use approximate search rather than comparing with every item.
reference: examples/sim-llm/llm.py
```

## Python example
Toy 3-number vectors (real ones have hundreds or thousands of numbers):
```text Output of applied_basics.py cosine (executed)
cos('vacation days', 'annual leave policy') = 0.984
cos('vacation days', 'vacation days') = 1.000
cos('vacation days', 'printer is jammed') = 0.170
```
A complete semantic search you can run with plain Python: no model, no download and no package. Six passages have hand-made 4-number vectors. The positions loosely mean leave, money, IT and travel, so you can read them; real embeddings have hundreds of positions with no readable meaning. All data is made up.
```python semantic_search.py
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
```
```text Output of semantic_search.py (executed 2026-12-04)
question: How many vacation days do I get?  vector [0.9, 0.0, 0.1, 0.1]  length 0.911
length of D6 (the long FAQ): 2.858
raw vectors
  D1 Annual leave: 25 days a year         cosine 0.982  dot 0.830  distance 0.173
  D2 Request holiday in the HR portal     cosine 0.970  dot 0.760  distance 0.224
  D3 Claim travel expenses                cosine 0.164  dot 0.150  distance 1.241
  D4 Reset your laptop password           cosine 0.110  dot 0.100  distance 1.277
  D5 Wi-Fi will not connect               cosine 0.120  dot 0.100  distance 1.208
  D6 Long FAQ: leave, pay, travel and IT  cosine 0.657  dot 1.710  distance 2.362
  top 3 by cosine  : D1, D2, D6
  top 3 by dot     : D6, D1, D2
  top 3 by distance: D1, D2, D5
after normalising every vector to length 1
  D1 Annual leave: 25 days a year         cosine 0.982  dot 0.982  distance 0.188
  D2 Request holiday in the HR portal     cosine 0.970  dot 0.970  distance 0.246
  D3 Claim travel expenses                cosine 0.164  dot 0.164  distance 1.293
  D4 Reset your laptop password           cosine 0.110  dot 0.110  distance 1.334
  D5 Wi-Fi will not connect               cosine 0.120  dot 0.120  distance 1.326
  D6 Long FAQ: leave, pay, travel and IT  cosine 0.657  dot 0.657  distance 0.829
  top 3 by cosine  : D1, D2, D6
  top 3 by dot     : D1, D2, D6
  top 3 by distance: D1, D2, D6
```
The long FAQ passage D6 (length 2.858) is first by dot product on the raw vectors, although D1 and D2 match the question better. After normalising, all three measures give D1, D2 and then D6.

With a real embedding model through an OpenAI-compatible API (local Ollama here; not run for this guide):
```python embed_search.py (requires openai and a running embedding model)
import numpy as np
from openai import OpenAI
client = OpenAI(base_url="http://localhost:11434/v1", api_key="not-needed-locally")
def embed(texts): return np.array([d.embedding for d in client.embeddings.create(model="all-minilm", input=texts).data])
docs = ["Annual leave: 25 days per year", "Printer setup guide", "Wireless network troubleshooting"]
D = embed(docs); q = embed(["my laptop won't connect to wifi"])[0]
scores = D @ q / (np.linalg.norm(D, axis=1) * np.linalg.norm(q))
print(docs[int(scores.argmax())])
```

## .NET (C#) example
The same semantic search in plain C#, with no packages. It prints exactly the same lines as the Python program (compared automatically by `npm run verify:cases`).
```cs SemanticSearch.cs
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
```

With a real embedding model through Microsoft.Extensions.AI (needs a running local model; not run here):
`IEmbeddingGenerator` from Microsoft.Extensions.AI plus fast cosine similarity from `System.Numerics.Tensors`:
```cs Program.cs
using System.Numerics.Tensors;
using Microsoft.Extensions.AI;
using OllamaSharp;

IEmbeddingGenerator<string, Embedding<float>> embedder = new OllamaApiClient(new Uri("http://localhost:11434"), "all-minilm");

string[] docs = { "Annual leave: 25 days per year", "Printer setup guide", "Wireless network troubleshooting" };
var docVectors = await embedder.GenerateAsync(docs);
var question = await embedder.GenerateVectorAsync("my laptop won't connect to wifi");

var best = docs.Zip(docVectors, (text, e) => (text, score: TensorPrimitives.CosineSimilarity(e.Vector.Span, question.Span)))
               .OrderByDescending(x => x.score).First();
Console.WriteLine($"{best.text} ({best.score:F3})");
```
Method names have changed between package versions (older versions call it `GenerateEmbeddingVectorAsync`); check the version you install. For storage, use `Microsoft.Extensions.VectorData` connectors or PostgreSQL with pgvector through Npgsql.

## Applied Maths - Statistics
Short, optional reading. Open a topic to see the formula, what it means and two worked examples. The numbers are small, made-up values chosen so you can check them by hand.

### Cosine similarity (how close two meanings are)
**Where it is used:** vector search, to score how close a question embedding is to each stored chunk embedding.

```formula Cosine similarity
cosine = (a1×b1 + a2×b2 + ... + an×bn) ÷ (length of a × length of b)
length of a = sqrt(a1^2 + a2^2 + ... + an^2)
```
a and b are two embeddings (lists of numbers). The top part is the dot product.

**In plain words:** it measures the angle between two vectors. 1 means the same direction (similar meaning), 0 means unrelated, -1 means opposite.

**Example 1: similar texts.** Tiny embeddings a = (3, 4) and b = (4, 3). Dot product = 3×4 + 4×3 = 24. Lengths: sqrt(9 + 16) = 5 and sqrt(16 + 9) = 5. Cosine = 24 ÷ (5 × 5) = 24 ÷ 25 = 0.96, so very close.

**Example 2: unrelated texts.** a = (1, 0) and b = (0, 2). Dot product = 1×0 + 0×2 = 0. Cosine = 0 ÷ (1 × 2) = 0, so no similarity.

### Index size (how much memory the vectors need)
**Where it is used:** planning how many chunks a vector store can hold before you need a bigger machine or an approximate index.

```formula Memory for stored vectors
bytes = number of chunks × dimensions × bytes per number
```
A 32-bit float uses 4 bytes. Dimensions is the length of each embedding.

**In plain words:** multiply how many vectors you have by how long each one is, then by the size of one number.

**Example 1: a small help centre.** 100,000 chunks × 384 dimensions × 4 bytes = 153,600,000 bytes, about 153.6 MB.

**Example 2: a large archive.** 1,000,000 chunks × 1,536 dimensions × 4 bytes = 6,144,000,000 bytes, about 6.1 GB. That is 40 times more memory, so size choices matter.

## Maths behind it
- Vectors and vector spaces (linear algebra)
- Dot product and cosine similarity
- Euclidean distance and normalising a vector to length 1
- Approximate nearest-neighbour search (HNSW graphs)
- Contrastive learning (how embedding models are trained)

## Common mistakes
- Embedding documents with one model and questions with another.
- Relying on vectors alone for exact codes and names (combine with keyword search; see [Advanced RAG](lesson:app-rag-advanced)).
- Storing vectors without permission metadata, so you cannot filter what each user may see.
- Changing the embedding model without re-embedding every stored passage.
- Choosing a model or a database by reputation instead of testing it on your own questions.
- Ranking by dot product on vectors that are not normalised, so long passages win just because they are long.
- Assuming the nearest passage is correct. It is only the most similar; check dates, owners and permissions.

```diagram compare Mixing embedding models
## Different models | bad
- Documents embedded with model A
- Questions embedded with model B
- Vectors do not line up, so results are poor
## Same model | output
- Documents and questions both use model A
- Similar meanings get similar vectors
```

## Quick check
Q: Why can vector search find "annual leave" for a question about "vacation days"?
A: Embeddings represent meaning, so different words with similar meaning get close vectors.

Q: What does a vector database add over a simple list?
A: Fast approximate search over millions of vectors, plus storage of text and metadata for filtering.

Q: What must stay the same for documents and questions?
A: The embedding model.

Q: Why might a team choose pgvector?
A: It adds vector search to PostgreSQL, so vectors can live beside the team's other data without a new system to run.

Q: Two vectors are normalised to length 1. Why do cosine similarity and the dot product then give the same ranking?
A: Cosine is the dot product divided by the two lengths. When both lengths are 1, nothing is divided, so the two numbers are equal.
