=== summary ===
To build an MCP server in C#, create a .NET console project, add the official `ModelContextProtocol` package, mark a class with `[McpServerToolType]` and its methods with `[McpServerTool]`, and start the server with `AddMcpServer().WithStdioServerTransport()`. This guide builds a small order server from an empty folder: a tool that checks its own input, a tool with a structured result, a resource and a prompt. It then tests everything with the SDK's real MCP client: discovery, valid and invalid calls, an unknown tool, clean shutdown, and a client that uses the older 2025-11-25 protocol. All 13 checks passed when this page was written; the output below is from that run. The orders are made up, and no model, account or paid API is needed.

=== body ===
## What you will build

One .NET project with two roles:

1. **The MCP server** (`dotnet run -- --server`): offers two tools, a resource and a prompt over **stdio**, the transport where the AI app starts the server as a local program and they exchange JSON messages through standard input and output.
2. **A test client** (`dotnet run`): uses the SDK's real MCP client to start the same program as a server and check every feature, the way an AI app such as a code editor would.

This page is about building and testing the server. For what MCP is, the roles of host, client and server, and how the messages look, read [MCP explained](lesson:app-mcp) first. You can also step through a full exchange, including its failures, in [the MCP simulation](lesson:app-mcp).

```diagram flow What the test client checks
note: Each box is one step of this guide; the test client runs them all.
- Start the server | The client launches the program with --server over stdio | input
- Discover and list | Server info, protocol version, two tools with input schemas | process
- Call the tools | A valid call, another customer's order, bad input, a missing argument | model
- Resource and prompt | Read the returns policy; get the explain_order prompt | process
- Errors and shutdown | Unknown tool, clean stop, an older-protocol client | output
```

```hardware Can I run this on my laptop?
setup: API client | no | No model or paid API is called | not applicable
setup: CPU only | yes | The .NET 10 SDK; a laptop CPU is enough, no GPU | measured
setup: NVIDIA GPU (CUDA) | no | Not used: an MCP server exchanges messages, it does not run a model | not applicable
setup: Apple silicon (Metal) | no | Not used: the server needs no GPU | not applicable
os: Windows 11 | measured | .NET SDK 10.0.400; built, run and tested with the MCP client 2026-12-17
os: macOS | expected | The .NET 10 SDK is available for macOS; this tutorial was not run on a Mac
os: Linux | expected | The .NET 10 SDK is available for Linux; this tutorial was not run on Linux
tested: Windows 11, Intel Core i5-1135G7, 31.7 GB RAM, Intel Iris Xe graphics, no NVIDIA GPU; .NET SDK 10.0.400; built and run 2026-12-17
note: RAM and disk use were not measured. The first build downloads the NuGet packages, so it needs an internet connection once. An AI app that later uses this server also runs a model, which has its own memory needs.
```

## Prerequisites and package versions

- The .NET 10 SDK. This guide was run with .NET SDK 10.0.400.
- `ModelContextProtocol` 2.4.1, the official C# SDK, released 2026-12-04 under the Apache-2.0 licence. `dotnet list package --vulnerable` reported no known vulnerable packages on 2026-12-17.
- `Microsoft.Extensions.Hosting` 10.0.0, for the standard .NET host that runs the server and its logging.
- Basic C#: classes, records and `async`/`await`. The [C# refresher](lesson:s-csharp-refresher) covers enough.

Create the project from an empty folder. These exact commands were run in a clean folder on 2026-12-17:

```powershell
dotnet new console -n McpOrdersServer -o McpOrdersServer
cd McpOrdersServer
dotnet add package ModelContextProtocol --version 2.4.1
dotnet add package Microsoft.Extensions.Hosting --version 10.0.0
```

Delete the `Program.cs` that the template made. You will add six files: `Program.cs`, `OrderStore.cs`, `OrderTools.cs`, `OrderResources.cs`, `OrderPrompts.cs` and `TestClient.cs`. The complete project is in `examples/mcp-server-csharp` in the source download.

## Step 1: Sample data and the signed-in customer

The server needs data and one trusted fact: who is signed in. That must never come from the model, because a manipulated prompt could then ask for someone else's orders. Here the AI app passes it in an environment variable when it starts the server; a server on the web would read it from the verified sign-in token.

```cs OrderStore.cs
// Made-up, deterministic sample data and the one place that knows who is signed in.
public sealed record Order(string Id, string CustomerId, string Item, decimal Total, string Status);

public sealed class OrderStore(string signedInCustomer)
{
    public string SignedInCustomer { get; } = signedInCustomer;

    public IReadOnlyList<Order> Orders { get; } =
    [
        new("A-1001", "C-1", "USB-C cable", 9.99m, "shipped, arriving tomorrow"),
        new("A-1002", "C-1", "Laptop stand", 34.50m, "being packed"),
        new("A-2002", "C-2", "Desk lamp", 22.00m, "delivered"),
    ];

    // A real server reads the customer from the verified sign-in token of the connection.
    // Here the host passes it in an environment variable when it starts the server.
    public static OrderStore FromEnvironment() =>
        new(Environment.GetEnvironmentVariable("ORDERS_DEMO_CUSTOMER") is { Length: > 0 } c ? c : "nobody");
}
```

## Step 2: A tool that checks its own input

A **tool** is a function the model can ask to run. The SDK turns the method's name, description and parameters into the tool's name, description and **input schema** (a JSON Schema that says which inputs are required). Two things the SDK documentation is clear about:

- Data annotations such as `[Required]` change the schema but are **not enforced at run time**. The tool must check its own input.
- Throwing `McpException` returns a **tool error**: a normal result with `isError: true` and your message, which the model can read and act on. Any other exception also becomes a tool error, but the SDK hides its message, so details do not leak.

```cs OrderTools.cs
using System.ComponentModel;
using System.Text.RegularExpressions;
using ModelContextProtocol;
using ModelContextProtocol.Server;

[McpServerToolType]
public sealed partial class OrderTools(OrderStore store)
{
    [GeneratedRegex(@"^A-\d{4}$")]
    private static partial Regex OrderIdFormat();

    [McpServerTool(Name = "get_order_status", ReadOnly = true, Idempotent = true)]
    [Description("Return the delivery status of one of the signed-in customer's orders.")]
    public string GetOrderStatus([Description("Order number such as A-1001")] string orderId)
    {
        // The SDK does not enforce input rules at run time, so the tool checks its own input.
        // McpException becomes a tool error (isError: true) that the model can read and act on.
        if (!OrderIdFormat().IsMatch(orderId ?? ""))
            throw new McpException("orderId must look like A-1234");
        var order = store.Orders.FirstOrDefault(o => o.Id == orderId && o.CustomerId == store.SignedInCustomer)
            ?? throw new McpException($"no order {orderId} for the signed-in customer");   // same answer for "not yours" and "not found"
        return $"Order {order.Id}: {order.Status}";
    }

    [McpServerTool(Name = "list_my_orders", ReadOnly = true, Idempotent = true, UseStructuredContent = true)]
    [Description("List the signed-in customer's orders as structured data.")]
    public OrderSummary[] ListMyOrders() =>
        [.. store.Orders.Where(o => o.CustomerId == store.SignedInCustomer).Select(o => new OrderSummary(o.Id, o.Item, o.Total, o.Status))];
}

public sealed record OrderSummary(string Id, string Item, decimal Total, string Status);
```

`ReadOnly` and `Idempotent` are hints that tell the AI app the tool changes nothing and is safe to repeat; an app can use them to skip asking the person for approval. `UseStructuredContent = true` sends the result as JSON data as well as text, so a program can use it without parsing sentences. The error "no order ... for the signed-in customer" is the same whether the order belongs to someone else or does not exist, so the tool does not reveal which orders exist.

## Step 3: A resource and a prompt

A **resource** is read-only context that the AI app chooses to attach, here a returns policy. A **prompt** is a ready-made instruction the person picks, often from a slash-command menu.

```cs OrderResources.cs
using System.ComponentModel;
using ModelContextProtocol.Server;

[McpServerResourceType]
public sealed class OrderResources
{
    // A resource is read-only context that the host app chooses to attach, such as a policy text.
    [McpServerResource(UriTemplate = "orders://policy/returns", Name = "returns_policy", MimeType = "text/plain")]
    [Description("The shop's returns policy (made up).")]
    public static string ReturnsPolicy() => "Items can be returned within 30 days of delivery. Refunds go to the original payment method.";
}
```

```cs OrderPrompts.cs
using System.ComponentModel;
using Microsoft.Extensions.AI;
using ModelContextProtocol.Server;

[McpServerPromptType]
public sealed class OrderPrompts
{
    // A prompt is a ready-made instruction the person picks, for example from a slash-command menu.
    [McpServerPrompt(Name = "explain_order")]
    [Description("Ask the assistant to explain an order's status in plain words.")]
    public static ChatMessage ExplainOrder([Description("Order number such as A-1001")] string orderId) =>
        new(ChatRole.User, $"Use the get_order_status tool for order {orderId}, then explain the status to the customer in one friendly sentence.");
}
```

## Step 4: Start the server over stdio

With stdio, standard output carries only MCP messages. One stray `Console.WriteLine` breaks the stream, so all logging goes to standard error. The server stops by itself when the client closes its input; the last line writes a message to standard error so the test can see a clean stop.

```cs Program.cs
// Build your first MCP server in C# and .NET (tutorial mcp-server-csharp). One project, two roles:
//   dotnet run -- --server   runs the MCP server over stdio (this is what an AI app such as an editor starts);
//   dotnet run               runs the test client, which starts this same program as a server and checks it.
// All orders and customers are made up. No model, account, network or paid API is used.
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

if (args.Contains("--server"))
{
    var builder = Host.CreateApplicationBuilder(args);
    // stdout carries only MCP messages, so every log line goes to stderr.
    builder.Logging.ClearProviders();
    builder.Logging.AddConsole(o => o.LogToStandardErrorThreshold = LogLevel.Trace);
    builder.Logging.SetMinimumLevel(LogLevel.Warning);
    builder.Services.AddSingleton(OrderStore.FromEnvironment());   // who is signed in comes from the host, not the model
    builder.Services
        .AddMcpServer(o => o.ServerInfo = new() { Name = "orders-demo", Version = "1.0.0" })
        .WithStdioServerTransport()
        .WithTools<OrderTools>()
        .WithResources<OrderResources>()
        .WithPrompts<OrderPrompts>();
    var app = builder.Build();
    app.Services.GetRequiredService<IHostApplicationLifetime>().ApplicationStopped.Register(() => Console.Error.WriteLine("orders-demo: stopped cleanly"));
    await app.RunAsync();
}
else
{
    return await TestClient.RunAsync();
}
return 0;
```

To see the protocol itself, start the server and type two requests by hand (one JSON message per line). These are the real replies from a run on 2026-12-17, with `ORDERS_DEMO_CUSTOMER=C-1`. Because this is revision 2026-07-28, there is no handshake: each request carries its version and capabilities in `_meta`.

```text Raw replies to server/discover and tools/call (run by hand on 2026-12-17, not part of the automatic check)
{"result":{"supportedVersions":["2026-07-28"],"capabilities":{"prompts":{"listChanged":true},"resources":{"listChanged":true},"tools":{"listChanged":true}},"ttlMs":0,"cacheScope":"private","resultType":"complete","_meta":{"io.modelcontextprotocol/serverInfo":{"name":"orders-demo","version":"1.0.0"}}},"id":1,"jsonrpc":"2.0"}
{"result":{"content":[{"type":"text","text":"Order A-1001: shipped, arriving tomorrow"}],"resultType":"complete","_meta":{"io.modelcontextprotocol/serverInfo":{"name":"orders-demo","version":"1.0.0"}}},"id":2,"jsonrpc":"2.0"}
```

## Step 5: Test it with a real MCP client

The test client uses the SDK's `McpClient` with a `StdioClientTransport`, exactly as an AI app would. It starts this program with `--server`, tells it who is signed in, and collects the server's standard error to check the clean stop.

```cs TestClient.cs (excerpt: starting the server)
StdioClientTransport Transport() => new(new StdioClientTransportOptions
{
    Name = "orders-demo",
    Command = self,
    Arguments = viaDotnet ? [typeof(TestClient).Assembly.Location, "--server"] : ["--server"],
    EnvironmentVariables = new Dictionary<string, string?> { ["ORDERS_DEMO_CUSTOMER"] = "C-1" },   // the host says who is signed in
    StandardErrorLines = line => { lock (stderr) stderr.Add(line); },
});
```

Each check calls the server and compares the answer. A tool error comes back as a result with `IsError` set; a protocol error, such as an unknown tool, is thrown as `McpProtocolException`:

```cs TestClient.cs (excerpt: tool errors and protocol errors)
var other = await client.CallToolAsync("get_order_status", new Dictionary<string, object?> { ["orderId"] = "A-2002" });
Check("another customer's order", other.IsError == true, "tool error: " + Text(other));
try
{
    await client.CallToolAsync("delete_order", new Dictionary<string, object?> { ["orderId"] = "A-1001" });
    Check("unknown tool", false, "no error");
}
catch (McpProtocolException e) { Check("unknown tool", true, $"protocol error {(int)e.ErrorCode}: {e.Message}"); }
```

The last check connects a second client that asks for the older revision 2025-11-25. That client uses the `initialize` handshake, and the same server answers it:

```cs TestClient.cs (excerpt: an older-protocol client)
await using (var legacy = await McpClient.CreateAsync(Transport(), new McpClientOptions { ProtocolVersion = "2025-11-25" }))
{
    var r = await legacy.CallToolAsync("get_order_status", new Dictionary<string, object?> { ["orderId"] = "A-1002" });
    Check("older protocol client", legacy.NegotiatedProtocolVersion == "2025-11-25" && r.IsError != true, $"protocol {legacy.NegotiatedProtocolVersion}, {Text(r)}");
}
```

Run it with `dotnet run`. This is the complete output of the run (the same output came from the clean folder):

```text Output of examples/mcp-server-csharp (dotnet run, 2026-12-17)
PASS  connect: server orders-demo 1.0.0, protocol 2026-07-28
PASS  tools/list: get_order_status, list_my_orders
PASS  input schema: get_order_status requires orderId
PASS  valid call: Order A-1001: shipped, arriving tomorrow
PASS  another customer's order: tool error: An error occurred invoking 'get_order_status': no order A-2002 for the signed-in customer
PASS  invalid input: tool error: An error occurred invoking 'get_order_status': orderId must look like A-1234
PASS  structured result: A-1001 9.99; A-1002 34.50
PASS  missing argument: tool error: An error occurred invoking 'get_order_status'.
PASS  unknown tool: protocol error -32602: Request failed (remote): Unknown tool: 'delete_order'
PASS  resources: returns_policy: Items can be returned within 30 days of delivery. Refunds go to the original payment method.
PASS  prompts: explain_order: Use the get_order_status tool for order A-1002, then explain the status to the customer in one friendly sentence.
PASS  shutdown: server stopped cleanly
PASS  older protocol client: protocol 2025-11-25, Order A-1002: being packed
All checks passed.
```

Read three lines closely. The SDK puts "An error occurred invoking ..." in front of your `McpException` message. The missing argument failed while the SDK bound the parameters, not in your code, so its details are hidden. And `-32602` is the JSON-RPC code for invalid parameters, which MCP also uses for an unknown tool.

## How the messages flow

```diagram flow One tool call through the C# server
note: The SDK does the JSON-RPC work in the two SDK steps; your code is the tool method.
- AI app (client) | Sends tools/call get_order_status with orderId A-1001 | input
- SDK server | Reads the JSON line, checks the version, finds the tool | process
- Your tool method | Checks the format and the signed-in customer, reads the order | model
- SDK server | Wraps the return value or McpException as a result | process
- AI app (client) | Gives the text, or the tool error, to the model | output
```

```anim The C# order server answers three requests
actor: AI app | MCP client inside
actor: SDK server | JSON-RPC over stdio
actor: OrderTools | your C# code
scenario: Valid order | the tool returns the status | ok
step: AI app -> SDK server | tools/call A-1001 | The request carries protocol version 2026-07-28 in _meta.
step: SDK server -> OrderTools | GetOrderStatus("A-1001") | The SDK binds the JSON argument to the C# parameter.
step: OrderTools -> OrderTools | Check format and customer | A-1001 matches A-1234 and belongs to C-1.
step: OrderTools -> SDK server | "Order A-1001: shipped, arriving tomorrow" | The method simply returns a string.
step: SDK server -> AI app | Result, isError false | One JSON line on standard output.
scenario: Bad input | McpException becomes a tool error | warn
step: AI app -> SDK server | tools/call 1001 | The model left out the A- prefix.
step: SDK server -> OrderTools | GetOrderStatus("1001") | Same path as before.
step: OrderTools -> SDK server | throw McpException | "orderId must look like A-1234".
step: SDK server -> AI app | Result, isError true | The model can read the message and try again with A-1001.
scenario: Unknown tool | a protocol error; your code never runs | bad
step: AI app -> SDK server | tools/call delete_order | The server never offered this tool.
step: SDK server -> AI app | Error -32602 | "Unknown tool: 'delete_order'". OrderTools is not called.
note: Made-up orders; message fields are shortened.
```

## Streamable HTTP and the older handshake

- **Streamable HTTP:** to share the server with several people or run it on a server, use the `ModelContextProtocol.AspNetCore` package and HTTP instead of stdio. The client then sends each message as an HTTP POST to one address, and you must protect it with authorization; read the [MCP transports specification](source:mcp-transports) first. This guide stays with stdio, which runs only on your own machine. Streamable HTTP was not run for this guide.
- **Older protocol revisions:** before 2026-07-28, every connection started with an `initialize` request and the server kept a session. The 2.4.1 client tries 2026-07-28 first (it probes with `server/discover`) and falls back to the handshake when a server does not support it. The server in this guide answered both styles, as the last check shows.

## Use it from an AI app

An MCP host that supports stdio servers needs three things: the command, its arguments and the environment. For this project the command is `dotnet`, the arguments are `run --project <path to McpOrdersServer> -- --server`, and the environment sets `ORDERS_DEMO_CUSTOMER`. Where you type them depends on the app; check its own MCP documentation. To try the server by hand with a visual tool, the [MCP Inspector](source:mcp-inspector) can start it with the same command.

## Security checklist

- Take identity and permissions from the host or the sign-in, never from tool arguments.
- Check every input yourself; the schema alone is not enforced.
- Return the same error for "not yours" and "not found".
- Put secrets in environment variables or .NET user secrets, never in tool descriptions or results.
- Mark tools that change data (`Destructive = true`) and let the host ask the person before they run.
- A stdio server runs with the rights of the person who starts it: give it access only to what it needs.

## Troubleshooting

| What you see | Likely cause | Fix |
| --- | --- | --- |
| The client hangs or reports invalid JSON | Something writes to standard output | Send all logs to standard error; remove `Console.WriteLine` from the server path |
| "Unknown tool" (-32602) | The tool name differs from what the client asks for | Compare with the `tools/list` result; set `Name =` on `[McpServerTool]` |
| Tool error with no details | An exception other than `McpException` was thrown | Throw `McpException` with a safe message for errors the model should see |
| Every order is "not found" | `ORDERS_DEMO_CUSTOMER` is not set, so the customer is "nobody" | Set it in the client's `EnvironmentVariables` or the host's server settings |
| The first build fails to restore | No internet access for NuGet | Connect once; later builds use the local package cache |

## What to read next

- [MCP explained](lesson:app-mcp): the protocol message by message, with its simulation.
- [AI frameworks and MCP](lesson:app-frameworks): where MCP fits beside Microsoft.Extensions.AI and Agent Framework.
- [Tools and agents with human approval](lesson:app-agents) and [AI security](lesson:app-security): approval gates and prompt injection.

- [Build your first MCP server in Python](tutorial:mcp-server-python): the same server and the same 13 checks with the official MCP Python SDK, and a side-by-side comparison of the two SDKs.
