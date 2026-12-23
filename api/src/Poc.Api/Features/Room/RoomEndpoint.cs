using Poc.Api.Features.Token;

namespace Poc.Api.Features.Room;

public sealed record RoomResponse(string Room, string HostKey);

public static class RoomEndpoint
{
    // Máy chủ chọn mã, nên không ai xin được chìa khóa của phòng người khác.
    public static IEndpointRouteBuilder MapRoomEndpoint(this IEndpointRouteBuilder app)
    {
        app.MapPost("/api/rooms", (LiveKitOptions liveKit) =>
        {
            var room = RoomCode.New(liveKit.ApiSecret);
            return Results.Ok(new RoomResponse(room, HostKey.For(room, liveKit.ApiSecret)));
        }).RequireRateLimiting(TokenEndpoint.RateLimitPolicy);
        // Màn chờ hỏi trước để báo mã sai ngay, khỏi để người dùng điền xong mới biết.
        app.MapGet("/api/rooms/{room}", (string room, LiveKitOptions liveKit) =>
            Results.Ok(new { exists = RoomCode.IsIssued(room, liveKit.ApiSecret) }))
            .RequireRateLimiting(TokenEndpoint.RateLimitPolicy);
        return app;
    }
}
