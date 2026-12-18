---
id: app-mcp
title: "MCP explained: architecture, messages and errors, with Python and C#"
module: apps
level: Intermediate
minutes: 75
maths: none
goal: Explain how an AI app uses the Model Context Protocol to find and call tools in another program, read every message of one exchange, and tell a protocol error from a tool error.
prereqs: app-agents, app-frameworks
reviewed: 2026-12-17
updated: 2026-12-18
evidence: A message log of one MCP exchange (yours or the example's) with each message labelled discover, list, call, result, tool error or protocol error, and one sentence on what the host should do next for each error.
code: Python executed 2026-12-17 (examples/mcp-basics/mcp_messages.py, standard library only); the MCP Python SDK server sample was run with the official SDK client (mcp 2.3.0) in an isolated virtual environment on 2026-12-17
---

## In plain words
An AI model on its own can only write text. To check an order, read a file or open a ticket, the app around the model must call a tool, and that tool usually lives in another program. The **Model Context Protocol (MCP)** is an open standard for that connection. A program that offers tools is an **MCP server**. The AI app that the person uses is the **host**, and inside it an **MCP client** talks to one server. Because every server speaks the same protocol, one order server can work with a chat app, a code editor and an agent framework without changes.

MCP messages are small JSON texts that follow **JSON-RPC 2.0**, a simple format for "call this method with these inputs" and "here is the result" or "here is the error". This lesson follows the specification revision **2026-07-28**, the newest one at the time of writing. In it, every request carries its own protocol version and the client's capabilities, so the server needs no memory of earlier requests.

## Real-world example
A made-up online shop has a support assistant in its help centre and wants the same order lookup inside its staff chat tool. Without MCP each app needs its own glue code for the order system. With MCP the team writes one **order server** that offers a tool, `get_order_status`. Each app's MCP client asks the server what tools it has, shows them to the model, and sends the call when the model asks for it.

The server takes the customer's identity from the verified sign-in, never from the model. So when a customer asks about someone else's order, the tool answers with a clear refusal that the model can explain, and nothing leaks. Everything about this shop is invented for teaching.

## How it works
### The three roles: host, client and server
- **Host:** the AI application the person uses (a chat app, a code editor, an agent). It owns the model, the conversation and the decisions about what is allowed.
- **Client:** a connector inside the host. Each client talks to exactly one server. A host with three servers has three clients.
- **Server:** a separate program that offers capabilities. It does not see the whole conversation, only the requests sent to it.

```diagram layers MCP: who does what
note: One host can hold several clients; each client connects to one server.
- Host (the AI app) | Holds the model and the conversation, shows tools to the model and decides what may run | model
- MCP client | One connector per server: sends requests, reads results, checks versions | process
- MCP server | Offers tools, resources and prompts, and checks who may do what | output
- Service or data | The order system, files or database the server wraps | store
```

```visual MCP roles: host, clients and servers
file: mcp-roles
alt: A host application on the left holds a model and two MCP clients. Client 1 connects to an order server, which reads an order system. Client 2 connects to a files server, which reads documents. A note says each client talks to one server and each request carries its own version.
caption: One host, one client per server, and each server wraps one service. The names are made up.
```

### What a server offers: tools, resources and prompts
The specification gives each kind of capability a different owner of the decision:

| Capability | Who decides to use it | Example |
| --- | --- | --- |
| **Tool** | The model asks for it, the host runs it | `get_order_status`, create a ticket |
| **Resource** | The host app attaches it as context | a file, a database schema, a log |
| **Prompt** | The person picks it, often as a menu item or slash command | "Summarise this ticket" template |

```diagram fan What an MCP server can offer
note: Tools act; resources are read as context; prompts are templates the person chooses.
- MCP server | One program with one job, such as orders | output
- Tools | Functions the model can ask to run, each with a name, description and input schema | process
- Resources | Read-only context the host app chooses to attach, such as a file or a record | store
- Prompts | Ready-made instructions the person picks from a menu | input
```

### One exchange, message by message (revision 2026-07-28)
1. **`server/discover`:** the client asks which protocol versions and features the server supports. The answer can be cached for a time the server sets (`ttlMs`).
2. **`tools/list`:** the client asks for the tools. Each tool has a name, a description and an **input schema** (a JSON Schema that says which inputs are required).
3. **The model chooses.** The host gives the tool list to the model. The model replies with a request such as "call `get_order_status` with `order_id` A-1001". The host may ask the person first.
4. **`tools/call`:** the client sends the name and arguments. The server checks them, runs the tool and replies.
5. **The result goes back to the model**, which writes the answer for the person.

Every request carries a `_meta` object with the protocol version and the client's capabilities, and every result carries a `resultType` (`complete` for a finished answer). Because each request is complete in itself, the server keeps no session between requests, which makes it easier to run behind a load balancer.

```diagram flow One tool call over MCP
note: The made-up order server from the example; every request carries its version in _meta.
- server/discover | Which versions and features do you support? | input
- tools/list | One tool: get_order_status(order_id) | process
- Model chooses | Call get_order_status with order_id A-1001 | model
- tools/call | The server checks the customer and reads the order | process
- Result to the model | Order A-1001: shipped, arriving tomorrow | output
```

```anim One MCP request, from question to answer
actor: Person | asks a question
actor: Host and model | decide what to do
actor: MCP client | sends JSON-RPC
actor: Order server | owns the tool
scenario: Order found | the tool returns the status | ok
step: Person -> Host and model | Ask "Where is order A-1001?" | The host has already fetched the tool list from the order server.
step: Host and model -> MCP client | Call get_order_status(A-1001) | The model names the tool and its input; the host lets the client send it.
step: MCP client -> Order server | tools/call with _meta | The request carries the protocol version 2026-07-28 and the client capabilities.
step: Order server -> Order server | Check the customer | The customer comes from the verified sign-in, never from the model.
step: Order server -> MCP client | Result: complete | "Order A-1001: shipped, arriving tomorrow", with isError false.
step: Host and model -> Person | Answer | "Your order has shipped and arrives tomorrow."
scenario: Someone else's order | the tool refuses and the model explains | warn
step: Person -> Host and model | Ask "Where is order A-2002?" | A-2002 belongs to another customer.
step: Host and model -> MCP client | Call get_order_status(A-2002) | The model cannot know whose order it is.
step: MCP client -> Order server | tools/call with _meta | Same request shape as before.
step: Order server -> MCP client | Result with isError true | "not allowed: order A-2002 belongs to another customer". A tool error is a normal result the model can read.
step: Host and model -> Person | Explain | "I can only show your own orders."
scenario: Tool that does not exist | a protocol error, handled in code | bad
step: Host and model -> MCP client | Call delete_order(A-1001) | The model asks for a tool the server never offered.
step: MCP client -> Order server | tools/call | The request names an unknown tool.
step: Order server -> MCP client | Error -32602 | "Unknown tool: delete_order". Nothing ran on the server.
step: MCP client -> Host and model | Log and stop | The host handles a protocol error in code instead of retrying blindly.
note: A made-up shop and made-up orders; message fields are shortened.
```

### Two kinds of error
- A **protocol error** means the request itself is wrong: an unknown tool, a missing field or an unsupported version. It comes back as a JSON-RPC `error` with a number. Examples: `-32602` (invalid parameters, also used for an unknown tool) and `-32022` (unsupported protocol version; the error lists the versions the server supports, so the client can pick one and send the request again).
- A **tool error** means the request was fine but the tool could not do the job: wrong input format, not allowed, a service down. It comes back as a normal result with `isError: true` and a message. Hosts should give tool errors to the model, because the model can often fix the input or explain the problem.

### Transports: how the messages travel
- **stdio:** the host starts the server as a local program and they exchange one JSON message per line through standard input and output. The server must write nothing else to standard output, so logs go to standard error. Typical for tools on your own computer.
- **Streamable HTTP:** the server runs as a web service at one address and the client sends each message as an HTTP POST. Used for shared or remote servers; access is then protected with authorization (the specification describes OAuth-based authorization). The examples in this lesson use stdio only; Streamable HTTP was not run.

### Older servers: the initialize handshake
Revisions up to 2025-11-25 started every connection with an `initialize` request and an `initialized` notification, and the server kept a session for the rest of the conversation. You will still meet this in older servers, tutorials and the simulation in [AI frameworks and MCP](lesson:app-frameworks). Many SDKs and servers support both styles during the change, so check which revision a server speaks before you debug a failing call.

### Security basics
- A server's tool descriptions and results are untrusted text: a bad server can hide instructions in them. Only connect servers you trust, and treat what they return as data.
- Take identity and permissions from the sign-in, never from the model's arguments.
- Ask the person before a tool acts in the real world (sends, pays, deletes), and give each server the smallest set of rights it needs.
- A local stdio server runs with your user rights on your machine: installing one is like installing any program.

### Related concepts
- **Function calling (tool calling):** a feature of a model API where the model returns a structured request to run a function, and your code runs it. MCP sits one level up: it is how the app finds and calls tools that live in another program, so the same tools work across apps and models.
- **REST API:** a general web interface for programs. An MCP server often wraps a REST API and adds what a model needs: names, descriptions, input schemas and model-readable errors.
- **A2A (Agent2Agent protocol):** an open protocol for one agent to hand a task to another agent, which may run anywhere. MCP connects an agent to tools and data; A2A connects agents to each other. See [the A2A protocol documentation](source:a2a).

```diagram compare MCP, function calling, REST and A2A
note: They work together: a model's function call can become an MCP tools/call, which may wrap a REST API.
## For models and agents | model
- Function calling | Inside one app: the model asks, your code runs the function
- MCP | Between an AI app and a tool or data server, in a standard format
- A2A | Between agents: one agent hands a task to another agent
## For any program | store
- REST API | Between any two programs over HTTP; not designed for models
- JSON-RPC | The plain message format that MCP is built on
```

## Live simulation
```sim mcp One MCP exchange, and what happens when it goes wrong
preset: lifecycle
question: What messages pass between an AI app, an MCP server and the service behind it, and what does each kind of failure look like?
watch: Each arrow is one message. Press Next message to add them one at a time.
watch: Every request carries its protocol version in _meta, so the server keeps no state between requests.
watch: Compare a protocol error (the request is wrong) with a tool error (the tool could not do the job).
try: retry | Make the client ask for a version the server does not know, and step through to the answer.
try: refuse | Make the tool refuse another customer's order, and step through to the model's answer.
predict: The model asks for a tool called delete_order that the server never offered. What comes back? | A result with isError true | A JSON-RPC protocol error | Nothing, the call is ignored
answer: 2 | An unknown tool is a problem with the request itself, so the server replies with a protocol error (-32602) and runs nothing. isError is for tools that ran but could not do the job.
leaves-out: A made-up shop with one tool and shortened messages. It follows revision 2026-07-28 and leaves out resources, prompts, authorization, caching rules, input_required results, cancellation, streaming and the older initialize handshake. The 5-second limit is invented for the demonstration.
```

## Python example
```hardware Can I run this on my laptop?
setup: API client | no | The examples call no model and no paid API | not applicable
setup: CPU only | yes | Python 3 (standard library only) or the .NET 10 SDK; a laptop CPU is enough, no GPU | measured
setup: NVIDIA GPU (CUDA) | no | Not used: MCP is messages between programs, not model maths | not applicable
setup: Apple silicon (Metal) | no | Not used: the examples need no GPU | not applicable
os: Windows 11 | measured | Python 3.12.10 and .NET SDK 10.0.400; both examples run 2026-12-17
os: macOS | expected | Python and the .NET 10 SDK are available for macOS; the examples were not run on a Mac
os: Linux | expected | Python and the .NET 10 SDK are available for Linux; the examples were not run on Linux
tested: Windows 11, Intel Core i5-1135G7, 31.7 GB RAM, Intel Iris Xe graphics, no NVIDIA GPU; Python and C# examples run 2026-12-17
note: RAM and disk use were not measured; the examples are small console programs. The MCP SDK samples need the `mcp` package (Python 3.10 or newer) or the `ModelContextProtocol` package (.NET). A real host also runs a model, which has its own hardware needs.
```

The whole exchange in plain Python, with the server in the same process so you can read every message (`examples/mcp-basics/mcp_messages.py`, standard library only). The client first asks for a made-up newer version, gets `-32022`, and retries with a version both sides support:
```text Output of mcp_messages.py (executed 2026-12-17)
client prefers 2099-01-01; server supports 2026-07-28
1. server/discover            v2099-01-01  -> protocol error -32022 Unsupported protocol version; supported: 2026-07-28
2. server/discover (retry)    v2026-07-28  -> ok: versions 2026-07-28, capabilities tools, server orders-demo 1.0.0
3. tools/list                 v2026-07-28  -> 1 tool: get_order_status(order_id)
4. tools/call A-1001          v2026-07-28  -> result: Order A-1001: shipped, arriving tomorrow
5. tools/call A-2002          v2026-07-28  -> tool error: not allowed: order A-2002 belongs to another customer
6. tools/call 1001            v2026-07-28  -> tool error: order_id must look like A-1234
7. tools/call delete_order    v2026-07-28  -> protocol error -32602 Unknown tool: delete_order
8. tools/list without _meta   no _meta     -> protocol error -32602 Missing required _meta field: io.modelcontextprotocol/protocolVersion
8 requests: 3 complete, 2 tool errors (the model can read and fix these), 3 protocol errors
state the server kept between requests: none
request 4 as sent: {"jsonrpc":"2.0","id":4,"method":"tools/call","params":{"name":"get_order_status","arguments":{"order_id":"A-1001"},"_meta":{"io.modelcontextprotocol/protocolVersion":"2026-07-28","io.modelcontextprotocol/clientInfo":{"name":"lesson-client","version":"1.0.0"},"io.modelcontextprotocol/clientCapabilities":{}}}}
reply 4 as received: {"jsonrpc":"2.0","id":4,"result":{"resultType":"complete","content":[{"type":"text","text":"Order A-1001: shipped, arriving tomorrow"}],"isError":false,"_meta":{"io.modelcontextprotocol/serverInfo":{"name":"orders-demo","version":"1.0.0"}}}}
```
```python mcp_messages.py (excerpt: how the server sorts protocol errors from tool errors)
def handle(self, text):
    req = json.loads(text)
    rid, method, params = req["id"], req["method"], req.get("params", {})
    meta = params.get("_meta", {})
    for key in (VERSION_KEY, CAPS_KEY):
        if key not in meta:                                  # the request is incomplete: protocol error
            return self.error(rid, -32602, "Missing required _meta field: " + key)
    if meta[VERSION_KEY] not in self.supported:              # tell the client what it can use instead
        return self.error(rid, -32022, "Unsupported protocol version",
                          {"supported": self.supported, "requested": meta[VERSION_KEY]})
    if method == "tools/call":
        if params.get("name") != TOOL["name"]:               # unknown tool: protocol error
            return self.error(rid, -32602, "Unknown tool: " + str(params.get("name")))
        return self.result(rid, self.call_tool(params.get("arguments", {})))   # may hold isError: true
```
With the official MCP Python SDK (package `mcp`, version 2.3.0 checked on 2026-12-17) the protocol work is done for you: the type hints become the input schema and the docstring becomes the description. Raise `ToolError` for failures the model should read; any other exception reaches the client only as "Error executing tool". The full step-by-step version is the tutorial [Build your first MCP server in Python](tutorial:mcp-server-python).
```python server.py (MCP Python SDK 2.3.0; run with the SDK client in an isolated virtual environment)
from mcp.server import MCPServer
from mcp.server.mcpserver.exceptions import ToolError

mcp = MCPServer("orders-demo")
ORDERS = {"A-1001": ("C-1", "shipped, arriving tomorrow")}   # made-up data


def signed_in_customer() -> str:
    return "C-1"   # stand-in: a real server reads the customer from the verified sign-in


@mcp.tool()
def get_order_status(order_id: str) -> str:
    """Return the delivery status of one of the signed-in customer's orders."""
    owner, status = ORDERS.get(order_id, ("", ""))
    if owner != signed_in_customer():
        raise ToolError(f"no order {order_id} for this customer")   # a tool error with this message (is_error=True)
    return f"Order {order_id}: {status}"


if __name__ == "__main__":
    mcp.run()   # stdio transport by default
```

## .NET (C#) example
The C# twin `examples/mcp-basics/dotnet/Program.cs` (System.Text.Json only) prints exactly the same lines as the Python program; `npm run verify:cases` compiles both and compares them. With the official C# SDK (NuGet package `ModelContextProtocol`, version 2.4.1 checked on 2026-12-17) a stdio server is a few lines:
```cs OrderMcpServer/Program.cs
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
```
A host decides what to do with each reply. This small program sorts three replies the way the lesson describes:
```cs ReplyKinds.cs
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
```

## Maths behind it
- None: MCP is a message format between programs. The maths lives in the models that use the tools.

## Common mistakes
- **Trusting the model with identity.** Taking the customer or user id from the model's arguments lets a manipulated prompt read other people's data. Take it from the verified sign-in.
- **Printing to standard output in a stdio server.** One stray `print` or log line breaks the message stream. Send logs to standard error.
- **Treating every failure the same.** A tool error (`isError: true`) should go back to the model; a protocol error is a bug or a version problem for your code to handle.
- **Connecting servers you have not checked.** Tool descriptions and results can carry hidden instructions, and a local server runs with your rights.
- **Following an old tutorial without checking the revision.** Code that sends `initialize` targets revisions up to 2025-11-25; a 2026-07-28 server expects the version in every request's `_meta`.
- **Letting the model call tools that act without approval.** Sending, paying or deleting should need a person's confirmation or a strict rule in code.

## Quick check
Q: What are the host, the client and the server in MCP?
A: The host is the AI app the person uses and holds the model. A client is a connector inside the host that talks to exactly one server. The server is a separate program that offers tools, resources and prompts.

Q: A tool is called with an order number in the wrong format. Should the server send a protocol error or a result with isError true?
A: A result with isError true. The request was valid, but the tool could not do the job; the model can read the message and fix the input. Protocol errors are for problems with the request itself, such as an unknown tool.

Q: The server answers -32022. What should the client do?
A: The version it sent is not supported. The error lists the supported versions, so the client picks one it also supports and sends the request again, or stops if there is none.

Q: Why can a 2026-07-28 MCP server keep no session between requests?
A: Every request carries the protocol version and the client capabilities in `_meta`, so each request is complete in itself. There is no initialize handshake to remember.

Q: How is MCP different from function calling?
A: Function calling is a model API feature: the model asks your code to run a function in the same app. MCP is the standard way for the app to find and call tools that live in other programs, so one server works with many apps and models.
