// Build your first MCP server in C# and .NET (tutorial mcp-server-csharp). One project, two roles:
//   dotnet run -- --server   runs the MCP server over stdio (this is what an AI app such as an editor starts);
//   dotnet run               runs the test client, which starts this same program as a server and checks it.
// All orders and customers are made up. No model, account, network or paid API is used.
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

if (args.Contains("--server"))
{
    var builder = Host.CreateApplicationBuilder(args);
    // stdout carries only MCP messages, so every log line goes to stderr.
    builder.Logging.ClearProviders();
    builder.Logging.AddConsole(o => o.LogToStandardErrorThreshold = LogLevel.Trace);
    builder.Logging.SetMinimumLevel(LogLevel.Warning);
    builder.Services.AddSingleton(OrderStore.FromEnvironment());   // who is signed in comes from the host, not the model
    builder.Services
        .AddMcpServer(o => o.ServerInfo = new() { Name = "orders-demo", Version = "1.0.0" })
        .WithStdioServerTransport()
        .WithTools<OrderTools>()
        .WithResources<OrderResources>()
        .WithPrompts<OrderPrompts>();
    var app = builder.Build();
    app.Services.GetRequiredService<IHostApplicationLifetime>().ApplicationStopped.Register(() => Console.Error.WriteLine("orders-demo: stopped cleanly"));
    await app.RunAsync();
}
else
{
    return await TestClient.RunAsync();
}
return 0;
