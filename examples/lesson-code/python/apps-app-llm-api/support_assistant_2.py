# From lesson 'app-llm-api' (apps). Code status: Python validator executed 2026-11-02 (examples/llm-summarizer/python, offline mode and 4 unit tests); support assistant executed 2026-12-18 (examples/support-assistant, simulated model, 20 of 20 checks, C# twin output identical); live model calls not run (no API key)
def trimmed(self, question):
    """Drops the oldest user and assistant pair until system + history + question + answer and retry budgets fit."""
    def total():
        return request_size([self.system] + self.history + [{"content": question}]) + RETRY_BUDGET
    while self.history and total() > CONTEXT_LIMIT:
        del self.history[:2]
        self.dropped += 2
    return total()
