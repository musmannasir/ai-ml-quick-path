"""Support-agent metrics from a MADE-UP month of conversations, using Intercom's published definitions.

Involvement rate = involved / all new conversations. Resolution rate = (confirmed + assumed) / involved.
Automation rate = involvement rate x resolution rate = resolved / all. We also show how the number moves if
abandoned conversations were wrongly counted as resolved, and a cost per resolution with made-up prices.
Run:  python fin_metrics.py
"""
month = {"not involved": 200, "confirmed": 300, "assumed": 180, "escalated": 220, "left before answer": 60, "left after negative": 40}
total = sum(month.values())
involved = total - month["not involved"]
resolved = month["confirmed"] + month["assumed"]
inv, res = involved / total, resolved / involved
print("conversations %d, AI involved %d, resolved %d (confirmed %d, assumed %d)" % (total, involved, resolved, month["confirmed"], month["assumed"]))
print("involvement %.1f%%, resolution %.1f%%, automation %.1f%% (= %.3f x %.3f)" % (100 * inv, 100 * res, 100 * inv * res, inv, res))
print("share of resolutions that are only assumed: %.1f%%" % (100 * month["assumed"] / resolved))
wrong = (resolved + month["left before answer"]) / involved
print("if 'left before answer' were counted as resolved: resolution %.1f%% (inflated by %.1f points)" % (100 * wrong, 100 * (wrong - res)))
price_per_resolution, human_cost = 1.00, 6.00                        # made-up prices, in any currency
ai_cost, human = resolved * price_per_resolution, (total - resolved) * human_cost
print("made-up cost: AI %.2f for %d resolutions, people %.2f for %d conversations, total %.2f" % (ai_cost, resolved, human, total - resolved, ai_cost + human))
