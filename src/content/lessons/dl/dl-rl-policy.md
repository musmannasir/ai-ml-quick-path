---
id: dl-rl-policy
title: "Reinforcement learning: policy optimization, from REINFORCE to PPO"
module: dl
level: Advanced
minutes: 75
maths: algebra
goal: Explain how a policy gradient nudges action probabilities towards rewarding actions, why subtracting a baseline gives a clearer signal, how REINFORCE and actor-critic estimate that signal, how PPO's clipping keeps each update small, and when to choose a policy method over a value method.
prereqs: dl-rl-value
reviewed: 2026-11-18
updated: 2026-12-16
evidence: One policy-gradient step worked by hand with the new probability, a table of advantages for a short trajectory, and a PPO objective for one ratio with and without clipping.
code: Python executed 2026-12-04 (examples/rl-policy/rl_policy.py, standard library only; sampled REINFORCE and an actor-critic step added that day); the Stable-Baselines3 PPO sketch was not run; no neural policy was trained and Stable-Baselines3 was not run; the C# version prints the same output
---
## In plain words
**Policy optimization** improves an agent's **policy** directly: the rule that gives the probability of each action in each state. Value methods first learn how good things are and then pick the best action; **policy methods** skip that step. The basic method is the **policy gradient** (REINFORCE): after trying actions, make the actions that led to high rewards more probable, and the others less probable. The raw reward signal is noisy, so we subtract a **baseline**, usually the average reward. What remains is the **advantage**: how much better than usual this action turned out. **Actor-critic** methods learn two things at once: the policy (the actor) and a value estimate (the critic) that supplies the baseline. **PPO** (proximal policy optimisation) keeps training stable by limiting how far the policy may change in one update. Policy methods suit continuous actions, such as how hard to push a pedal.

```diagram compare Value methods and policy methods
note: Many modern systems use both together in an actor-critic design.
## Value-based | process
- Learn how good each action is
- Pick the best, so actions are discrete
## Policy-based | model
- Learn the action probabilities directly
- Works for continuous actions too
```

```diagram loop The policy-gradient loop
note: Actions that did better than usual become more likely.
- Run the policy and collect an episode | Actions taken and rewards received | input
- Compute each step's advantage | Return minus a baseline | process
- Raise the probability of high-advantage actions | A small step along the gradient | model
loop: Repeat with the improved policy
```

```anim Watch a baseline sharpen the signal
scene: policy-grad
scenario: With a baseline | clear signal | ok
step: Run an episode | Three actions with returns 8, 6 and 1.
step: Subtract the baseline | The average is 5: advantages +3, +1 and −4.
step: Update the policy | Raise the chance of A and B, lower C.
step: Repeat | A clearer signal means faster learning.
scenario: Without a baseline | noisy signal | warn
step: Run an episode | Three actions with returns 8, 6 and 1.
step: Raw returns | All positive: every action looks good. | warn
step: Update the policy | All chances move only a little. | warn
step: Repeat | Learning is slow. | warn
note: Made-up returns and probabilities.
```

```diagram flow Why a baseline helps
note: A baseline does not change the direction of learning, only how noisy it is.
- Raw returns are all positive | Every action looks good | warn
- Subtract the average return | Now good actions are positive and poor ones negative | process
- The signal is clearer | Less noise, faster learning | output
```

```diagram compare What the PPO clip does
note: The clip stops one lucky batch from pushing the policy far in a single step.
## Inside the allowed range | output
- Ratio near one, normal update
## Outside the allowed range | warn
- The gain from moving further is cut off
- The policy stays close to the old one
```

## Real-world example
A team trains a simulated robot arm to reach a target. The arm's actions are continuous torques, so a table of action values is impossible. They use an actor-critic method with PPO. The actor outputs the average torque and its spread. The critic predicts the expected reward, which gives the baseline. In early runs the arm sometimes collapsed because one update changed the policy too much. Switching on PPO's clipping fixed it. A designer also checked the reward by watching videos of the arm, because the agent had found a way to score by touching the target with a flailing motion.

## How it works
### What is policy optimization in reinforcement learning?
Policy optimization is a family of reinforcement-learning methods that change the policy itself, step by step, so that the agent's expected total reward goes up. The policy has adjustable numbers, called **parameters**. In a small problem they are a few preferences; in a large one they are the weights of a neural network, called a **policy network**, which takes the state and returns action probabilities. Every method repeats the same three steps: act with the current policy, measure which actions turned out better than usual, and change the parameters so that those actions become more likely.

The methods differ mainly in how they measure "better than usual" and in how far they let the policy move:

| Method | How it judges an action | How it limits the change |
|---|---|---|
| REINFORCE | The return that followed it, often minus a baseline | Only by the learning rate |
| Actor-critic (A2C) | A critic's estimate of the advantage | Only by the learning rate |
| TRPO | A critic's estimate of the advantage | A limit on the distance between the old and the new policy |
| PPO | A critic's estimate of the advantage | A clip on the probability ratio |

These four are **on-policy**: each update uses fresh experience from the current policy, or from the version just before the update. If you need a first choice, PPO is a common one, because its clip is simple and libraries provide it.

### The building blocks
1. **Policy.** A function from a state to action probabilities. For two actions, a softmax over two preference numbers.
2. **Gradient.** Raise the preference of an action in proportion to its probability times how much better its reward was than average.
3. **Baseline and advantage.** Replace the raw return by return minus a baseline. The value estimate from a critic is the usual baseline. Generalised advantage estimation blends several steps for a good trade between noise and bias.
4. **Trust.** PPO multiplies the advantage by the ratio of the new to the old probability of the action, and clips that ratio to a narrow band, such as 0.8 to 1.2.
5. **Other families.** **TRPO** limits the change by a distance constraint. **DDPG, TD3 and SAC** learn continuous control with an off-policy critic. **AlphaZero** combines a policy, a value and tree search. **Offline RL** learns from a fixed log without trying anything new, which is safer but harder. **Reward shaping** adds hints to the reward to speed up learning, and must be designed carefully so that it does not change what the best behaviour is.

```maths One policy-gradient step
situation: A choice between two actions. Action 1 pays a reward of 1 and action 0 pays 0. The policy starts with equal preferences, so each action has probability 0.5. The learning rate is 0.5.
find: After one step, how likely is the better action?
step: The expected reward under the policy | 0.5 × 1 = 0.5
step: Gradient for action 1 (its probability times its reward minus the expected reward) | 0.5 × (1 - 0.5) = 0.25
step: Change in action 1's preference (rate times gradient) | 0.5 × 0.25 = 0.125
step: Action 0's preference falls by the same amount, so the gap is 0.25 and the new probability of action 1 is | 1 ÷ (1 + exp(-0.25)) ≈ 0.562
result: The better action goes from 0.5 to 0.562 after one step.
why: Each step makes the rewarding action a little more likely. The run below repeats this and reaches 0.961 after 30 steps.
caution: This uses the exact expected gradient. A real agent estimates it from sampled episodes, so each step is noisier.
try: After the update, what is the probability of the worse action?
answer: 1 - 0.562 = 0.438.
```

```maths One actor-critic step
situation: The critic estimates that the current state is worth 0.5. The agent acts, receives a reward of 1 and lands in a state the critic values at 0.6. The discount is 0.9 and the critic's learning rate is 0.1. Made-up numbers.
find: What advantage does the actor get, and what is the critic's new estimate?
step: Target, the reward plus the discounted value of the next state | 1 + 0.9 × 0.6 = 1.54
step: TD error, the target minus the old estimate | 1.54 - 0.5 = 1.04
step: Critic's new estimate | 0.5 + 0.1 × 1.04 = 0.604
result: The TD error is 1.04. It is positive, so the actor makes the action more likely, and the critic raises its estimate from 0.5 to 0.604.
why: The critic supplies an advantage after every single step, without waiting for the episode to end, so the actor's signal is less noisy than REINFORCE's full returns. The program below prints the same numbers.
```

```maths Advantages from a baseline
situation: A short episode gives rewards 0, 0, 1, 0, 2 at steps 1 to 5. The discount is 0.9.
find: What is the advantage of each step, using the average return as the baseline?
step: Return at step 5 | 2 = 2
step: Return at step 4 | 0 + 0.9 × 2 = 1.8
step: Return at step 3 | 1 + 0.9 × 1.8 = 2.62
step: Return at step 2 | 0 + 0.9 × 2.62 = 2.358
step: Baseline, the average of the five returns (2.122, 2.358, 2.62, 1.8, 2) | (2.122 + 2.358 + 2.62 + 1.8 + 2) ÷ 5 = 2.18
step: Advantage of step 3 | 2.62 - 2.18 = 0.44
result: Step 3 has an advantage of 0.44, the best of the five, and step 4 has -0.38. Steps with a positive advantage have their actions made more likely.
why: Every return here is positive, so without a baseline every action would be pushed up. With the baseline only the above-average ones are, and the learning signal is clear.
```

```maths The PPO clipped objective
situation: The ratio of the new probability to the old one for an action is 1.5. The advantage is 2.0. The allowed band is 0.8 to 1.2 (the clip is 0.2).
find: What does PPO use as the objective?
step: Unclipped objective | 1.5 × 2 = 3
step: Clipped objective, with the ratio cut to 1.2 | 1.2 × 2 = 2.4
result: PPO takes the smaller of the two: 2.4. The extra gain from moving the ratio from 1.2 to 1.5 is not rewarded, so there is no pressure to move further.
why: With a negative advantage the rule is the same, taking the smaller value. For ratio 0.7 and advantage -2.0 the choices are 0.7 × (-2) = -1.4 and 0.8 × (-2) = -1.6, and the smaller, -1.6, is used. The clip makes the objective pessimistic where it matters.
try: What are the two choices for ratio 1.1 and advantage 2.0?
answer: 1.1 × 2 = 2.2 for the unclipped, and the ratio 1.1 is inside the band so the clipped version is also 2.2. Nothing is cut inside the band.
```

### REINFORCE from sampled episodes
The exact gradient above needs the reward of every action. A real agent only sees the action it drew. **REINFORCE**, published by Ronald Williams in 1992, uses that one sample: it makes the action taken more probable in proportion to the reward minus a baseline. For a softmax policy, each preference changes by the learning rate times (reward minus baseline) times (1 for the action taken, or 0 for the others, minus that action's probability). Part 4 of the program runs this on a two-action choice where the better action pays with chance 0.8 and the other with chance 0.2. The probability of the better action reaches 0.736 after 50 episodes and 0.944 after 200: the same direction as the exact version, but noisier and slower.

### Policy-based versus value-based methods
| | Value-based (Q-learning, DQN) | Policy-based (REINFORCE) | Actor-critic (A2C, PPO, SAC) |
|---|---|---|---|
| Learns | A value for each action | Action probabilities | A policy and a value together |
| Actions | A short list of discrete choices | Discrete or continuous | Discrete or continuous |
| Behaviour | Picks the best action; explores with epsilon | Random by design | Random by design, with a critic's baseline |
| Data | Can reuse old experience (off-policy) | Needs fresh episodes from the current policy (on-policy) | A2C and PPO on-policy; SAC off-policy |
| Typical weakness | Over-estimates values; can be unstable with a network | Noisy gradients | More parts to tune |

Choose a value-based method when there are a few discrete actions and plenty of logged experience; [Reinforcement learning: value methods](lesson:dl-rl-value) covers them. Choose a policy or actor-critic method for continuous actions, such as a torque or a steering angle, or when a random policy is useful in itself. The basic agent loop is in [the reinforcement learning lesson](lesson:dl-rl).

### PPO in practice
Libraries implement PPO, so you rarely write it yourself. The [Stable-Baselines3 PPO documentation](source:sb3-ppo) lists its defaults, among them a clip range of 0.2, a learning rate of 0.0003, 2,048 steps collected per update, 10 passes over each batch, a discount of 0.99 and a GAE lambda of 0.95. The sketch below trains on Gymnasium's CartPole task. It was not run here, because Stable-Baselines3 is not installed in the build environment.

```python ppo_cartpole.py (not run here)
import gymnasium as gym
from stable_baselines3 import PPO

env = gym.make("CartPole-v1")
model = PPO("MlpPolicy", env, verbose=1)       # documented defaults include clip_range=0.2, n_steps=2048, n_epochs=10
model.learn(total_timesteps=50_000)
model.save("ppo_cartpole")

obs, info = env.reset(seed=0)
action, _ = model.predict(obs, deterministic=True)
print("first action:", action)
```

## Python example
Five small calculations with the standard library: exact policy-gradient steps on a two-action choice, the returns and advantages of a five-step episode, the PPO objective for four ratios, REINFORCE from sampled episodes, and one actor-critic step.

```python rl_policy.py
"""Policy methods in five small calculations: the policy gradient on a two-action choice, advantages with a baseline,
the PPO clipped objective, REINFORCE from sampled episodes, and one actor-critic step.

Run:  python rl_policy.py
"""
import math

# 1. Policy gradient (REINFORCE) on a two-action choice with exact expected gradients
#    Action 1 pays 1, action 0 pays 0. The policy is a softmax over two preferences.
theta = [0.0, 0.0]
def probs(th):
    e = [math.exp(v) for v in th]; s = sum(e)
    return [v / s for v in e]
print("step  probability of the better action")
for step in range(0, 31):
    p = probs(theta)
    if step in (0, 5, 10, 20, 30):
        print("%4d  %.3f" % (step, p[1]))
    # expected gradient of E[reward] with respect to preference i: p_i * (reward_i - expected reward)
    expected = p[1] * 1.0
    for i, rew in ((0, 0.0), (1, 1.0)):
        theta[i] += 0.5 * p[i] * (rew - expected)

# 2. Advantage: how much better than usual was this step? Discounted returns minus a baseline.
rewards = [0.0, 0.0, 1.0, 0.0, 2.0]
gamma = 0.9
returns, g = [], 0.0
for r in reversed(rewards):
    g = r + gamma * g
    returns.append(g)
returns.reverse()
baseline = sum(returns) / len(returns)
print("returns:   ", " ".join("%.3f" % v for v in returns))
print("advantages:", " ".join("%.3f" % (v - baseline) for v in returns), "  (baseline %.3f)" % baseline)

# 3. PPO clipped objective for one step: ratio = new probability / old probability
def ppo(ratio, advantage, eps=0.2):
    return min(ratio * advantage, max(min(ratio, 1 + eps), 1 - eps) * advantage)
for ratio, adv in ((1.1, 2.0), (1.5, 2.0), (0.7, -2.0), (1.1, -2.0)):
    print("ratio %.1f  advantage %+.1f  objective %+.2f" % (ratio, adv, ppo(ratio, adv)))

# 4. REINFORCE from samples: the agent only sees the action it drew and the reward it got.
#    Action 1 pays 1 with chance 0.8, action 0 with chance 0.2. Baseline = running average reward.
class Lcg:                                                   # small repeatable random generator (same numbers in C#)
    def __init__(self, seed): self.x = seed
    def next(self):
        self.x = (1103515245 * self.x + 12345) % (2 ** 31)
        return self.x / 2 ** 31
rng, theta, avg = Lcg(7), [0.0, 0.0], 0.0
for episode in range(1, 201):
    p = probs(theta)
    a = 1 if rng.next() < p[1] else 0
    r = 1.0 if rng.next() < (0.8 if a == 1 else 0.2) else 0.0
    for i in range(2):                                       # gradient of log p(a): (1 - p_i) for the action taken, -p_i otherwise
        theta[i] += 0.1 * (r - avg) * ((1.0 if i == a else 0.0) - p[i])
    avg += (r - avg) / episode
    if episode in (50, 100, 200):
        print("REINFORCE episode %3d: probability of the better action %.3f, average reward %.3f" % (episode, probs(theta)[1], avg))

# 5. One actor-critic step: the critic's TD error is the advantage the actor uses.
v_s, v_next, r, alpha_critic = 0.5, 0.6, 1.0, 0.1
td_error = r + gamma * v_next - v_s
print("actor-critic: TD error %.2f, critic value %.3f -> %.3f" % (td_error, v_s, v_s + alpha_critic * td_error))
```
```text Output of rl_policy.py (executed)
step  probability of the better action
   0  0.500
   5  0.760
  10  0.871
  20  0.939
  30  0.961
returns:    2.122 2.358 2.620 1.800 2.000
advantages: -0.058 0.178 0.440 -0.380 -0.180   (baseline 2.180)
ratio 1.1  advantage +2.0  objective +2.20
ratio 1.5  advantage +2.0  objective +2.40
ratio 0.7  advantage -2.0  objective -1.60
ratio 1.1  advantage -2.0  objective -2.20
REINFORCE episode  50: probability of the better action 0.736, average reward 0.620
REINFORCE episode 100: probability of the better action 0.883, average reward 0.700
REINFORCE episode 200: probability of the better action 0.944, average reward 0.770
actor-critic: TD error 1.04, critic value 0.500 -> 0.604
```
The probability of the better action climbs from 0.500 to 0.961 in 30 steps, quickly at first and then more slowly as the policy becomes confident. The returns are 2.122, 2.358, 2.620, 1.800 and 2.000, with a baseline of 2.180, giving advantages from -0.380 to +0.440. The PPO objective equals the plain product when the ratio is inside the band (2.20 and -2.20) and is cut when it is outside (2.40 instead of 3, and -1.60 instead of -1.40). Sampled REINFORCE raises the better action's probability to 0.944 after 200 episodes, with an average reward of 0.770 so far. The actor-critic step gives a TD error of 1.04 and moves the critic from 0.500 to 0.604.

## .NET (C#) example
The same five calculations from scratch in C#, with no packages, printing the same output. Training a neural policy is done in Python; a trained policy is run from .NET through ONNX Runtime. The Unity ML-Agents toolkit also lets a C# game environment train with Python algorithms.

```cs Program.cs
// Policy gradient, advantages and the PPO clipped objective, from scratch. Same output as rl_policy.py. No packages.
using System.Globalization;
CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

// 1. Policy gradient (REINFORCE) on a two-action choice with exact expected gradients
double[] theta = { 0.0, 0.0 };
double[] Probs(double[] th) { var e = th.Select(Math.Exp).ToArray(); double s = e.Sum(); return e.Select(v => v / s).ToArray(); }
Console.WriteLine("step  probability of the better action");
for (int step = 0; step <= 30; step++)
{
    var p = Probs(theta);
    if (step is 0 or 5 or 10 or 20 or 30) Console.WriteLine($"{step,4}  {p[1]:F3}");
    double expected = p[1] * 1.0;
    // expected gradient of E[reward] with respect to preference i: p_i * (reward_i - expected reward)
    theta[0] += 0.5 * p[0] * (0.0 - expected);
    theta[1] += 0.5 * p[1] * (1.0 - expected);
}

// 2. Advantage: how much better than usual was this step? Discounted returns minus a baseline.
double[] rewards = { 0.0, 0.0, 1.0, 0.0, 2.0 };
double gamma = 0.9, g = 0.0;
var rets = new double[rewards.Length];
for (int i = rewards.Length - 1; i >= 0; i--) { g = rewards[i] + gamma * g; rets[i] = g; }
double baseline = rets.Average();
Console.WriteLine("returns:    " + string.Join(" ", rets.Select(v => v.ToString("F3"))));
Console.WriteLine("advantages: " + string.Join(" ", rets.Select(v => (v - baseline).ToString("F3"))) + $"   (baseline {baseline:F3})");

// 3. PPO clipped objective for one step: ratio = new probability / old probability
double Ppo(double ratio, double adv, double eps = 0.2) => Math.Min(ratio * adv, Math.Max(Math.Min(ratio, 1 + eps), 1 - eps) * adv);
foreach (var (ratio, adv) in new[] { (1.1, 2.0), (1.5, 2.0), (0.7, -2.0), (1.1, -2.0) })
    Console.WriteLine($"ratio {ratio:F1}  advantage {adv:+0.0;-0.0}  objective {Ppo(ratio, adv):+0.00;-0.00}");

// 4. REINFORCE from samples: action 1 pays 1 with chance 0.8, action 0 with chance 0.2; baseline = running average reward
long seed = 7;
double Next() { seed = (1103515245L * seed + 12345) % (1L << 31); return seed / (double)(1L << 31); }
double[] th = { 0.0, 0.0 };
double avg = 0.0;
for (int episode = 1; episode <= 200; episode++)
{
    var p = Probs(th);
    int a = Next() < p[1] ? 1 : 0;
    double r = Next() < (a == 1 ? 0.8 : 0.2) ? 1.0 : 0.0;
    for (int i = 0; i < 2; i++) th[i] += 0.1 * (r - avg) * ((i == a ? 1.0 : 0.0) - p[i]);   // gradient of log p(a)
    avg += (r - avg) / episode;
    if (episode is 50 or 100 or 200)
        Console.WriteLine($"REINFORCE episode {episode,3}: probability of the better action {Probs(th)[1]:F3}, average reward {avg:F3}");
}

// 5. One actor-critic step: the critic's TD error is the advantage the actor uses
double vS = 0.5, vNext = 0.6, reward = 1.0, alphaCritic = 0.1;
double tdError = reward + gamma * vNext - vS;
Console.WriteLine($"actor-critic: TD error {tdError:F2}, critic value {vS:F3} -> {vS + alphaCritic * tdError:F3}");
```

## Maths behind it
- Probabilities from a softmax over preferences (probability)
- Discounted returns and averages (arithmetic)
- Ratio of new to old probability (algebra)
- Taking the smaller of two values to limit a change (arithmetic)
- Temporal-difference error as the critic's advantage (arithmetic)

## Common mistakes
- Using raw returns without a baseline and getting very noisy learning.
- A learning rate or a PPO band so wide that the policy collapses after one lucky batch.
- Judging an agent from one episode. Average over many.
- Reusing old experience with an on-policy method such as PPO far beyond its few passes per batch; the ratio then drifts and the clip stops protecting the update.
- A reward that can be gamed, so the agent scores without doing the task.
- Training only in simulation and trusting the result on a real machine without tests.

## Quick check
Q: What does a policy-gradient method learn directly?
A: The policy: the probability of each action in each state, improved by making rewarding actions more likely.

Q: Why subtract a baseline?
A: Raw returns can all be positive, so every action would be pushed up. The baseline leaves only the above-average actions pushed up and the others pushed down, which gives a cleaner, less noisy signal.

Q: What is an advantage?
A: How much better an action turned out than was usual from that state, often the return minus a value estimate.

Q: When would you choose a policy-based or actor-critic method instead of Q-learning?
A: When the actions are continuous, such as a torque or a steering angle, or when a random policy is useful. Q-learning needs a short list of discrete actions to take the maximum over.

Q: What does PPO's clip prevent?
A: A single update pushing the new policy far from the old one. It cuts off the extra reward for moving the probability ratio outside a narrow band.
