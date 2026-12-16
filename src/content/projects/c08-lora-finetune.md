=== summary ===
**What you build:** a LoRA adapter for a small open language model that answers support emails in a fixed JSON shape, plus the evidence that it beats the same model with a good prompt. LoRA freezes the model and trains small added matrices, so the result is an adapter file of megabytes, not a new copy of the model.

**What runs on any computer:** the parameter and memory budget, the training-data checks and the scoring code. They are in `examples/lora-budget/` in Python and C#. A second program, `examples/lora-train/`, really trains a LoRA adapter, but on one tiny layer of 96 weights and not on a language model. Both were executed on 2026-12-16. **What needs a GPU:** training the language model itself, which uses PyTorch with the Hugging Face transformers, peft and trl packages. That code was **not run** for this guide, and it is labelled as such below.
=== guide ===
> **Note:** Executed here: `lora_budget.py` (the budget, data checks and scoring) and `lora_train.py` (LoRA training on one tiny layer), each with a C# twin; all data is made up. Not run here: the language-model training, adapter loading and QLoRA code. Those blocks follow the official documentation read on 2026-12-04 and are marked "not run".

### 1. Prerequisites
- Finish [Fine-tuning: LoRA and QLoRA](lesson:llm-finetune) and [evaluating language models](lesson:llm-eval). You should be able to explain rank, `lora_alpha` and why the test set is split off first.
- Python 3.11 or newer for the training route. The latest transformers and torch releases on 2026-12-04 require Python 3.11 or newer, according to PyPI.
- A GPU for training in reasonable time. A CPU run is possible for a very small model, but slow. How much memory you need depends on the model, the sequence length and the batch size: estimate it with the budget program, then measure.

### 2. Choose the model and the data
- **Model:** a small open instruction-tuned model, about 0.5 to 3 billion parameters, whose licence allows your use. Read its configuration file for the real layer sizes, and use the instruction model's own chat template.
- **Data:** 300 to 500 synthetic support emails, each with the ideal JSON answer, written in the chat format (system, user and assistant messages) as JSON lines. Split them 80/10/10 into `train.jsonl`, `val.jsonl` and `test.jsonl` **before** any training, and never edit the test set afterwards.
- **Check the rows** with the same rules as the budget program: valid JSON, required fields, no duplicates and no overlap with the test set. The made-up file in the program has four problems, and the check finds all four.

### 3. A reproducible configuration
Record every setting with the results. These values are a common **starting point, not tuned values**. Change one thing at a time and compare on the validation set.

| Setting | Starting value | Why |
|---|---|---|
| `r` / `lora_alpha` | 16 / 32 | Scale 32 ÷ 16 = 2; try r = 8 and 32 later |
| `target_modules` | `"all-linear"` | An adapter on every linear layer, as in QLoRA |
| `lora_dropout` | 0.05 | A little regularisation for small data sets |
| Learning rate | 2e-4, with warm-up and decay | A typical LoRA rate; lower it if the loss jumps around |
| Epochs | 3, evaluate after each | Keep the best checkpoint by validation loss |
| Seed | 42 | The same split and starting values every run |
| Precision | bf16 if the GPU supports it | Otherwise fp16 or fp32 |

Pin and record the versions. These were the latest releases on PyPI on 2026-12-04. They were **not installed or tested together** for this guide, so pin the versions you actually test with `pip freeze > requirements.txt`.

```text requirements.txt (latest releases on 2026-12-04; not tested together here)
torch==2.15.0
transformers==5.26.0
peft==0.22.0
trl==1.19.0
datasets==5.2.0
bitsandbytes==0.50.2   # only for the QLoRA route
```

### 4. Train a tiny LoRA adapter first
Before you rent a GPU, watch LoRA work on something small enough to understand. This program takes one layer with 12 inputs and 8 outputs, freezes its 96 weights, and adapts it to a new task from 24 made-up examples. It needs no packages. It is a real training run, but the layer is **not a language model**.

```maths How many numbers does the adapter train?
situation: The layer has 12 inputs and 8 outputs. LoRA with rank 2 adds two small matrices: A with 2 × 12 numbers and B with 8 × 2 numbers.
find: How many numbers are trained, and what share of the layer is that?
step: Matrix A | 2 × 12 = 24
step: Matrix B | 8 × 2 = 16
step: Together | 24 + 16 = 40
step: The frozen layer | 12 × 8 = 96
step: The adapter as a share of the layer | 40 ÷ 96 ≈ 0.417
result: The adapter trains 40 numbers instead of 96, about 42%.
why: The saving is modest here because the layer is tiny. The adapter grows with inputs plus outputs, while the layer grows with inputs times outputs, so on a layer of 2,048 by 2,048 the same rank trains only about 0.2%.
```

```text Output of lora_train.py (executed 2026-12-16; one tiny layer, made-up data)
Base layer: 96 weights, frozen. Training examples: 24, test examples: 200
Training LoRA with rank 2, alpha 2:
  step    0  training loss 1.1687  test loss 1.0833
  step   50  training loss 0.0464  test loss 0.1333
  step  100  training loss 0.0125  test loss 0.0214
  step  200  training loss 0.0121  test loss 0.0172
  step  500  training loss 0.0121  test loss 0.0170
  step 1000  training loss 0.0121  test loss 0.0170
method              trained  training loss  test loss
base, no tuning           0         1.1687     1.0833
LoRA rank 1              20         0.2726     0.4844
LoRA rank 2              40         0.0121     0.0170
LoRA rank 4              80         0.0098     0.0201
full fine-tuning         96         0.0082     0.0270
Merged layer gives the same outputs as base + adapter: yes
```

What to notice:
- **Step 0 equals the base layer.** Matrix B starts at zero, so the adapter changes nothing until training begins. Both losses are the same as in the "base, no tuning" row.
- **Rank 1 is too small.** It cannot express the change that this task needs, so its loss stays high however long it trains.
- **Rank 2 has the lowest test loss.** Rank 4 and full fine-tuning fit the 24 training examples more closely, but do slightly worse on new ones. That is mild overfitting.
- **Merging is exact.** Folding the adapter into the weights gives the same outputs, so serving needs no extra step.

> **Warning:** Do not conclude that rank 2 is best or that LoRA beats full fine-tuning. The task was built so that a rank-2 change solves it. In a real project you do not know the right rank: try several and choose on the **validation** set, not on the test set.

```python lora_train.py
@include examples/lora-train/lora_train.py
```

```cs Program.cs (C# twin of lora_train.py; prints the same lines)
@include examples/lora-train/dotnet/Program.cs
```

To count the numbers for your own layer sizes, use the [LoRA parameter calculator](calculator:lora-parameter-calculator).

### 5. Train and evaluate the language model
```diagram flow Training and evaluation workflow
- Check the data | Format, duplicates, test overlap | input
- Baseline | The same model with your best prompt on the test set | process
- Train the adapter | LoRA or QLoRA, evaluate every epoch | model
- Pick the checkpoint | Lowest validation loss (early stopping) | warn
- Score both models | Same test set, same scoring code | output
- Read the errors | Group at least 10 wrong answers by cause | store
```

The training script is in the lesson ([LoRA fine-tune with TRL and PEFT](lesson:llm-finetune)): `SFTTrainer` with a `LoraConfig`, evaluation every epoch and `load_best_model_at_end=True` ([TRL SFT Trainer](source:trl-sft)). For QLoRA, load the model with a 4-bit `BitsAndBytesConfig` (NF4) and call `prepare_model_for_kbit_training` first ([PEFT quantization guide](source:peft-quant)).

### 6. Compare the base model with the fine-tuned model
Score both with the same code: the share of answers that are valid JSON, and the share of fields that are correct. Report the number of test examples. The budget program shows the scoring on five answers per model that are **typed in by hand**. No model was trained or run, so these lines show how the comparison works; they are not a benchmark and say nothing about how well LoRA works:

```text Output of lora_budget.py, section 6 (executed 2026-12-04; hand-written answers, not a training result)
base model + good prompt  valid JSON  80%, field accuracy  53% (5 test examples)
LoRA fine-tuned           valid JSON 100%, field accuracy  93% (5 test examples)
```

Five examples are far too few for a real decision. Use your whole test set, and say how many examples it has. If the tuned model is not clearly better than the prompted base model, the honest conclusion is that fine-tuning was not worth it.

### 7. Save and load the adapter
```python adapter.py (not run here: requires transformers, peft and the base model)
from peft import PeftModel
from transformers import AutoModelForCausalLM

base = AutoModelForCausalLM.from_pretrained("<the same base model and revision used for training>")
model = PeftModel.from_pretrained(base, "adapter")     # folder with adapter_config.json and the adapter weights
merged = model.merge_and_unload()                       # optional: fold the adapter into the weights for serving
merged.save_pretrained("merged-model")
```
Saving a PEFT model writes only the adapter weights and `adapter_config.json`, not the base model ([Transformers PEFT guide](source:hf-transformers-peft)); loading reads `base_model_name_or_path` from that file. Store the base model name and revision with the adapter, because an adapter only works on the base model it was trained on.

### 8. Hardware limits
The budget program gives the memory of the **weights only**, for a made-up model of about 1 billion parameters:

```text Output of lora_budget.py, section 3 (executed 2026-12-04)
inference, 16-bit weights                          2.07 GB
inference, 4-bit weights                           0.52 GB
full fine-tuning (16 bytes per parameter)         16.55 GB
LoRA: 16-bit frozen base + adapter at 16 bytes     2.27 GB
QLoRA: 4-bit frozen base + adapter at 16 bytes     0.72 GB
```

These are not the total memory of training or inference. Activations (which grow with the sequence length and the batch size), the attention cache when generating, and framework overhead come on top, so these are lower bounds and not a promise that a given GPU will fit. 4-bit loading through bitsandbytes needs hardware that the library supports, so check its documentation for your machine. See [running models on GPUs](lesson:llm-hardware) and the [hardware guide](page:hardware.html).

### 9. Troubleshooting
| Symptom | Likely cause | Try |
|---|---|---|
| Out of memory | Batch or sequence too long for the GPU | Smaller batch with gradient accumulation, shorter maximum length, gradient checkpointing, or QLoRA |
| Training loss does not fall | Learning rate too low, or wrong data format | Check one formatted example by eye; raise the rate a little |
| Loss jumps or becomes NaN | Learning rate too high, or fp16 overflow | Lower the rate; use bf16 if the GPU supports it |
| Validation loss rises after an epoch | Overfitting | Keep the best checkpoint; fewer epochs, more varied data or a lower rank |
| Good loss, but answers ignore the format | Different chat template at test time | Format test prompts exactly as in training |
| Adapter loads but nothing changes | Wrong base model, or the adapter was not applied | Load the same base model and revision, then the adapter |
