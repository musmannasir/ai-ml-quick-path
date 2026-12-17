# From lesson 'app-mcp' (apps). Code status: Python executed 2026-12-17 (examples/mcp-basics/mcp_messages.py, standard library only); the MCP Python SDK server sample was run with the official SDK client (mcp 2.3.0) in an isolated virtual environment on 2026-12-17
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
