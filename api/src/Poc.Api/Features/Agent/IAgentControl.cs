namespace Poc.Api.Features.Agent;

public interface IAgentControl
{
    /// <summary>Gọi agent vào phòng; đã gọi rồi thì thôi.</summary>
    Task InviteAsync(string room, string agentName);

    Task RemoveAsync(string room, string agentName);
}
