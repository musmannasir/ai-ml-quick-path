using System.Text.Json;
using ModelContextProtocol;
using ModelContextProtocol.Client;
using ModelContextProtocol.Protocol;

// A real MCP client from the official SDK. It starts this program as a stdio server and checks every feature.
public static class TestClient
{
    public static async Task<int> RunAsync()
    {
        var self = Environment.ProcessPath!;
        bool viaDotnet = Path.GetFileNameWithoutExtension(self).Equals("dotnet", StringComparison.OrdinalIgnoreCase);
        var stderr = new List<string>();
        StdioClientTransport Transport() => new(new StdioClientTransportOptions
        {
            Name = "orders-demo",
            Command = self,
            Arguments = viaDotnet ? [typeof(TestClient).Assembly.Location, "--server"] : ["--server"],
            EnvironmentVariables = new Dictionary<string, string?> { ["ORDERS_DEMO_CUSTOMER"] = "C-1" },   // the host says who is signed in
            StandardErrorLines = line => { lock (stderr) stderr.Add(line); },
        });

        int failures = 0;
        void Check(string name, bool ok, string detail) { Console.WriteLine($"{(ok ? "PASS" : "FAIL")}  {name}: {detail}"); if (!ok) failures++; }
        static string Text(CallToolResult r) => string.Join(" ", r.Content.OfType<TextContentBlock>().Select(t => t.Text));

        var client = await McpClient.CreateAsync(Transport());   // the SDK prefers revision 2026-07-28
        Check("connect", client.ServerInfo?.Name == "orders-demo", $"server {client.ServerInfo?.Name} {client.ServerInfo?.Version}, protocol {client.NegotiatedProtocolVersion}");

        var tools = await client.ListToolsAsync();
        Check("tools/list", tools.Count == 2, string.Join(", ", tools.Select(t => t.Name).Order()));
        var status = tools.First(t => t.Name == "get_order_status");
        Check("input schema", status.JsonSchema.GetProperty("required")[0].GetString() == "orderId", "get_order_status requires " + status.JsonSchema.GetProperty("required")[0].GetString());

        var ok = await client.CallToolAsync("get_order_status", new Dictionary<string, object?> { ["orderId"] = "A-1001" });
        Check("valid call", ok.IsError != true, Text(ok));

        var other = await client.CallToolAsync("get_order_status", new Dictionary<string, object?> { ["orderId"] = "A-2002" });
        Check("another customer's order", other.IsError == true, "tool error: " + Text(other));

        var bad = await client.CallToolAsync("get_order_status", new Dictionary<string, object?> { ["orderId"] = "1001" });
        Check("invalid input", bad.IsError == true, "tool error: " + Text(bad));

        var list = await client.CallToolAsync("list_my_orders");
        var items = list.StructuredContent is JsonElement sc && sc.ValueKind == JsonValueKind.Array ? sc.EnumerateArray().ToList() : [];
        Check("structured result", list.IsError != true && items.Count == 2, string.Join("; ", items.Select(i => $"{i.GetProperty("id").GetString()} {i.GetProperty("total").GetDecimal()}")));

        var missing = await client.CallToolAsync("get_order_status");
        Check("missing argument", missing.IsError == true, "tool error: " + Text(missing));

        try
        {
            await client.CallToolAsync("delete_order", new Dictionary<string, object?> { ["orderId"] = "A-1001" });
            Check("unknown tool", false, "no error");
        }
        catch (McpProtocolException e) { Check("unknown tool", true, $"protocol error {(int)e.ErrorCode}: {e.Message}"); }

        var resources = await client.ListResourcesAsync();
        var policy = await client.ReadResourceAsync("orders://policy/returns");
        var policyText = policy.Contents.OfType<TextResourceContents>().First().Text;
        Check("resources", resources.Count == 1 && policyText.StartsWith("Items can be returned"), $"{resources[0].Name}: {policyText}");

        var prompts = await client.ListPromptsAsync();
        var prompt = await client.GetPromptAsync("explain_order", new Dictionary<string, object?> { ["orderId"] = "A-1002" });
        var promptText = prompt.Messages[0].Content is TextContentBlock tb ? tb.Text : "";
        Check("prompts", prompts.Count == 1 && promptText.Contains("A-1002"), $"{prompts[0].Name}: {promptText}");

        await client.DisposeAsync();   // closes stdin; the server notices and stops
        for (int i = 0; i < 50 && !Stopped(); i++) await Task.Delay(100);
        bool Stopped() { lock (stderr) return stderr.Any(l => l.Contains("stopped cleanly")); }
        Check("shutdown", Stopped(), Stopped() ? "server stopped cleanly" : "no stop message within 5 seconds");

        // Compatibility: a client that asks for the older revision 2025-11-25 uses the initialize handshake.
        await using (var legacy = await McpClient.CreateAsync(Transport(), new McpClientOptions { ProtocolVersion = "2025-11-25" }))
        {
            var r = await legacy.CallToolAsync("get_order_status", new Dictionary<string, object?> { ["orderId"] = "A-1002" });
            Check("older protocol client", legacy.NegotiatedProtocolVersion == "2025-11-25" && r.IsError != true, $"protocol {legacy.NegotiatedProtocolVersion}, {Text(r)}");
        }

        Console.WriteLine($"{(failures == 0 ? "All checks passed" : failures + " checks failed")}.");
        return failures == 0 ? 0 : 1;
    }
}
