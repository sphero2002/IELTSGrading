using Microsoft.Extensions.FileProviders;
using System.IO;

// Set console output encoding to UTF-8 for Vietnamese characters
Console.OutputEncoding = Encoding.UTF8;

var builder = WebApplication.CreateBuilder(args);

// Add services
builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();

// Configure request size limits for file uploads
builder.Services.Configure<IISServerOptions>(options =>
{
    options.MaxRequestBodySize = 10 * 1024 * 1024; // 10MB
});

// Configure Kestrel server options
builder.Services.Configure<Microsoft.AspNetCore.Server.Kestrel.Core.KestrelServerOptions>(options =>
{
    options.Limits.MaxRequestBodySize = 10 * 1024 * 1024; // 10MB
    options.Limits.RequestHeadersTimeout = TimeSpan.FromMinutes(2);
    options.Limits.KeepAliveTimeout = TimeSpan.FromMinutes(2);
});

// Configure IELTS Prompts options
builder.Services.Configure<IELTSPromptsOptions>(
    builder.Configuration.GetSection(IELTSPromptsOptions.SectionName));

// Configure Swagger
builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new()
    {
        Title = "IELTS Grading Demo API",
        Version = "v1",
        Description = @"Demo API for IELTS essay grading with Gemini AI.

## Features
- Grade full essay (all 4 criteria)
- Analyze specific criteria
- Suggest vocabulary improvements
- **File Upload**: Upload .txt files containing essays

## Input
- Prompt (đề bài)
- Essay file (.txt format)"
    });
});

// Register AI.Core services (generic Gemini client)
builder.Services.AddGeminiClient(builder.Configuration);

// Register application services
builder.Services.AddScoped<GradingResponseMappingService>();
builder.Services.AddScoped<GradingResultStorageService>();

// Configure CORS
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAll", policy =>
    {
        policy.AllowAnyOrigin()
              .AllowAnyMethod()
              .AllowAnyHeader();
    });
});

var app = builder.Build();

// Configure middleware pipeline
app.UseMiddleware<ExceptionHandlingMiddleware>();

// CORS must be before other middleware
app.UseCors("AllowAll");

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(options =>
    {
        options.SwaggerEndpoint("/swagger/v1/swagger.json", "IELTS Grading Demo API v1");
        options.RoutePrefix = string.Empty; // Swagger UI at root
    });
}

// Disable HTTPS redirect in development (use HTTP for testing)
if (!app.Environment.IsDevelopment())
{
    app.UseHttpsRedirection();
}

// Enable static files serving (default wwwroot)
app.UseStaticFiles();

// Enable static files serving from grading-results directory
var gradingResultsPath = Path.Combine(app.Environment.ContentRootPath, "grading-results");
Directory.CreateDirectory(gradingResultsPath);
app.UseStaticFiles(new StaticFileOptions
{
    FileProvider = new PhysicalFileProvider(gradingResultsPath),
    RequestPath = "/grading-results",
    ServeUnknownFileTypes = true,
    DefaultContentType = "application/octet-stream"
});

app.UseAuthorization();
app.MapControllers();

// Health check
app.MapGet("/health", () => Results.Ok(new 
{ 
    status = "healthy", 
    timestamp = DateTime.UtcNow,
    version = "1.0.0"
})).WithTags("Health");

// IELTS Viewer route
app.MapGet("/viewer", () => Results.Redirect("/ielts-viewer.html")).WithTags("Viewer");
app.MapGet("/", () => Results.Redirect("/ielts-viewer.html")).WithTags("Viewer");

app.Run();
