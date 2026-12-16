=== summary ===
This simulator shows every number in one attention layer. The model is tiny (21 words, 2 attention heads), but it was really trained, so its weights mean something. It learned one rule: a verb must agree with its subject. In "the cats near the box sleep", it has to look past the nearest noun, "box", and find "cats". Pick a word and see its query compared with each key, the scores turned into weights, and the prediction for the next word.

=== body ===
## Query, key and value in one minute

- **Query:** what the current word is looking for.
- **Key:** what each word offers to be found by.
- **Value:** what a word hands over when it is looked at.

A query multiplied by a key gives a score. Softmax turns the scores into weights that add up to 1. The result is the sum of the values, each multiplied by its weight.

## How to use the simulator

| Control | What it does |
|---|---|
| Sentence | Six sentences with a singular or plural subject |
| Attention head | Each head has its own queries, keys and values |
| Word that is looking | The row to explain in the arithmetic table (or click a row in the grid) |
| Hide later words | The causal mask: a word sees only itself and earlier words |
| Divide scores by √4 = 2 | The scaling step, which keeps the weights from becoming too sharp |

## Experiment 1: find the subject

1. Choose **Head 2** and keep word 5, the noun just before the verb.
2. Go through the six sentences and read where the word looks.

| Sentence | Looks most at | Weight |
|---|---|---|
| the cats near the box sleep | cats | 99% |
| the cat near the boxes sleeps | cat | 86% |
| the dog near the mat runs | dog | 94% |
| the birds near the rugs sit | birds | 100% |
| the dogs near the rug run | dogs | 100% |
| the bird near the mats sits | bird | 95% |

Head 2 skips the nearest noun each time and goes to the subject, three words back. In all six sentences the model then puts almost all of its probability on verbs that agree with the subject. These sentences follow the pattern the model was trained on, so this shows what it learned. It is not a test on new kinds of sentences.

## Experiment 2: compare the two heads

Return to the first sentence, keep word 5 and switch heads.

| Head | the | cats | near | the | box |
|---|---|---|---|---|---|
| Head 1 | 0.20 | 0.01 | 0.19 | 0.26 | 0.34 |
| Head 2 | 0.00 | 0.99 | 0.01 | 0.00 | 0.00 |

Both heads read the same words at the same time. Head 2 finds the subject. Head 1 spreads its attention and almost ignores it. Nobody assigned these jobs; they came out of training. In large models, many heads have no role that is this easy to name.

## Experiment 3: switch off the mask and the scaling

1. Choose Head 1 and word 4, the second "the". Switch off **Hide later words**. The word now gives 40% of its attention to "sleep", which comes later. During training that would be cheating: the model would see the word it has to predict.
2. Switch the mask on again and choose word 5. Switch off **Divide scores by √4 = 2**. The weight on "box" rises from 0.34 to 0.44, because larger scores make softmax sharper.

The next-word prediction in the simulator always uses the settings the model was trained with, so it does not change here.

## One row of weights by hand

```maths From scores to weights
situation: Head 1 is in the sentence "the cats near the box sleep", at word 5. After dividing by 2, the scores for the five visible words are 0.83, -1.97, 0.78, 1.08 and 1.34. They come from the simulator and are rounded.
find: The weight on word 5, "box", and on word 2, "cats".
step: The score of "box" before scaling was 2.68 | 2.68 ÷ 2 = 1.34
step: Softmax, part 1: the exponential of each score, added up | exp(0.83) + exp(-1.97) + exp(0.78) + exp(1.08) + exp(1.34) ≈ 11.38
step: Softmax, part 2: the weight on "box" | exp(1.34) ÷ 11.38 ≈ 0.34
step: The weight on "cats" | exp(-1.97) ÷ 11.38 ≈ 0.01
result: "box" gets **0.34** and "cats" gets **0.01**, as in the table above.
why: The exponential makes every number positive and widens the gaps. Dividing by the total makes the weights add up to 1.
```

The method is the scaled dot-product attention of the original Transformer paper ([Attention Is All You Need](source:attention-paper)). The paper divides by the square root of the key size. Here the key size is 4, so the scores are divided by 2.

## Common mistakes

- **Reading a weight as a full explanation.** It shows how much of a word's value is mixed in. The other head, the feed-forward part and the value itself also shape the answer.
- **Looking at one head only.** Head 1 alone would suggest that the model ignores the subject.
- **Confusing the two axes.** A row is the word that looks. A column is the word being looked at. Rows add up to 1; columns do not.
- **Forgetting the mask.** A text-writing model sees only the past. Models that read a whole text at once, such as BERT, do not use this mask.

For the full block around this layer, read [Transformers](lesson:dl-transformers). To see the model write text one word at a time, read [how a language model works](lesson:llm-how).
