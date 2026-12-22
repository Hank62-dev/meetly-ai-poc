using System.Text.RegularExpressions;
using Livekit.Server.Sdk.Dotnet;

namespace Poc.Api.Features.Token;

public sealed record TokenRequest(string? Room, string? DisplayName);

public sealed record TokenResponse(string Token, string Url, string Identity);

public static partial class TokenEndpoint
{
    public const string RateLimitPolicy = "token";
    private const int MaxNameLength = 40;
    // Cùng giá trị với AGENT_NAME trong protocol/src/transcript.ts.
    private const string AgentName = "meetly-poc";

    [GeneratedRegex(@"\A[a-z0-9-]{3,40}\z")]
    private static partial Regex RoomName();

    public static IEndpointRouteBuilder MapTokenEndpoint(this IEndpointRouteBuilder app)
    {
        app.MapPost("/api/token", Issue).RequireRateLimiting(RateLimitPolicy);
        return app;
    }

    private static IResult Issue(TokenRequest request, LiveKitOptions liveKit)
    {
        var errors = new Dictionary<string, string[]>();
        var room = request.Room ?? "";
        var name = request.DisplayName?.Trim() ?? "";
        if (!RoomName().IsMatch(room))
            errors["room"] = ["Tên phòng gồm 3-40 ký tự: chữ thường không dấu, số và dấu gạch ngang."];
        if (name.Length is 0 or > MaxNameLength)
            errors["displayName"] = [$"Tên hiển thị cần từ 1 đến {MaxNameLength} ký tự."];
        if (errors.Count > 0)
            return Results.ValidationProblem(errors);

        // Identity do server sinh: hai người trùng tên không đá nhau khỏi phòng.
        var identity = $"u_{Guid.NewGuid():N}";
        var token = new AccessToken(liveKit.ApiKey, liveKit.ApiSecret)
            .WithIdentity(identity)
            .WithName(name)
            .WithGrants(new VideoGrants
            {
                RoomJoin = true,
                Room = room,
                CanUpdateOwnMetadata = true, // để đặt attribute chọn ngôn ngữ dịch
            })
            // Gọi agent đích danh khi phòng được tạo: project LiveKit dùng chung với app khác.
            .WithRoomConfig(new RoomConfiguration { Agents = { new RoomAgentDispatch { AgentName = AgentName } } })
            .WithTtl(TimeSpan.FromHours(1))
            .ToJwt();

        return Results.Ok(new TokenResponse(token, liveKit.Url, identity));
    }
}
