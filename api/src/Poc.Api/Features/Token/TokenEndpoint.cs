using System.Security.Cryptography;
using System.Text;
using Livekit.Server.Sdk.Dotnet;

namespace Poc.Api.Features.Token;

public sealed record TokenRequest(string? Room, string? DisplayName, string? AccessCode = null, string? HostKey = null);

public sealed record TokenResponse(string Token, string Url, string Identity);

public static class TokenEndpoint
{
    public const string RateLimitPolicy = "token";
    private const int MaxNameLength = 40;
    /// <summary>Đầu identity của chủ phòng. Chỉ server đặt được, nên không ai giả được.</summary>
    public const string HostPrefix = "h_";

    public static IEndpointRouteBuilder MapTokenEndpoint(this IEndpointRouteBuilder app)
    {
        app.MapPost("/api/token", Issue).RequireRateLimiting(RateLimitPolicy);
        return app;
    }

    private static IResult Issue(TokenRequest request, LiveKitOptions liveKit, IConfiguration config)
    {
        if (config["ACCESS_CODE"] is { Length: > 0 } code && !Matches(request.AccessCode, code))
            return Results.Problem("Mã truy cập không đúng.", statusCode: StatusCodes.Status401Unauthorized);

        var errors = new Dictionary<string, string[]>();
        var room = request.Room ?? "";
        var name = request.DisplayName?.Trim() ?? "";
        if (name.Length is 0 or > MaxNameLength)
            errors["displayName"] = [$"Tên hiển thị cần từ 1 đến {MaxNameLength} ký tự."];
        if (errors.Count > 0)
            return Results.ValidationProblem(errors);
        if (!Room.RoomCode.IsIssued(room, liveKit.ApiSecret))
            return Results.Problem("Không có phòng này. Kiểm tra lại mã hoặc xin liên kết mới.", statusCode: StatusCodes.Status404NotFound);

        // Identity do server sinh: hai người trùng tên không đá nhau khỏi phòng.
        var isHost = Room.HostKey.Matches(request.HostKey, Room.HostKey.For(room, liveKit.ApiSecret));
        var identity = $"{(isHost ? HostPrefix : "u_")}{Guid.NewGuid():N}";
        var token = new AccessToken(liveKit.ApiKey, liveKit.ApiSecret)
            .WithIdentity(identity)
            .WithName(name)
            .WithGrants(new VideoGrants
            {
                RoomJoin = true,
                Room = room,
                CanUpdateOwnMetadata = true, // để đặt attribute chọn ngôn ngữ dịch
            })
            .WithTtl(TimeSpan.FromHours(1))
            .ToJwt();

        return Results.Ok(new TokenResponse(token, liveKit.Url, identity));
    }

    private static bool Matches(string? given, string expected) =>
        CryptographicOperations.FixedTimeEquals(
            Encoding.UTF8.GetBytes(given ?? ""), Encoding.UTF8.GetBytes(expected));
}
