"""Measuring a coding assistant the way GitHub's 2022 experiment did, on MADE-UP data.

Two groups do the same task; we compare average completion time, the share of time saved, and a bootstrap
95% interval that shows how uncertain the result is with few people. Then an acceptance rate from a made-up
suggestion log. Standard library only; a small repeatable random generator keeps the numbers equal to the C# version.
Run:  python copilot_study.py
"""
with_tool = [62, 75, 58, 90, 71, 66, 84, 55, 79, 68, 73, 95]          # minutes, made-up
without_tool = [150, 172, 128, 190, 160, 141, 175, 133, 168, 155, 149, 210]

def mean(xs): return sum(xs) / len(xs)
saved = 1 - mean(with_tool) / mean(without_tool)
print("average minutes: with %.1f, without %.1f; time saved %.1f%%; speed ratio %.2f"
      % (mean(with_tool), mean(without_tool), 100 * saved, mean(without_tool) / mean(with_tool)))

class Lcg:
    def __init__(self, seed): self.x = seed
    def next(self):
        self.x = (1103515245 * self.x + 12345) % (2 ** 31)
        return self.x / 2 ** 31
rng, boots = Lcg(42), []
for _ in range(1000):                                                 # resample each group with replacement
    a = [with_tool[int(rng.next() * len(with_tool))] for _ in with_tool]
    b = [without_tool[int(rng.next() * len(without_tool))] for _ in without_tool]
    boots.append(1 - mean(a) / mean(b))
boots.sort()
print("bootstrap 95%% interval for time saved: %.1f%% to %.1f%%" % (100 * boots[25], 100 * boots[974]))

# Acceptance rate: suggestions shown and what the developer did (made-up log)
log = ["accepted", "rejected", "rejected", "accepted", "edited", "rejected", "accepted", "rejected", "rejected", "edited"]
shown, kept = len(log), sum(1 for e in log if e in ("accepted", "edited"))
print("suggestions shown %d, accepted or edited %d, acceptance rate %.0f%%" % (shown, kept, 100 * kept / shown))
