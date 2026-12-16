"""Train a real (very small) LoRA adapter, with no packages and no GPU.

The "model" is one linear layer: 12 inputs, 8 outputs, 96 weights. It is NOT a language model. The old weights W are frozen.
A new task needs slightly different weights. We train only the two small LoRA matrices A (r x 12) and B (8 x r), so that
    output = W x + scale * B (A x),   scale = alpha / r
and compare the result with the untouched base layer and with full fine-tuning (all 96 weights).
All data is made up. The change the new task needs was built with rank 2, so rank 2 is expected to be enough here.

Run:  python lora_train.py
"""
INPUTS, OUTPUTS, TRAIN, TEST, NOISE = 12, 8, 24, 200, 0.2

class Lcg:                                                   # small repeatable random generator, the same in the C# version
    def __init__(self, seed): self.x = seed
    def next(self):
        self.x = (1103515245 * self.x + 12345) % (2 ** 31)
        return self.x / 2 ** 31
    def sym(self): return 2.0 * self.next() - 1.0            # between -1 and 1
    def matrix(self, rows, cols, size): return [[size * self.sym() for _ in range(cols)] for _ in range(rows)]

def matmul(P, Q):
    out = [[0.0] * len(Q[0]) for _ in P]
    for i in range(len(P)):
        for j in range(len(Q[0])):
            total = 0.0
            for k in range(len(Q)): total += P[i][k] * Q[k][j]
            out[i][j] = total
    return out

def add(P, Q, factor):                                       # P + factor * Q
    return [[P[i][j] + factor * Q[i][j] for j in range(len(P[0]))] for i in range(len(P))]

def apply(M, x):
    out = []
    for row in M:
        total = 0.0
        for k in range(len(x)): total += row[k] * x[k]
        out.append(total)
    return out

def loss(M, data):                                           # mean squared error over every output of every example
    total = 0.0
    for x, y in data:
        p = apply(M, x)
        for i in range(OUTPUTS): total += (p[i] - y[i]) * (p[i] - y[i])
    return total / (len(data) * OUTPUTS)

def weight_gradient(M, data):                                # gradient of the loss with respect to a full 8 x 12 weight matrix
    G = [[0.0] * INPUTS for _ in range(OUTPUTS)]
    for x, y in data:
        p = apply(M, x)
        for i in range(OUTPUTS):
            error = 2.0 * (p[i] - y[i]) / (len(data) * OUTPUTS)
            for j in range(INPUTS): G[i][j] += error * x[j]
    return G

def transpose(P): return [[P[i][j] for i in range(len(P))] for j in range(len(P[0]))]

# 1. Made-up data: frozen base weights, and a new task whose weights differ from them by a rank-2 change
rng = Lcg(11)
W = rng.matrix(OUTPUTS, INPUTS, 1.0)
change = matmul(rng.matrix(OUTPUTS, 2, 1.0), rng.matrix(2, INPUTS, 1.0))
target = add(W, change, 1.0)
def examples(n):
    rows = []
    for _ in range(n):
        x = [rng.sym() for _ in range(INPUTS)]
        y = [v + NOISE * rng.sym() for v in apply(target, x)]
        rows.append((x, y))
    return rows
train, test = examples(TRAIN), examples(TEST)
print("Base layer: %d weights, frozen. Training examples: %d, test examples: %d" % (INPUTS * OUTPUTS, TRAIN, TEST))

# 2. LoRA: train A and B only
def train_lora(r, alpha, steps, rate, show):
    start = Lcg(5)
    A, B, scale = start.matrix(r, INPUTS, 0.3), [[0.0] * r for _ in range(OUTPUTS)], alpha / r   # B starts at zero
    for step in range(steps + 1):
        M = add(W, matmul(B, A), scale)
        if step in show: print("  step %4d  training loss %.4f  test loss %.4f" % (step, loss(M, train), loss(M, test)))
        if step == steps: break
        G = weight_gradient(M, train)                        # chain rule: dB = scale * G A^T, dA = scale * B^T G
        dB, dA = matmul(G, transpose(A)), matmul(transpose(B), G)
        B, A = add(B, dB, -rate * scale), add(A, dA, -rate * scale)
    return A, B, scale

STEPS, RATE = 1000, 0.5
print("Training LoRA with rank 2, alpha 2:")
A, B, scale = train_lora(2, 2.0, STEPS, RATE, (0, 50, 100, 200, 500, 1000))

# 3. Compare: the base layer, LoRA with three ranks, full fine-tuning
print("%-18s %8s %14s %10s" % ("method", "trained", "training loss", "test loss"))
def row(name, trained, M): print("%-18s %8d %14.4f %10.4f" % (name, trained, loss(M, train), loss(M, test)))
row("base, no tuning", 0, W)
for r in (1, 2, 4):
    a, b, s = train_lora(r, float(r), STEPS, RATE, ())
    row("LoRA rank %d" % r, r * (INPUTS + OUTPUTS), add(W, matmul(b, a), s))
F = [line[:] for line in W]
for _ in range(STEPS): F = add(F, weight_gradient(F, train), -RATE)
row("full fine-tuning", INPUTS * OUTPUTS, F)

# 4. Merge: fold the adapter into the weights and check that nothing changes
merged = add(W, matmul(B, A), scale)
largest = 0.0
for x, _ in test:
    base, low, whole = apply(W, x), apply(B, apply(A, x)), apply(merged, x)
    for i in range(OUTPUTS): largest = max(largest, abs(base[i] + scale * low[i] - whole[i]))
print("Merged layer gives the same outputs as base + adapter:", "yes" if largest < 1e-9 else "no")
