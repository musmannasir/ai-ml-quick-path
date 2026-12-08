# From lesson 'dl-rl-policy' (dl). Code status: Python executed 2026-12-04 (examples/rl-policy/rl_policy.py, standard library only; sampled REINFORCE and an actor-critic step added that day); the Stable-Baselines3 PPO sketch was not run; no neural policy was trained and Stable-Baselines3 was not run; the C# version prints the same output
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
