// Measuring a coding assistant the way GitHub's 2022 experiment did, on MADE-UP data (C# twin of copilot_study.py).
// Average time per group, share of time saved, a bootstrap 95% interval, and an acceptance rate from a made-up log.
// Run: dotnet run   (prints exactly the same lines as the Python version)
using System.Globalization;
CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;

int[] withTool = { 62, 75, 58, 90, 71, 66, 84, 55, 79, 68, 73, 95 };          // minutes, made-up
int[] withoutTool = { 150, 172, 128, 190, 160, 141, 175, 133, 168, 155, 149, 210 };
double Mean(IEnumerable<int> xs) => xs.Average();

double saved = 1 - Mean(withTool) / Mean(withoutTool);
Console.WriteLine($"average minutes: with {Mean(withTool):F1}, without {Mean(withoutTool):F1}; time saved {100 * saved:F1}%; speed ratio {Mean(withoutTool) / Mean(withTool):F2}");

long x = 42;                                                     // same repeatable generator as the Python version
double Next() { x = (1103515245L * x + 12345) % 2147483648L; return x / 2147483648.0; }
var boots = new List<double>();
for (int i = 0; i < 1000; i++)                                    // resample each group with replacement
{
    var a = withTool.Select(_ => withTool[(int)(Next() * withTool.Length)]).ToArray();
    var b = withoutTool.Select(_ => withoutTool[(int)(Next() * withoutTool.Length)]).ToArray();
    boots.Add(1 - Mean(a) / Mean(b));
}
boots.Sort();
Console.WriteLine($"bootstrap 95% interval for time saved: {100 * boots[25]:F1}% to {100 * boots[974]:F1}%");

string[] log = { "accepted", "rejected", "rejected", "accepted", "edited", "rejected", "accepted", "rejected", "rejected", "edited" };
int shown = log.Length, kept = log.Count(e => e is "accepted" or "edited");
Console.WriteLine($"suggestions shown {shown}, accepted or edited {kept}, acceptance rate {100.0 * kept / shown:F0}%");
