# STEP 1: Setup Project & Dependencies

## 🎯 Mục Tiêu Bước Này

- Tạo project Demo API
- Tạo AI.Core library (reusable)
- Cài đặt NuGet packages
- Setup configuration cho Gemini API
- Verify project structure

**Thời gian ước tính**: 1 giờ

---

## 📋 Checklist

- [ ] Tạo project IELTSGrading.API.Demo
- [ ] Tạo library IELTSGrading.AI.Core
- [ ] Cài đặt dependencies
- [ ] Setup appsettings
- [ ] Verify build thành công

---

## 1️⃣ Tạo Project Demo API

### Bước 1.1: Tạo Web API Project

```bash
# Di chuyển vào root của solution
cd IELTSGradingSystem

# Tạo Demo API project
dotnet new webapi -n IELTSGrading.API.Demo -o IELTSGrading.API.Demo

# Add vào solution
dotnet sln add IELTSGrading.API.Demo/IELTSGrading.API.Demo.csproj
```

### Bước 1.2: Cấu Trúc Thư Mục Demo API

```bash
cd IELTSGrading.API.Demo

# Tạo folder structure
mkdir Controllers
mkdir Models
mkdir Models/Requests
mkdir Models/Responses
mkdir Services
mkdir Validators
```

Cấu trúc cuối cùng:
```
IELTSGrading.API.Demo/
├── Controllers/
├── Models/
│   ├── Requests/
│   └── Responses/
├── Services/
├── Validators/
├── appsettings.json
├── appsettings.Development.json
├── Program.cs
└── IELTSGrading.API.Demo.csproj
```

---

## 2️⃣ Tạo AI.Core Library

### Bước 2.1: Tạo Class Library

```bash
# Quay về root
cd ..

# Tạo AI.Core library
dotnet new classlib -n IELTSGrading.AI.Core -o IELTSGrading.AI.Core

# Add vào solution
dotnet sln add IELTSGrading.AI.Core/IELTSGrading.AI.Core.csproj

# Reference AI.Core từ Demo API
dotnet add IELTSGrading.API.Demo/IELTSGrading.API.Demo.csproj reference IELTSGrading.AI.Core/IELTSGrading.AI.Core.csproj
```

### Bước 2.2: Cấu Trúc Thư Mục AI.Core

```bash
cd IELTSGrading.AI.Core

# Xóa Class1.cs mặc định
rm Class1.cs

# Tạo folder structure
mkdir Services
mkdir Models
mkdir Parsers
mkdir Configuration
mkdir Prompts
mkdir Extensions
```

Cấu trúc cuối cùng:
```
IELTSGrading.AI.Core/
├── Services/
│   ├── IGeminiService.cs
│   └── GeminiService.cs
├── Models/
│   ├── GeminiRequest.cs
│   ├── GeminiResponse.cs
│   └── StreamChunk.cs
├── Parsers/
│   ├── IResponseParser.cs
│   └── ResponseParser.cs
├── Configuration/
│   └── GeminiOptions.cs
├── Prompts/
│   └── PromptTemplates.cs
├── Extensions/
│   └── ServiceCollectionExtensions.cs
└── IELTSGrading.AI.Core.csproj
```

---

## 3️⃣ Cài Đặt Dependencies

### Bước 3.1: Update IELTSGrading.API.Demo.csproj

Mở file `IELTSGrading.API.Demo/IELTSGrading.API.Demo.csproj` và update:

```xml
<Project Sdk="Microsoft.NET.Sdk.Web">

  <PropertyGroup>
    <TargetFramework>net9.0</TargetFramework>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
  </PropertyGroup>

  <ItemGroup>
    <!-- OpenAPI & Swagger -->
    <PackageReference Include="Microsoft.AspNetCore.OpenApi" Version="9.0.0" />
    <PackageReference Include="Swashbuckle.AspNetCore" Version="6.6.2" />
  </ItemGroup>

  <ItemGroup>
    <!-- Reference to AI.Core -->
    <ProjectReference Include="..\IELTSGrading.AI.Core\IELTSGrading.AI.Core.csproj" />
  </ItemGroup>

</Project>
```

### Bước 3.2: Update IELTSGrading.AI.Core.csproj

Mở file `IELTSGrading.AI.Core/IELTSGrading.AI.Core.csproj`:

```xml
<Project Sdk="Microsoft.NET.Sdk">

  <PropertyGroup>
    <TargetFramework>net9.0</TargetFramework>
    <ImplicitUsings>enable</ImplicitUsings>
    <Nullable>enable</Nullable>
  </PropertyGroup>

  <ItemGroup>
    <!-- HTTP Client -->
    <PackageReference Include="Microsoft.Extensions.Http" Version="9.0.0" />
    
    <!-- Configuration -->
    <PackageReference Include="Microsoft.Extensions.Options" Version="9.0.0" />
    <PackageReference Include="Microsoft.Extensions.Options.ConfigurationExtensions" Version="9.0.0" />
    
    <!-- Dependency Injection -->
    <PackageReference Include="Microsoft.Extensions.DependencyInjection.Abstractions" Version="9.0.0" />
    
    <!-- Logging -->
    <PackageReference Include="Microsoft.Extensions.Logging.Abstractions" Version="9.0.0" />
  </ItemGroup>

</Project>
```

### Bước 3.3: Restore Packages

```bash
# Quay về root
cd ..

# Restore all packages
dotnet restore
```

---

## 4️⃣ Setup Configuration

### Bước 4.1: Get Gemini API Key

1. Truy cập: https://ai.google.dev/
2. Sign in với Google account
3. Navigate to "Get API Key"
4. Create new API key
5. Copy API key

### Bước 4.2: Create appsettings.Development.json

Tạo/update file `IELTSGrading.API.Demo/appsettings.Development.json`:

```json
{
  "Logging": {
    "LogLevel": {
      "Default": "Information",
      "Microsoft.AspNetCore": "Warning"
    }
  },
  "AllowedHosts": "*",
  
  "Gemini": {
    "ApiKey": "YOUR_GEMINI_API_KEY_HERE",
    "ApiUrl": "https://generativelanguage.googleapis.com/v1beta",
    "Model": "gemini-1.5-pro-latest",
    "Temperature": 0.7,
    "MaxTokens": 4096,
    "TopP": 0.95,
    "TopK": 40,
    "Timeout": 60
  },
  
  "ApiSettings": {
    "MaxEssayLength": 1000,
    "MinEssayLength": 250,
    "DefaultLanguage": "vi"
  }
}
```

**⚠️ IMPORTANT**: 
- Replace `YOUR_GEMINI_API_KEY_HERE` với API key thực
- **NEVER** commit API key lên Git
- Add `appsettings.Development.json` vào `.gitignore`

### Bước 4.3: Update .gitignore

Add vào `.gitignore`:

```gitignore
# API Keys & Secrets
appsettings.Development.json
appsettings.Production.json
*.secrets.json

# User-specific files
*.user
*.suo
*.userosscache
```

### Bước 4.4: Create GeminiOptions Configuration Class

Tạo file `IELTSGrading.AI.Core/Configuration/GeminiOptions.cs`:

```csharp
namespace IELTSGrading.AI.Core.Configuration;

public class GeminiOptions
{
    public const string SectionName = "Gemini";
    
    public string ApiKey { get; set; } = string.Empty;
    public string ApiUrl { get; set; } = "https://generativelanguage.googleapis.com/v1beta";
    public string Model { get; set; } = "gemini-1.5-pro-latest";
    public double Temperature { get; set; } = 0.7;
    public int MaxTokens { get; set; } = 4096;
    public double TopP { get; set; } = 0.95;
    public int TopK { get; set; } = 40;
    public int Timeout { get; set; } = 60; // seconds
    
    public void Validate()
    {
        if (string.IsNullOrWhiteSpace(ApiKey))
            throw new InvalidOperationException("Gemini API Key is required");
        
        if (string.IsNullOrWhiteSpace(Model))
            throw new InvalidOperationException("Gemini Model is required");
    }
}
```

---

## 5️⃣ Setup Program.cs (Demo API)

Update file `IELTSGrading.API.Demo/Program.cs`:

```csharp
using IELTSGrading.AI.Core.Configuration;
using IELTSGrading.AI.Core.Extensions;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container
builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new()
    {
        Title = "IELTS Grading Demo API",
        Version = "v1",
        Description = "Demo API for testing IELTS essay grading with Gemini AI"
    });
});

// Configure Gemini AI
builder.Services.Configure<GeminiOptions>(
    builder.Configuration.GetSection(GeminiOptions.SectionName));

// Register AI.Core services
builder.Services.AddGeminiServices();

// Configure CORS (for testing)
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

// Configure the HTTP request pipeline
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();
app.UseCors("AllowAll");
app.UseAuthorization();
app.MapControllers();

// Health check endpoint
app.MapGet("/health", () => Results.Ok(new { status = "healthy", timestamp = DateTime.UtcNow }));

app.Run();
```

---

## 6️⃣ Create Service Registration Extension

Tạo file `IELTSGrading.AI.Core/Extensions/ServiceCollectionExtensions.cs`:

```csharp
using IELTSGrading.AI.Core.Configuration;
using IELTSGrading.AI.Core.Services;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;

namespace IELTSGrading.AI.Core.Extensions;

public static class ServiceCollectionExtensions
{
    public static IServiceCollection AddGeminiServices(this IServiceCollection services)
    {
        // Validate configuration
        services.AddOptions<GeminiOptions>()
            .ValidateDataAnnotations()
            .ValidateOnStart();
        
        // Register HTTP client for Gemini API
        services.AddHttpClient<IGeminiService, GeminiService>((serviceProvider, client) =>
        {
            var options = serviceProvider.GetRequiredService<IOptions<GeminiOptions>>().Value;
            client.BaseAddress = new Uri(options.ApiUrl);
            client.Timeout = TimeSpan.FromSeconds(options.Timeout);
        });
        
        // Register services (will be implemented in Step 3)
        services.AddScoped<IGeminiService, GeminiService>();
        
        return services;
    }
}
```

---

## 7️⃣ Create Placeholder Service Interfaces

Tạo file `IELTSGrading.AI.Core/Services/IGeminiService.cs`:

```csharp
namespace IELTSGrading.AI.Core.Services;

public interface IGeminiService
{
    // Will be implemented in STEP 3
    Task<string> GenerateContentAsync(string prompt, CancellationToken cancellationToken = default);
}
```

Tạo file `IELTSGrading.AI.Core/Services/GeminiService.cs`:

```csharp
using IELTSGrading.AI.Core.Configuration;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace IELTSGrading.AI.Core.Services;

public class GeminiService : IGeminiService
{
    private readonly HttpClient _httpClient;
    private readonly GeminiOptions _options;
    private readonly ILogger<GeminiService> _logger;
    
    public GeminiService(
        HttpClient httpClient,
        IOptions<GeminiOptions> options,
        ILogger<GeminiService> logger)
    {
        _httpClient = httpClient;
        _options = options.Value;
        _logger = logger;
        
        _options.Validate();
    }
    
    public async Task<string> GenerateContentAsync(
        string prompt, 
        CancellationToken cancellationToken = default)
    {
        // Placeholder - will implement in STEP 3
        _logger.LogInformation("GenerateContentAsync called with prompt length: {Length}", prompt.Length);
        
        await Task.Delay(100, cancellationToken); // Simulate API call
        
        return "Placeholder response from Gemini";
    }
}
```

---

## 8️⃣ Create Test Controller

Tạo file `IELTSGrading.API.Demo/Controllers/HealthController.cs`:

```csharp
using IELTSGrading.AI.Core.Configuration;
using IELTSGrading.AI.Core.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;

namespace IELTSGrading.API.Demo.Controllers;

[ApiController]
[Route("api/[controller]")]
public class HealthController : ControllerBase
{
    private readonly IGeminiService _geminiService;
    private readonly GeminiOptions _geminiOptions;
    private readonly ILogger<HealthController> _logger;
    
    public HealthController(
        IGeminiService geminiService,
        IOptions<GeminiOptions> geminiOptions,
        ILogger<HealthController> logger)
    {
        _geminiService = geminiService;
        _geminiOptions = geminiOptions.Value;
        _logger = logger;
    }
    
    [HttpGet]
    public IActionResult GetHealth()
    {
        return Ok(new
        {
            status = "healthy",
            timestamp = DateTime.UtcNow,
            environment = Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT")
        });
    }
    
    [HttpGet("config")]
    public IActionResult GetConfig()
    {
        return Ok(new
        {
            model = _geminiOptions.Model,
            temperature = _geminiOptions.Temperature,
            maxTokens = _geminiOptions.MaxTokens,
            apiKeyConfigured = !string.IsNullOrEmpty(_geminiOptions.ApiKey),
            apiKeyLength = _geminiOptions.ApiKey?.Length ?? 0
        });
    }
    
    [HttpGet("test-gemini")]
    public async Task<IActionResult> TestGemini(CancellationToken cancellationToken)
    {
        try
        {
            _logger.LogInformation("Testing Gemini service...");
            
            var response = await _geminiService.GenerateContentAsync(
                "Say hello in Vietnamese", 
                cancellationToken);
            
            return Ok(new
            {
                success = true,
                response = response,
                timestamp = DateTime.UtcNow
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Gemini test failed");
            return StatusCode(500, new
            {
                success = false,
                error = ex.Message,
                timestamp = DateTime.UtcNow
            });
        }
    }
}
```

---

## 9️⃣ Build & Verify

### Bước 9.1: Build Projects

```bash
# Build toàn bộ solution
dotnet build

# Nếu có lỗi, check:
# - Tất cả packages đã restore chưa
# - Project references đúng chưa
# - Namespace và using statements đúng chưa
```

### Bước 9.2: Run Demo API

```bash
cd IELTSGrading.API.Demo
dotnet run
```

Bạn sẽ thấy output:
```
info: Microsoft.Hosting.Lifetime[14]
      Now listening on: https://localhost:5001
      Now listening on: http://localhost:5000
```

### Bước 9.3: Test Endpoints

Mở browser và truy cập:

1. **Swagger UI**: http://localhost:5000/swagger
2. **Health Check**: http://localhost:5000/health
3. **Config Check**: http://localhost:5000/api/health/config

Hoặc dùng curl:

```bash
# Health check
curl http://localhost:5000/health

# Config check
curl http://localhost:5000/api/health/config

# Test Gemini (placeholder)
curl http://localhost:5000/api/health/test-gemini
```

**Expected Response** (test-gemini):
```json
{
  "success": true,
  "response": "Placeholder response from Gemini",
  "timestamp": "2025-10-11T10:30:00.000Z"
}
```

---

## ✅ Verification Checklist

Đảm bảo tất cả items sau đều ✅:

- [ ] `dotnet build` chạy thành công không có errors
- [ ] Demo API start được (`dotnet run`)
- [ ] Swagger UI hiển thị đúng (http://localhost:5000/swagger)
- [ ] `/health` endpoint return 200 OK
- [ ] `/api/health/config` hiển thị config (không show API key raw)
- [ ] `/api/health/test-gemini` return placeholder response
- [ ] `appsettings.Development.json` có API key (và đã add vào .gitignore)
- [ ] Cấu trúc thư mục đúng như design
- [ ] AI.Core library build thành công
- [ ] Demo API reference được AI.Core

---

## 🐛 Troubleshooting

### Issue: "Could not find a part of the path"
**Solution**: Đảm bảo bạn đang ở đúng thư mục khi chạy commands

### Issue: "The type or namespace name 'X' could not be found"
**Solution**: 
```bash
dotnet restore
dotnet build
```

### Issue: "Gemini API Key is required"
**Solution**: Kiểm tra `appsettings.Development.json` có API key chưa

### Issue: "Cannot find Swagger UI"
**Solution**: Đảm bảo đang chạy trong Development mode:
```bash
$env:ASPNETCORE_ENVIRONMENT="Development"  # PowerShell
export ASPNETCORE_ENVIRONMENT=Development   # Bash
dotnet run
```

---

## 📝 Summary

Đã hoàn thành:
- ✅ Tạo 2 projects (Demo API + AI.Core)
- ✅ Cài đặt tất cả dependencies
- ✅ Setup configuration cho Gemini
- ✅ Tạo placeholder services
- ✅ Verify build và run thành công

---

**Tiếp theo**: [STEP 2 - Design Data Structures](./STEP_02_DATA_STRUCTURES.md) →

