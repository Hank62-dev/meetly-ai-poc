using System.Net;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;

namespace Poc.Api.Tests;

public sealed class TokenEndpointTests
{
    private static readonly string Room = Poc.Api.Features.Room.RoomCode.Sign("hopnhom", "test-secret-that-is-at-least-32-bytes-long");

    private static HttpClient CreateClient(params (string Key, string Value)[] settings)
    {
        var factory = new WebApplicationFactory<Program>().WithWebHostBuilder(b =>
        {
            b.UseEnvironment("Testing"); // không đọc .env thật
            b.UseSetting("LIVEKIT_URL", "wss://test.livekit.cloud");
            b.UseSetting("LIVEKIT_API_KEY", "APItest");
            b.UseSetting("LIVEKIT_API_SECRET", "test-secret-that-is-at-least-32-bytes-long");
            foreach (var (key, value) in settings)
                b.UseSetting(key, value);
        });
        return factory.CreateClient();
    }

    private static Task<HttpResponseMessage> Request(HttpClient client, string? room, string? displayName) =>
        client.PostAsJsonAsync("/api/token", new { room, displayName });

    private static JsonElement Claims(string jwt)
    {
        var part = jwt.Split('.')[1].Replace('-', '+').Replace('_', '/');
        part = part.PadRight(part.Length + (4 - part.Length % 4) % 4, '=');
        return JsonDocument.Parse(Encoding.UTF8.GetString(Convert.FromBase64String(part))).RootElement;
    }

    [Fact]
    public async Task Issues_a_one_hour_token_limited_to_the_requested_room()
    {
        var response = await Request(CreateClient(), Room, "  Hằng Nguyễn  ");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("wss://test.livekit.cloud", body.GetProperty("url").GetString());

        var claims = Claims(body.GetProperty("token").GetString()!);
        Assert.Equal("Hằng Nguyễn", claims.GetProperty("name").GetString());
        Assert.Equal(body.GetProperty("identity").GetString(), claims.GetProperty("sub").GetString());
        var video = claims.GetProperty("video");
        Assert.Equal(Room, video.GetProperty("room").GetString());
        Assert.True(video.GetProperty("roomJoin").GetBoolean());
        Assert.True(video.GetProperty("canUpdateOwnMetadata").GetBoolean());
        Assert.False(video.TryGetProperty("roomAdmin", out var admin) && admin.GetBoolean());
        var lifetime = claims.GetProperty("exp").GetInt64() - DateTimeOffset.UtcNow.ToUnixTimeSeconds();
        Assert.InRange(lifetime, 3500, 3600);
    }

    [Fact]
    public async Task Does_not_bring_the_agent_in_by_itself()
    {
        var body = await (await Request(CreateClient(), Room, "An")).Content.ReadFromJsonAsync<JsonElement>();

        Assert.False(Claims(body.GetProperty("token").GetString()!).TryGetProperty("roomConfig", out _));
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("sai-ma")]
    public async Task Refuses_a_token_without_the_right_access_code(string? accessCode)
    {
        var client = CreateClient(("ACCESS_CODE", "ma-dung"));

        var response = await client.PostAsJsonAsync("/api/token", new { room = Room, displayName = "An", accessCode });

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Issues_a_token_with_the_right_access_code()
    {
        var client = CreateClient(("ACCESS_CODE", "ma-dung"));

        var response = await client.PostAsJsonAsync(
            "/api/token", new { room = Room, displayName = "An", accessCode = "ma-dung" });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task Refuses_to_start_in_production_without_an_access_code()
    {
        var factory = new WebApplicationFactory<Program>().WithWebHostBuilder(b =>
        {
            b.UseEnvironment("Production");
            b.UseSetting("LIVEKIT_URL", "wss://test.livekit.cloud");
            b.UseSetting("LIVEKIT_API_KEY", "APItest");
            b.UseSetting("LIVEKIT_API_SECRET", "test-secret-that-is-at-least-32-bytes-long");
        });

        var error = Assert.ThrowsAny<Exception>(() => factory.CreateClient());

        Assert.Contains("ACCESS_CODE", error.ToString());
    }

    [Fact]
    public async Task Answers_health_checks()
    {
        var response = await CreateClient().GetAsync("/healthz");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Fact]
    public async Task Gives_two_people_with_the_same_name_different_identities()
    {
        var client = CreateClient();
        var first = await (await Request(client, Room, "An")).Content.ReadFromJsonAsync<JsonElement>();
        var second = await (await Request(client, Room, "An")).Content.ReadFromJsonAsync<JsonElement>();

        Assert.NotEqual(first.GetProperty("identity").GetString(), second.GetProperty("identity").GetString());
    }

    [Theory]
    [InlineData(null)]
    [InlineData("ab")]
    [InlineData("Phong Hop")]
    [InlineData("hop-nhom")]
    [InlineData("abc-defg-hij")] // đúng dạng nhưng server không cấp
    public async Task Refuses_a_room_the_server_never_issued(string? room)
    {
        var response = await Request(CreateClient(), room, "An");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task Recognises_the_codes_it_created_and_nothing_else()
    {
        var client = CreateClient();
        var created = await (await client.PostAsync("/api/rooms", null)).Content.ReadFromJsonAsync<JsonElement>();
        var code = created.GetProperty("room").GetString()!;
        var changed = (code[0] == 'a' ? "b" : "a") + code[1..];
        async Task<bool> Exists(string room) =>
            (await client.GetFromJsonAsync<JsonElement>($"/api/rooms/{room}")).GetProperty("exists").GetBoolean();

        Assert.True(await Exists(code));
        Assert.False(await Exists(changed));
        Assert.False(await Exists(code.ToUpperInvariant()));
        Assert.Equal(HttpStatusCode.OK, (await Request(client, code, "An")).StatusCode);
    }

    [Theory]
    [InlineData("hop-nhom", null, "displayName")]
    [InlineData("hop-nhom", "   ", "displayName")]
    [InlineData("hop-nhom", "01234567890123456789012345678901234567890", "displayName")]
    public async Task Rejects_invalid_input_with_problem_details(string? room, string? displayName, string field)
    {
        var response = await Request(CreateClient(), room, displayName);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.True(body.GetProperty("errors").TryGetProperty(field, out _));
    }

    [Fact]
    public async Task Counts_the_limit_per_visitor_behind_the_proxy()
    {
        var client = CreateClient();
        Task<HttpResponseMessage> From(string ip)
        {
            var message = new HttpRequestMessage(HttpMethod.Post, "/api/token")
            {
                Content = JsonContent.Create(new { room = Room, displayName = "An" }),
            };
            message.Headers.Add("CF-Connecting-IP", ip);
            return client.SendAsync(message);
        }
        for (var i = 0; i < 20; i++)
            await From("203.0.113.1");

        Assert.Equal(HttpStatusCode.TooManyRequests, (await From("203.0.113.1")).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await From("203.0.113.2")).StatusCode);
    }

    [Fact]
    public async Task Limits_how_fast_tokens_can_be_requested()
    {
        var client = CreateClient();
        for (var i = 0; i < 20; i++)
            Assert.Equal(HttpStatusCode.OK, (await Request(client, Room, "An")).StatusCode);

        Assert.Equal(HttpStatusCode.TooManyRequests, (await Request(client, Room, "An")).StatusCode);
    }
}
