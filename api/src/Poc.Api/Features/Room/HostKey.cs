using System.Security.Cryptography;
using System.Text;

namespace Poc.Api.Features.Room;

/// <summary>Chìa khóa chủ phòng suy ra từ mã phòng và secret, nên không cần database.</summary>
public static class HostKey
{
    public static string For(string room, string secret) =>
        Convert.ToHexString(HMACSHA256.HashData(Encoding.UTF8.GetBytes(secret), Encoding.UTF8.GetBytes($"host:{room}")));

    public static bool Matches(string? given, string expected) =>
        CryptographicOperations.FixedTimeEquals(Encoding.UTF8.GetBytes(given ?? ""), Encoding.UTF8.GetBytes(expected));
}
