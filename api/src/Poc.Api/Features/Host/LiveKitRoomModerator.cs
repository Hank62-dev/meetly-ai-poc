using Livekit.Server.Sdk.Dotnet;
using Poc.Api.Features.Token;

namespace Poc.Api.Features.Host;

public sealed class LiveKitRoomModerator(LiveKitOptions liveKit) : IRoomModerator
{
    private readonly string _host = liveKit.Url.Replace("wss://", "https://").Replace("ws://", "http://");

    private RoomServiceClient Rooms => new(_host, liveKit.ApiKey, liveKit.ApiSecret);

    public async Task ApplyAsync(string room, HostAction action, string? identity)
    {
        switch (action)
        {
            case HostAction.End:
                await Rooms.DeleteRoom(new DeleteRoomRequest { Room = room });
                break;
            case HostAction.Remove:
                await Rooms.RemoveParticipant(new RoomParticipantIdentity { Room = room, Identity = identity });
                break;
            case HostAction.LowerHand:
                var request = new UpdateParticipantRequest { Room = room, Identity = identity };
                request.Attributes["ui.hand"] = ""; // trùng HAND_ATTRIBUTE trong protocol
                await Rooms.UpdateParticipant(request);
                break;
            case HostAction.MuteAll:
                var people = await Rooms.ListParticipants(new ListParticipantsRequest { Room = room });
                // Chủ phòng không tự tắt mic của mình.
                foreach (var person in people.Participants.Where(p => !p.Identity.StartsWith(TokenEndpoint.HostPrefix)))
                    await MuteAsync(room, person, TrackSource.Microphone);
                break;
            default:
                var target = await Rooms.GetParticipant(new RoomParticipantIdentity { Room = room, Identity = identity });
                if (action == HostAction.MuteMic)
                    await MuteAsync(room, target, TrackSource.Microphone);
                else if (action == HostAction.StopCamera)
                    await MuteAsync(room, target, TrackSource.Camera);
                else
                    await MuteAsync(room, target, TrackSource.ScreenShare, TrackSource.ScreenShareAudio);
                break;
        }
    }

    // Chỉ tắt được, không bật lại hộ người khác: LiveKit mặc định cấm, và nên như vậy.
    private async Task MuteAsync(string room, ParticipantInfo person, params TrackSource[] sources)
    {
        foreach (var track in person.Tracks.Where(t => !t.Muted && sources.Contains(t.Source)))
            await Rooms.MutePublishedTrack(new MuteRoomTrackRequest { Room = room, Identity = person.Identity, TrackSid = track.Sid, Muted = true });
    }
}
