using System.ComponentModel;
using ModelContextProtocol.Server;

[McpServerResourceType]
public sealed class OrderResources
{
    // A resource is read-only context that the host app chooses to attach, such as a policy text.
    [McpServerResource(UriTemplate = "orders://policy/returns", Name = "returns_policy", MimeType = "text/plain")]
    [Description("The shop's returns policy (made up).")]
    public static string ReturnsPolicy() => "Items can be returned within 30 days of delivery. Refunds go to the original payment method.";
}
