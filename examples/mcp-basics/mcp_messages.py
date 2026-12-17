# A tiny, made-up MCP exchange that follows the 2026-07-28 revision of the Model Context Protocol:
# there is no handshake, and every request carries its protocol version and client capabilities in "_meta".
# Standard library only. The "server" runs in the same process, so no SDK, network, account or model is needed.
# The C# twin (dotnet/Program.cs) prints exactly the same lines; scripts/verify-code.mjs compares them.
# All orders and customers are made up.
import json
import re

VERSION_KEY = "io.modelcontextprotocol/protocolVersion"
CLIENT_INFO_KEY = "io.modelcontextprotocol/clientInfo"
CAPS_KEY = "io.modelcontextprotocol/clientCapabilities"
SERVER_INFO_KEY = "io.modelcontextprotocol/serverInfo"

ORDERS = {"A-1001": ("C-1", "shipped, arriving tomorrow"), "A-1002": ("C-1", "being packed"), "A-2002": ("C-2", "delivered")}
TOOL = {
    "name": "get_order_status",
    "description": "Return the delivery status of one of the signed-in customer's orders.",
    "inputSchema": {"type": "object",
                    "properties": {"order_id": {"type": "string", "description": "Order number such as A-1001"}},
                    "required": ["order_id"]},
}


def compact(obj):
    return json.dumps(obj, separators=(",", ":"))


def tool_text(text, is_error):
    return {"content": [{"type": "text", "text": text}], "isError": is_error}


class OrderServer:
    """Answers one JSON-RPC request at a time and keeps no session: everything it needs is in the request."""
    supported = ["2026-07-28"]

    def __init__(self, customer):
        # In a real server the customer comes from the verified sign-in token, never from the model or the request text.
        self.customer = customer

    def handle(self, text):
        req = json.loads(text)
        rid, method, params = req["id"], req["method"], req.get("params", {})
        meta = params.get("_meta", {})
        for key in (VERSION_KEY, CAPS_KEY):
            if key not in meta:
                return self.error(rid, -32602, "Missing required _meta field: " + key)
        if meta[VERSION_KEY] not in self.supported:
            return self.error(rid, -32022, "Unsupported protocol version",
                              {"supported": self.supported, "requested": meta[VERSION_KEY]})
        if method == "server/discover":
            return self.result(rid, {"supportedVersions": self.supported, "capabilities": {"tools": {}},
                                     "ttlMs": 3600000, "cacheScope": "public"})
        if method == "tools/list":
            return self.result(rid, {"tools": [TOOL], "ttlMs": 300000, "cacheScope": "public"})
        if method == "tools/call":
            if params.get("name") != TOOL["name"]:
                return self.error(rid, -32602, "Unknown tool: " + str(params.get("name")))
            return self.result(rid, self.call_tool(params.get("arguments", {})))
        return self.error(rid, -32601, "Method not found: " + method)

    def call_tool(self, args):
        order_id = str(args.get("order_id", ""))
        if not re.fullmatch(r"A-\d{4}", order_id):
            return tool_text("order_id must look like A-1234", True)
        if order_id not in ORDERS:
            return tool_text("no order " + order_id, True)
        owner, status = ORDERS[order_id]
        if owner != self.customer:
            return tool_text("not allowed: order " + order_id + " belongs to another customer", True)
        return tool_text("Order " + order_id + ": " + status, False)

    def result(self, rid, body):
        body = {"resultType": "complete", **body, "_meta": {SERVER_INFO_KEY: {"name": "orders-demo", "version": "1.0.0"}}}
        return compact({"jsonrpc": "2.0", "id": rid, "result": body})

    def error(self, rid, code, message, data=None):
        err = {"code": code, "message": message}
        if data is not None:
            err["data"] = data
        return compact({"jsonrpc": "2.0", "id": rid, "error": err})


class Client:
    def __init__(self, server, version):
        self.server, self.version, self.next_id = server, version, 1

    def request(self, method, params=None, with_meta=True):
        params = dict(params or {})
        if with_meta:
            params["_meta"] = {VERSION_KEY: self.version,
                               CLIENT_INFO_KEY: {"name": "lesson-client", "version": "1.0.0"}, CAPS_KEY: {}}
        text = compact({"jsonrpc": "2.0", "id": self.next_id, "method": method, "params": params})
        self.next_id += 1
        reply = self.server.handle(text)
        return text, reply


def describe(reply):
    if "error" in reply:
        e = reply["error"]
        extra = "; supported: " + ", ".join(e["data"]["supported"]) if "data" in e else ""
        return "protocol error %d %s%s" % (e["code"], e["message"], extra)
    r = reply["result"]
    if "supportedVersions" in r:
        return "ok: versions %s, capabilities %s, server %s %s" % (
            ", ".join(r["supportedVersions"]), ", ".join(r["capabilities"]),
            r["_meta"][SERVER_INFO_KEY]["name"], r["_meta"][SERVER_INFO_KEY]["version"])
    if "tools" in r:
        t = r["tools"][0]
        return "%d tool: %s(%s)" % (len(r["tools"]), t["name"], ", ".join(t["inputSchema"]["required"]))
    return ("tool error: " if r["isError"] else "result: ") + r["content"][0]["text"]


def main():
    server = OrderServer("C-1")
    client = Client(server, "2099-01-01")   # a made-up newer version that this server does not know
    my_versions = ["2099-01-01", "2026-07-28"]
    counts = {"protocol": 0, "tool": 0, "complete": 0}
    kept = {}

    steps = [
        ("server/discover", "server/discover", None, True),
        ("server/discover (retry)", "server/discover", None, True),
        ("tools/list", "tools/list", None, True),
        ("tools/call A-1001", "tools/call", {"name": "get_order_status", "arguments": {"order_id": "A-1001"}}, True),
        ("tools/call A-2002", "tools/call", {"name": "get_order_status", "arguments": {"order_id": "A-2002"}}, True),
        ("tools/call 1001", "tools/call", {"name": "get_order_status", "arguments": {"order_id": "1001"}}, True),
        ("tools/call delete_order", "tools/call", {"name": "delete_order", "arguments": {"order_id": "A-1001"}}, True),
        ("tools/list without _meta", "tools/list", None, False),
    ]
    print("client prefers %s; server supports %s" % (client.version, ", ".join(server.supported)))
    for n, (label, method, params, with_meta) in enumerate(steps, 1):
        sent, reply_text = client.request(method, params, with_meta)
        reply = json.loads(reply_text)
        print("%d. %-26s %-12s -> %s" % (n, label, ("v" + client.version) if with_meta else "no _meta", describe(reply)))
        if "error" in reply:
            counts["protocol"] += 1
            if reply["error"]["code"] == -32022:   # pick a version both sides support, then retry
                client.version = next(v for v in my_versions if v in reply["error"]["data"]["supported"])
        elif reply["result"].get("isError"):
            counts["tool"] += 1
        else:
            counts["complete"] += 1
        if n == 4:
            kept = {"sent": sent, "reply": reply_text}
    print("%d requests: %d complete, %d tool errors (the model can read and fix these), %d protocol errors"
          % (len(steps), counts["complete"], counts["tool"], counts["protocol"]))
    print("state the server kept between requests: none")
    print("request 4 as sent: " + kept["sent"])
    print("reply 4 as received: " + kept["reply"])


if __name__ == "__main__":
    main()
