// From lesson 'dl-rl-value' (dl). Code status: Python executed 2026-12-04 (examples/rl-value/rl_value.py, standard library only; value iteration and policy iteration added that day); PyTorch was not installed, so no deep Q-network was run; the C# version prints the same output
// Value methods on a five-state corridor, from scratch. Same output as rl_value.py. No packages.
using System.Globalization;
CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;
double gamma = 0.9;

// 1. Evaluate the policy "always move right": exact returns, then TD(0) from the same walk
var returns = Enumerable.Range(0, 4).Select(s => Math.Pow(gamma, 3 - s)).ToArray();
Console.WriteLine("Monte Carlo return from states 0, 1, 2, 3: " + string.Join(" ", returns.Select(g => g.ToString("F3"))));
var V = new double[5];
for (int episode = 0; episode < 30; episode++)
    for (int s = 0; s < 4; s++)
    {
        double r = s == 3 ? 1.0 : 0.0;
        V[s] += 0.5 * (r + gamma * V[s + 1] - V[s]);              // TD(0): V(s) += alpha * (r + gamma V(s') - V(s))
    }
Console.WriteLine("TD(0) estimates after 30 episodes:        " + string.Join(" ", V.Take(4).Select(v => v.ToString("F3"))));

// 2. Q-learning and SARSA with epsilon-greedy exploration (actions: 0 = left, 1 = right)
double[][] Run(bool onPolicy)
{
    long state = 7;
    double Next() { state = (1103515245L * state + 12345) % (1L << 31); return state / (double)(1L << 31); }
    var Q = Enumerable.Range(0, 5).Select(_ => new double[2]).ToArray();
    int Act(int s)
    {
        if (Next() < 0.3) return Next() < 0.5 ? 0 : 1;
        return Q[s][1] >= Q[s][0] ? 1 : 0;
    }
    for (int episode = 0; episode < 200; episode++)
    {
        int s = 0, a = Act(0);
        for (int step = 0; step < 30; step++)
        {
            int s2 = a == 0 ? Math.Max(0, s - 1) : Math.Min(4, s + 1);
            double r = s2 == 4 ? 1.0 : 0.0;
            int a2 = Act(s2);
            double nxt = s2 == 4 ? 0.0 : (onPolicy ? Q[s2][a2] : Math.Max(Q[s2][0], Q[s2][1]));
            Q[s][a] += 0.2 * (r + gamma * nxt - Q[s][a]);
            if (s2 == 4) break;
            s = s2; a = a2;
        }
    }
    return Q;
}
foreach (var (name, flag) in new[] { ("Q-learning", false), ("SARSA", true) })
{
    var Q = Run(flag);
    string values = string.Join(" ", Enumerable.Range(0, 4).Select(s => Q[s][1].ToString("F3")));
    string best = string.Concat(Enumerable.Range(0, 4).Select(s => Q[s][1] >= Q[s][0] ? "R" : "L"));
    Console.WriteLine($"{name,-10} value of 'right' in states 0 to 3: {values}   best action in each: {best}");
}

// 3. With a model, plan instead of learn: value iteration, then policy iteration ("always left" to start)
(int, double) Step(int s, int a) { int s2 = a == 0 ? Math.Max(0, s - 1) : s + 1; return (s2, s2 == 4 ? 1.0 : 0.0); }
double Backup(double[] v, int s, int a) { var (s2, r) = Step(s, a); return r + gamma * (s2 == 4 ? 0.0 : v[s2]); }
var W = new double[5];
for (int sweep = 1; sweep <= 5; sweep++)
{
    var fresh = (double[])W.Clone();
    for (int s = 0; s < 4; s++) fresh[s] = Math.Max(Backup(W, s, 0), Backup(W, s, 1));   // Bellman optimality update
    double changed = Enumerable.Range(0, 4).Max(s => Math.Abs(fresh[s] - W[s]));
    W = fresh;
    Console.WriteLine($"value iteration sweep {sweep}: {string.Join(" ", W.Take(4).Select(v => v.ToString("F3")))}   largest change {changed:F3}");
}
int[] policy = { 0, 0, 0, 0 };
var history = new List<string>();
while (true)
{
    history.Add(string.Concat(policy.Select(a => a == 1 ? "R" : "L")));
    W = new double[5];
    for (int k = 0; k < 100; k++) for (int s = 0; s < 4; s++) W[s] = Backup(W, s, policy[s]);   // evaluate the policy
    // improve: in each state take the action with the best backup; on a tie keep the current action
    var better = Enumerable.Range(0, 4).Select(s => Backup(W, s, 1 - policy[s]) > Backup(W, s, policy[s]) ? 1 - policy[s] : policy[s]).ToArray();
    if (better.SequenceEqual(policy)) break;
    policy = better;
}
Console.WriteLine($"policy iteration: {string.Join(" -> ", history)} (stable after {history.Count - 1} improvements); values {string.Join(" ", W.Take(4).Select(v => v.ToString("F3")))}");
