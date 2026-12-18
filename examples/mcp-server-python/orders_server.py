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
