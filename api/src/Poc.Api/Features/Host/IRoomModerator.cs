namespace Poc.Api.Features.Host;

public enum HostAction { MuteMic, StopCamera, StopScreen, LowerHand, Remove, MuteAll, End }

public interface IRoomModerator
{
    /// <summary><paramref name="identity"/> bỏ trống với MuteAll và End.</summary>
    Task ApplyAsync(string room, HostAction action, string? identity);
}
