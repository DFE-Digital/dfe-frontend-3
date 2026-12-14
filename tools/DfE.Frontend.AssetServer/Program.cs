using System.Text.Json;
using Microsoft.Extensions.FileProviders;

var builder = WebApplication.CreateBuilder(args);
builder.WebHost.ConfigureKestrel(options => options.AddServerHeader = false);
builder.Services.AddCors(options => options.AddDefaultPolicy(policy =>
    policy.AllowAnyOrigin().WithMethods("GET", "HEAD")));

var frontendRoot = Path.GetFullPath(
    "../../packages/frontend", builder.Environment.ContentRootPath);
var assetRoot = Path.Combine(frontendRoot, "dist");
if (!File.Exists(Path.Combine(assetRoot, "dfe-frontend.css")))
{
    throw new InvalidOperationException("Frontend assets are missing. Run npm run build in DfEFrontend3 first.");
}

using var package = JsonDocument.Parse(File.ReadAllText(Path.Combine(frontendRoot, "package.json")));
var version = package.RootElement.GetProperty("version").GetString()
    ?? throw new InvalidOperationException("The frontend package must declare a version.");
var assetPath = $"/dfe-frontend/{version}";

var app = builder.Build();
app.UseCors();
app.Use(async (context, next) =>
{
    context.Response.Headers.CacheControl = "no-store";
    context.Response.Headers.XContentTypeOptions = "nosniff";
    context.Response.Headers["Cross-Origin-Resource-Policy"] = "cross-origin";
    await next(context);
});
using var assets = new PhysicalFileProvider(assetRoot);
app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = assets,
    RequestPath = assetPath
});
app.MapGet("/", () => Results.Ok(new { version, assets = $"{assetPath}/" }));

app.Run();
