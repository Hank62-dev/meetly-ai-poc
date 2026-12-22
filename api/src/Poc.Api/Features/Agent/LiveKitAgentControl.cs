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
        if ((await AgentsIn(room, agentName)).Any()) return;
        // Agent lỗi rồi rời phòng thì lời gọi cũ vẫn còn: phải xóa, nếu không sẽ không ai vào nữa.
        await DeleteDispatchesAsync(room, agentName);
        await Dispatches.CreateDispatch(new CreateAgentDispatchRequest { Room = room, AgentName = agentName });
    }

    public async Task RemoveAsync(string room, string agentName)
    {
        await DeleteDispatchesAsync(room, agentName);

        // Xóa dispatch chưa chắc đã đuổi agent đang ở trong phòng.
        foreach (var agent in await AgentsIn(room, agentName))
        {
            try
            {
                await Rooms.RemoveParticipant(new RoomParticipantIdentity { Room = room, Identity = agent.Identity });
            }
            catch (TwirpException)
            {
                // Xóa lời gọi xong thì agent có thể đã tự thoát trước khi kịp đuổi; còn trong phòng mới là lỗi thật.
                if ((await AgentsIn(room, agentName)).Any(p => p.Identity == agent.Identity)) throw;
            }
        }
    }

    private async Task<IEnumerable<ParticipantInfo>> AgentsIn(string room, string agentName)
    {
        var people = await Rooms.ListParticipants(new ListParticipantsRequest { Room = room });
        return people.Participants.Where(p =>
            p.Kind == ParticipantInfo.Types.Kind.Agent &&
            p.Attributes.TryGetValue("lk.agent.name", out var name) && name == agentName);
    }

    private async Task DeleteDispatchesAsync(string room, string agentName)
    {
        var current = await Dispatches.ListDispatch(new ListAgentDispatchRequest { Room = room });
        foreach (var dispatch in current.AgentDispatches.Where(d => d.AgentName == agentName))
            await Dispatches.DeleteDispatch(new DeleteAgentDispatchRequest { Room = room, DispatchId = dispatch.Id });
    }
}
