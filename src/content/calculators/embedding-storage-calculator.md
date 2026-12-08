=== summary ===
The raw size of a set of embeddings is **number of vectors × dimensions × bytes per dimension**. One million vectors of 1,536 dimensions stored as Float32 (4 bytes each) take 6,144,000,000 bytes: 6.14 GB, or 5.72 GiB. Float16 halves that and Int8 quarters it, with some loss of precision. A real vector database stores more than raw vectors: metadata such as IDs and filter fields, an index such as HNSW, and often several copies. Those amounts depend on the database and its settings, so the calculator takes them as **your assumptions** rather than inventing a percentage. It shows each part, one copy and the total across copies, in decimal GB and binary GiB.

=== body ===
## How to use the calculator

1. Enter the **number of vectors**. With retrieval-augmented generation (RAG) that is usually one vector per chunk of text.
2. Enter the **dimensions**: the length of each embedding. It is fixed by the embedding model you choose, so read it in the model's documentation or check the length of one vector it returns. The dimension buttons are common vector lengths, not a claim about any particular model.
3. Choose the **storage representation**: Float32, Float16 or Int8.
4. Optionally add **metadata bytes per vector**, an **index overhead allowance** and the number of **stored copies**, counting the primary copy.

## The formula

```formula Embedding storage (estimate)
raw vector bytes = vectors × dimensions × bytes per dimension
metadata bytes   = vectors × metadata bytes per vector
index overhead   = raw vector bytes × overhead percent ÷ 100
one copy         = raw + metadata + index overhead
total            = one copy × stored copies
```

- **Bytes per dimension:** 4 for Float32, 2 for Float16, 1 for Int8.
- **GB and GiB:** 1 GB is 1,000,000,000 bytes and 1 GiB is 1,073,741,824 bytes. Cloud quotas and tools do not all use the same unit.

Azure AI Search documents the same raw-size formula, documents times dimensions times the size of the data type, with 4 bytes for single-precision and 2 or 1 bytes for its narrower types ([vector index size](source:azure-search-vector-size)).

```maths Raw storage for two collections
situation: Two made-up collections stored as Float32 (4 bytes per dimension): a help centre with 100,000 chunks of 384 dimensions, and an archive with 1,000,000 chunks of 1,536 dimensions. The same examples are in the embeddings lesson.
find: The raw vector bytes of each, in decimal and binary units.
step: Help centre | 100,000 × 384 × 4 = 153,600,000
step: In MiB (1,048,576 bytes) | 153,600,000 ÷ 1,048,576 ≈ 146.48
step: Archive | 1,000,000 × 1,536 × 4 = 6,144,000,000
step: In GiB | 6,144,000,000 ÷ 1,073,741,824 ≈ 5.72
step: Archive at Int8 | 1,000,000 × 1,536 × 1 = 1,536,000,000
result: 153.6 MB (about 146.48 MiB) for the help centre and 6.14 GB (about 5.72 GiB) for the archive, or 1.54 GB at Int8.
why: Storage grows in a straight line with each factor. Ten times the vectors, or four times the bytes per number, means ten or four times the storage.
```

## How many vectors?

If you know your documents but not your chunk count, estimate it from your chunking rule and say what you assumed. The [RAG lesson](lesson:app-rag) explains chunking.

```maths Estimating the vector count from documents
situation: An assumed archive of 2,000 documents of about 25,000 words each, split into chunks of 500 words with no overlap, one vector per chunk.
find: The number of vectors.
step: Chunks per document | 25,000 ÷ 500 = 50
step: Vectors for all documents | 2,000 × 50 = 100,000
result: About 100,000 vectors. With 384 dimensions at Float32 that is the 153.6 MB help-centre example.
caution: Overlapping chunks, short documents, tables and titles all change the count. Count the chunks your pipeline really produces once you have it.
why: The vector count is the factor you know least at the start, so state how you estimated it.
```

## Metadata, index overhead and copies

These three are assumptions you enter, because they depend on the product, the index type and its settings.

- **Metadata:** IDs, filter fields (date, department, permissions) and often the chunk text itself. A 500-word chunk is a few kilobytes of text, which can be larger than its vector.
- **Index overhead:** an approximate nearest-neighbour index such as HNSW stores a graph of links between vectors. Azure AI Search says the HNSW memory overhead for uncompressed Float32 vectors ranges from 1% to 20%, smaller for long vectors and larger with more links per vector ([vector index size](source:azure-search-vector-size)). Other products and settings differ, so there is no universal figure; measure your own index.
- **Per-vector headers:** databases add a little per vector. pgvector, for example, documents 4 × dimensions + 8 bytes for its `vector` type and 2 × dimensions + 8 for `halfvec` ([pgvector](source:pgvector)). Enter such overhead as metadata bytes.
- **Copies:** replicas for availability multiply everything. Some engines also keep extra copies inside one index: Azure AI Search stores vector fields in several forms for different purposes and documents settings that remove optional ones ([storage options](source:azure-search-vector-storage)).

```maths One million vectors with metadata, an index and replicas
situation: 1,000,000 vectors of 768 dimensions at Float16 (2 bytes), an assumed 500 bytes of metadata per vector, an assumed 20% index overhead, and 3 stored copies. All figures are made up for illustration.
find: The storage for one copy and for all copies.
step: Raw vectors | 1,000,000 × 768 × 2 = 1,536,000,000
step: Metadata | 1,000,000 × 500 = 500,000,000
step: Index overhead | 1,536,000,000 × 20 ÷ 100 = 307,200,000
step: One copy | 1,536,000,000 + 500,000,000 + 307,200,000 = 2,343,200,000
step: Three copies | 2,343,200,000 × 3 = 7,029,600,000
result: About 2.34 GB per copy and 7.03 GB in all.
why: The raw vectors are only about two-thirds of one copy here. Metadata and copies can matter as much as the precision.
```

```diagram merge What fills a vector store
note: The calculator adds these four. Your own measurements beat every assumption.
- Total storage | one copy × stored copies | output
- Raw vectors | vectors × dimensions × bytes | model
- Metadata | IDs, filter fields, stored text | store
- Index overhead | graph links of HNSW or similar | process
- Extra copies | replicas and internal copies | warn
```

## Disk and memory are different questions

The total is a **storage** estimate. Memory is a separate question: many engines keep the HNSW graph, and often the vectors, in RAM so that queries are fast. Azure AI Search, for example, requires HNSW vector fields to be in memory during queries, and notes that the disk size is larger than the in-memory size ([vector index size](source:azure-search-vector-size)). pgvector does not require an index to fit in memory, but builds are much faster when the graph fits in `maintenance_work_mem` ([pgvector](source:pgvector)). The row "Vectors and index in one copy" gives the size an in-memory index needs, before the engine's own working memory.

## Quantization trade-offs

Smaller numbers save space but lose detail, so the nearest neighbours found can change.

- **Float16** halves the bytes. pgvector's `halfvec` type stores 2 bytes per dimension and can index longer vectors than its `vector` type: up to 4,000 dimensions, against 2,000 ([pgvector](source:pgvector)).
- **Int8 (scalar quantization)** quarters the bytes. Qdrant describes a four-fold memory reduction from Float32 and names the loss of accuracy as the main drawback ([Qdrant quantization](source:qdrant-quantization)).
- **Keeping the originals:** quantized search often re-scores the best candidates with the full-precision vectors. Azure AI Search keeps the original vectors for this by default, so quantization can even increase total storage slightly while it reduces memory ([storage options](source:azure-search-vector-storage)).
- **Format limits:** not every database supports every type, and some limit the dimensions they can index. Check what your database and its index type accept before you choose a representation.

Test retrieval quality at the representation you plan to use: measure recall on your own questions, as the [embedding training lesson](lesson:llm-embed-train) shows.

## Assumptions and limitations

- Every vector has the same number of dimensions. Sparse vectors and multi-vector models are not covered.
- Metadata, index overhead and copies are your inputs. The calculator does not know any product's internal format.
- Compression on disk, write-ahead logs, backups and snapshots are not included.
- Byte counts stay exact up to 9,007,199,254,740,991 bytes (about 9 PB); larger totals are refused rather than rounded silently.

## Common mistakes

| Mistake | Why it misleads | Do this instead |
|---|---|---|
| Counting only the raw vectors | Metadata, index and copies come on top | Add your measured or assumed amounts |
| Using one overhead figure for every database | Overhead depends on product and settings | Measure a sample index |
| Assuming a model's dimensions | Models differ, and some offer several | Read the model's documentation |
| Mixing GB and GiB | About a 7% difference | Check the unit of your quota |
| Taking disk size as memory size | Engines keep different parts in RAM | Check which parts must be in memory |
| Quantizing without testing | Nearest neighbours can change | Measure recall before and after |

The [embeddings lesson](lesson:app-embeddings) explains vectors and similarity, the [RAG lesson](lesson:app-rag) shows where they are used, and [Capstone 4](project:c04-rag-assistant) builds a retrieval assistant from start to finish.
