=== summary ===
To build an MCP server in Python, install the official `mcp` package (version 2.3.0) in a virtual environment, create an `MCPServer`, mark plain functions with `@mcp.tool()`, `@mcp.resource()` and `@mcp.prompt()`, and call `mcp.run()` to serve them over stdio. This guide builds the same small order server as the [C# tutorial](tutorial:mcp-server-csharp): a tool that checks its own input, a tool with a structured result, a resource and a prompt. It then tests everything with the SDK's own MCP client: discovery, valid and invalid calls, a missing argument, an unknown tool, another customer's order, clean shutdown and a client that uses the older 2025-11-25 protocol. All 13 checks passed when this page was written; the output below is from that run. The orders are made up, and no model, account, GPU or paid API is needed.

=== body ===
## What you will build

Two Python files in one folder:

1. **The MCP server** (`orders_server.py`): offers two tools, a resource and a prompt over **stdio**, the transport where the AI app starts the server as a local program and they exchange JSON messages through standard input and output.
2. **A test client** (`test_client.py`): uses the SDK's real MCP client to start the server and check every feature, the way an AI app such as a code editor would.

This page is about building and testing the server. For what MCP is, the roles of host, client and server, and how the messages look, read [MCP explained](lesson:app-mcp) first. You can step through a full exchange, including its failures, in [the MCP simulation](lesson:app-mcp).

```diagram flow What the test client checks
note: Each box is one step of this guide; the test client runs them all.
- Start the server | The client launches orders_server.py over stdio | input
- Discover and list | Server name, protocol version, two tools with input schemas | process
- Call the tools | A valid call, another customer's order, bad input, a missing argument | model
- Resource and prompt | Read the returns policy; get the explain_order prompt | process
- Errors and shutdown | Unknown tool, clean stop, an older-protocol client | output
```

```hardware Can I run this on my laptop?
setup: API client | no | No model or paid API is called | not applicable
setup: CPU only | yes | Python 3.10 or newer (the SDK needs 3.10); a laptop CPU is enough, no GPU | measured
setup: NVIDIA GPU (CUDA) | no | Not used: an MCP server exchanges messages, it does not run a model | not applicable
setup: Apple silicon (Metal) | no | Not used: the server needs no GPU | not applicable
os: Windows 11 | measured | Python 3.12.10 and mcp 2.3.0 in a virtual environment; 13 of 13 client checks passed 2026-12-17
os: macOS | expected | Python 3.10 or newer is available for macOS; this tutorial was not run on a Mac
os: Linux | expected | Python 3.10 or newer is available for Linux; this tutorial was not run on Linux
tested: Windows 11, Intel Core i5-1135G7, 31.7 GB RAM, Intel Iris Xe graphics, no NVIDIA GPU; Python 3.12.10; mcp 2.3.0; run 2026-12-17
note: RAM and disk use were not measured. Installing the SDK downloads about 30 packages, so it needs an internet connection once. An AI app that later uses this server also runs a model, which has its own memory needs.
```

## Prerequisites and a pinned, isolated install

- Python 3.10 or newer (the SDK needs 3.10). This guide was run with Python 3.12.10.
- `mcp` 2.3.0, the official MCP Python SDK, released 2026-10-02 under the MIT licence. On 2026-12-17 the OSV vulnerability database reported no known vulnerabilities in any of the 29 installed packages, `mcp` included.
- Basic Python: functions, type hints and `async`/`await`. The [Python refresher](lesson:s-python-refresher) covers enough.

Install into a **virtual environment** (venv): a private folder of packages for this project only, so nothing changes in your system Python. Put one line, `mcp==2.3.0`, in a file called `requirements.txt`; the `==` pins the exact version, so a later release cannot change what you tested. These commands were run on Windows in an empty folder on 2026-12-17:

```powershell
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
.venv\Scripts\python test_client.py
```

On macOS or Linux use `python3 -m venv .venv` and `.venv/bin/python` instead of `.venv\Scripts\python`. Calling the venv's own Python by its path means you never need to "activate" the environment. The complete example, with a `requirements-lock.txt` that lists every package of the tested install, is in `examples/mcp-server-python` in the source download.

## Step 1: The server, its data and the signed-in customer

The whole server is one file. The orders are the same three made-up orders as in the C# tutorial. Who is signed in comes from an environment variable that the **host** (the AI app) sets when it starts the server, never from a tool argument the model could change.

```python orders_server.py
# Build your first MCP server in Python (tutorial mcp-server-python): the server.
# Run by an AI app (or test_client.py) as a local program that talks MCP over stdin and stdout.
# The same made-up shop as the C# tutorial: no model, account, network or paid API is used.
import os
import re
import sys

from pydantic import BaseModel

from mcp.server import MCPServer
from mcp.server.mcpserver.exceptions import ToolError
from mcp.types import ToolAnnotations

ORDERS = [
    {"id": "A-1001", "customer": "C-1", "item": "USB-C cable", "total": 9.99, "status": "shipped, arriving tomorrow"},
    {"id": "A-1002", "customer": "C-1", "item": "Laptop stand", "total": 34.50, "status": "being packed"},
    {"id": "A-2002", "customer": "C-2", "item": "Desk lamp", "total": 22.00, "status": "delivered"},
]

# Who is signed in comes from the host that starts the server, never from the model.
# A real server reads it from the verified sign-in token of the connection.
SIGNED_IN_CUSTOMER = os.environ.get("ORDERS_DEMO_CUSTOMER") or "nobody"
ORDER_ID = re.compile(r"^A-\d{4}$")
READ_ONLY = ToolAnnotations(read_only_hint=True, idempotent_hint=True)

mcp = MCPServer("orders-demo")


class OrderSummary(BaseModel):
    id: str
    item: str
    total: float
    status: str


@mcp.tool(name="get_order_status", annotations=READ_ONLY)
def get_order_status(order_id: str) -> str:
    """Return the delivery status of one of the signed-in customer's orders."""
    # The type hint makes order_id required in the input schema; the format is checked here.
    # ToolError becomes a tool error (is_error=True) with this message for the model to read.
    if not ORDER_ID.match(order_id):
        raise ToolError("order_id must look like A-1234")
    for order in ORDERS:
        if order["id"] == order_id and order["customer"] == SIGNED_IN_CUSTOMER:
            return f"Order {order_id}: {order['status']}"
    raise ToolError(f"no order {order_id} for the signed-in customer")   # same answer for "not yours" and "not found"


@mcp.tool(name="list_my_orders", annotations=READ_ONLY)
def list_my_orders() -> list[OrderSummary]:
    """List the signed-in customer's orders as structured data."""
    return [OrderSummary(id=o["id"], item=o["item"], total=o["total"], status=o["status"]) for o in ORDERS if o["customer"] == SIGNED_IN_CUSTOMER]


@mcp.resource("orders://policy/returns", name="returns_policy", mime_type="text/plain")
def returns_policy() -> str:
    """The shop's returns policy (made up)."""
    return "Items can be returned within 30 days of delivery. Refunds go to the original payment method."


@mcp.prompt(name="explain_order")
def explain_order(order_id: str) -> str:
    """Ask the assistant to explain an order's status in plain words."""
    return f"Use the get_order_status tool for order {order_id}, then explain the status to the customer in one friendly sentence."


if __name__ == "__main__":
    mcp.run()   # stdio: stdout carries only MCP messages, so never print() here
    print("orders-demo: stopped cleanly", file=sys.stderr)
```

What each part does:

- `MCPServer("orders-demo")` creates the server. The SDK handles discovery, the JSON-RPC messages and the protocol version.
- `@mcp.tool()` turns a function into a tool. The type hint `order_id: str` becomes the **input schema** (with `order_id` required), and the docstring becomes the description the model reads.
- `ToolAnnotations(read_only_hint=True, idempotent_hint=True)` tells the host that the tools only read data and can be repeated safely. These are hints for the host, not a security control.
- `raise ToolError(...)` returns a **tool error**: a normal result with `is_error` set, whose message the model can read and act on. Any other exception is hidden from the client and reported only as "Error executing tool", so nothing internal leaks.
- `list_my_orders` returns a list of `OrderSummary` models. From the return type the SDK builds an **output schema** and sends a **structured result** (JSON data the app can use directly) beside the text. A list is wrapped as `{"result": [...]}`.
- `@mcp.resource()` offers read-only data at an address, and `@mcp.prompt()` offers a ready-made instruction the person can choose.
- `mcp.run()` serves over stdio. Standard output carries only MCP messages, so the server must never `print()` to it; the last line goes to standard error.

## Step 2: Connect with the SDK client

The test client starts the server as a child program, exactly as an AI app would, and passes the signed-in customer in the environment. The server's standard error goes to a temporary file, so the client can later check the "stopped cleanly" line.

```python test_client.py (connection)
def server(errlog, script="orders_server.py"):
    params = StdioServerParameters(command=sys.executable, args=[os.path.join(HERE, script)],
                                   env={**os.environ, "ORDERS_DEMO_CUSTOMER": "C-1"})   # the host says who is signed in
    return stdio_client(params, errlog=errlog)
```

`Client(...)` in its default mode "auto" first asks the server which protocol versions it supports (`server/discover`, revision 2026-07-28) and falls back to the older `initialize` handshake when a server does not know that request.

## Step 3: Call the tools, valid and invalid

```python test_client.py (tool calls)
            ok = await client.call_tool("get_order_status", {"order_id": "A-1001"})
            check("valid call", not ok.is_error, text(ok))

            other = await client.call_tool("get_order_status", {"order_id": "A-2002"})
            check("another customer's order", other.is_error, "tool error: " + text(other))

            bad = await client.call_tool("get_order_status", {"order_id": "1001"})
            check("invalid input", bad.is_error, "tool error: " + text(bad))

            listed = await client.call_tool("list_my_orders", {})
            items = (listed.structured_content or {}).get("result", [])
            check("structured result", not listed.is_error and len(items) == 2, "; ".join(f"{i['id']} {i['total']:.2f}" for i in items))

            missing = await client.call_tool("get_order_status", {})
            check("missing argument", missing.is_error, "tool error: " + text(missing).splitlines()[0])

            try:
                unknown = await client.call_tool("delete_order", {"order_id": "A-1001"})
                check("unknown tool", unknown.is_error, "tool error: " + text(unknown))
            except MCPError as e:
                check("unknown tool", True, f"protocol error {e.error.code}: {e.error.message}")
```

Note what is checked: a tool error is a result with `is_error` true, so the client reads it like any other result. An unknown tool can come back as a tool error (as with this SDK) or as a protocol error, depending on the SDK; the client handles both.

## Step 4: Shutdown and an older-protocol client

```python test_client.py (shutdown and compatibility)
        # Leaving "async with" closes the server's stdin; the server stops and writes its last line to stderr.
        errlog.seek(0)
        stopped = "stopped cleanly" in errlog.read()
        check("shutdown", stopped, "server stopped cleanly" if stopped else "no stop message")

        # Compatibility: a client that uses the older initialize handshake (revision 2025-11-25 and earlier).
        async with Client(server(errlog), mode="legacy") as legacy:
            r = await legacy.call_tool("get_order_status", {"order_id": "A-1002"})
            check("older protocol client", legacy.protocol_version == "2025-11-25" and not r.is_error, f"protocol {legacy.protocol_version}, {text(r)}")
```

`mode="legacy"` forces the `initialize` handshake of revision 2025-11-25 and earlier. The same server answered it, so older MCP hosts can use it too.

## Step 5: Run it and read the result

Run `.venv\Scripts\python test_client.py`. This is the real output of the run on 2026-12-17; two runs and a run from a fresh virtual environment printed exactly the same lines:

```text Output of examples/mcp-server-python (test_client.py, 2026-12-17)
PASS  connect: server orders-demo, protocol 2026-07-28
PASS  tools/list: get_order_status, list_my_orders
PASS  input schema: get_order_status requires order_id
PASS  valid call: Order A-1001: shipped, arriving tomorrow
PASS  another customer's order: tool error: Error executing tool get_order_status: no order A-2002 for the signed-in customer
PASS  invalid input: tool error: Error executing tool get_order_status: order_id must look like A-1234
PASS  structured result: A-1001 9.99; A-1002 34.50
PASS  missing argument: tool error: Error executing tool get_order_status: 1 validation error for get_order_statusArguments
PASS  unknown tool: tool error: Unknown tool: delete_order
PASS  resources: returns_policy: Items can be returned within 30 days of delivery. Refunds go to the original payment method.
PASS  prompts: explain_order: Use the get_order_status tool for order A-1002, then explain the status to the customer in one friendly sentence.
PASS  shutdown: server stopped cleanly
PASS  older protocol client: protocol 2025-11-25, Order A-1002: being packed
All checks passed.
```

## How the messages flow

```diagram flow One tool call through the Python server
note: The SDK does the JSON-RPC work in the two SDK steps; your code is the tool function.
- AI app (client) | Sends tools/call get_order_status with order_id A-1001 | input
- SDK server | Reads the JSON line, checks the arguments against the schema | process
- Your tool function | Checks the format and the signed-in customer, reads the order | model
- SDK server | Wraps the return value or ToolError as a result | process
- AI app (client) | Gives the text, or the tool error, to the model | output
```

```anim The Python order server answers three requests
actor: AI app | MCP client inside
actor: SDK server | JSON-RPC over stdio
actor: Tool function | your Python code
scenario: Valid order | the tool returns the status | ok
step: AI app -> SDK server | tools/call A-1001 | The request uses protocol version 2026-07-28.
step: SDK server -> Tool function | get_order_status("A-1001") | The SDK checks the arguments against the input schema first.
step: Tool function -> Tool function | Check format and customer | A-1001 matches A-1234 and belongs to C-1.
step: Tool function -> SDK server | "Order A-1001: shipped, arriving tomorrow" | The function simply returns a string.
step: SDK server -> AI app | Result, is_error false | One JSON line on standard output.
scenario: Bad input | ToolError becomes a tool error | warn
step: AI app -> SDK server | tools/call 1001 | The model left out the A- prefix.
step: SDK server -> Tool function | get_order_status("1001") | The type is right, so the function runs.
step: Tool function -> SDK server | raise ToolError | "order_id must look like A-1234".
step: SDK server -> AI app | Result, is_error true | The model can read the message and try again with A-1001.
scenario: Missing argument | the schema check stops it | bad
step: AI app -> SDK server | tools/call with no order_id | The required argument is missing.
step: SDK server -> AI app | Result, is_error true | A validation error; the tool function never runs.
note: Made-up orders; message fields are shortened.
```

## Python and C# side by side

Both tutorials build the same server and run the same 13 checks. The business results (order status, refusals, structured totals, resource and prompt text, both protocol versions) were the same in both runs on 2026-12-17. The differences come from the SDKs:

| Topic | Python SDK (mcp 2.3.0) | C# SDK (ModelContextProtocol 2.4.1) |
| --- | --- | --- |
| Declare a tool | `@mcp.tool()` on a function | `[McpServerTool]` on a method of a `[McpServerToolType]` class |
| Argument name in the schema | `order_id` (the parameter name) | `orderId` (camelCase) |
| Error the model can read | `raise ToolError("...")` | `throw new McpException("...")` |
| Prefix on that message | "Error executing tool get_order_status: ..." | "An error occurred invoking 'get_order_status': ..." |
| Missing required argument | Checked against the schema before the function runs | Reported as a tool error with no details |
| Unknown tool | A tool error: "Unknown tool: delete_order" | A protocol error -32602 |
| Structured result | A list is wrapped as `{"result": [...]}` | The array is sent as it is |
| Start over stdio | `mcp.run()` | `AddMcpServer().WithStdioServerTransport()` in a .NET host |
| Isolated, pinned install | venv and `mcp==2.3.0` | Project file with `Version="2.4.1"` |

Choose the language your team and your AI app already use: an MCP host can talk to either server, because both speak the same protocol.

## Streamable HTTP and the older handshake

- **Streamable HTTP:** to share the server with several people or run it on a server, call `mcp.run(transport="streamable-http")` instead of stdio. The client then sends each message as an HTTP POST to one address, and you must protect it with authorization (the specification uses OAuth 2.1); read the [MCP transports specification](source:mcp-transports) first. This guide stays with stdio, which runs only on your own machine. Streamable HTTP was not run for this guide.
- **Older protocol revisions:** before 2026-07-28, every connection started with an `initialize` request and the server kept a session. The 2.3.0 client tries 2026-07-28 first and falls back to the handshake; the last check shows the server answering a client that uses only the handshake.

## Use it from an AI app

An MCP host that supports stdio servers needs three things: the command, its arguments and the environment. For this example the command is the full path of the venv's Python (`.venv\Scripts\python.exe`), the argument is the full path of `orders_server.py`, and the environment sets `ORDERS_DEMO_CUSTOMER`. Where you type them depends on the app; check its own MCP documentation. To try the server by hand with a visual tool, the [MCP Inspector](source:mcp-inspector) can start it with the same command.

## Security checklist

- Take identity and permissions from the host or the sign-in, never from tool arguments.
- Check every input yourself: the schema checks types and required fields, not business rules such as the order format.
- Return the same error for "not yours" and "not found", so the model cannot probe other customers' orders.
- Put secrets in environment variables, never in tool descriptions, results or the code.
- Mark tools that change data (`destructive_hint=True`; on the wire it is `destructiveHint`) and let the host ask the person before they run.
- A stdio server runs with the rights of the person who starts it: give it access only to what it needs.
- Pin the SDK version and update it on purpose, after checking its release notes and a vulnerability database.

## Troubleshooting

| What you see | Likely cause | Fix |
| --- | --- | --- |
| The client hangs or reports invalid JSON | Something writes to standard output | Remove `print()` from the server, or print with `file=sys.stderr` |
| `ModuleNotFoundError: No module named 'mcp'` | The command used the system Python, not the venv | Run `.venv\Scripts\python` (or `.venv/bin/python`) by its path |
| pip says no matching version | Python is older than 3.10 | Install Python 3.10 or newer and create the venv again |
| Tool error "Error executing tool" with no details | An exception other than `ToolError` was raised | Raise `ToolError` with a safe message for errors the model should see |
| Every order is "not found" | `ORDERS_DEMO_CUSTOMER` is not set, so the customer is "nobody" | Set it in the client's `env` or the host's server settings |

## What to read next

- [Build your first MCP server in C# and .NET](tutorial:mcp-server-csharp): the same server and tests with the C# SDK.
- [MCP explained](lesson:app-mcp): the protocol message by message, with its simulation.
- [AI frameworks and MCP](lesson:app-frameworks): where MCP fits beside other agent frameworks.
- [Tools and agents with human approval](lesson:app-agents) and [AI security](lesson:app-security): approval gates and prompt injection.
