using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Poc.Api.Features.Host;

namespace Poc.Api.Tests;

public sealed class HostEndpointTests
{
    private sealed class FakeModerator : IRoomModerator
    {
        public List<string> Calls { get; } = [];
        public Task ApplyAsync(string room, HostAction action, string? identity) { Calls.Add($"{action} {identity}"); return Task.CompletedTask; }
    }

    private static (HttpClient Client, FakeModerator Moderator) Create()
    {
        var moderator = new FakeModerator();
        var factory = new WebApplicationFactory<Program>().WithWebHostBuilder(b =>
        {
            b.UseEnvironment("Testing");
            b.UseSetting("LIVEKIT_URL", "wss://test.livekit.cloud");
            b.UseSetting("LIVEKIT_API_KEY", "APItest");
            b.UseSetting("LIVEKIT_API_SECRET", "test-secret-that-is-at-least-32-bytes-long");
            b.ConfigureTestServices(s => s.AddSingleton<IRoomModerator>(moderator));
        });
        return (factory.CreateClient(), moderator);
    }

    private static async Task<(string Room, string HostKey)> NewRoom(HttpClient client)
    {
        var body = await (await client.PostAsync("/api/rooms", null)).Content.ReadFromJsonAsync<JsonElement>();
        return (body.GetProperty("room").GetString()!, body.GetProperty("hostKey").GetString()!);
    }

    [Fact]
    public async Task The_host_can_manage_people()
    {
        var (client, moderator) = Create();
        var (room, hostKey) = await NewRoom(client);

        foreach (var (action, identity) in new[] { ("mute-mic", "u_1"), ("remove", "u_2"), ("mute-all", null), ("end", null) })
        {
            var response = await client.PostAsJsonAsync("/api/host", new { room, hostKey, action, identity });
            Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        }
        Assert.Equal(["MuteMic u_1", "Remove u_2", "MuteAll ", "End "], moderator.Calls);
    }

    [Fact]
    public async Task Refuses_anyone_without_that_rooms_host_key()
    {
        var (client, moderator) = Create();
        var (_, keyOfAnotherRoom) = await NewRoom(client);

        foreach (var hostKey in new[] { null, "", keyOfAnotherRoom })
        {
            var response = await client.PostAsJsonAsync("/api/host", new { room = "hop-nhom", hostKey, action = "end" });
            Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        }
        Assert.Empty(moderator.Calls);
    }

    [Theory]
    [InlineData("unmute-mic", "u_1")]
    [InlineData("5", "u_1")]
    [InlineData(null, "u_1")]
    [InlineData("remove", null)]
    public async Task Rejects_unknown_actions_and_missing_people(string? action, string? identity)
    {
        var (client, moderator) = Create();
        var (room, hostKey) = await NewRoom(client);

        var response = await client.PostAsJsonAsync("/api/host", new { room, hostKey, action, identity });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Empty(moderator.Calls);
    }

    [Fact]
    public async Task Only_the_host_gets_a_host_identity()
    {
        var (client, _) = Create();
        var (room, hostKey) = await NewRoom(client);

        async Task<string> Identity(string? key)
        {
            var response = await client.PostAsJsonAsync("/api/token", new { room, displayName = "An", hostKey = key });
            return (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("identity").GetString()!;
        }

        Assert.StartsWith("h_", await Identity(hostKey));
        Assert.StartsWith("u_", await Identity(null));
        Assert.StartsWith("u_", await Identity("sai"));
    }
}
