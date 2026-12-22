namespace Poc.Api;

public static class DotEnv
{
    // Dùng chung file .env ở gốc repo với agent và bench. Biến môi trường thật được ưu tiên hơn.
    public static IEnumerable<KeyValuePair<string, string?>> Load(string startDirectory)
    {
        for (var dir = new DirectoryInfo(startDirectory); dir is not null; dir = dir.Parent)
        {
            var path = Path.Combine(dir.FullName, ".env");
            if (!File.Exists(path)) continue;

            return File.ReadLines(path)
                .Select(line => line.Trim())
                .Where(line => !line.StartsWith('#') && line.IndexOf('=') > 0)
                .Select(line => line.Split('=', 2))
                .Select(parts => KeyValuePair.Create(parts[0].Trim(), (string?)parts[1].Trim().Trim('"')))
                .ToList();
        }

        return [];
    }
}
