using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Poc.Api.Features.Agent;

namespace Poc.Api.Tests;

public sealed class AgentEndpointTests
{
    private sealed class FakeAgents : IAgentControl
    {
        public List<string> Calls { get; } = [];
        public Task InviteAsync(string room, string agentName) { Calls.Add($"invite {room} {agentName}"); return Task.CompletedTask; }
        public Task RemoveAsync(string room, string agentName) { Calls.Add($"remove {room} {agentName}"); return Task.CompletedTask; }
    }

    private static (HttpClient Client, FakeAgents Agents) Create(string? accessCode = null, string? assistantCode = null)
    {
        var agents = new FakeAgents();
        var factory = new WebApplicationFactory<Program>().WithWebHostBuilder(b =>
        {
            b.UseEnvironment("Testing");
            b.UseSetting("LIVEKIT_URL", "wss://test.livekit.cloud");
            b.UseSetting("LIVEKIT_API_KEY", "APItest");
            b.UseSetting("LIVEKIT_API_SECRET", "test-secret-that-is-at-least-32-bytes-long");
            if (accessCode is not null) b.UseSetting("ACCESS_CODE", accessCode);
            if (assistantCode is not null) b.UseSetting("ASSISTANT_CODE", assistantCode);
            b.ConfigureTestServices(s => s.AddSingleton<IAgentControl>(agents));
        });
        return (factory.CreateClient(), agents);
    }

    private static async Task<(string Room, string HostKey)> NewRoom(HttpClient client)
    {
        var body = await (await client.PostAsync("/api/rooms", null)).Content.ReadFromJsonAsync<JsonElement>();
        return (body.GetProperty("room").GetString()!, body.GetProperty("hostKey").GetString()!);
    }

    [Fact]
    public async Task The_host_invites_and_removes_the_agent()
    {
        var (client, agents) = Create();
        var (room, hostKey) = await NewRoom(client);

        var on = await client.PostAsJsonAsync("/api/agent", new { room, hostKey, on = true });
        var off = await client.PostAsJsonAsync("/api/agent", new { room, hostKey, on = false });

        Assert.Equal(HttpStatusCode.NoContent, on.StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, off.StatusCode);
        Assert.Equal([$"invite {room} meetly-poc", $"remove {room} meetly-poc"], agents.Calls);
    }

    [Fact]
    public async Task Refuses_anyone_without_that_rooms_host_key()
    {
        var (client, agents) = Create();
        var (_, keyOfAnotherRoom) = await NewRoom(client);

        foreach (var hostKey in new[] { null, "", keyOfAnotherRoom })
        {
            var response = await client.PostAsJsonAsync("/api/agent", new { room = "hop-nhom", hostKey, on = true });
            Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        }
        Assert.Empty(agents.Calls);
    }

    [Fact]
    public async Task Inviting_needs_the_activation_code_but_removing_does_not()
    {
        var (client, agents) = Create(assistantCode: "kich-hoat");
        var (room, hostKey) = await NewRoom(client);
        Task<HttpResponseMessage> Send(bool on, string? assistantCode) =>
            client.PostAsJsonAsync("/api/agent", new { room, hostKey, on, assistantCode });

        Assert.Equal(HttpStatusCode.PreconditionRequired, (await Send(true, null)).StatusCode);
        Assert.Equal(HttpStatusCode.PreconditionRequired, (await Send(true, "sai")).StatusCode);
        Assert.Empty(agents.Calls);
        Assert.Equal(HttpStatusCode.NoContent, (await Send(true, "kich-hoat")).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await Send(false, null)).StatusCode);
        Assert.Equal(2, agents.Calls.Count);
    }

    [Fact]
    public async Task Still_requires_the_access_code()
    {
        var (client, agents) = Create("ma-dung");
        var (room, hostKey) = await NewRoom(client);

        var response = await client.PostAsJsonAsync("/api/agent", new { room, hostKey, on = true });

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        Assert.Empty(agents.Calls);
    }
}
