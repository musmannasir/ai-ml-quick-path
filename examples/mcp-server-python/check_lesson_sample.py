# Runs an MCP server program from a lesson with the official SDK client: lists its tools, makes one valid call and reports
# what a call for another customer's order returns.
# Used by scripts/verify-code.mjs for lesson blocks that import the mcp package (they need the virtual environment).
# Usage: .venv\Scripts\python check_lesson_sample.py <path to server.py>
#        .venv\Scripts\python check_lesson_sample.py --dotnet <built C# project folder>   (C# SDK sample; argument orderId)
import asyncio
import sys

from mcp import Client
from mcp.client.stdio import StdioServerParameters
from mcp.types import TextContent


async def main(args):
    if args[0] == "--dotnet":
        params, key = StdioServerParameters(command="dotnet", args=["run", "--no-build", "--project", args[1]]), "orderId"
    else:
        params, key = StdioServerParameters(command=sys.executable, args=[args[0]]), "order_id"
    async with Client(params) as client:
        tools = [t.name for t in (await client.list_tools()).tools]
        ok = await client.call_tool("get_order_status", {key: "A-1001"})
        refused = await client.call_tool("get_order_status", {key: "A-2002"})
        say = lambda r: " ".join(c.text for c in r.content if isinstance(c, TextContent))
        print(f"protocol {client.protocol_version}; tools: {', '.join(tools)}")
        print(f"A-1001 -> {say(ok)}")
        print(f"A-2002 -> {'tool error: ' if refused.is_error else 'result: '}{say(refused)}")
        # Pass: the server connects, lists its tools and answers the valid call. The second call is reported as observed,
        # because some lesson stand-ins answer every order the same way.
        return 0 if (tools and not ok.is_error) else 1


if __name__ == "__main__":
    sys.exit(asyncio.run(main(sys.argv[1:])))
