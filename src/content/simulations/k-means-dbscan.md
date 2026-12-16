=== summary ===
This simulator runs two clustering methods on the same points, so you can compare them. **K-means** needs you to choose the number of groups, k. It gives every point to its nearest centre and moves the centres until nothing changes. **DBSCAN** needs a neighbour distance instead. It grows groups through crowded areas, finds the number of groups itself, and can leave lonely points out as noise. On round groups both work. On curved groups k-means fails, and DBSCAN succeeds only when its distance is right.

=== body ===
## How to use the simulator

| Control | What it does |
|---|---|
| Pattern in the data | 60 points in three round groups, or 200 points on two curves |
| Method | Switches between k-means and DBSCAN on the same points |
| k: number of clusters | K-means only: how many centres to place |
| Starting positions (seed) | K-means only: which points the centres start on |
| DBSCAN: neighbour distance | How close two points must be to count as neighbours |
| DBSCAN: points to be a core | How many points, itself included, must lie within that distance for a point to grow a group |
| Next step, Run to the end, Start again | K-means only: move through the assign and move steps |

Squares are the k-means centres. Grey rings are points that DBSCAN calls noise. The colours only tell groups apart; their order has no meaning.

## Experiment 1: find k with the elbow chart

1. Keep **Three round groups** and **k-means**.
2. Move k from 1 to 8 and press **Run to the end** each time.
3. Write down the total squared distance and look for the place where the fall slows down.

| k | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| Total squared distance | 30.85 | 16.77 | 3.04 | 2.81 | 2.40 | 1.99 | 1.79 | 1.72 |

Going from 2 to 3 centres removes most of the remaining distance. After that, each extra centre only cuts a real group into pieces. The bend at k = 3 is the elbow. The distance never tells you to stop by itself, because it kept falling all the way to k = 8.

## Experiment 2: change where the centres start

1. Keep three round groups and set k to 3.
2. Press **Run to the end** with seed 1, then with seed 2.

Both runs finish at 3.04, but the route differs: seed 1 needs 3 steps on the counter and seed 2 needs 7. All nine seeds reach the same result here because the groups are far apart. On messier data a poor start can end in a worse grouping, so libraries let you run k-means from several starts and keep the best one.

## Experiment 3: two curves

1. Choose **Two curved groups**, keep k-means, set k to 2 and run to the end. The centres cut straight across both curves. Only 167 of the 200 points end up grouped with their own curve.
2. Switch to **DBSCAN** and leave **points to be a core** at 4. Now move the neighbour distance.

| Neighbour distance | Groups found | Noise points | What happened |
|---|---|---|---|
| 0.08 | 15 | 29 | Too small: the curves break into pieces |
| 0.10 | 8 | 3 | Still broken |
| 0.20 | 3 | 0 | Close, but one curve is in two pieces |
| 0.25 | 2 | 0 | Each curve is one group, with all 200 points on the right one |
| 0.30 | 1 | 0 | Too large: the gap is bridged and the curves merge |

DBSCAN did not need to be told that there are two groups, but it did need a good distance. Choosing that distance is its version of choosing k.

## What one k-means step calculates

```maths One assign step and one move step
situation: Two centres are at A (1, 1) and B (5, 4). A point sits at (2, 3). The other points of centre A are (1, 1) and (0, 2). The numbers are made up.
find: Which centre the point joins, and where centre A moves next.
step: Squared distance from the point to A | (2 - 1)^2 + (3 - 1)^2 = 5
step: Squared distance from the point to B | (5 - 2)^2 + (4 - 3)^2 = 10
step: New first number of A: the average of its three points | (1 + 2 + 0) ÷ 3 = 1
step: New second number of A | (1 + 3 + 2) ÷ 3 = 2
result: The point joins A, because 5 is less than 10. Centre A then moves from (1, 1) to **(1, 2)**.
why: The simulator repeats exactly this for every point and every centre. "Total squared distance" is the sum of the smallest squared distance of each point.
```

## What DBSCAN checks for each point

```maths Is this a core point?
situation: The neighbour distance is 2, and a point needs 3 points within that distance, itself included, to be a core. The made-up points are P (1, 1), Q (2, 2), R (3, 1) and S (9, 9).
find: Is P a core point? Is S?
step: The distance limit, squared | 2^2 = 4
step: Squared distance from P to Q | (2 - 1)^2 + (2 - 1)^2 = 2
step: Squared distance from P to R | (3 - 1)^2 + (1 - 1)^2 = 4
step: Points within reach of P: itself, Q and R | 1 + 1 + 1 = 3
step: Squared distance from S to its nearest point, Q | (9 - 2)^2 + (9 - 2)^2 = 98
result: P is a core point, so it starts a group with Q and R. S has only itself within reach, so it is noise.
why: A group grows from core point to core point. That is why DBSCAN can follow a curve, and why a distance that is too large lets it jump across a gap.
```

## Which method to choose

| Your data | Start with | Why |
|---|---|---|
| Round groups of similar size, and you can guess k | K-means | Simple and fast, and each centre describes its group |
| Long or curved groups | DBSCAN | It follows crowded areas instead of distance to a centre |
| A few strange points | DBSCAN | It can leave them out; k-means must put every point in a group |
| Some groups dense, others thin | Neither without care | One neighbour distance rarely suits both |

The scikit-learn guide compares these and other methods in one table ([Clustering](source:sklearn-clustering)).

## Common mistakes

- **Reading the lowest distance as the best k.** More centres almost always lower it. Look for the elbow, and check that each group means something.
- **Skipping scaling.** If one column runs to thousands and another to ones, the large column decides every distance. Scale the columns first.
- **Trusting the number of groups alone.** At distance 0.20 the simulator finds 3 groups on two curves. Look at the points, not only at the count.
- **Calling noise an error.** A noise point is only a point without enough neighbours at this distance. Change the distance and it may join a group.

For the theory, read [unsupervised learning](lesson:ml-unsupervised). For hierarchical clustering, Gaussian mixtures, the silhouette score and DBSCAN written in C#, continue with [choosing a clustering method](lesson:ml-clustering).
