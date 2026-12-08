---
id: dl-neural-nets
title: Neural networks in plain words
module: dl
level: Intermediate
minutes: 90
maths: algebra
goal: Explain neurons, layers, activations and backpropagation in plain words, and train a small network in Python and C#.
prereqs: ml-learning
reviewed: 2026-11-02
updated: 2026-12-01
evidence: Your own network that learns XOR in Python or C#, and a note on what changed when you used a different random seed.
code: Python NumPy executed 2026-11-02 (examples/ai-extras/ai_extras.py nn); PyTorch not run (not installed in the build environment)
---
## In plain words
A **neural network** is many tiny calculators, called **neurons**, arranged in **layers**. Each neuron takes numbers in, multiplies each by a **weight**, adds them up, and passes the result through an **activation function** (such as ReLU or tanh) that lets the network bend and combine patterns. The first layer receives the input (pixels, words, numbers); **hidden layers** in the middle build up more and more abstract patterns; the **output layer** gives the answer. "Deep" learning simply means many hidden layers. Training works like any model: predict, measure the loss, then **backpropagation** works out how much each weight contributed to the error, and the optimiser nudges every weight a little. A classic test is **XOR** (output 1 when exactly one of two inputs is 1). A straight-line model cannot learn it; a network with one small hidden layer can.

```diagram layers Layers of a neural network
note: Data moves from the top layer to the bottom layer. "Deep" means many hidden layers.
- Input layer | Receives the raw numbers: pixels, words or measurements | input
- Hidden layers | Neurons build up more and more abstract patterns | process
- Output layer | Gives the answer | output
```

```visual Layers of neurons
file: network-layers
alt: A network drawn as four columns of circles joined by lines: an input layer of three circles, two hidden layers of four circles each, and an output layer of two circles. Every circle connects to every circle in the next column. Labels say the input layer takes raw numbers, the hidden layers build more and more abstract patterns, and the output layer gives the answer.
caption: Data flows from the input layer through the hidden layers to the output layer. Deep means many hidden layers.
```

```diagram flow Inside one neuron
- Numbers in | Each number comes from the previous layer | input
- Multiply by weights | Each input has its own weight | process
- Add them up | One total per neuron | process
- Activation function | ReLU or tanh bends the result so patterns can combine | model
- Number out | Passed to the next layer | output
```

```visual One neuron with the lesson's numbers
file: neuron-sum
alt: A neuron drawn as a circle. Two input circles hold 2 and 3. Arrows carry them in, multiplied by the weights 0.5 and minus 1, giving 1 and minus 3. A bias of plus 1 comes in from above. The neuron adds them to get minus 1. That goes through a ReLU box, which turns negative numbers into 0, and the output circle shows 0, so the neuron stays silent.
caption: Inputs times weights, plus a bias, then ReLU. With these invented numbers the sum is -1, so the neuron outputs 0.
```

```diagram compare Straight-line model and a network on XOR
## Straight-line model | bad
- Cannot learn XOR | One straight rule cannot separate the cases
## Network with one small hidden layer | model
- Can learn XOR | Output is 1 when exactly one of the two inputs is 1
```

```diagram loop One training step
- Predict | Forward pass through the layers | process
- Measure the loss | Compare with the right answer | process
- Backpropagation | Work out how much each weight contributed to the error | model
- Nudge the weights | The optimiser changes every weight a little | output
loop: Repeat for many steps until the loss is small
```

```anim Watch one training step
scene: nn-step
scenario: One step, then the next | the loss falls | ok
step: Predict | The inputs flow forward through the layers: the output is 0.30.
step: Measure the loss | The right answer is 1.0, so the loss is (1.0 − 0.30)² = 0.49. | warn
step: Backpropagation | Work out how much each weight contributed to the error.
step: Nudge the weights | The optimiser changes every weight a little.
step: Predict again | Now the output is 0.45 and the loss about 0.30: better.
note: A tiny made-up network and made-up numbers; the losses are worked out correctly.
```

## Real-world example
A manufacturer photographs every product on the line. Hand-written rules for scratches failed because scratches vary in shape and lighting. A neural network trained on a few thousand labelled photos learned to spot them, and now flags parts for a human inspector.

## How it works
1. Choose the layers: input size, hidden layer sizes, output size.
2. Start with small random weights.
3. **Forward pass:** compute the output for a batch of examples.
4. Compute the loss against the right answers.
5. **Backward pass (backpropagation):** compute how each weight should change.
6. Update all weights with an optimiser (such as Adam); repeat for many steps.

```diagram flow The six steps of training
- Choose the layers | Input size, hidden sizes, output size | input
- Random start | Small random weights | process
- Forward pass | Output for a batch of examples | process
- Loss | Compare with the right answers | process
- Backward pass | Backpropagation: how each weight should change | model
- Update weights | Optimiser such as Adam; repeat | output
```

```maths What one neuron computes
situation: A neuron receives two inputs, 2 and 3. Its weights are 0.5 and −1, and its bias is 1. These are invented numbers; training is what finds real ones.
find: What number does the neuron pass on?
step: First input times its weight | 0.5 × 2 = 1
step: Second input times its weight | −1 × 3 = −3
step: Add both results and the bias | 1 + (−3) + 1 = −1
note: The activation function ReLU keeps positive numbers and turns negative numbers into 0. The sum is −1, so ReLU gives 0.
result: The neuron outputs **0**: for this input it stays silent.
formula: output = ReLU(weight₁ × input₁ + weight₂ × input₂ + bias)
means: Each weight says how much one input matters and in which direction. The bias shifts the result up or down. ReLU decides whether the neuron "fires".
why: A neural network is thousands or millions of these small sums stacked in layers. Training changes the weights and biases until the last layer gives useful answers.
try: Change the second weight from −1 to 1. What does the neuron output now?
answer: 0.5 × 2 = 1 and 1 × 3 = 3, so the sum is 1 + 3 + 1 = 5. ReLU keeps positive numbers, so the output is 5. Changing one weight switched the neuron from silent to active, which is exactly what training does.
```

### One neuron is a straight line, y = ax + b
Give a neuron a single input x. It computes weight × x + bias, which is exactly the straight line from [Regression](lesson:ml-regression): y = ax + b, where the **weight is the slope a** and the **bias is the intercept b**. ReLU then bends that line at one point, its **hinge**: on one side the output is flat at 0, on the other side the line carries on. One bent line is still simple. The next layer adds several bent lines together, each with its own slope and hinge, and the sum can follow curves that no single straight line can. Without the activation, adding straight lines only gives another straight line, which is why a network without activation functions is no better than a straight-line model.

```diagram flow From straight lines to a curve
note: Each hidden neuron gives one bent line. The next layer adds them up.
- One neuron, one input | Weight times x plus bias: a straight line | input
- ReLU bends it | Flat at 0 on one side of the hinge, a line on the other | process
- Several bent lines | Each neuron has its own slope and hinge | model
- Added together | The next layer sums them into a curve | output
```

```anim Watch straight lines become a curve
scene: lines-to-curve
scenario: Two bent lines fit a V | what one straight line cannot | ok
step: The data | Seven points in a V shape: high on both sides, low in the middle.
step: One neuron, no activation | Weight 1, bias 0: the straight line y = 1 × x + 0. It fits only the right half.
step: The best single straight line | The flat line through the average; it misses every point. | warn
step: Neuron A with ReLU | ReLU(1 × x + 0): flat at 0 left of the hinge at 0, then rising.
step: Neuron B with ReLU | ReLU(−1 × x + 0): rising to the left, flat at 0 on the right.
step: Add them | The output neuron adds A and B with weights 1 and 1: the V fits every point.
note: Made-up points; the lines, the sum and the errors are computed from them.
```

```maths One neuron is the line from regression
situation: A neuron has one input x, weight 2 and bias 1. These are the slope and intercept of the line in the regression lesson. Made-up numbers.
find: What does the neuron give for x = 3 and for x = −1, before and after ReLU?
step: For x = 3, multiply by the weight | 2 × 3 = 6
step: Add the bias | 6 + 1 = 7
step: For x = −1, multiply by the weight | 2 × (−1) = −2
step: Add the bias | −2 + 1 = −1
note: Before ReLU these are exactly the regression line's predictions. ReLU keeps 7 and turns −1 into 0.
result: The neuron outputs **7** for x = 3 and **0** for x = −1.
formula: neuron output = ReLU(weight × x + bias), and weight × x + bias is y = ax + b with a = weight and b = bias
means: The weight sets how steep the line is, the bias moves it up or down, and ReLU cuts it off at 0.
why: A network is many of these lines, each bent by ReLU, added up layer by layer. That is how it builds curves from straight pieces.
try: At which x does this neuron start to fire (where weight × x + bias is exactly 0)?
answer: The sum is 0 when 2 times x equals −1, so x = −1 ÷ 2 = −0.5. Check: 2 × (−0.5) + 1 = −1 + 1 = 0. Below −0.5 the output is 0; above it the line rises by 2 for every 1 step in x. That point is the hinge.
```

## Live simulation
The network below is real. It is trained in this page with the same steps as in the examples: a forward pass, a loss, a backward pass and a small change to every weight. Use it to see what the weights, the hidden neurons and the learning rate actually do.

```sim nn Train a small neural network
question: What must a network be able to do before it can learn a pattern that no straight line can separate?
watch: The lines are the weights. Blue is positive, orange is negative, and a thicker line is a larger weight. They change a little on every epoch.
watch: The coloured map shows what the network predicts at each place. The dots are made-up points: filled ones are used for learning, hollow ones are kept back to test.
watch: The loss curve should fall while the network learns. The dashed line is the loss on test points the network never trained on.
try: xor | Train on the XOR pattern (opposite corners share a class) until training and test accuracy are both at least 95%.
try: circle | Train on the circle pattern until both accuracies are at least 95%. It needs more epochs than XOR, or more neurons.
try: one | Choose 1 neuron for XOR, train for at least 300 epochs, and see the test accuracy stay under 80%.
predict: Can a network with only one hidden neuron learn the XOR pattern? | Yes, with enough training | No, however long it trains
answer: 2 | One hidden neuron can only cut the plane with a single straight line, and no straight line separates XOR.
leaves-out: This is a tiny network on 100 made-up points with two inputs. Real networks have millions of weights and many more inputs, and are trained on small batches with extra tricks. The calculation is real, but the numbers belong to this toy problem.
reference: examples/sim-nn/nn_playground.py
```

## Python example
A network with 2 inputs, 4 hidden neurons and 1 output, written with NumPy so every step is visible:
```python ai_extras.py nn (excerpt)
h = np.tanh(X @ W1 + b1)                 # hidden layer
p = sig(h @ W2 + b2)                     # output probability
dz2 = (p - y) / len(X)                   # backward pass starts at the output
dW2, db2 = h.T @ dz2, dz2.sum(0)
dh = dz2 @ W2.T * (1 - h ** 2)
dW1, db1 = X.T @ dh, dh.sum(0)
```
```text Output (executed, seed 1)
step    1 loss 0.6712
step  500 loss 0.0052
step 5000 loss 0.0005
predictions: [0.0, 0.999, 0.999, 0.001] targets: [0, 1, 1, 0]
```
With a different random start (`python ai_extras.py nn 0`) the same network got stuck and answered 0.5 for two inputs. Random starting weights matter, which is why real networks use careful initialisation and more neurons. The same model in PyTorch, which does the backward pass for you:
```python PyTorch (requires: pip install torch)
model = torch.nn.Sequential(torch.nn.Linear(2, 8), torch.nn.Tanh(), torch.nn.Linear(8, 1))
optimizer = torch.optim.Adam(model.parameters(), lr=0.05)
for step in range(2000):
    optimizer.zero_grad()
    loss = torch.nn.functional.binary_cross_entropy_with_logits(model(X), y)
    loss.backward()            # backpropagation, done automatically
    optimizer.step()
```

## .NET (C#) example
TorchSharp brings the same library to .NET (package `TorchSharp-cpu`, or the CUDA build for NVIDIA GPUs):
```cs Program.cs
using TorchSharp;
using static TorchSharp.torch;
using static TorchSharp.torch.nn;

torch.random.manual_seed(1);
var x = tensor(new float[] { 0, 0, 0, 1, 1, 0, 1, 1 }).reshape(4, 2);
var y = tensor(new float[] { 0, 1, 1, 0 }).reshape(4, 1);

var model = Sequential(("hidden", Linear(2, 8)), ("tanh", Tanh()), ("out", Linear(8, 1)));
var optimizer = optim.Adam(model.parameters(), lr: 0.05);
var lossFn = BCEWithLogitsLoss();

for (int step = 1; step <= 2000; step++)
{
    optimizer.zero_grad();
    var loss = lossFn.forward(model.forward(x), y);
    loss.backward();                       // backpropagation
    optimizer.step();
    if (step % 500 == 0) Console.WriteLine($"step {step} loss {loss.item<float>():F4}");
}
var probs = sigmoid(model.forward(x)).data<float>().ToArray();
Console.WriteLine(string.Join(", ", probs.Select(p => p.ToString("F3"))));
```

## Applied Maths - Statistics
Short, optional reading. Open a topic to see the formula, what it means and two worked examples. The numbers are small, made-up values chosen so you can check them by hand.

### Weighted sum and ReLU (what one neuron computes)
**Where it is used:** every neuron in the factory scratch-detector network computes this, then passes the result on.

```formula One neuron with ReLU
z = w1 × x1 + w2 × x2 + b
output = ReLU(z) = the larger of 0 and z
```
x1, x2 are the inputs, w1, w2 are the weights (learned), b is the bias (a learned shift) and z is the raw score.

**In plain words:** the neuron multiplies each input by its weight, adds them up with the bias, then ReLU keeps positive scores and turns negative ones into 0.

**Example 1: neuron stays quiet.** Inputs x1 = 2 (brightness) and x2 = 3 (edge strength), weights 0.5 and -1, bias 1. z = 0.5 × 2 + (-1) × 3 + 1 = 1 - 3 + 1 = -1. ReLU(-1) = 0, so this neuron passes nothing on.

**Example 2: neuron fires.** Inputs x1 = 4 and x2 = 1 with the same weights and bias. z = 0.5 × 4 + (-1) × 1 + 1 = 2 - 1 + 1 = 2. ReLU(2) = 2.

### Sigmoid (turning a score into a probability)
**Where it is used:** the last neuron of a "scratch or no scratch" network turns its score into a number between 0 and 1.

```formula Sigmoid
sigmoid(z) = 1 ÷ (1 + e^(-z))
```
e is about 2.718. A large positive z gives a value near 1; a large negative z gives a value near 0.

**In plain words:** sigmoid squashes any score into the range 0 to 1, so it can be read as a probability.

**Example 1: neutral score.** z = 0 gives e^0 = 1, so sigmoid = 1 ÷ (1 + 1) = 0.5. The network is undecided.

**Example 2: confident score.** z = 2 gives e^(-2) ≈ 0.135, so sigmoid = 1 ÷ 1.135 ≈ 0.881. The network says "88% scratch".

## Maths behind it
- Weighted sums and matrix multiplication (linear algebra)
- Activation functions: ReLU, tanh, sigmoid
- Chain rule and backpropagation (calculus)
- Gradient descent and the Adam optimiser (optimisation)
- Binary cross-entropy loss

## Common mistakes
- Removing the activation function: stacked layers then collapse into one straight-line model.
- Concluding "it doesn't work" after one unlucky random start; try several seeds.
- Using a huge network on a tiny dataset.

```diagram compare Activation function removed or kept
## Without activation functions | bad
- Layers collapse | Stacked layers act like one straight-line model
## With activation functions | output
- Layers bend and combine | The network can learn patterns a straight line cannot
```

```visual Three activation functions
file: activation-shapes
alt: Three small graphs. The step function jumps from 0 to 1. ReLU is 0 for negative inputs and rises as a straight line for positive ones. The sigmoid is a smooth S-shaped curve between 0 and 1.
caption: An activation function bends the sum so layers can learn curves. Without it, many layers collapse into one straight-line model.
```

## Quick check
Q: What does an activation function add?
A: Non-linearity: the ability to bend and combine patterns, without which many layers act like one straight-line model.

Q: What does backpropagation compute?
A: How much each weight contributed to the error, so every weight can be adjusted in the right direction.

Q: Why can the same network succeed with one seed and fail with another?
A: Training starts from random weights; some starting points lead to poor solutions.
