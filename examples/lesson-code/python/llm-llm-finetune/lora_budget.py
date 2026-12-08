# From lesson 'llm-finetune' (llm). Code status: Python executed 2026-12-04 (examples/lora-budget/lora_budget.py) and 2026-11-02 (quickpath.py lora); the TRL and PEFT training code is not run (needs PyTorch, a GPU and a model download); technique snippets added 2026-11-05 are run by npm run verify:code (2026-12-07)
"""Fine-tuning budget and checks, with no GPU and no downloads (standard library only).

1. Trainable parameters: full fine-tuning against LoRA on two sets of target modules, for a MADE-UP model shape
   with sizes typical of a model of about one billion parameters (layer norms ignored, embedding shared with the output).
2. LoRA scaling: lora_alpha / r (the PEFT default) and lora_alpha / sqrt(r) (rank-stabilised LoRA).
3. Memory of the weights for inference and for training (rule of thumb; activations, KV cache and overheads not counted).
4. Training data checks on a MADE-UP set: valid JSON answers, required fields, duplicates and train/test overlap.
5. Choosing the checkpoint from MADE-UP training and validation losses (early stopping).
6. Base model against fine-tuned model on the same MADE-UP test answers: valid-JSON rate and field accuracy.
The C# version in dotnet/Program.cs prints exactly the same lines.
Run:  python lora_budget.py
"""
import json, math

# 1. A made-up decoder shape: vocabulary, width, layers, feed-forward width, key/value width (grouped-query attention)
V, D, L, FF, KV = 32000, 2048, 22, 5632, 256
MATS = {"q": (D, D), "k": (D, KV), "v": (D, KV), "o": (D, D), "gate": (D, FF), "up": (D, FF), "down": (FF, D)}
per_layer = sum(i * o for i, o in MATS.values())
total = V * D + L * per_layer
print("model: %d layers, %s parameters in total (%s in the embedding)" % (L, f"{total:,}", f"{V * D:,}"))

def lora_params(targets, r):
    return L * sum(r * (MATS[m][0] + MATS[m][1]) for m in targets)    # each matrix gets A (r x in) and B (out x r)

for name, targets in (("q,v", ["q", "v"]), ("all-linear", list(MATS))):
    for r in (8, 16):
        t = lora_params(targets, r)
        print("LoRA r=%-2d on %-10s trains %11s parameters = %.3f%% of the model; %s stay frozen" % (r, name, f"{t:,}", 100 * t / total, f"{total:,}"))

# 2. Scaling of the LoRA update: the adapter output is multiplied by this number
for r, alpha in ((8, 8), (16, 32), (64, 16)):
    print("r=%-2d lora_alpha=%-2d  scaling alpha/r = %.2f   rank-stabilised alpha/sqrt(r) = %.2f" % (r, alpha, alpha / r, alpha / math.sqrt(r)))

# 3. Memory of the weights only (GB = 10^9 bytes)
T = lora_params(list(MATS), 16)
GB = 1e9
rows = [("inference, 16-bit weights", total * 2), ("inference, 4-bit weights", total * 0.5),
        ("full fine-tuning (16 bytes per parameter)", total * 16),
        ("LoRA: 16-bit frozen base + adapter at 16 bytes", total * 2 + T * 16),
        ("QLoRA: 4-bit frozen base + adapter at 16 bytes", total * 0.5 + T * 16)]
for label, b in rows:
    print("%-48s %6.2f GB" % (label, b / GB))

# 4. Data checks on made-up rows: the answer must be JSON with the three fields, no duplicates, no test overlap
REQUIRED = {"intent", "order_id", "urgent"}
train = [("Where is order A-1001?", '{"intent":"delivery","order_id":"A-1001","urgent":false}'),
         ("I was charged twice for A-1002!", '{"intent":"billing","order_id":"A-1002","urgent":true}'),
         ("Where is order A-1001?", '{"intent":"delivery","order_id":"A-1001","urgent":false}'),
         ("Cancel A-1003 please", '{"intent":"cancel","order_id":"A-1003"}'),
         ("Refund for A-1004", 'intent: refund, order A-1004'),
         ("Change address on A-1005", '{"intent":"address","order_id":"A-1005","urgent":false}')]
test_inputs = ["Change address on A-1005", "Is A-1006 shipped yet?"]
problems, seen = [], set()
for n, (inp, out) in enumerate(train, 1):
    try:
        missing = REQUIRED - set(json.loads(out))
        if missing:
            problems.append("row %d: missing field %s" % (n, ", ".join(sorted(missing))))
    except json.JSONDecodeError:
        problems.append("row %d: answer is not valid JSON" % n)
    if inp in seen:
        problems.append("row %d: duplicate input" % n)
    seen.add(inp)
    if inp in test_inputs:
        problems.append("row %d: also in the test set (leak)" % n)
print("data check: %d training rows, %d problems" % (len(train), len(problems)))
for p in problems:
    print("  " + p)

# 5. Early stopping: keep the checkpoint with the lowest validation loss (made-up losses per epoch)
train_loss = [1.92, 1.21, 0.84, 0.55, 0.31, 0.18]
val_loss = [1.95, 1.34, 1.10, 1.12, 1.25, 1.41]
best = min(range(len(val_loss)), key=lambda e: val_loss[e])
print("best epoch %d (validation loss %.2f); after it training loss keeps falling to %.2f but validation rises to %.2f: overfitting"
      % (best + 1, val_loss[best], train_loss[-1], val_loss[-1]))

# 6. Same test set, same scoring code for both models (made-up answers)
expected = [{"intent": "delivery", "order_id": "A-2001", "urgent": False}, {"intent": "billing", "order_id": "A-2002", "urgent": True},
            {"intent": "cancel", "order_id": "A-2003", "urgent": False}, {"intent": "refund", "order_id": "A-2004", "urgent": False},
            {"intent": "delivery", "order_id": "A-2005", "urgent": True}]
base = ['{"intent":"delivery","order_id":"A-2001","urgent":false}', 'Sure! The intent is billing for A-2002.',
        '{"intent":"cancellation","order_id":"A-2003","urgent":false}', '{"intent":"refund","order":"A-2004"}',
        '{"intent":"delivery","order_id":"A-2005","urgent":false}']
tuned = ['{"intent":"delivery","order_id":"A-2001","urgent":false}', '{"intent":"billing","order_id":"A-2002","urgent":true}',
         '{"intent":"cancel","order_id":"A-2003","urgent":false}', '{"intent":"refund","order_id":"A-2004","urgent":false}',
         '{"intent":"delivery","order_id":"A-2005","urgent":false}']

def score(answers):
    valid = correct = 0
    for got, want in zip(answers, expected):
        try:
            obj = json.loads(got)
        except json.JSONDecodeError:
            continue
        valid += 1
        correct += sum(1 for f in sorted(REQUIRED) if obj.get(f) == want[f])
    return valid / len(expected), correct / (len(expected) * len(REQUIRED))

for name, answers in (("base model + good prompt", base), ("LoRA fine-tuned", tuned)):
    v, acc = score(answers)
    print("%-25s valid JSON %3.0f%%, field accuracy %3.0f%% (%d test examples)" % (name, 100 * v, 100 * acc, len(expected)))
