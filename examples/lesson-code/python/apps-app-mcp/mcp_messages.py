# From lesson 'app-mcp' (apps). Code status: Python executed 2026-12-17 (examples/mcp-basics/mcp_messages.py, standard library only); the MCP Python SDK server sample was run with the official SDK client (mcp 2.3.0) in an isolated virtual environment on 2026-12-17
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
