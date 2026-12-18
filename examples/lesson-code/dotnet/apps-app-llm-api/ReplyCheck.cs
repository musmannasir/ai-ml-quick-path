// From lesson 'app-llm-api' (apps). Code status: Python validator executed 2026-11-02 (examples/llm-summarizer/python, offline mode and 4 unit tests); support assistant executed 2026-12-18 (examples/support-assistant, simulated model, 20 of 20 checks, C# twin output identical); live model calls not run (no API key)
using System.Text.Json;

string[] replies =
[
    "{\"intent\": \"order_status\", \"order_id\": \"A-1001\", \"order_status\": \"shipped\"}",
    "{\"intent\": \"order_status\", \"order_id\": 1001, \"order_status\": \"on_the_way\"}",
    "Sure! {\"intent\": \"order_status\"",
];
foreach (var raw in replies)
    Console.WriteLine(ReplyCheck.TryRead(raw, out var reply, out var error) ? $"accepted: {reply}" : $"rejected: {error}");

enum OrderStatus { Processing, Shipped, Delivered, Cancelled }

sealed record OrderReply(string Intent, string? OrderId, OrderStatus? Status);

static class ReplyCheck
{
    static readonly Dictionary<string, OrderStatus> Statuses = new()
    {
        ["processing"] = OrderStatus.Processing, ["shipped"] = OrderStatus.Shipped,
        ["delivered"] = OrderStatus.Delivered, ["cancelled"] = OrderStatus.Cancelled,
    };

    public static bool TryRead(string raw, out OrderReply? reply, out string error)
    {
        reply = null;
        JsonDocument doc;
        try { doc = JsonDocument.Parse(raw); }
        catch (JsonException) { error = "not valid JSON"; return false; }
        using (doc)
        {
            var root = doc.RootElement;
            var errors = new List<string>();
            if (root.ValueKind != JsonValueKind.Object) { error = "the reply must be a JSON object"; return false; }
            foreach (var field in new[] { "intent", "order_id", "order_status" })
                if (!root.TryGetProperty(field, out _)) errors.Add("missing required field: " + field);
            if (root.TryGetProperty("order_id", out var id) && id.ValueKind is not (JsonValueKind.String or JsonValueKind.Null))
                errors.Add("order_id: expected string or null");
            OrderStatus? status = null;
            if (root.TryGetProperty("order_status", out var st) && st.ValueKind != JsonValueKind.Null)
            {
                if (st.ValueKind == JsonValueKind.String && Statuses.TryGetValue(st.GetString()!, out var known)) status = known;
                else errors.Add($"order_status: {st.GetRawText()} is not allowed");
            }
            if (errors.Count > 0) { error = string.Join("; ", errors); return false; }
            reply = new(root.GetProperty("intent").GetString() ?? "", id.ValueKind == JsonValueKind.Null ? null : id.GetString(), status);
            error = "";
            return true;
        }
    }
}
