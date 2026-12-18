using System.ComponentModel;
using Microsoft.Extensions.AI;
using ModelContextProtocol.Server;

[McpServerPromptType]
public sealed class OrderPrompts
{
    // A prompt is a ready-made instruction the person picks, for example from a slash-command menu.
    [McpServerPrompt(Name = "explain_order")]
    [Description("Ask the assistant to explain an order's status in plain words.")]
    public static ChatMessage ExplainOrder([Description("Order number such as A-1001")] string orderId) =>
        new(ChatRole.User, $"Use the get_order_status tool for order {orderId}, then explain the status to the customer in one friendly sentence.");
}
