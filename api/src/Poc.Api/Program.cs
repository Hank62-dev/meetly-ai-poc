using System.Threading.RateLimiting;
using Microsoft.Extensions.Configuration.Memory;
using Poc.Api;
using Poc.Api.Features.Token;

var builder = WebApplication.CreateBuilder(args);

if (builder.Environment.IsDevelopment())
    builder.Configuration.Sources.Insert(0, new MemoryConfigurationSource
    {
        InitialData = DotEnv.Load(builder.Environment.ContentRootPath),
    });

// Đọc lúc khởi động để thiếu cấu hình thì dừng ngay.
builder.Services.AddSingleton(sp => LiveKitOptions.From(sp.GetRequiredService<IConfiguration>()));
builder.Services.AddProblemDetails();
builder.Services.AddCors(o => o.AddDefaultPolicy(p => p
    .WithOrigins(builder.Configuration["WEB_ORIGIN"] ?? "http://localhost:5173")
    .WithMethods("POST")
    .WithHeaders("content-type")));
builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    o.AddPolicy(TokenEndpoint.RateLimitPolicy, http => RateLimitPartition.GetFixedWindowLimiter(
        http.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 10, Window = TimeSpan.FromMinutes(1) }));
});

var app = builder.Build();
app.Services.GetRequiredService<LiveKitOptions>();

app.UseExceptionHandler();
app.UseStatusCodePages();
app.UseCors();
app.UseRateLimiter();
app.MapTokenEndpoint();

app.Run();

public partial class Program;
