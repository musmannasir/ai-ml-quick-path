// Support-agent metrics from a MADE-UP month, using Intercom's published definitions (C# twin of fin_metrics.py).
// Involvement = involved / all. Resolution = (confirmed + assumed) / involved. Automation = involvement x resolution.
// Run: dotnet run   (prints exactly the same lines as the Python version)
using System.Globalization;
CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

var month = new Dictionary<string, int> { ["not involved"] = 200, ["confirmed"] = 300, ["assumed"] = 180, ["escalated"] = 220, ["left before answer"] = 60, ["left after negative"] = 40 };
int total = month.Values.Sum();
int involved = total - month["not involved"];
int resolved = month["confirmed"] + month["assumed"];
double inv = (double)involved / total, res = (double)resolved / involved;
Console.WriteLine($"conversations {total}, AI involved {involved}, resolved {resolved} (confirmed {month["confirmed"]}, assumed {month["assumed"]})");
Console.WriteLine($"involvement {100 * inv:F1}%, resolution {100 * res:F1}%, automation {100 * inv * res:F1}% (= {inv:F3} x {res:F3})");
Console.WriteLine($"share of resolutions that are only assumed: {100.0 * month["assumed"] / resolved:F1}%");
double wrong = (double)(resolved + month["left before answer"]) / involved;
Console.WriteLine($"if 'left before answer' were counted as resolved: resolution {100 * wrong:F1}% (inflated by {100 * (wrong - res):F1} points)");
double pricePerResolution = 1.00, humanCost = 6.00;                // made-up prices, in any currency
double aiCost = resolved * pricePerResolution, human = (total - resolved) * humanCost;
Console.WriteLine($"made-up cost: AI {aiCost:F2} for {resolved} resolutions, people {human:F2} for {total - resolved} conversations, total {aiCost + human:F2}");
