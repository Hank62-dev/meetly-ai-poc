using System.Security.Cryptography;
using Poc.Api.Features.Token;

namespace Poc.Api.Features.Room;

public sealed record RoomResponse(string Room, string HostKey);

public static class RoomEndpoint
{
    private const string Letters = "abcdefghijkmnpqrstuvwxyz";

    // Máy chủ chọn mã, nên không ai xin được chìa khóa của phòng người khác.
    public static IEndpointRouteBuilder MapRoomEndpoint(this IEndpointRouteBuilder app)
    {
        app.MapPost("/api/rooms", (LiveKitOptions liveKit) =>
        {
            var code = new string(RandomNumberGenerator.GetItems<char>(Letters, 10));
            var room = $"{code[..3]}-{code[3..7]}-{code[7..]}";
            return Results.Ok(new RoomResponse(room, HostKey.For(room, liveKit.ApiSecret)));
        }).RequireRateLimiting(TokenEndpoint.RateLimitPolicy);
        return app;
    }
}
