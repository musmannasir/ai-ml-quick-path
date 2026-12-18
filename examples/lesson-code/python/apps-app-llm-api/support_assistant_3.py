# From lesson 'app-llm-api' (apps). Code status: Python validator executed 2026-11-02 (examples/llm-summarizer/python, offline mode and 4 unit tests); support assistant executed 2026-12-18 (examples/support-assistant, simulated model, 20 of 20 checks, C# twin output identical); live model calls not run (no API key)
def record_text(intent, oid):
    """The customer-facing sentence, built from the shop's own order record (never from model text)."""
    _, status, eta = ORDERS[oid]
    if intent == Intent.DELIVERY_DATE:
        return ("Order %s is %s and should arrive on %s." % (oid, status, eta) if eta
                else "Order %s is %s, so there is no delivery date yet." % (oid, status))
    return "Order %s has been %s." % (oid, status) if status == "shipped" else "Order %s is %s." % (oid, status)
