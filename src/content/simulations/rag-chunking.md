=== summary ===
Before a RAG system can answer from your documents, it cuts them into chunks and fetches the few that match the question best. This simulator shows that step on a made-up document of 142 words. Choose the chunk size, the overlap and how many chunks to fetch (top-k), and see whether the answer is in the text the model would receive. If it is not, no model can answer from it, however good the model is.

=== body ===
## How to use the simulator

| Control | What it does |
|---|---|
| Question from the user | Four questions, each with one fact as its answer |
| Chunk size | Words per chunk |
| Overlap | Words repeated from the end of one chunk at the start of the next |
| Chunks fetched (top k) | How many of the best-scoring chunks go to the model |

The row of cells at the bottom shows every chunk size at once for the chosen question, overlap and k, so you can see where an answer gets lost. **Words sent** is the cost: each word fetched takes room in the prompt.

## Experiment 1: the same question, five chunk sizes

1. Choose **When does the library close on Saturdays?** The answer is "two in the afternoon".
2. Keep overlap 0 and fetch 1 chunk. Change the chunk size.

| Chunk size | Answer found | Words sent | What happened |
|---|---|---|---|
| 10 | no | 10 | The winning chunk ends with "closes at two in", so the answer is cut in half |
| 15 | no | 15 | The winning chunk ends with "on Saturdays", just before the answer |
| 20 | yes | 20 | Clue and answer are in the same chunk |
| 35 | no | 35 | A larger chunk, but it ends with "on Saturdays" again |
| 40 | yes | 40 | Together again |

Bigger is not simply better. What matters is whether a cut falls between the words that match the question and the words that answer it. With a fixed size, that is partly luck.

## Experiment 2: two ways to rescue a lost answer

Choose **How much is the late fee for each day?** and a chunk size of 40.

| Overlap | Top k | Answer found | Words sent |
|---|---|---|---|
| 0 | 1 | no | 40 |
| 5 | 1 | yes | 40 |
| 0 | 2 | yes | 80 |

Without overlap, the sentence "Late books cost ten cents for each day" is cut before its last word. The next chunk contains "day" and "one late book", so it wins, but it does not hold the price. An overlap of 5 words repeats the end of the sentence in that chunk. Fetching two chunks also works, at twice the words.

Overlap is not free either. It creates more chunks to store and search in a large collection.

## Experiment 3: all four questions with few words

The goal under the simulator asks for settings that answer all four questions with 40 words or fewer. Two that work, and one that does not:

| Chunk size | Overlap | Top k | Questions answered |
|---|---|---|---|
| 40 | 0 | 1 | 3 of 4 |
| 25 | 0 | 1 | 4 of 4 |
| 15 | 5 | 1 | 4 of 4 |

Do not copy these sizes into a real system. They fit this short document and these four questions. Copy the method: write test questions with known answers, then measure how often the right text is fetched.

## How many chunks, and how many words

```maths The cost of overlap
situation: The document has 142 words. Chunks have 15 words. Without overlap, each chunk starts 15 words after the last one. With an overlap of 5, it starts 10 words after.
find: How many chunks there are in each case.
step: Words left after the first chunk | 142 - 15 = 127
step: Further chunks without overlap, before rounding up | 127 ÷ 15 ≈ 8.47
step: All chunks without overlap: 9 further ones and the first | 9 + 1 = 10
step: Further chunks with overlap 5, before rounding up | 127 ÷ 10 = 12.7
step: All chunks with overlap 5: 13 further ones and the first | 13 + 1 = 14
result: Overlap raises the count from **10 to 14** chunks.
why: Each chunk is scored and stored, so overlap costs storage and search time. The words sent to the model depend on chunk size and top-k.
```

## What real systems add

- **Cutting at natural borders.** Splitting at sentences, headings or paragraphs avoids many of the cuts seen above.
- **Search by meaning.** This simulator matches exact words, so "close" in the question does not match "closes" in the text. Embeddings can match similar meanings. Many systems use both.
- **Re-ranking.** A second, slower model puts the fetched chunks in a better order.
- **Testing.** Microsoft's guide to designing a RAG solution treats chunking as a step of its own, to be tested with your documents ([Design and develop a RAG solution](source:ms-rag-guide)).

## Common mistakes

- **Blaming the model first.** Look at the fetched text. If the answer is not there, change the retrieval and not the prompt.
- **Testing with one question.** At 40 words the Saturday question works and the late fee question fails.
- **Raising top-k until everything is found.** It hides a chunking problem, and every extra chunk adds cost and unrelated text.

For the whole pipeline with code in Python and C#, read the [RAG lesson](lesson:app-rag). To build one, follow [Capstone 4](project:c04-rag-assistant).
