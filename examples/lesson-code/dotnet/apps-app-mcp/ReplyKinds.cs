// From lesson 'app-mcp' (apps). Code status: Python executed 2026-12-17 (examples/mcp-basics/mcp_messages.py, standard library only); the MCP Python SDK server sample was run with the official SDK client (mcp 2.3.0) in an isolated virtual environment on 2026-12-17
using System.Text.Json.Nodes;

string[] replies =
[
    """{"jsonrpc":"2.0","id":4,"result":{"resultType":"complete","content":[{"type":"text","text":"Order A-1001: shipped"}],"isError":false}}""",
    """{"jsonrpc":"2.0","id":5,"result":{"resultType":"complete","content":[{"type":"text","text":"not allowed"}],"isError":true}}""",
    """{"jsonrpc":"2.0","id":7,"error":{"code":-32602,"message":"Unknown tool: delete_order"}}""",
];
foreach (var text in replies)
{
    var reply = JsonNode.Parse(text)!;
    var kind = reply["error"] is JsonNode e ? $"protocol error {e["code"]}: handle in code"
        : reply["result"]!["isError"]!.GetValue<bool>() ? "tool error: give the message to the model"
        : "result: give the content to the model";
    Console.WriteLine($"reply {reply["id"]} -> {kind}");
}
