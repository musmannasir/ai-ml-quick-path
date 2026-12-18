# Build your first MCP server in Python (tutorial mcp-server-python): the test client.
# Uses the official SDK client to start orders_server.py over stdio and check every feature, like an AI app would.
# The same checks as the C# tutorial's TestClient.cs, so the two outputs can be compared line by line.
import asyncio
import os
import sys
import tempfile

from mcp import Client
from mcp.client.stdio import StdioServerParameters, stdio_client
from mcp.shared.exceptions import MCPError
from mcp.types import TextContent, TextResourceContents

HERE = os.path.dirname(os.path.abspath(__file__))
failures = 0


def check(name, ok, detail):
    global failures
    print(f"{'PASS' if ok else 'FAIL'}  {name}: {detail}")
    if not ok:
        failures += 1


def text(result):
    return " ".join(c.text for c in result.content if isinstance(c, TextContent))


def server(errlog, script="orders_server.py"):
    params = StdioServerParameters(command=sys.executable, args=[os.path.join(HERE, script)],
                                   env={**os.environ, "ORDERS_DEMO_CUSTOMER": "C-1"})   # the host says who is signed in
    return stdio_client(params, errlog=errlog)


async def main():
    with tempfile.TemporaryFile("w+", encoding="utf-8") as errlog:
        async with Client(server(errlog)) as client:   # mode "auto": tries 2026-07-28, falls back to the handshake
            info = client.server_info
            check("connect", info is not None and info.name == "orders-demo", f"server {info.name}, protocol {client.protocol_version}")

            tools = (await client.list_tools()).tools
            check("tools/list", len(tools) == 2, ", ".join(sorted(t.name for t in tools)))
            status = next(t for t in tools if t.name == "get_order_status")
            check("input schema", status.input_schema.get("required") == ["order_id"], "get_order_status requires " + ", ".join(status.input_schema.get("required", [])))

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

            resources = (await client.list_resources()).resources
            policy = await client.read_resource("orders://policy/returns")
            policy_text = next(c.text for c in policy.contents if isinstance(c, TextResourceContents))
            check("resources", len(resources) == 1 and policy_text.startswith("Items can be returned"), f"{resources[0].name}: {policy_text}")

            prompts = (await client.list_prompts()).prompts
            prompt = await client.get_prompt("explain_order", {"order_id": "A-1002"})
            prompt_text = prompt.messages[0].content.text if isinstance(prompt.messages[0].content, TextContent) else ""
            check("prompts", len(prompts) == 1 and "A-1002" in prompt_text, f"{prompts[0].name}: {prompt_text}")

        # Leaving "async with" closes the server's stdin; the server stops and writes its last line to stderr.
        errlog.seek(0)
        stopped = "stopped cleanly" in errlog.read()
        check("shutdown", stopped, "server stopped cleanly" if stopped else "no stop message")

        # Compatibility: a client that uses the older initialize handshake (revision 2025-11-25 and earlier).
        async with Client(server(errlog), mode="legacy") as legacy:
            r = await legacy.call_tool("get_order_status", {"order_id": "A-1002"})
            check("older protocol client", legacy.protocol_version == "2025-11-25" and not r.is_error, f"protocol {legacy.protocol_version}, {text(r)}")

    print("All checks passed." if failures == 0 else f"{failures} checks failed.")
    return 0 if failures == 0 else 1


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
