using Poc.Api.Features.Room;
using Poc.Api.Features.Token;

namespace Poc.Api.Features.Host;

public sealed record HostRequest(string? Room, string? HostKey, string? Action, string? Identity = null, string? AccessCode = null);

public static class HostEndpoint
{
    public const string RateLimitPolicy = "host";

    public static IEndpointRouteBuilder MapHostEndpoint(this IEndpointRouteBuilder app)
    {
        app.MapPost("/api/host", Handle).RequireRateLimiting(RateLimitPolicy);
        return app;
    }

    private static async Task<IResult> Handle(
        HostRequest request, LiveKitOptions liveKit, IConfiguration config, IRoomModerator moderator, ILogger<IRoomModerator> logger)
    {
        if (config["ACCESS_CODE"] is { Length: > 0 } code && !HostKey.Matches(request.AccessCode, code))
            return Results.Problem("Mã truy cập không đúng.", statusCode: StatusCodes.Status401Unauthorized);
        var room = request.Room ?? "";
        if (!HostKey.Matches(request.HostKey, HostKey.For(room, liveKit.ApiSecret)))
            return Results.Problem("Chỉ chủ phòng mới làm được việc này.", statusCode: StatusCodes.Status403Forbidden);

        var name = request.Action?.Replace("-", "");
        // TryParse nhận cả chuỗi số, nên chặn riêng.
        if (name is null or "" || char.IsAsciiDigit(name[0]) || !Enum.TryParse<HostAction>(name, ignoreCase: true, out var action))
            return Results.Problem("Không có thao tác này.", statusCode: StatusCodes.Status400BadRequest);
        if (action is not (HostAction.MuteAll or HostAction.End) && string.IsNullOrEmpty(request.Identity))
            return Results.Problem("Thiếu người cần thao tác.", statusCode: StatusCodes.Status400BadRequest);

        try
        {
            await moderator.ApplyAsync(room, action, request.Identity);
        }
        catch (Exception error)
        {
            logger.LogWarning(error, "Không thực hiện được thao tác của chủ phòng");
            return Results.Problem("LiveKit chưa phản hồi.", statusCode: StatusCodes.Status502BadGateway);
        }
        return Results.NoContent();
    }
}
