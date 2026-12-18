// From lesson 'app-mcp' (apps). Code status: Python executed 2026-12-17 (examples/mcp-basics/mcp_messages.py, standard library only); the MCP Python SDK server sample was run with the official SDK client (mcp 2.3.0) in an isolated virtual environment on 2026-12-17
using System.ComponentModel;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using ModelContextProtocol;
using ModelContextProtocol.Server;

var builder = Host.CreateApplicationBuilder(args);
// stdout carries only MCP messages, so every log line goes to stderr.
builder.Logging.AddConsole(o => o.LogToStandardErrorThreshold = LogLevel.Trace);
builder.Services.AddMcpServer().WithStdioServerTransport().WithToolsFromAssembly();
await builder.Build().RunAsync();

[McpServerToolType]
public static class OrderTools
{
    static readonly Dictionary<string, (string Owner, string Status)> Orders = new()
    {
        ["A-1001"] = ("C-1", "shipped, arriving tomorrow"),   // made-up data
    };

    // Stand-in: a real server reads the customer from the verified sign-in, never from the model.
    static string SignedInCustomer() => "C-1";

    [McpServerTool, Description("Return the delivery status of one of the signed-in customer's orders.")]
    public static string GetOrderStatus([Description("Order number such as A-1001")] string orderId)
    {
        if (!Orders.TryGetValue(orderId, out var order) || order.Owner != SignedInCustomer())
            throw new McpException($"no order {orderId} for this customer");   // a tool error the model can read (isError: true); other exceptions hide their message
        return $"Order {orderId}: {order.Status}";
    }
}
