=== summary ===
A language model gives every possible next token a chance, and then one is chosen. **Temperature** makes that choice safer (low) or more varied (high). **Top-k** keeps only the k most likely tokens. **Top-p** keeps the smallest group of top tokens whose chances add up to at least p. This simulator shows the chances change as you move each control, and writes text with them. The model behind it is a small table of word counts, not a neural network, but the steps after the scores are the same.

=== body ===
## How to use the simulator

| Control | What it does |
|---|---|
| Start of the text | The words the model continues from |
| Temperature | Below 1 favours the top word; above 1 evens out the chances |
| Top-k | Keeps the k most likely words; 0 switches it off |
| Top-p | Keeps the top words until their chances reach p; 1 switches it off |
| How to choose | Random by chance, or greedy: always the top word |
| Random seed | The same seed and settings give the same text again |

The faint bar is the chance before your settings, and the solid bar is the chance after them. A word marked "out" can no longer be chosen. In this simulator temperature comes first, then top-k, then top-p.

## Experiment 1: temperature

Keep the start "the cat" and move only the temperature.

| Temperature | sat | saw | . | ran | slept | walked |
|---|---|---|---|---|---|---|
| 0.20 | 77% | 18% | 2% | 2% | 0.1% | 0.1% |
| 0.50 | 46% | 26% | 11% | 11% | 3% | 3% |
| 1.00 | 31% | 23% | 15% | 15% | 8% | 8% |
| 2.00 | 23% | 20% | 17% | 17% | 12% | 12% |

The order of the words never changes. Only the gaps do. A high temperature does not add ideas: it gives words that were already possible a better chance.

## Experiment 2: top-k and top-p

Set the three controls as shown in each row.

| Temperature | Top-k | Top-p | Words kept | Chance of "sat" |
|---|---|---|---|---|
| 1.00 | 0 | 1.00 | 6 of 6 | 31% |
| 1.00 | 2 | 1.00 | 2 of 6 | 57% |
| 1.00 | 0 | 0.80 | 4 of 6 | 36% |
| 1.00 | 0 | 0.50 | 2 of 6 | 57% |
| 0.20 | 0 | 0.80 | 2 of 6 | 81% |
| 2.00 | 0 | 0.80 | 5 of 6 | 26% |

Look at the last two rows. Top-p stays at 0.80, yet it keeps 2 words in one case and 5 in the other. Top-k keeps a fixed number of words. Top-p adapts: it keeps few words when the model is sure and more when it is not. That is the reason the paper that introduced it gives for using it ([The Curious Case of Neural Text Degeneration](source:nucleus-paper)).

## Experiment 3: write 12 tokens

Switch the filters off (top-k 0, top-p 1.00). For each row set the temperature and the seed, then press **Write 12 tokens**. The text below follows "the cat".

| Temperature | Seed | Text written |
|---|---|---|
| 0.10 | 7 | sat on the mat. the cat sat on the mat. |
| 0.10 | 8 | sat on the mat. the dog sat on the mat. |
| 1.00 | 7 | sat under the tree. a bird sat on the tree. |
| 1.00 | 8 | sat on the tree. the bird saw the mouse. the |
| 2.00 | 7 | saw a dog sat on the roof. the mouse sat on |
| 2.00 | 8 | saw the mouse sat on the rug. the cat saw the |

At 0.10 the text repeats itself. At 1.00 it varies and stays well formed. At 2.00 the grammar starts to slip: "saw a dog sat on the roof". Even at 0.10 the two seeds differ by one word, because a low temperature is still random. Only greedy choice always gives the same text here.

## The numbers by hand

```maths Temperature 0.5, then top-p 0.8
situation: After "the cat", the training text continues with sat 4 times, saw 3, a full stop 2, ran 2, slept 1 and walked 1.
find: The chance of "sat" at temperature 1, at temperature 0.5, and at temperature 1 with top-p 0.8.
step: Temperature 1: its share of all 13 | 4 ÷ 13 ≈ 0.31
step: Temperature 0.5 raises each count to the power 1 ÷ 0.5 | 1 ÷ 0.5 = 2
step: The new total | 4^2 + 3^2 + 2^2 + 2^2 + 1^2 + 1^2 = 35
step: Chance of "sat" at temperature 0.5 | 16 ÷ 35 ≈ 0.46
step: Top-p 0.8 at temperature 1: the top three reach less than 0.8 | (4 + 3 + 2) ÷ 13 ≈ 0.69
step: The top four pass it, so four words stay | (4 + 3 + 2 + 2) ÷ 13 ≈ 0.85
step: Chance of "sat" among those four | 4 ÷ 11 ≈ 0.36
result: "sat" goes from 31% to **46%** at temperature 0.5, and to **36%** with top-p 0.8.
why: Temperature reshapes every chance. Top-p removes the unlikely words and shares their chance among the rest.
```

A neural network does the same with its scores: it divides each one by the temperature before softmax. Raising a count to the power 1 ÷ temperature is the same calculation, because the score here is the logarithm of the count.

## Which settings to start with

| Task | Start with | Why |
|---|---|---|
| Pulling facts from a text, classification | Temperature 0 or close to it | You want the same answer each time |
| Chat and explanations | The provider's default | It was chosen for that model |
| Ideas, names, stories | A higher temperature, with top-p below 1 | Variety without the most unlikely words |

These are starting points. Test them with your own prompts, and change one control at a time.

## Common mistakes

- **Expecting low temperature to make answers true.** It makes the most likely answer more certain. If that answer is wrong, you get it every time.
- **Expecting temperature 0 to repeat exactly on a hosted model.** It usually means greedy choice, but a provider's hardware and software can still cause small differences.
- **Changing temperature and top-p together.** Both limit the choice, so you cannot tell which one helped.
- **Using these controls to fix missing knowledge.** They choose among what the model already offers. For facts from your own documents, use [RAG](lesson:app-rag).

For what tokens are and how text is split into them, read [tokens](lesson:llm-tokens). To see where the scores come from, read [how a language model works](lesson:llm-how).
