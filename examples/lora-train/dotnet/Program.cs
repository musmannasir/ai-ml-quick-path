// Train a real (very small) LoRA adapter, with no packages and no GPU. C# twin of lora_train.py: it prints the same lines.
// The "model" is one linear layer (12 inputs, 8 outputs, 96 weights), NOT a language model. All data is made up.
// output = W x + scale * B (A x), scale = alpha / r. W is frozen; only A (r x 12) and B (8 x r) are trained.
using System.Globalization;

CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;
const int Inputs = 12, Outputs = 8, Train = 24, Test = 200;
const double Noise = 0.2;

// 1. Made-up data: frozen base weights, and a new task whose weights differ from them by a rank-2 change
var rng = new Lcg(11);
double[][] W = rng.Matrix(Outputs, Inputs, 1.0);
double[][] left = rng.Matrix(Outputs, 2, 1.0), right = rng.Matrix(2, Inputs, 1.0);
double[][] target = Add(W, MatMul(left, right), 1.0);
(double[] X, double[] Y)[] Examples(int n)
{
    var rows = new (double[], double[])[n];
    for (int e = 0; e < n; e++)
    {
        var x = new double[Inputs];
        for (int j = 0; j < Inputs; j++) x[j] = rng.Sym();
        double[] y = Apply(target, x);
        for (int i = 0; i < Outputs; i++) y[i] += Noise * rng.Sym();
        rows[e] = (x, y);
    }
    return rows;
}
var train = Examples(Train);
var test = Examples(Test);
Console.WriteLine($"Base layer: {Inputs * Outputs} weights, frozen. Training examples: {Train}, test examples: {Test}");

// 2. LoRA: train A and B only
(double[][] A, double[][] B, double Scale) TrainLora(int r, double alpha, int steps, double rate, int[] show)
{
    var start = new Lcg(5);
    double[][] A = start.Matrix(r, Inputs, 0.3), B = Zeros(Outputs, r);          // B starts at zero
    double scale = alpha / r;
    for (int step = 0; step <= steps; step++)
    {
        double[][] M = Add(W, MatMul(B, A), scale);
        if (show.Contains(step)) Console.WriteLine($"  step {step,4}  training loss {Loss(M, train):F4}  test loss {Loss(M, test):F4}");
        if (step == steps) break;
        double[][] G = WeightGradient(M, train);             // chain rule: dB = scale * G A^T, dA = scale * B^T G
        double[][] dB = MatMul(G, Transpose(A)), dA = MatMul(Transpose(B), G);
        (B, A) = (Add(B, dB, -rate * scale), Add(A, dA, -rate * scale));
    }
    return (A, B, scale);
}

const int Steps = 1000;
const double Rate = 0.5;
Console.WriteLine("Training LoRA with rank 2, alpha 2:");
var lora = TrainLora(2, 2.0, Steps, Rate, [0, 50, 100, 200, 500, 1000]);

// 3. Compare: the base layer, LoRA with three ranks, full fine-tuning
Console.WriteLine($"{"method",-18} {"trained",8} {"training loss",14} {"test loss",10}");
void Row(string name, int trained, double[][] M) => Console.WriteLine($"{name,-18} {trained,8} {Loss(M, train),14:F4} {Loss(M, test),10:F4}");
Row("base, no tuning", 0, W);
foreach (int r in new[] { 1, 2, 4 })
{
    var t = TrainLora(r, r, Steps, Rate, []);
    Row($"LoRA rank {r}", r * (Inputs + Outputs), Add(W, MatMul(t.B, t.A), t.Scale));
}
double[][] F = W;
for (int step = 0; step < Steps; step++) F = Add(F, WeightGradient(F, train), -Rate);
Row("full fine-tuning", Inputs * Outputs, F);

// 4. Merge: fold the adapter into the weights and check that nothing changes
double[][] merged = Add(W, MatMul(lora.B, lora.A), lora.Scale);
double largest = 0.0;
foreach (var (x, _) in test)
{
    double[] basis = Apply(W, x), low = Apply(lora.B, Apply(lora.A, x)), whole = Apply(merged, x);
    for (int i = 0; i < Outputs; i++) largest = Math.Max(largest, Math.Abs(basis[i] + lora.Scale * low[i] - whole[i]));
}
Console.WriteLine($"Merged layer gives the same outputs as base + adapter: {(largest < 1e-9 ? "yes" : "no")}");

static double[][] Zeros(int rows, int cols) => Enumerable.Range(0, rows).Select(_ => new double[cols]).ToArray();

static double[][] MatMul(double[][] P, double[][] Q)
{
    double[][] result = Zeros(P.Length, Q[0].Length);
    for (int i = 0; i < P.Length; i++)
        for (int j = 0; j < Q[0].Length; j++)
        {
            double total = 0.0;
            for (int k = 0; k < Q.Length; k++) total += P[i][k] * Q[k][j];
            result[i][j] = total;
        }
    return result;
}

static double[][] Add(double[][] P, double[][] Q, double factor) =>      // P + factor * Q
    P.Select((row, i) => row.Select((v, j) => v + factor * Q[i][j]).ToArray()).ToArray();

static double[][] Transpose(double[][] P) =>
    Enumerable.Range(0, P[0].Length).Select(j => P.Select(row => row[j]).ToArray()).ToArray();

static double[] Apply(double[][] M, double[] x)
{
    var result = new double[M.Length];
    for (int i = 0; i < M.Length; i++)
    {
        double total = 0.0;
        for (int k = 0; k < x.Length; k++) total += M[i][k] * x[k];
        result[i] = total;
    }
    return result;
}

static double Loss(double[][] M, (double[] X, double[] Y)[] data)        // mean squared error over every output
{
    double total = 0.0;
    foreach (var (x, y) in data)
    {
        double[] p = Apply(M, x);
        for (int i = 0; i < Outputs; i++) total += (p[i] - y[i]) * (p[i] - y[i]);
    }
    return total / (data.Length * Outputs);
}

static double[][] WeightGradient(double[][] M, (double[] X, double[] Y)[] data)
{
    double[][] G = Zeros(Outputs, Inputs);
    foreach (var (x, y) in data)
    {
        double[] p = Apply(M, x);
        for (int i = 0; i < Outputs; i++)
        {
            double error = 2.0 * (p[i] - y[i]) / (data.Length * Outputs);
            for (int j = 0; j < Inputs; j++) G[i][j] += error * x[j];
        }
    }
    return G;
}

sealed class Lcg(long seed)                                  // small repeatable random generator, the same as in Python
{
    private long _x = seed;
    public double Next() { _x = (1103515245 * _x + 12345) % (1L << 31); return _x / (double)(1L << 31); }
    public double Sym() => 2.0 * Next() - 1.0;
    public double[][] Matrix(int rows, int cols, double size)
    {
        var m = new double[rows][];
        for (int i = 0; i < rows; i++) { m[i] = new double[cols]; for (int j = 0; j < cols; j++) m[i][j] = size * Sym(); }
        return m;
    }
}
