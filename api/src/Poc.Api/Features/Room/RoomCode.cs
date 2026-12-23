using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;

namespace Poc.Api.Features.Room;

/// <summary>
/// Mã phòng dạng abc-defg-hij. Ba chữ cuối là chữ ký của bảy chữ đầu, nên server nhận ra mã do mình cấp
/// mà không cần database; mã gõ sai hay bịa ra không mở được phòng.
/// </summary>
public static partial class RoomCode
{
    private const string Letters = "abcdefghijkmnpqrstuvwxyz";

    [GeneratedRegex(@"\A[a-z]{3}-[a-z]{4}-[a-z]{3}\z")]
    private static partial Regex Shape();

    public static string New(string secret) => Sign(new string(RandomNumberGenerator.GetItems<char>(Letters, 7)), secret);

    public static string Sign(string body, string secret)
    {
        var mac = HMACSHA256.HashData(Encoding.UTF8.GetBytes(secret), Encoding.UTF8.GetBytes($"code:{body}"));
        var check = new string([Letters[mac[0] % Letters.Length], Letters[mac[1] % Letters.Length], Letters[mac[2] % Letters.Length]]);
        return $"{body[..3]}-{body[3..]}-{check}";
    }

    public static bool IsIssued(string? code, string secret) =>
        code is not null && Shape().IsMatch(code) && Sign(code[..3] + code[4..8], secret) == code;
}
