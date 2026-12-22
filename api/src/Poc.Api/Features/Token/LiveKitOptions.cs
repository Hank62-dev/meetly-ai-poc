namespace Poc.Api.Features.Token;

public sealed record LiveKitOptions(string Url, string ApiKey, string ApiSecret)
{
    public static LiveKitOptions From(IConfiguration config)
    {
        string Required(string key) =>
            config[key] is { Length: > 0 } value ? value : throw new InvalidOperationException($"Thiếu cấu hình {key}.");

        return new(Required("LIVEKIT_URL"), Required("LIVEKIT_API_KEY"), Required("LIVEKIT_API_SECRET"));
    }
}
