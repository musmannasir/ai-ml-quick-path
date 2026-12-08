=== summary ===
A model's weights need **parameters × bits per parameter ÷ 8** bytes. An 8-billion-parameter model therefore takes 16 GB at FP16 or BF16, 8 GB at INT8 and 4 GB at 4-bit, before anything else. Running it needs more on top: metadata for quantized formats, a KV cache that grows with the conversation length, and working space for activations, temporary buffers and the framework. This calculator adds those parts and compares the total with your GPU memory, in decimal GB and binary GiB. It estimates **inference** only. Training needs several times more. A model whose weights fit can still fail to load or run, so treat the result as a first check, not a guarantee.

=== body ===
## How to use the calculator

1. Enter the **model size** in billions of parameters, or pick a preset. The model card or configuration gives this number.
2. Choose the **weight precision**: FP32, FP16/BF16, INT8 or 4-bit.
3. If the format is quantized, add its **metadata** in extra bits per weight. The next sections explain where to find it.
4. Set a **runtime allowance** for everything that is not weights or cache. The default of 1 GB is an assumption, not a measurement: replace it with what you measure.
5. Enter the **available GPU memory** and say whether the number is in GB or GiB.
6. Optionally, open **Advanced: KV-cache estimate** and copy the values from the model's configuration file.

The result lists each part separately, so you can see what to change: a smaller precision, a shorter context, fewer sequences at once, or a bigger GPU.

## The formula and its variables

```formula GPU memory for inference (estimate)
weights bytes  = parameters × bits per parameter ÷ 8
metadata bytes = parameters × extra metadata bits ÷ 8
KV cache bytes = 2 × layers × KV heads × head dimension × tokens × sequences × cache bits ÷ 8
total          = weights + metadata + KV cache + runtime allowance
```

- **Parameters:** the number of weights in the model, for example 8,000,000,000.
- **Bits per parameter:** 32 for FP32, 16 for FP16 or BF16, 8 for INT8, 4 for 4-bit. Divide by 8 to get bytes.
- **Extra metadata bits:** quantized formats also store scales (and sometimes offsets) for small blocks of weights.
- **KV cache:** the keys and values stored for every earlier token, so the model does not recompute them ([Cache strategies](source:hf-kv-cache)).
- **Runtime allowance:** your own estimate for activations, temporary buffers, the CUDA or ROCm context and the framework.

**GB and GiB.** 1 GB is 1,000,000,000 bytes and 1 GiB is 1,073,741,824 bytes (2 to the power 30). The calculator shows both because tools differ: some report memory in GiB or MiB while others say GB. A difference of about 7% can decide whether a model fits.

```maths Weights of an 8-billion-parameter model at FP16
situation: A model has 8,000,000,000 parameters stored at 16 bits each. Parameter counts are rounded, as on most model cards.
find: The memory for the weights, in GB and in GiB.
step: Bits for all weights | 8,000,000,000 × 16 = 128,000,000,000
step: Bytes (8 bits per byte) | 128,000,000,000 ÷ 8 = 16,000,000,000
step: In GB | 16,000,000,000 ÷ 1,000,000,000 = 16
step: In GiB | 16,000,000,000 ÷ 1,073,741,824 ≈ 14.90
result: 16 GB, which is about 14.90 GiB, for the weights alone.
why: This is the floor. A GPU with exactly 16 GB of free memory cannot run this model at FP16, because the cache and working space come on top.
try: The same model at 4-bit?
answer: 8,000,000,000 × 4 ÷ 8 = 4,000,000,000 bytes, which is 4 GB before metadata.
```

## Quantization metadata and overhead

A 4-bit format does not store exactly 4 bits per weight. It stores small blocks of weights with a scale for each block, and sometimes a minimum or offset too. Hugging Face's description of the GGUF Q4_K type, for example, gives "4.5 bits-per-weight" ([GGUF quantization types](source:hf-gguf)). Here, that is 0.5 extra bits per weight. Check the documentation of the format you use and enter the difference.

```maths A 4-bit format that averages 4.5 bits per weight
situation: The same 8,000,000,000-parameter model in a format with 4 bits per weight plus 0.5 bits of block scales.
find: The weights and the metadata in GB.
step: Weights at 4 bits | 8,000,000,000 × 4 ÷ 8 = 4,000,000,000
step: Metadata at 0.5 bits | 8,000,000,000 × 0.5 ÷ 8 = 500,000,000
step: Together | 4,000,000,000 + 500,000,000 = 4,500,000,000
result: 4.5 GB, not 4 GB. The metadata adds 12.5% to the idealized 4-bit size.
why: Ignoring the metadata makes a quantized model look smaller than the file you will actually load.
```

Some layers are often kept at higher precision (for example embeddings or the output layer). The calculator treats every parameter alike, so the real file can be somewhat larger. When you have the model file, its size on disk is a better number for the weights than the formula.

## The KV cache

During generation, each layer keeps one key vector and one value vector per token so that later tokens can attend to earlier ones. Their size is the number of **key-value heads** times the **head dimension**. Many current models use **grouped-query attention**, where several query heads share one key-value head, so the cache uses the key-value head count, not the attention head count ([GQA paper](source:gqa-paper)).

Model configuration files name these values. In Hugging Face Transformers' Llama configuration, `num_hidden_layers` is the number of layers and `num_key_value_heads` is the number of key-value heads. `head_dim` defaults to the hidden size divided by the attention heads, and setting `num_key_value_heads` to 1 gives multi-query attention ([Llama configuration](source:hf-llama-docs)). Copy the numbers from your model's configuration. The calculator does not guess them.

```maths KV cache for 8,192 tokens
situation: 32 layers, 8 key-value heads of dimension 128, a cache stored at 16 bits (2 bytes), one sequence of 8,192 tokens. These are the assumptions used in the GPU hardware lesson, not a specific model.
find: The cache size.
step: Bytes per token (keys and values in every layer) | 2 × 32 × 8 × 128 × 2 = 131,072
step: For 8,192 tokens | 131,072 × 8,192 = 1,073,741,824
step: In GB | 1,073,741,824 ÷ 1,000,000,000 ≈ 1.07
result: About 1.07 GB, exactly 1 GiB, for one sequence that reaches the full 8,192 tokens. With 4-bit weights (4 GB) and a 1 GB allowance, the total is 4 + 1.07 + 1 = 6.07 GB.
why: The cache grows in a straight line with tokens and with sequences served at once. A long context or a busy server can need more memory for the cache than for the weights.
```

The calculator multiplies by the number of sequences as if every sequence reached the full length at the same time. That is the worst case for a fixed context; a server whose requests have different lengths, or that allocates the cache in small blocks as it grows, usually needs less. Lower-precision caches and caches moved to CPU memory exist; Transformers documents a quantized cache and an offloaded cache that saves GPU memory with some loss of speed ([Cache strategies](source:hf-kv-cache)).

```diagram merge What fills GPU memory during inference
note: The calculator adds the first four. Fragmentation and other programs are not modelled.
- Total GPU memory used | compare with what is free | output
- Weights | parameters × bits ÷ 8 | model
- Quantization metadata | scales stored with quantized blocks | store
- KV cache | grows with tokens and sequences | process
- Runtime allowance | activations, buffers, framework | warn
```

## A model that does not fit

```maths 70 billion parameters at FP16 on an 80 GB GPU
situation: 70,000,000,000 parameters at 16 bits, a 1 GB runtime allowance, an 80 GB GPU, no cache included.
find: Does it fit, and by how much is it short?
step: Weights | 70,000,000,000 × 16 ÷ 8 = 140,000,000,000
step: Total with the allowance | 140 + 1 = 141
step: Shortage in GB | 141 − 80 = 61
result: It does not fit: the estimate is 61 GB more than the GPU has, before any cache.
why: The options are a lower precision (at 4-bit the weights take 35 GB), several GPUs, or moving some layers to CPU memory.
```

**CPU offloading.** Libraries such as Hugging Face Accelerate can place the layers that do not fit on the CPU, or even on disk. Accelerate fills the GPU first, then the CPU, then the disk, and warns that disk offloading can be very slow ([Big model inference](source:hf-accelerate-big)). Offloading makes a model run; it does not make it fast.

## Inference memory is not training memory

The calculator answers "can I run this model?". Training needs the weights plus gradients, optimizer states and the activations kept for the backward pass. A common rule of thumb for full fine-tuning with mixed precision and the Adam optimizer is about 16 bytes per parameter before activations; the real figure depends on the precision setup, the optimizer and whether the states are sharded ([LoRA and QLoRA fine-tuning](lesson:llm-finetune)). LoRA and QLoRA reduce this by training only small adapters; the [LoRA parameter calculator](calculator:lora-parameter-calculator) estimates the adapter part.

## Assumptions and limitations

- Every parameter is stored at the chosen precision. Mixed-precision files are larger.
- The runtime allowance is your input. Activations depend on batch size, sequence length and implementation, and the framework itself uses memory that the calculator cannot know.
- The KV-cache formula covers standard key-value caching, with the same number of key-value heads and the same head dimension in every layer, and every sequence at the full length. Some architectures cache differently (sliding windows, compressed or shared caches, layers of different sizes); check your model's documentation.
- Memory fragmentation, other programs on the GPU and the display can take memory too.
- The result says nothing about speed.

## Common mistakes

| Mistake | Why it misleads | Do this instead |
|---|---|---|
| Comparing only the weights with the GPU size | The cache and working space come on top | Add the KV cache and an allowance |
| Mixing GB and GiB | About a 7% difference | Check the unit your tool reports |
| Counting all attention heads for the cache | Grouped-query models cache fewer heads | Use `num_key_value_heads` |
| Taking 4-bit as exactly half a byte | Block scales add metadata | Add the format's extra bits |
| Using inference numbers for training | Training stores gradients and optimizer states | Use a training estimate |
| Assuming "fits" means "runs well" | Speed depends on memory bandwidth and offloading | Test on the real hardware |

The [GPU hardware lesson](lesson:llm-hardware) has a live simulation of the same fit check with a memory-speed limit, and [Local LLM vs cloud API](tutorial:local-llm-vs-cloud-api-cost) turns the memory check into a cost decision.
