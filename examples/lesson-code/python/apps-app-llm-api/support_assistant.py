# From lesson 'app-llm-api' (apps). Code status: Python validator executed 2026-11-02 (examples/llm-summarizer/python, offline mode and 4 unit tests); support assistant executed 2026-12-18 (examples/support-assistant, simulated model, 20 of 20 checks, C# twin output identical); live model calls not run (no API key)
def business_problem(reply, customer):
    if reply.clarification_required and (reply.order_id is not None or reply.next_action != NextAction.ASK_FOR_ORDER_ID):
        return "retry", "clarification_required needs order_id null and next_action ask_for_order_id"
    if reply.order_id is None:
        return ("retry", "order_status given without order_id") if reply.order_status is not None else (None, None)
    owner, status, _ = ORDERS.get(reply.order_id, (None, None, None))
    if owner != customer:   # not found and not yours get the same answer, so nothing leaks
        return "not_on_account", "order %s is not on the signed-in account" % reply.order_id
    if reply.order_status is None or reply.order_status.value != status:
        return "untrusted", "order_status %s does not match the order record (%s)" % (
            reply.order_status.value if reply.order_status else "null", status)
    return None, None
