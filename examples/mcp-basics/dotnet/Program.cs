// A tiny, made-up MCP exchange that follows the 2026-07-28 revision of the Model Context Protocol:
// there is no handshake, and every request carries its protocol version and client capabilities in "_meta".
// .NET only (System.Text.Json). The "server" runs in the same process, so no SDK, network, account or model is needed.
// C# twin of mcp_messages.py: it prints exactly the same lines. All orders and customers are made up.
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;

var server = new OrderServer("C-1");
var client = new Client(server, "2099-01-01");   // a made-up newer version that this server does not know
string[] myVersions = ["2099-01-01", "2026-07-28"];
int protocolErrors = 0, toolErrors = 0, complete = 0;
string keptSent = "", keptReply = "";

(string Label, string Method, Func<JsonObject?> Params, bool WithMeta)[] steps =
[
    ("server/discover", "server/discover", () => null, true),
    ("server/discover (retry)", "server/discover", () => null, true),
    ("tools/list", "tools/list", () => null, true),
    ("tools/call A-1001", "tools/call", () => Call("get_order_status", "A-1001"), true),
    ("tools/call A-2002", "tools/call", () => Call("get_order_status", "A-2002"), true),
    ("tools/call 1001", "tools/call", () => Call("get_order_status", "1001"), true),
    ("tools/call delete_order", "tools/call", () => Call("delete_order", "A-1001"), true),
    ("tools/list without _meta", "tools/list", () => null, false),
];

Console.WriteLine($"client prefers {client.Version}; server supports {string.Join(", ", OrderServer.Supported)}");
for (int i = 0; i < steps.Length; i++)
{
    var (label, method, makeParams, withMeta) = steps[i];
    var versionShown = withMeta ? "v" + client.Version : "no _meta";
    var (sent, replyText) = client.Request(method, makeParams(), withMeta);
    var reply = JsonNode.Parse(replyText)!;
    Console.WriteLine($"{i + 1}. {label,-26} {versionShown,-12} -> {Describe(reply)}");
    if (reply["error"] is JsonNode err)
    {
        protocolErrors++;
        if (err["code"]!.GetValue<int>() == -32022)   // pick a version both sides support, then retry
        {
            var offered = err["data"]!["supported"]!.AsArray().Select(x => x!.GetValue<string>()).ToList();
            client.Version = myVersions.First(v => offered.Contains(v));
        }
    }
    else if (reply["result"]!["isError"]?.GetValue<bool>() == true) toolErrors++;
    else complete++;
    if (i + 1 == 4) { keptSent = sent; keptReply = replyText; }
}
Console.WriteLine($"{steps.Length} requests: {complete} complete, {toolErrors} tool errors (the model can read and fix these), {protocolErrors} protocol errors");
Console.WriteLine("state the server kept between requests: none");
Console.WriteLine("request 4 as sent: " + keptSent);
Console.WriteLine("reply 4 as received: " + keptReply);

static JsonObject Call(string tool, string orderId) => new() { ["name"] = tool, ["arguments"] = new JsonObject { ["order_id"] = orderId } };

static string Describe(JsonNode reply)
{
    if (reply["error"] is JsonNode e)
    {
        var extra = e["data"] is JsonNode d ? "; supported: " + string.Join(", ", d["supported"]!.AsArray().Select(x => x!.GetValue<string>())) : "";
        return $"protocol error {e["code"]!.GetValue<int>()} {e["message"]!.GetValue<string>()}{extra}";
    }
    var r = reply["result"]!;
    if (r["supportedVersions"] is JsonArray versions)
    {
        var info = r["_meta"]![Keys.ServerInfo]!;
        return $"ok: versions {string.Join(", ", versions.Select(x => x!.GetValue<string>()))}, capabilities {string.Join(", ", r["capabilities"]!.AsObject().Select(p => p.Key))}, server {info["name"]!.GetValue<string>()} {info["version"]!.GetValue<string>()}";
    }
    if (r["tools"] is JsonArray tools)
    {
        var t = tools[0]!;
        return $"{tools.Count} tool: {t["name"]!.GetValue<string>()}({string.Join(", ", t["inputSchema"]!["required"]!.AsArray().Select(x => x!.GetValue<string>()))})";
    }
    return (r["isError"]!.GetValue<bool>() ? "tool error: " : "result: ") + r["content"]![0]!["text"]!.GetValue<string>();
}

static class Keys
{
    public const string Version = "io.modelcontextprotocol/protocolVersion";
    public const string ClientInfo = "io.modelcontextprotocol/clientInfo";
    public const string Caps = "io.modelcontextprotocol/clientCapabilities";
    public const string ServerInfo = "io.modelcontextprotocol/serverInfo";
}

// Answers one JSON-RPC request at a time and keeps no session: everything it needs is in the request.
class OrderServer(string customer)
{
    public static readonly string[] Supported = ["2026-07-28"];
    // In a real server the customer comes from the verified sign-in token, never from the model or the request text.
    readonly string _customer = customer;
    static readonly Dictionary<string, (string Owner, string Status)> Orders = new()
    {
        ["A-1001"] = ("C-1", "shipped, arriving tomorrow"), ["A-1002"] = ("C-1", "being packed"), ["A-2002"] = ("C-2", "delivered"),
    };

    static JsonObject Tool() => new()
    {
        ["name"] = "get_order_status",
        ["description"] = "Return the delivery status of one of the signed-in customer's orders.",
        ["inputSchema"] = new JsonObject
        {
            ["type"] = "object",
            ["properties"] = new JsonObject { ["order_id"] = new JsonObject { ["type"] = "string", ["description"] = "Order number such as A-1001" } },
            ["required"] = new JsonArray("order_id"),
        },
    };

    public string Handle(string text)
    {
        var req = JsonNode.Parse(text)!;
        var rid = req["id"]!.DeepClone();
        var method = req["method"]!.GetValue<string>();
        var parameters = req["params"] as JsonObject ?? new JsonObject();
        var meta = parameters["_meta"] as JsonObject ?? new JsonObject();
        foreach (var key in new[] { Keys.Version, Keys.Caps })
            if (!meta.ContainsKey(key)) return Error(rid, -32602, "Missing required _meta field: " + key);
        var requested = meta[Keys.Version]!.GetValue<string>();
        if (!Supported.Contains(requested))
            return Error(rid, -32022, "Unsupported protocol version", new JsonObject { ["supported"] = new JsonArray(Supported.Select(v => (JsonNode)v).ToArray()), ["requested"] = requested });
        switch (method)
        {
            case "server/discover":
                return Result(rid, ("supportedVersions", new JsonArray(Supported.Select(v => (JsonNode)v).ToArray())), ("capabilities", new JsonObject { ["tools"] = new JsonObject() }), ("ttlMs", 3600000), ("cacheScope", "public"));
            case "tools/list":
                return Result(rid, ("tools", new JsonArray(Tool())), ("ttlMs", 300000), ("cacheScope", "public"));
            case "tools/call":
                var name = parameters["name"]?.GetValue<string>();
                if (name != "get_order_status") return Error(rid, -32602, "Unknown tool: " + name);
                var orderId = parameters["arguments"]?["order_id"]?.GetValue<string>() ?? "";
                return Result(rid, CallTool(orderId));
            default:
                return Error(rid, -32601, "Method not found: " + method);
        }
    }

    (string, JsonNode?)[] CallTool(string orderId)
    {
        if (!Regex.IsMatch(orderId, @"^A-\d{4}$")) return ToolText("order_id must look like A-1234", true);
        if (!Orders.TryGetValue(orderId, out var order)) return ToolText("no order " + orderId, true);
        if (order.Owner != _customer) return ToolText("not allowed: order " + orderId + " belongs to another customer", true);
        return ToolText("Order " + orderId + ": " + order.Status, false);
    }

    static (string, JsonNode?)[] ToolText(string text, bool isError) =>
        [("content", new JsonArray(new JsonObject { ["type"] = "text", ["text"] = text })), ("isError", isError)];

    static string Result(JsonNode rid, params (string Key, JsonNode? Value)[] fields)
    {
        var body = new JsonObject { ["resultType"] = "complete" };
        foreach (var (k, v) in fields) body[k] = v;
        body["_meta"] = new JsonObject { [Keys.ServerInfo] = new JsonObject { ["name"] = "orders-demo", ["version"] = "1.0.0" } };
        return new JsonObject { ["jsonrpc"] = "2.0", ["id"] = rid, ["result"] = body }.ToJsonString();
    }

    static string Error(JsonNode rid, int code, string message, JsonObject? data = null)
    {
        var err = new JsonObject { ["code"] = code, ["message"] = message };
        if (data is not null) err["data"] = data;
        return new JsonObject { ["jsonrpc"] = "2.0", ["id"] = rid, ["error"] = err }.ToJsonString();
    }
}

class Client(OrderServer server, string version)
{
    public string Version { get; set; } = version;
    int _nextId = 1;

    public (string Sent, string Reply) Request(string method, JsonObject? parameters, bool withMeta)
    {
        parameters ??= new JsonObject();
        if (withMeta)
            parameters["_meta"] = new JsonObject
            {
                [Keys.Version] = Version,
                [Keys.ClientInfo] = new JsonObject { ["name"] = "lesson-client", ["version"] = "1.0.0" },
                [Keys.Caps] = new JsonObject(),
            };
        var text = new JsonObject { ["jsonrpc"] = "2.0", ["id"] = _nextId++, ["method"] = method, ["params"] = parameters }.ToJsonString();
        return (text, server.Handle(text));
    }
}
