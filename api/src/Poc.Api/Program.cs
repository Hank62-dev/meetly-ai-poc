using System.Threading.RateLimiting;
using Microsoft.Extensions.Configuration.Memory;
using Poc.Api;
using Poc.Api.Features.Agent;
using Poc.Api.Features.Host;
using Poc.Api.Features.Room;
using Poc.Api.Features.Token;

var builder = WebApplication.CreateBuilder(args);

if (builder.Environment.IsDevelopment())
    builder.Configuration.Sources.Insert(0, new MemoryConfigurationSource
    {
        InitialData = DotEnv.Load(builder.Environment.ContentRootPath),
    });

// Đọc lúc khởi động để thiếu cấu hình thì dừng ngay.
builder.Services.AddSingleton(sp => LiveKitOptions.From(sp.GetRequiredService<IConfiguration>()));
builder.Services.AddSingleton<IAgentControl, LiveKitAgentControl>();
builder.Services.AddSingleton<IRoomModerator, LiveKitRoomModerator>();
builder.Services.AddProblemDetails();
builder.Services.AddCors(o => o.AddDefaultPolicy(p => p
    .WithOrigins(builder.Configuration["WEB_ORIGIN"] ?? "http://localhost:5173")
    .WithMethods("GET", "POST")
    .WithHeaders("content-type")));
builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    o.AddPolicy(TokenEndpoint.RateLimitPolicy, http => RateLimitPartition.GetFixedWindowLimiter(
        ClientAddress(http),
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 20, Window = TimeSpan.FromMinutes(1) }));
    // Quản lý phòng đông người cần bấm nhiều hơn xin token.
    o.AddPolicy(HostEndpoint.RateLimitPolicy, http => RateLimitPartition.GetFixedWindowLimiter(
        ClientAddress(http),
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 60, Window = TimeSpan.FromMinutes(1) }));
});

var app = builder.Build();
app.Services.GetRequiredService<LiveKitOptions>();
// Ra internet mà không có mã thì ai cũng dùng ké được quota.
if (app.Environment.IsProduction() && string.IsNullOrEmpty(app.Configuration["ACCESS_CODE"]))
    throw new InvalidOperationException("Thiếu cấu hình ACCESS_CODE.");

app.UseExceptionHandler();
app.UseStatusCodePages();
app.UseCors();
app.UseRateLimiter();
app.MapTokenEndpoint();
app.MapRoomEndpoint();
app.MapAgentEndpoint();
app.MapHostEndpoint();
app.MapGet("/healthz", () => Results.Ok());

app.Run();

public partial class Program
{
    // Sau proxy của Render, RemoteIpAddress là của proxy nên mọi người sẽ chung một hạn mức.
    // Render đi qua Cloudflare, và Cloudflare luôn ghi đè header này nên khách không giả được.
    private static string ClientAddress(HttpContext http) =>
        http.Request.Headers["CF-Connecting-IP"].FirstOrDefault()
        ?? http.Connection.RemoteIpAddress?.ToString()
        ?? "unknown";
}
