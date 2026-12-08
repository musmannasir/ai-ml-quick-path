=== summary ===
LoRA freezes a model's weights and trains two small matrices beside each targeted weight matrix. For a matrix with **d** inputs and **k** outputs at rank **r**, it adds **r × (d + k)** trainable parameters. Sum that over every targeted matrix in every layer. At rank 16, two 4,096 × 4,096 matrices in each of 32 layers give 8,388,608 adapter parameters: about 0.12% of a 7-billion-parameter model, and 16.8 MB at 16 bits. The calculator counts the adapter, compares it with the frozen base and with full fine-tuning, and estimates adapter weights, gradients and Adam optimizer states. It does **not** estimate total training memory: the frozen base weights and the activations come on top.

=== body ===
## How to use the calculator

1. Enter the **base model size** in billions of parameters. It is used only for comparisons.
2. Choose the **rank** r, the size of the low-rank update (common choices are 8, 16 or 32).
3. Enter how many **layers** get adapters, usually every transformer block.
4. Describe the **target matrices** in up to four groups. Each group has an input dimension, an output dimension and how many matrices of that shape each layer has. Set a group to 0 to switch it off.
5. Choose the **adapter precision** and whether to include gradients and Adam optimizer states.

The shapes come from your model's configuration: hidden size, key-value width and feed-forward size. The presets use illustrative shapes (4,096, 1,024 and 14,336); they are not taken from a specific model.

## The formula and its variables

The LoRA paper writes the update of a frozen weight matrix W₀ (d × k) as the product of two small matrices, B (d × r) and A (r × k), with the rank r much smaller than d and k. Only A and B are trained ([LoRA paper](source:lora-paper)).

```formula LoRA adapter parameters
one matrix   = r × (d + k)
all adapters = sum over target groups of r × (d + k) × matrices per layer × layers
share        = all adapters ÷ base model parameters
```

- **r (rank):** the number of columns of B and rows of A.
- **d, k:** the input and output dimensions of the targeted matrix.
- **Matrices per layer:** for example 2 if only the query and value projections are targeted.
- **Layers:** the number of transformer blocks that receive adapters.

```maths LoRA parameters for one square matrix
situation: One 4,096 × 4,096 weight matrix, adapted at rank 8. The same example is in the LoRA lesson.
find: The adapter parameters and their share of the matrix.
step: Numbers in the full matrix | 4,096 × 4,096 = 16,777,216
step: Adapter parameters | 8 × (4,096 + 4,096) = 65,536
step: Share of the matrix | 65,536 ÷ 16,777,216 ≈ 0.0039
result: 65,536 trainable parameters, about 0.39% of the matrix.
why: The adapter grows with d + k, but the matrix grows with d × k. The bigger the matrix, the smaller LoRA's share.
try: Rank 16 on a 4,096 × 1,024 matrix?
answer: 16 × (4,096 + 1,024) = 81,920, which is 81,920 ÷ 4,194,304 ≈ 1.95% of that matrix. Thinner matrices give a larger share.
```

```maths A whole adapter and its memory
situation: Rank 16, two 4,096 × 4,096 matrices in each of 32 layers, adapter stored at 16 bits (2 bytes), base model of 7,000,000,000 parameters.
find: The adapter parameters, their memory and their share of the base model.
step: One matrix | 16 × (4,096 + 4,096) = 131,072
step: All matrices | 131,072 × 2 × 32 = 8,388,608
step: Memory at 2 bytes | 8,388,608 × 2 = 16,777,216
step: Share of the base | 8,388,608 ÷ 7,000,000,000 ≈ 0.0012
result: 8,388,608 adapter parameters (about 0.12% of the base), 16.8 MB at 16 bits.
why: These are the calculator's default inputs and the same numbers as the LoRA lesson. The frozen 7 billion parameters still have to be in memory to train.
```

## What is and is not counted

- **Counted:** the A and B matrices for every group you enter.
- **Not counted:** biases, embeddings, the output layer, normalisation layers or any module you train fully next to the adapters. In Hugging Face PEFT, `LoraConfig` controls which modules get adapters and whether bias terms are trained ([LoraConfig reference](source:peft-lora-ref)). If you train extra modules, add their parameters yourself.
- **Frozen base parameters:** listed for comparison only. LoRA adds parameters; it does not remove any. If you merge the adapter into the base after training, the merged model has the base model's size again.

```diagram compare Frozen base and LoRA adapter
note: Only the adapter needs gradients and optimizer states. The frozen base still has to be loaded.
## Frozen base model | store
- All original weights, unchanged
- Loaded at 16 bits, or 4 bits with QLoRA
- No gradients or optimizer states
## LoRA adapter | model
- r × (d + k) per targeted matrix
- Trained: weights, gradients, optimizer states
- Saved as a small separate file
```

## Gradients and optimizer states

Training stores more than the adapter weights. Each trained parameter has a gradient, and the Adam optimizer keeps a first-moment and a second-moment estimate for every parameter ([torch.optim.Adam](source:pytorch-adam)). The calculator assumes:

- gradients at the adapter precision;
- two 32-bit Adam values per adapter parameter, as in the common mixed-precision rule of thumb used in the LoRA lesson.

These are assumptions; implementations differ (8-bit optimizers, fused kernels, extra master copies). For the default adapter: gradients 8,388,608 × 2 bytes = 16.8 MB and Adam states 8,388,608 × 8 bytes = 67.1 MB. All of it is small next to the frozen base: 14 GB at 16 bits, or 3.5 GB at 4 bits as in QLoRA ([QLoRA paper](source:qlora-paper)). Activations for the backward pass also come on top and depend on batch size and sequence length.

## Full fine-tuning for comparison

Full fine-tuning trains every parameter. With the rule of thumb of about 16 bytes per parameter (16-bit weights and gradients, a 32-bit master copy and two 32-bit Adam values), a 7-billion-parameter model needs about 112 GB for its training state before activations. The real figure depends on the configuration: training fully in 32 bits, dropping the master copy, using an 8-bit optimizer or sharding the states across GPUs all change it, so treat 16 bytes as a starting point, not a measurement. With LoRA, only the adapter pays those bytes. The [GPU memory calculator](calculator:llm-vram-calculator) estimates what loading the frozen base takes.

## Assumptions and limitations

- Every targeted matrix in a group has the same shape. Real models can differ between layers; use more groups or run the calculator per layer type.
- This calculator accepts only ranks below both dimensions of every active group. That is a limit of this calculator, not of the maths: libraries may accept a larger rank. But the product B × A can never have a rank above the smaller dimension, so a larger r adds parameters without making the update more expressive, and the adapter becomes larger than the matrix it adapts.
- Variants change the count: LoRA-FA freezes A, and VeRA trains only small scaling vectors. The [LoRA lesson](lesson:llm-finetune) compares them.
- The memory rows cover the adapter only. They are not the total training memory.

## Common mistakes

| Mistake | Why it misleads | Do this instead |
|---|---|---|
| Calling adapter memory "training memory" | The frozen base and activations dominate | Add the base weights and activations |
| Using the attention head count for K and V widths | Grouped-query models have narrower K and V | Use the shapes from the configuration |
| Forgetting extra trained modules | Embeddings or heads trained fully can be large | Add them separately |
| Raising the rank to fix poor data | Rank adds capacity, not information | Improve the examples first |
| Comparing shares across models of different shapes | The share depends on d and k | Compare parameter counts |

[Capstone 8](project:c08-lora-finetune) fine-tunes a small model with LoRA from start to finish.
