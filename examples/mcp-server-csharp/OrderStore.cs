// Made-up, deterministic sample data and the one place that knows who is signed in.
public sealed record Order(string Id, string CustomerId, string Item, decimal Total, string Status);

public sealed class OrderStore(string signedInCustomer)
{
    public string SignedInCustomer { get; } = signedInCustomer;

    public IReadOnlyList<Order> Orders { get; } =
    [
        new("A-1001", "C-1", "USB-C cable", 9.99m, "shipped, arriving tomorrow"),
        new("A-1002", "C-1", "Laptop stand", 34.50m, "being packed"),
        new("A-2002", "C-2", "Desk lamp", 22.00m, "delivered"),
    ];

    // A real server reads the customer from the verified sign-in token of the connection.
    // Here the host passes it in an environment variable when it starts the server.
    public static OrderStore FromEnvironment() =>
        new(Environment.GetEnvironmentVariable("ORDERS_DEMO_CUSTOMER") is { Length: > 0 } c ? c : "nobody");
}
