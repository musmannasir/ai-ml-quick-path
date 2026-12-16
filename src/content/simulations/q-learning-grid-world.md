=== summary ===
This simulator trains a Q-learning agent in a 4 × 4 grid. The agent starts at S, earns +1 at the star, loses 1 at the cross, and pays 0.04 for every other move. Nobody tells it the way. After each move it updates its estimate of how good that move was. Over many tries the value of the goal spreads back, square by square, until a path from the start appears. With the default settings the best path takes 6 moves, the shortest possible, after 20 training episodes.

=== body ===
## How to use the simulator

| Control | What it does |
|---|---|
| Problem | The grid world, or three slot machines for studying exploration alone |
| Epsilon | How often the agent makes a random move instead of its best one |
| Learning rate | How far each new result pulls the old estimate |
| Discount | How much a reward counts when it is further away |
| Train 1, 10 or 50 episodes | One episode is one try, from S to the star or the cross, or 40 moves at most |
| Start again | Clears everything the agent has learned |

The arrow in a square is the best move found so far. The small number is the value of that square: what the agent expects to earn from there. Boxed squares are the best path now. Changing the learning rate or the discount starts the training again. Changing epsilon does not, so press **Start again** to compare two values fairly.

## Experiment 1: watch the value reach the start

1. Keep the defaults: epsilon 0.20, learning rate 0.5, discount 0.90.
2. Press **Train 10 episodes** and read the number in square S. Repeat.

| Episodes | Value of the start square | Best path |
|---|---|---|
| 10 | -0.08 | Does not reach the goal |
| 20 | 0.23 | 6 moves |
| 30 | 0.42 | 6 moves |
| 50 | 0.43 | 6 moves |

After 10 episodes the start has only felt the cost of moving. Then the reward arrives from the neighbouring squares, and the value soon stops changing. It has settled at 0.43.

## Experiment 2: change the discount

Move the discount, then train 50 episodes.

| Discount | Value of the start square | Best path |
|---|---|---|
| 0.50 | -0.05 | 6 moves |
| 0.70 | 0.06 | 6 moves |
| 0.90 | 0.43 | 6 moves |
| 0.99 | 0.75 | 6 moves |

The path is the same, but the start looks very different. At 0.50 a reward six moves away has almost no pull, so the start has a negative value. In a larger grid, such a short-sighted agent could fail to notice the goal at all.

## Experiment 3: no exploring, and only exploring

Set epsilon, press **Start again**, then train 50 episodes.

| Epsilon | Value of the start square | Best path | Steps in the last episode |
|---|---|---|---|
| 0.00 | 0.43 | 6 moves | 6 |
| 0.20 | 0.43 | 6 moves | 6 |
| 1.00 | 0.33 | 6 moves | 15 |

Two results may surprise you:

- **Epsilon 0 still works here.** Every estimate starts at 0, and each move costs 0.04. A move that was tried soon looks worse than one that was not, so the agent explores without being told to. With other rewards or other starting values this can fail. The slot machine problem shows it: with epsilon 0 the agent never finds the best machine.
- **Epsilon 1 learns the path while walking at random.** Q-learning learns the value of the best move, not of the move it happens to make. This is called off-policy learning.

## Where the value 0.43 comes from

```maths From the goal back to the start
situation: The discount is 0.9 and each move costs 0.04, except the last one, which earns 1. The shortest path has 6 moves.
find: The value of each square on the path, going backwards from the goal.
step: 1 move away: the reward itself | 1 = 1
step: 2 moves away | 0.9 × 1 - 0.04 = 0.86
step: 3 moves away | 0.9 × 0.86 - 0.04 ≈ 0.734
step: 4 moves away | 0.9 × 0.734 - 0.04 ≈ 0.621
step: 5 moves away | 0.9 × 0.621 - 0.04 ≈ 0.519
step: 6 moves away: the start | 0.9 × 0.519 - 0.04 ≈ 0.427
result: The start square is worth about **0.43**, the number the simulator settles on.
why: Each square needs only the value of the next one. That is why learning spreads backwards from the goal one square at a time.
```

## Common mistakes

- **Judging training by one episode.** With epsilon above 0 the agent still makes random moves, so a long last episode does not mean that the best path is bad.
- **Comparing epsilon values without starting again.** The old estimates stay, so the second run begins with an advantage.
- **Expecting a table to scale.** This grid has 16 squares and 4 moves, so 64 numbers are enough. Larger problems replace the table with a neural network.
- **Reading a value as a probability.** 0.43 is an expected, discounted reward. It is not a 43% chance of reaching the goal.

For the theory, read [reinforcement learning](lesson:dl-rl). To work out values by hand, continue with [value-based methods](lesson:dl-rl-value).
