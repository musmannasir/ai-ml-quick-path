---
id: dl-rl
title: "Reinforcement learning: agents, rewards and Q-learning"
module: dl
level: Advanced
minutes: 75
maths: advanced optional
goal: Explain the agent, environment, state, action, reward and policy, follow Q-learning step by step, implement Q-learning and a policy-gradient agent, and connect reinforcement learning to how chat models are tuned.
prereqs: ml-learning
reviewed: 2026-11-02
updated: 2026-12-04
evidence: A Q-learning or policy-gradient agent for a small problem you design, with its learned policy explained and averaged over several seeds.
code: Python executed 2026-11-02 (ai_extras.py qlearn, gap_topics.py pg); technique snippets added 2026-11-05, run by npm run verify:code 2026-12-07
---
## In plain words
**Reinforcement learning (RL)** trains a program to make a sequence of decisions by trial and error, guided by rewards instead of labelled answers. Six words carry the idea. The **agent** is the learner that decides. The **environment** is everything it acts on: a game, a robot's surroundings, a website. A **state** is what the agent can see now. An **action** is one choice it can make. A **reward** is the number the environment sends back after each action, good or bad. A **policy** is the agent's rule for choosing an action in each state; learning means improving it. The goal is the most total reward over time, called the **return**, where sooner rewards usually count more (a **discount**). One run from start to end is an **episode**. **Q-learning** keeps a score for every action in every state and updates it after each try. **Policy-gradient** methods learn the probabilities of actions directly and make rewarded actions more likely; **PPO** is a stable, widely used version. The agent must balance **exploration** (trying new things) and **exploitation** (using what works). RL powers game-playing systems and robotics, and **RLHF** (reinforcement learning from human feedback) and related methods tune chat models towards answers people prefer.

```diagram loop The agent and environment loop
- Agent sees a state | Where things stand now | input
- Agent takes an action | Chosen from what it has learned, or at random | process
- Environment gives a reward | Good or bad | output
- New state | The agent updates what it knows | model
loop: Repeat to get the most total reward over time
```

```visual The agent and environment loop
file: rl-loop
alt: Two boxes. The agent on the left sees a state and picks an action. The environment on the right reacts to the action. Three arrows join them: the action goes from agent to environment, and the new state and a reward come back. An example below: a game character in a maze gets plus 1 for a coin and minus 1 for a trap.
caption: The agent acts, the environment answers with a new state and a reward, and the loop repeats to collect the most reward over time.
```

```anim Watch an agent learn a grid world
scene: rl-grid
scenario: After learning | it reaches the goal | ok
step: State and action | Bottom left; it moves up.
step: New state | No reward yet; up again.
step: Along the top | It moves right.
step: Right again | Still no reward.
step: Goal | Reward +1.
scenario: Early on | random tries | warn
step: State and action | Bottom left; it moves right at random.
step: Right again | No reward yet.
step: Up | Still no reward.
step: Into the pit | Reward −1. | bad
note: A made-up grid world.
```

```diagram compare Q-learning and policy gradient
## Q-learning | model
- Keeps a score for every action in every state
- Updates the score after each try
## Policy gradient | process
- Learns the probabilities of actions directly
- Makes rewarded actions more likely | PPO is a stable, widely used version
```

```diagram compare Exploration and exploitation
## Exploration | process
- Trying new things | May find something better
## Exploitation | model
- Using what works | Takes the best known action
```

## Real-world example
A news site must choose which of three page layouts to show. A simple RL agent (a "bandit") shows layouts, learns from clicks which works best, keeps trying alternatives occasionally, and adapts if readers' tastes change. The [Google DeepMind case](case:deepmind-cooling) shows a related use of learned models to recommend cooling settings under safety limits.

## How it works
1. Define states, actions, rewards and when an episode ends.
2. Start with no knowledge (all scores zero or equal probabilities).
3. Repeat: choose an action (sometimes at random), observe the reward and new state, update.
4. Reduce random exploration over time.
5. In the real world, add hard safety limits and human oversight.

```diagram flow Building a reinforcement learning agent
- Define the problem | States, actions, rewards, end of an episode | input
- Start with no knowledge | Scores zero or equal probabilities | process
- Act, observe, update | Sometimes choose at random | model
- Reduce exploration | Less random as it learns | process
- Add safety | Hard limits and human oversight | warn
```

```maths Average reward: is this action worth repeating?
situation: An agent tries the same action four times. It gets the rewards 1, 0, 1 and 1 (1 means success, 0 means failure).
find: How good is this action on average?
step: Add the rewards | 1 + 0 + 1 + 1 = 3
step: Divide by the number of tries | 3 ÷ 4 = 0.75
result: The action's average reward is **0.75**.
why: Reinforcement learning keeps a running estimate like this for each action and prefers the action with the highest one. Learning is updating these estimates as new rewards arrive.
caution: Four tries is very little. An action tried once with reward 1 has an average of 1, which looks better than 0.75 but may be luck. This is why agents keep exploring.
try: The fifth try gives a reward of 0. What is the new average?
answer: 3 + 0 = 3 total reward over 5 tries, so 3 ÷ 5 = 0.6. One failure moved the estimate from 0.75 to 0.6, because there are still few tries.
```

### Reinforcement learning compared with supervised and unsupervised learning
| | Supervised learning | Unsupervised learning | Reinforcement learning |
|---|---|---|---|
| Learns from | Examples with the right answer | Examples without answers | Rewards for its own actions |
| Feedback | Exact, for every example | None | Delayed, often only at the end |
| Produces | A prediction | Groups or structure | A policy: what to do in each state |
| Everyday case | Spam or not spam | Groups of similar customers | The quickest route to a charging dock |

### How Q-learning works, step by step
Q-learning keeps a table with one score, called Q, for every action in every state. Q is the total discounted reward the agent expects if it takes that action and then plays well. After each step it nudges one score towards what it just saw. The method was introduced by Chris Watkins in 1989 and is explained in chapter 6 of Sutton and Barto's textbook *Reinforcement Learning: An Introduction* (2nd edition, MIT Press, 2018). [Spinning Up's overview of algorithm families](source:spinningup-kinds) shows where Q-learning and policy optimization sit.

```text Q-learning in pseudocode
set every Q(state, action) to 0
repeat for each episode:
    state <- the start state
    until the episode ends:
        with chance epsilon pick a random action,
            otherwise the action with the highest Q(state, action)
        take the action; observe the reward and the next state
        target <- reward + discount * (highest Q(next state, any action), or 0 at the end)
        Q(state, action) <- Q(state, action) + learning rate * (target - Q(state, action))
        state <- next state
```

Every symbol here appears in the corridor programs below. The grid-world simulation further down runs the same update live, and the value methods lesson works it with numbers.

### Value-based and policy-based methods
Reinforcement learning methods fall into two families. **Value-based** methods, such as Q-learning, SARSA and value iteration, learn how good each state or action is and then act on the best one; [Reinforcement learning: value methods](lesson:dl-rl-value) covers them with worked numbers. **Policy-based** methods, such as REINFORCE, actor-critic and PPO, adjust the policy itself; [the policy optimization lesson](lesson:dl-rl-policy) covers those. Many modern systems combine both. The [deep learning cheat sheet](page:cheat-deep-learning.html) sums up the loop in one panel.

### When reinforcement learning fits, and its limits
- **It fits** when decisions come in a sequence, each action changes what happens next, the reward can be measured, and there is a simulator or another safe way to try many times.
- **It needs many tries.** Even the small grid below takes dozens of episodes; real problems take millions of steps, which is why training usually happens in simulation.
- **Rewards are hard to design.** An agent optimises exactly the number you give it, including shortcuts you did not intend.
- **Simulation is not the real world.** A policy that works in a simulator can fail on real hardware, so test it under supervision.
- **Results vary between runs.** Average several random seeds before you believe a result.
- **If the right answer for each example is known**, supervised learning is simpler and usually better.

### Related concepts
- **Epsilon-greedy choice**: a simple rule for balancing exploring and using what works. Everyday example: you usually go to your favourite lunch place, but one day in ten you try a new one, in case it is better. Here epsilon (the share of random tries) is 0.1: with chance 0.9 pick the best-known action, with chance 0.1 pick any action at random. The maths panel below shows the chances. The **Q-table** is the table of scores that Q-learning updates, one row per state and one column per action; the full corridor code in both languages is in the examples below.

```diagram flow Epsilon-greedy choice
- Draw a random number between 0 and 1 | Like rolling a fair ten-sided die | input
- Is it below epsilon? | Epsilon is the share of random tries, for example 0.1 | process
- If yes, explore | Pick any action at random | model
- If no, exploit | Pick the action with the highest score | output
```

```diagram layers Where RL is used
- Bandit | Choose among page layouts and learn from clicks | process
- Games and robotics | Learn by trial and error | model
- RLHF | Tunes chat models towards answers people prefer | output
```

## Live simulation
Reinforcement learning learns from rewards, not from labelled examples. Two small problems show the main ideas.

```sim rl Q-learning in a grid world
preset: grid
question: How can a learner discover a good path when the only reward comes at the end?
watch: The learner starts at S. Reaching the star gives +1, the cross gives -1, and every move costs a little.
watch: Each square shows an arrow for the best move found so far and the value of that square. Values spread backwards from the goal, one square per pass.
watch: The boxed squares are the best path now. Epsilon sets how often it tries a random move instead of its best.
try: path | Train until the best path reaches the goal in exactly 6 moves.
predict: The learner gets +1 only at the goal. Why does learning take many episodes? | The reward must travel backwards one square at a time | The grid is too big to see | It forgets what it learned
answer: 1 | At first only the square next to the goal learns that it leads to a reward. In the next episodes the square before that learns, and so on back to the start.
leaves-out: A 4 × 4 grid where moves always work as planned. Real problems have far more states, so the table of values is replaced by a neural network, and moves can be unreliable. Policy gradient methods, which learn the choice of moves directly, are not shown.
reference: examples/sim-dl/dl.py
```

```sim rl Slot machines and exploring
preset: bandit
question: Should a learner keep using what looks best, or try other options too?
watch: Three slot machines pay with different hidden chances. The bars show what the learner thinks of each.
watch: With epsilon 0 it always pulls the arm that looks best so far. With epsilon above 0 it sometimes pulls a random arm.
watch: Regret counts how many chances to win were lost compared with always pulling the best arm.
try: stuck | Set epsilon to 0, pull 100 times, and see that the best arm is never tried.
try: explore | Set epsilon above 0 and reach 500 pulls with a regret below 20.
predict: With epsilon 0 (never explore), what does the learner do? | It finds the best arm | It sticks with the first arm that paid | It tries all arms equally
answer: 2 | At the start every arm looks equally bad, so it pulls the first one. When that pays, the estimate rises and it never has a reason to leave. Here it never pulls the best arm at all.
leaves-out: Three arms with fixed chances (30%, 50% and 70%) and an average that is updated after each pull. Real problems have changing options and context, and the best way to explore is a research topic of its own.
reference: examples/sim-dl/dl.py
```

## Python example
Q-learning in a corridor of five cells (reward +1 at the end):
```text Output of ai_extras.py qlearn (executed)
Q-values (left, right) per cell: [[0.656, 0.729], [0.656, 0.81], [0.729, 0.9], [0.81, 1.0]]
learned policy: ['right', 'right', 'right', 'right']
```
A policy-gradient agent choosing between three layouts with real click rates 0.2, 0.5 and 0.8:
```text Output of gap_topics.py pg (executed)
step    1: policy [0.333, 0.333, 0.333]  average reward 0.010
step  500: policy [0.021, 0.039, 0.94]  average reward 0.780
step 3000: policy [0.002, 0.005, 0.993]  average reward 0.865
```
It starts with no preference and learns to choose the best layout 99.3% of the time.
```python Q-learning update (excerpt)
Q[s, a] += alpha * (r + gamma * Q[s2].max() * (s2 != 4) - Q[s, a])
```

### More techniques in Python: epsilon-greedy choice
Q-learning already has code in both languages above; this adds the choice rule on its own for the three-layout news site:
```python epsilon_greedy.py (run by npm run verify:code, 2026-12-07)
import random

def choose(avg_reward, epsilon=0.1):
    if random.random() < epsilon:                  # explore: any layout at random
        return random.randrange(len(avg_reward))
    return avg_reward.index(max(avg_reward))       # exploit: the best layout so far

avg_reward = [0.15, 0.18, 0.10]                    # average clicks per view for layouts A, B, C
print(choose(avg_reward))                          # usually 1 (layout B)
```

## .NET (C#) example
The same Q-learning corridor in plain C#:
```cs Program.cs
var rng = new Random(3);
var Q = new double[5, 2];                   // 5 cells x (left, right)
double alpha = 0.5, gamma = 0.9, epsilon = 0.2;
for (int episode = 0; episode < 200; episode++)
{
    int s = 0;
    while (s != 4)
    {
        int a = rng.NextDouble() < epsilon ? rng.Next(2) : (Q[s, 1] >= Q[s, 0] ? 1 : 0);   // explore or exploit
        int next = a == 0 ? Math.Max(0, s - 1) : s + 1;
        double reward = next == 4 ? 1.0 : 0.0;
        double future = next == 4 ? 0 : Math.Max(Q[next, 0], Q[next, 1]);
        Q[s, a] += alpha * (reward + gamma * future - Q[s, a]);
        s = next;
    }
}
for (int s = 0; s < 4; s++) Console.WriteLine($"cell {s}: left {Q[s, 0]:F3} right {Q[s, 1]:F3}");
```

### More techniques in C#: epsilon-greedy choice
The same choice rule on its own for the three-layout news site:
```cs EpsilonGreedy.cs (compiled and run by npm run verify:code, 2026-12-07)
using System;
using System.Linq;

var rng = new Random();
double[] avgReward = { 0.15, 0.18, 0.10 };         // average clicks per view for layouts A, B, C
double epsilon = 0.1;

int Choose() =>
    rng.NextDouble() < epsilon
        ? rng.Next(avgReward.Length)                // explore: any layout at random
        : Array.IndexOf(avgReward, avgReward.Max()); // exploit: the best layout so far

Console.WriteLine(Choose());                        // usually 1 (layout B)
```

## Applied Maths - Statistics
Short, optional reading. Open a topic to see the formula, what it means and two worked examples. The numbers are small, made-up values chosen so you can check them by hand.

### Q-learning update (learning the value of an action)
**Where it is used:** Q-learning updates its estimate of how good an action is after each reward.

```formula Q-value update
new Q = old Q + α × (r + γ × best next Q - old Q)
```
α (alpha) is the learning rate, r is the reward, γ (gamma) is the discount for future rewards (0 to 1), and best next Q is the highest value available from the next state.

**In plain words:** nudge the old estimate toward what you just saw: the reward plus the discounted best future value.

**Example 1: normal step.** Old Q = 0.5, α = 0.1, r = 1, γ = 0.9, best next Q = 0.8. Target = 1 + 0.9 × 0.8 = 1.72. Difference = 1.72 - 0.5 = 1.22. New Q = 0.5 + 0.1 × 1.22 = 0.622.

**Example 2: final step with no reward.** Old Q = 0.5, r = 0 and the episode ends (no next value). Target = 0. Difference = -0.5. New Q = 0.5 + 0.1 × (-0.5) = 0.45. The estimate goes down.

### Average reward and epsilon-greedy (the news-site bandit)
**Where it is used:** the page-layout agent estimates each layout's click rate and sometimes tries another layout.

```formula Average reward and epsilon-greedy
average reward = clicks ÷ times shown
chance of the best layout = (1 - ε) + ε ÷ K
chance of each other layout = ε ÷ K
```
ε (epsilon) is the share of time spent exploring at random, and K is the number of layouts.

**In plain words:** pick the best-looking layout most of the time, and explore the rest of the time.

**Example 1: estimating.** Layout A got 30 clicks in 200 views: 30 ÷ 200 = 0.15. Layout B got 18 clicks in 100 views: 18 ÷ 100 = 0.18. B looks better so far.

**Example 2: exploring.** With ε = 0.1 and K = 3, B is chosen with chance 0.9 + 0.1 ÷ 3 ≈ 0.933. Each other layout gets 0.1 ÷ 3 ≈ 0.033. The three chances add up to 0.933 + 0.033 + 0.033 = 1.

## Maths behind it
- Markov decision processes
- Bellman equation and value functions
- Discount factor
- Policy gradients and the REINFORCE estimator
- Proximal policy optimisation (PPO)

## Common mistakes
- Reward functions that can be "gamed": the agent finds a shortcut you did not intend.
- Letting an agent explore freely on real equipment or real customers without safety limits.
- Using RL when a simple supervised model would solve the problem.

```diagram compare Reward and risk
## Gameable reward | bad
- Agent finds an unintended shortcut
## Free exploration on real systems | warn
- Needs safety limits on equipment and customers
```

## Quick check
Q: What does an RL agent try to maximise?
A: Total (usually discounted) reward over time.

Q: Why does the agent sometimes act randomly?
A: To explore: without trying new actions it may never find better ones.

Q: How is RL used with chat models?
A: To tune models towards responses that people (or checks) prefer, after supervised fine-tuning.
