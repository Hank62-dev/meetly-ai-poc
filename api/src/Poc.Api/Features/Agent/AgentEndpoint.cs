using Poc.Api.Features.Room;
using Poc.Api.Features.Token;

namespace Poc.Api.Features.Agent;

public sealed record AgentRequest(string? Room, string? HostKey, bool On, string? AccessCode = null, string? AssistantCode = null);

public static class AgentEndpoint
{
    // Mặc định trùng AGENT_NAME trong protocol/src/transcript.ts.
    private const string DefaultAgentName = "meetly-poc";

    public static IEndpointRouteBuilder MapAgentEndpoint(this IEndpointRouteBuilder app)
    {
        app.MapPost("/api/agent", Handle).RequireRateLimiting(TokenEndpoint.RateLimitPolicy);
        return app;
    }

    private static async Task<IResult> Handle(
        AgentRequest request, LiveKitOptions liveKit, IConfiguration config, IAgentControl agents, ILogger<IAgentControl> logger)
    {
        if (config["ACCESS_CODE"] is { Length: > 0 } code && !HostKey.Matches(request.AccessCode, code))
            return Results.Problem("Mã truy cập không đúng.", statusCode: StatusCodes.Status401Unauthorized);
        var room = request.Room ?? "";
        if (!HostKey.Matches(request.HostKey, HostKey.For(room, liveKit.ApiSecret)))
            return Results.Problem("Chỉ chủ phòng mới bật được trợ lý.", statusCode: StatusCodes.Status403Forbidden);

        // Trợ lý tốn quota nên có mã riêng; mời ra thì không cần.
        if (request.On && config["ASSISTANT_CODE"] is { Length: > 0 } activation && !HostKey.Matches(request.AssistantCode, activation))
            return Results.Problem("Cần đúng mã kích hoạt trợ lý.", statusCode: StatusCodes.Status428PreconditionRequired);

        var name = config["AGENT_NAME"] is { Length: > 0 } configured ? configured : DefaultAgentName;
        try
        {
            await (request.On ? agents.InviteAsync(room, name) : agents.RemoveAsync(room, name));
        }
        catch (Exception error)
        {
            logger.LogWarning(error, "Không điều khiển được trợ lý");
            return Results.Problem("LiveKit chưa phản hồi.", statusCode: StatusCodes.Status502BadGateway);
        }
        return Results.NoContent();
    }
}
