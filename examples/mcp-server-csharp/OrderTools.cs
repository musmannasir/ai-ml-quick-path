using System.ComponentModel;
using System.Text.RegularExpressions;
using ModelContextProtocol;
using ModelContextProtocol.Server;

[McpServerToolType]
public sealed partial class OrderTools(OrderStore store)
{
    [GeneratedRegex(@"^A-\d{4}$")]
    private static partial Regex OrderIdFormat();

    [McpServerTool(Name = "get_order_status", ReadOnly = true, Idempotent = true)]
    [Description("Return the delivery status of one of the signed-in customer's orders.")]
    public string GetOrderStatus([Description("Order number such as A-1001")] string orderId)
    {
        // The SDK does not enforce input rules at run time, so the tool checks its own input.
        // McpException becomes a tool error (isError: true) that the model can read and act on.
        if (!OrderIdFormat().IsMatch(orderId ?? ""))
            throw new McpException("orderId must look like A-1234");
        var order = store.Orders.FirstOrDefault(o => o.Id == orderId && o.CustomerId == store.SignedInCustomer)
            ?? throw new McpException($"no order {orderId} for the signed-in customer");   // same answer for "not yours" and "not found"
        return $"Order {order.Id}: {order.Status}";
    }

    [McpServerTool(Name = "list_my_orders", ReadOnly = true, Idempotent = true, UseStructuredContent = true)]
    [Description("List the signed-in customer's orders as structured data.")]
    public OrderSummary[] ListMyOrders() =>
        [.. store.Orders.Where(o => o.CustomerId == store.SignedInCustomer).Select(o => new OrderSummary(o.Id, o.Item, o.Total, o.Status))];
}

public sealed record OrderSummary(string Id, string Item, decimal Total, string Status);
