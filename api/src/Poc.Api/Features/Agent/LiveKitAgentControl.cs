using Livekit.Server.Sdk.Dotnet;
using Poc.Api.Features.Token;

namespace Poc.Api.Features.Agent;

public sealed class LiveKitAgentControl(LiveKitOptions liveKit) : IAgentControl
{
    private readonly string _host = liveKit.Url.Replace("wss://", "https://").Replace("ws://", "http://");

    private AgentDispatchServiceClient Dispatches => new(_host, liveKit.ApiKey, liveKit.ApiSecret);
    private RoomServiceClient Rooms => new(_host, liveKit.ApiKey, liveKit.ApiSecret);

    public async Task InviteAsync(string room, string agentName)
    {
        var current = await Dispatches.ListDispatch(new ListAgentDispatchRequest { Room = room });
        if (current.AgentDispatches.Any(d => d.AgentName == agentName)) return;
        await Dispatches.CreateDispatch(new CreateAgentDispatchRequest { Room = room, AgentName = agentName });
    }

    public async Task RemoveAsync(string room, string agentName)
    {
        var current = await Dispatches.ListDispatch(new ListAgentDispatchRequest { Room = room });
        foreach (var dispatch in current.AgentDispatches.Where(d => d.AgentName == agentName))
            await Dispatches.DeleteDispatch(new DeleteAgentDispatchRequest { Room = room, DispatchId = dispatch.Id });

        // Xóa dispatch chưa chắc đã đuổi agent đang ở trong phòng.
        var people = await Rooms.ListParticipants(new ListParticipantsRequest { Room = room });
        foreach (var agent in people.Participants.Where(p =>
                     p.Kind == ParticipantInfo.Types.Kind.Agent &&
                     p.Attributes.TryGetValue("lk.agent.name", out var name) && name == agentName))
            await Rooms.RemoveParticipant(new RoomParticipantIdentity { Room = room, Identity = agent.Identity });
    }
}
