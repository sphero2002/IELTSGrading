# STEP 3: Implement AI Core (Generic Gemini Client)

## 🎯 Mục Tiêu Bước Này

- Implement **generic** GeminiClient - chỉ lo giao tiếp với Gemini API
- Support text input, file input (future)
- Handle HTTP errors, retry, timeout
- Parse raw Gemini JSON response → plain text
- **KHÔNG** chứa business logic cụ thể (IELTS, grading, etc.)

**Thời gian ước tính**: 3 giờ

---

## 📋 Checklist

- [ ] Implement generic GeminiClient
- [ ] Support multiple API keys rotation (429 errors)
- [ ] Handle retry with exponential backoff
- [ ] Error handling & logging
- [ ] Test với Gemini API

---

## 🏗️ Kiến Trúc Phân Tách

```
┌─────────────────────────────────────────┐
│   IELTSGrading.AI.Core (GENERIC)        │
│   - IGeminiClient                        │
│   - GeminiClient                         │
│   - GeminiRequest/Response models        │
│   - KHÔNG biết gì về IELTS/grading      │
└─────────────────────────────────────────┘
                    ▲
                    │ sử dụng
                    │
┌─────────────────────────────────────────┐
│   IELTSGrading.Application              │
│   - IELTSGradingService                 │
│   - PromptBuilder (IELTS-specific)      │
│   - ResponseParser (IELTS-specific)     │
│   - Business logic                       │
└─────────────────────────────────────────┘
```

---

## 1️⃣ Implement Generic Gemini Client

### File: `IELTSGrading.AI.Core/Services/IGeminiClient.cs`

```csharp
namespace IELTSGrading.AI.Core.Services;

/// <summary>
/// Generic Gemini API client - NO business logic
/// </summary>
public interface IGeminiClient
{
    /// <summary>
    /// Generate text content from text prompt (returns raw string)
    /// </summary>
    Task<string> GenerateContentAsync(
        string prompt, 
        CancellationToken cancellationToken = default);
    
    /// <summary>
    /// Generate content with custom config (returns raw string)
    /// </summary>
    Task<string> GenerateContentAsync(
        string prompt,
        GeminiGenerationConfig? config = null,
        CancellationToken cancellationToken = default);
    
    /// <summary>
    /// Generate and parse response to strongly-typed object
    /// Gemini will be instructed to return JSON format
    /// </summary>
    Task<T> GenerateContentAsync<T>(
        string prompt,
        GeminiGenerationConfig? config = null,
        CancellationToken cancellationToken = default) where T : class;
    
    /// <summary>
    /// Generate content with files (future: for handwriting OCR)
    /// </summary>
    Task<string> GenerateContentWithFilesAsync(
        string prompt,
        IEnumerable<byte[]> files,
        GeminiGenerationConfig? config = null,
        CancellationToken cancellationToken = default);
}
```

### File: `IELTSGrading.AI.Core/Services/GeminiClient.cs`

```csharp
using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using IELTSGrading.AI.Core.Configuration;
using IELTSGrading.AI.Core.Models;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace IELTSGrading.AI.Core.Services;

/// <summary>
/// Generic Gemini API client - handles HTTP communication only
/// NO business logic, NO domain-specific knowledge
/// </summary>
public class GeminiClient : IGeminiClient
{
    private readonly HttpClient _httpClient;
    private readonly GeminiOptions _options;
    private readonly ILogger<GeminiClient> _logger;
    private int _currentApiKeyIndex = 0;
    
    public GeminiClient(
        HttpClient httpClient,
        IOptions<GeminiOptions> options,
        ILogger<GeminiClient> logger)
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
        var request = BuildRequest(prompt);
        return await CallGeminiApiWithRetryAsync(request, cancellationToken);
    }
    
    public async Task<string> GenerateContentAsync(
        string prompt,
        GeminiGenerationConfig? config = null,
        CancellationToken cancellationToken = default)
    {
        var request = BuildRequest(prompt, config);
        return await CallGeminiApiWithRetryAsync(request, cancellationToken);
    }
    
    public async Task<T> GenerateContentAsync<T>(
        string prompt,
        GeminiGenerationConfig? config = null,
        CancellationToken cancellationToken = default) where T : class
    {
        // Generate JSON schema from type T
        var jsonSchema = GenerateJsonSchemaFromType<T>();
        
        // Enhance prompt to request JSON format with schema
        var jsonPrompt = $@"{prompt}

**IMPORTANT**: Return ONLY a valid JSON object (no markdown, no explanation, no code blocks) matching this structure:

{jsonSchema}

Ensure the response is parseable JSON.";
        
        // Get raw JSON string from Gemini
        var jsonResponse = await GenerateContentAsync(jsonPrompt, config, cancellationToken);
        
        // Clean up response (remove markdown code blocks if present)
        var cleanedJson = CleanJsonResponse(jsonResponse);
        
        try
        {
            var options = new JsonSerializerOptions
            {
                PropertyNameCaseInsensitive = true,
                PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
                DefaultIgnoreCondition = System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull
            };
            
            var result = JsonSerializer.Deserialize<T>(cleanedJson, options);
            
            if (result == null)
            {
                throw new InvalidOperationException($"Failed to deserialize Gemini response to type {typeof(T).Name}");
            }
            
            return result;
        }
        catch (JsonException ex)
        {
            _logger.LogError(ex, "Failed to parse Gemini JSON response. Raw response: {Response}", cleanedJson);
            throw new InvalidOperationException($"Failed to parse Gemini response as {typeof(T).Name}: {ex.Message}", ex);
        }
    }
    
    private GeminiRequest BuildRequest(string prompt, GeminiGenerationConfig? customConfig = null)
    {
        return new GeminiRequest
        {
            Contents = new List<GeminiContent>
            {
                new GeminiContent
                {
                    Role = "user",
                    Parts = new List<GeminiPart>
                    {
                        new GeminiPart { Text = prompt }
                    }
                }
            },
            GenerationConfig = customConfig ?? new GeminiGenerationConfig
            {
                Temperature = _options.Temperature,
                TopK = _options.TopK,
                TopP = _options.TopP,
                MaxOutputTokens = _options.MaxTokens
            },
            SafetySettings = GetDefaultSafetySettings()
        };
    }
    
    private static string GenerateJsonSchemaFromType<T>()
    {
        var type = typeof(T);
        var properties = type.GetProperties();
        
        var schema = new StringBuilder();
        schema.AppendLine("{");
        
        for (int i = 0; i < properties.Length; i++)
        {
            var prop = properties[i];
            var propName = JsonNamingPolicy.CamelCase.ConvertName(prop.Name);
            var propType = GetJsonType(prop.PropertyType);
            
            schema.Append($"  \"{propName}\": {propType}");
            
            if (i < properties.Length - 1)
                schema.AppendLine(",");
            else
                schema.AppendLine();
        }
        
        schema.AppendLine("}");
        
        return schema.ToString();
    }
    
    private static string GetJsonType(Type type)
    {
        // Handle nullable types
        var underlyingType = Nullable.GetUnderlyingType(type) ?? type;
        
        if (underlyingType == typeof(string))
            return "\"string\"";
        if (underlyingType == typeof(int) || underlyingType == typeof(long) || 
            underlyingType == typeof(decimal) || underlyingType == typeof(double) || 
            underlyingType == typeof(float))
            return "0";
        if (underlyingType == typeof(bool))
            return "true";
        if (underlyingType == typeof(DateTime))
            return "\"2024-01-01T00:00:00Z\"";
        
        // Handle arrays and lists
        if (type.IsArray || (type.IsGenericType && 
            (type.GetGenericTypeDefinition() == typeof(List<>) || 
             type.GetGenericTypeDefinition() == typeof(IEnumerable<>))))
        {
            var elementType = type.IsArray ? type.GetElementType()! : type.GetGenericArguments()[0];
            var elementExample = GetJsonType(elementType);
            return $"[{elementExample}]";
        }
        
        // Complex object
        return "{}";
    }
    
    private static string CleanJsonResponse(string response)
    {
        // Remove markdown code blocks if present
        var cleaned = response.Trim();
        
        // Remove ```json and ```
        if (cleaned.StartsWith("```json", StringComparison.OrdinalIgnoreCase))
        {
            cleaned = cleaned.Substring(cleaned.IndexOf('\n') + 1);
        }
        else if (cleaned.StartsWith("```"))
        {
            cleaned = cleaned.Substring(cleaned.IndexOf('\n') + 1);
        }
        
        if (cleaned.EndsWith("```"))
        {
            cleaned = cleaned.Substring(0, cleaned.LastIndexOf("```"));
        }
        
        return cleaned.Trim();
    }
    
    public async Task<string> GenerateContentWithFilesAsync(
        string prompt,
        IEnumerable<byte[]> files,
        GeminiGenerationConfig? config = null,
        CancellationToken cancellationToken = default)
    {
        // Future implementation for OCR/image analysis
        throw new NotImplementedException("File upload will be implemented in future for handwriting OCR");
    }
    
    private async Task<string> CallGeminiApiWithRetryAsync(
        GeminiRequest request,
        CancellationToken cancellationToken)
    {
        const int maxRetries = 3;
        int attempt = 0;
        
        while (attempt < maxRetries)
        {
            try
            {
                attempt++;
                _logger.LogInformation(
                    "Calling Gemini API (attempt {Attempt}/{MaxRetries}), prompt length: {Length}", 
                    attempt, maxRetries, request.Contents[0].Parts[0].Text?.Length ?? 0);
                
                var apiKey = GetCurrentApiKey();
                var url = $"/models/{_options.Model}:generateContent?key={apiKey}";
                
                var jsonOptions = new JsonSerializerOptions
                {
                    PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
                    DefaultIgnoreCondition = System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull
                };
                
                var response = await _httpClient.PostAsJsonAsync(url, request, jsonOptions, cancellationToken);
                
                // Handle 429 (Rate Limit) - rotate API key
                if (response.StatusCode == HttpStatusCode.TooManyRequests)
                {
                    _logger.LogWarning("Rate limit (429) hit, rotating to next API key");
                    RotateApiKey();
                    
                    if (attempt < maxRetries)
                    {
                        var delay = TimeSpan.FromSeconds(Math.Pow(2, attempt)); // Exponential backoff
                        await Task.Delay(delay, cancellationToken);
                        continue;
                    }
                }
                
                if (!response.IsSuccessStatusCode)
                {
                    var errorContent = await response.Content.ReadAsStringAsync(cancellationToken);
                    _logger.LogError("Gemini API error: {StatusCode} - {Error}", 
                        response.StatusCode, errorContent);
                    
                    throw new HttpRequestException(
                        $"Gemini API returned {response.StatusCode}: {errorContent}");
                }
                
                var geminiResponse = await response.Content.ReadFromJsonAsync<GeminiResponse>(
                    jsonOptions, cancellationToken);
                
                if (geminiResponse?.Candidates == null || geminiResponse.Candidates.Count == 0)
                {
                    throw new InvalidOperationException("No candidates returned from Gemini API");
                }
                
                var text = geminiResponse.Candidates[0].Content?.Parts?[0].Text ?? string.Empty;
                
                _logger.LogInformation("Gemini API response received. Length: {Length}, Tokens: {Tokens}", 
                    text.Length, 
                    geminiResponse.UsageMetadata?.TotalTokenCount ?? 0);
                
                return text;
            }
            catch (HttpRequestException ex) when (attempt < maxRetries)
            {
                _logger.LogWarning(ex, "HTTP request failed (attempt {Attempt}), retrying...", attempt);
                
                var delay = TimeSpan.FromSeconds(Math.Pow(2, attempt));
                await Task.Delay(delay, cancellationToken);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error calling Gemini API");
                throw;
            }
        }
        
        throw new HttpRequestException($"Failed to call Gemini API after {maxRetries} attempts");
    }
    
    private string GetCurrentApiKey()
    {
        return _options.ApiKeys[_currentApiKeyIndex % _options.ApiKeys.Count];
    }
    
    private void RotateApiKey()
    {
        if (_options.ApiKeys != null && _options.ApiKeys.Count > 1)
        {
            _currentApiKeyIndex = (_currentApiKeyIndex + 1) % _options.ApiKeys.Count;
            _logger.LogInformation("Rotated to API key index: {Index}", _currentApiKeyIndex);
        }
    }
    
    private static List<GeminiSafetySetting> GetDefaultSafetySettings()
    {
        return new List<GeminiSafetySetting>
        {
            new GeminiSafetySetting { Category = "HARM_CATEGORY_HARASSMENT", Threshold = "BLOCK_NONE" },
            new GeminiSafetySetting { Category = "HARM_CATEGORY_HATE_SPEECH", Threshold = "BLOCK_NONE" },
            new GeminiSafetySetting { Category = "HARM_CATEGORY_SEXUALLY_EXPLICIT", Threshold = "BLOCK_NONE" },
            new GeminiSafetySetting { Category = "HARM_CATEGORY_DANGEROUS_CONTENT", Threshold = "BLOCK_NONE" }
        };
    }
}
```

---

## 2️⃣ Gemini Models (Generic DTOs)

### File: `IELTSGrading.AI.Core/Models/GeminiRequest.cs`

```csharp
using System.Text.Json.Serialization;

namespace IELTSGrading.AI.Core.Models;

/// <summary>
/// Gemini API request - generic, no business logic
/// </summary>
public class GeminiRequest
{
    [JsonPropertyName("contents")]
    public List<GeminiContent> Contents { get; set; } = new();
    
    [JsonPropertyName("generationConfig")]
    public GeminiGenerationConfig? GenerationConfig { get; set; }
    
    [JsonPropertyName("safetySettings")]
    public List<GeminiSafetySetting>? SafetySettings { get; set; }
}

public class GeminiContent
{
    [JsonPropertyName("role")]
    public string Role { get; set; } = "user";
    
    [JsonPropertyName("parts")]
    public List<GeminiPart> Parts { get; set; } = new();
}

public class GeminiPart
{
    [JsonPropertyName("text")]
    public string? Text { get; set; }
    
    [JsonPropertyName("inlineData")]
    public GeminiInlineData? InlineData { get; set; }  // For future file upload
}

public class GeminiInlineData
{
    [JsonPropertyName("mimeType")]
    public string MimeType { get; set; } = string.Empty;
    
    [JsonPropertyName("data")]
    public string Data { get; set; } = string.Empty;  // Base64 encoded
}

public class GeminiGenerationConfig
{
    [JsonPropertyName("temperature")]
    public double Temperature { get; set; } = 0.7;
    
    [JsonPropertyName("topK")]
    public int TopK { get; set; } = 40;
    
    [JsonPropertyName("topP")]
    public double TopP { get; set; } = 0.95;
    
    [JsonPropertyName("maxOutputTokens")]
    public int MaxOutputTokens { get; set; } = 4096;
}

public class GeminiSafetySetting
{
    [JsonPropertyName("category")]
    public string Category { get; set; } = string.Empty;
    
    [JsonPropertyName("threshold")]
    public string Threshold { get; set; } = "BLOCK_NONE";
}
```

### File: `IELTSGrading.AI.Core/Models/GeminiResponse.cs`

```csharp
using System.Text.Json.Serialization;

namespace IELTSGrading.AI.Core.Models;

/// <summary>
/// Gemini API response - generic
/// </summary>
public class GeminiResponse
{
    [JsonPropertyName("candidates")]
    public List<GeminiCandidate> Candidates { get; set; } = new();
    
    [JsonPropertyName("usageMetadata")]
    public GeminiUsageMetadata? UsageMetadata { get; set; }
}

public class GeminiCandidate
{
    [JsonPropertyName("content")]
    public GeminiContent? Content { get; set; }
    
    [JsonPropertyName("finishReason")]
    public string? FinishReason { get; set; }
    
    [JsonPropertyName("safetyRatings")]
    public List<GeminiSafetyRating>? SafetyRatings { get; set; }
}

public class GeminiSafetyRating
{
    [JsonPropertyName("category")]
    public string Category { get; set; } = string.Empty;
    
    [JsonPropertyName("probability")]
    public string Probability { get; set; } = string.Empty;
}

public class GeminiUsageMetadata
{
    [JsonPropertyName("promptTokenCount")]
    public int PromptTokenCount { get; set; }
    
    [JsonPropertyName("candidatesTokenCount")]
    public int CandidatesTokenCount { get; set; }
    
    [JsonPropertyName("totalTokenCount")]
    public int TotalTokenCount { get; set; }
}
```

---

## 3️⃣ Configuration (Đơn giản - Chỉ 1 Class)

### File: `IELTSGrading.AI.Core/Configuration/GeminiOptions.cs`

```csharp
namespace IELTSGrading.AI.Core.Configuration;

/// <summary>
/// Gemini configuration - simple and focused
/// </summary>
public class GeminiOptions
{
    public const string SectionName = "Gemini";
    
    // ============ API Connection ============
    
    /// <summary>
    /// Multiple API keys for rotation (if rate limit 429)
    /// </summary>
    public List<string> ApiKeys { get; set; } = new();
    
    /// <summary>
    /// Gemini model to use
    /// </summary>
    public string Model { get; set; } = "gemini-1.5-pro-latest";
    
    // ============ AI Generation Parameters ============
    
    /// <summary>
    /// Controls randomness (0.0 = deterministic, 1.0 = creative)
    /// </summary>
    public double Temperature { get; set; } = 0.7;
    
    /// <summary>
    /// Max tokens to generate
    /// </summary>
    public int MaxTokens { get; set; } = 4096;
    
    /// <summary>
    /// Top-p sampling (nucleus sampling)
    /// </summary>
    public double TopP { get; set; } = 0.95;
    
    /// <summary>
    /// Top-k sampling
    /// </summary>
    public int TopK { get; set; } = 40;
    
    // ============ Internal (with defaults) ============
    
    internal string ApiUrl { get; } = "https://generativelanguage.googleapis.com/v1beta";
    internal int TimeoutSeconds { get; } = 120;
    
    // ============ Validation ============
    
    public void Validate()
    {
        if (ApiKeys == null || ApiKeys.Count == 0)
            throw new InvalidOperationException("At least one Gemini API Key is required");
        
        if (string.IsNullOrWhiteSpace(Model))
            throw new InvalidOperationException("Gemini Model is required");
    }
}
```

---

## 4️⃣ Service Registration (Generic Client Only)

### File: `IELTSGrading.AI.Core/Extensions/ServiceCollectionExtensions.cs`

```csharp
using IELTSGrading.AI.Core.Configuration;
using IELTSGrading.AI.Core.Services;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;

namespace IELTSGrading.AI.Core.Extensions;

public static class ServiceCollectionExtensions
{
    /// <summary>
    /// Register generic Gemini client (AI.Core layer)
    /// </summary>
    public static IServiceCollection AddGeminiClient(
        this IServiceCollection services, 
        IConfiguration configuration)
    {
        // Bind configuration
        services.Configure<GeminiOptions>(configuration.GetSection(GeminiOptions.SectionName));
        
        // Validate configuration on startup
        services.AddOptions<GeminiOptions>()
            .ValidateOnStart();
        
        // Register HTTP client
        services.AddHttpClient<IGeminiClient, GeminiClient>((serviceProvider, client) =>
        {
            var options = serviceProvider.GetRequiredService<IOptions<GeminiOptions>>().Value;
            client.BaseAddress = new Uri(options.ApiUrl);
            client.Timeout = TimeSpan.FromSeconds(options.TimeoutSeconds);
        });
        
        // Register generic client
        services.AddScoped<IGeminiClient, GeminiClient>();
        
        return services;
    }
}
```

---

## 5️⃣ Test Generic Gemini Client

### File: `IELTSGrading.API.Demo/Controllers/GeminiTestController.cs`

```csharp
using IELTSGrading.AI.Core.Services;
using Microsoft.AspNetCore.Mvc;

namespace IELTSGrading.API.Demo.Controllers;

[ApiController]
[Route("api/test/[controller]")]
public class GeminiTestController : ControllerBase
{
    private readonly IGeminiClient _geminiClient;
    private readonly ILogger<GeminiTestController> _logger;
    
    public GeminiTestController(
        IGeminiClient geminiClient,
        ILogger<GeminiTestController> logger)
    {
        _geminiClient = geminiClient;
        _logger = logger;
    }
    
    /// <summary>
    /// Test basic Gemini API call
    /// </summary>
    [HttpPost("simple")]
    public async Task<IActionResult> TestSimple([FromBody] TestRequest request, CancellationToken ct)
    {
        try
        {
            _logger.LogInformation("Testing Gemini with prompt: {Prompt}", request.Prompt);
            
            var response = await _geminiClient.GenerateContentAsync(request.Prompt, ct);
            
            return Ok(new
            {
                success = true,
                prompt = request.Prompt,
                response = response,
                responseLength = response.Length
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Test simple failed");
            return StatusCode(500, new { success = false, error = ex.Message });
        }
    }
    
    /// <summary>
    /// Test with custom generation config
    /// </summary>
    [HttpPost("custom-config")]
    public async Task<IActionResult> TestCustomConfig([FromBody] TestRequest request, CancellationToken ct)
    {
        try
        {
            var config = new AI.Core.Models.GeminiGenerationConfig
            {
                Temperature = 0.9,
                MaxOutputTokens = 1024,
                TopP = 0.95,
                TopK = 40
            };
            
            var response = await _geminiClient.GenerateContentAsync(request.Prompt, config, ct);
            
            return Ok(new
            {
                success = true,
                config = new
                {
                    temperature = config.Temperature,
                    maxTokens = config.MaxOutputTokens
                },
                response = response
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Test custom config failed");
            return StatusCode(500, new { success = false, error = ex.Message });
        }
    }
    
    /// <summary>
    /// Test generic type parsing - Gemini returns JSON and parses to object
    /// JSON schema is auto-generated from type T
    /// </summary>
    [HttpPost("json-response")]
    public async Task<IActionResult> TestJsonResponse(CancellationToken ct)
    {
        try
        {
            // NO NEED to specify JSON structure - it's auto-generated from type T
            var prompt = @"Analyze the following sentence for IELTS Writing:
'Children should be taught by their parents.'

Provide:
- The sentence
- Grammar score (0-9 scale)
- List of grammar/style issues found
- List of suggestions for improvement";
            
            // Generic method will:
            // 1. Auto-generate JSON schema from SentenceAnalysisResult type
            // 2. Inject schema into prompt
            // 3. Parse Gemini response to object
            var result = await _geminiClient.GenerateContentAsync<SentenceAnalysisResult>(prompt, ct);
            
            return Ok(new
            {
                success = true,
                parsedObject = result,
                objectType = result.GetType().Name,
                autoGeneratedSchema = true
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Test JSON response failed");
            return StatusCode(500, new { success = false, error = ex.Message });
        }
    }
}

public class TestRequest
{
    public string Prompt { get; set; } = string.Empty;
}

// Example DTO for testing generic parsing
public class SentenceAnalysisResult
{
    public string Sentence { get; set; } = string.Empty;
    public decimal GrammarScore { get; set; }
    public List<string> Issues { get; set; } = new();
    public List<string> Suggestions { get; set; } = new();
}

/* 
 * Auto-generated JSON schema from SentenceAnalysisResult will be:
 * {
 *   "sentence": "string",
 *   "grammarScore": 0,
 *   "issues": ["string"],
 *   "suggestions": ["string"]
 * }
 * 
 * This schema is automatically injected into the prompt sent to Gemini!
 */
```

### Update `appsettings.json` - Simple Config:

```json
{
  "Gemini": {
    "ApiKeys": [
      "YOUR_API_KEY_1",
      "YOUR_API_KEY_2",
      "YOUR_API_KEY_3"
    ],
    "Model": "gemini-1.5-pro-latest",
    "Temperature": 0.7,
    "MaxTokens": 4096,
    "TopP": 0.95,
    "TopK": 40
  }
}
```

**Giải thích:**
- `ApiKeys`: Danh sách API keys (auto-rotate khi 429)
- `Model`: Gemini model (default: `gemini-1.5-pro-latest`)
- `Temperature`: 0.0 (chính xác) → 1.0 (sáng tạo)
- `MaxTokens`: Số tokens tối đa generate
- `TopP`, `TopK`: Sampling parameters (có thể bỏ qua, dùng default)

### Test Commands:

```bash
# Test simple (raw string response)
curl -X POST http://localhost:5000/api/test/geminitest/simple \
  -H "Content-Type: application/json" \
  -d '{"prompt": "What is IELTS? Explain briefly."}'

# Test custom config
curl -X POST http://localhost:5000/api/test/geminitest/custom-config \
  -H "Content-Type: application/json" \
  -d '{"prompt": "Write a creative story about AI."}'

# Test JSON parsing (generic type T)
curl -X POST http://localhost:5000/api/test/geminitest/json-response \
  -H "Content-Type: application/json"
```

---

## ✅ Verification Checklist

- [ ] GeminiClient gọi API thành công
- [ ] Multiple API keys rotation hoạt động (429 handling)
- [ ] Retry logic với exponential backoff
- [ ] Error handling và logging đầy đủ
- [ ] Timeout configuration hoạt động
- [ ] Test endpoints trả về kết quả đúng (string)
- [ ] Generic method `GenerateContentAsync<T>` parse JSON thành object
- [ ] JSON cleanup (remove markdown blocks) hoạt động
- [ ] KHÔNG có IELTS/grading logic trong AI.Core

---

## 📝 Summary

**Đã hoàn thành AI.Core (Generic Layer):**
- ✅ Generic `IGeminiClient` - chỉ lo HTTP communication
- ✅ **Generic method `GenerateContentAsync<T>`** - parse JSON response to strongly-typed object
  - ✨ **Auto-generate JSON schema from type T** (không cần hard-code structure)
  - ✨ Tự động inject schema vào prompt
  - ✨ Parse response thành object T
- ✅ Gemini request/response models (generic DTOs)
- ✅ API key rotation (429 handling) + exponential backoff
- ✅ Retry logic với exponential backoff
- ✅ JSON cleanup (remove markdown blocks)
- ✅ Configuration với multiple API keys
- ✅ Service registration
- ✅ Test endpoints (string & generic object)

**Tách biệt rõ ràng:**
- ✅ AI.Core = Generic Gemini client (reusable)
  - `GenerateContentAsync(prompt)` → string (raw text)
  - `GenerateContentAsync<T>(prompt)` → object T (auto schema + parse)
- ⏭️ Application = Business logic (IELTS-specific) → xem file mới

**Ví dụ sử dụng:**
```csharp
// Example 1: Raw string
var text = await geminiClient.GenerateContentAsync("Explain IELTS");

// Example 2: Strongly-typed object (auto schema)
var result = await geminiClient.GenerateContentAsync<GradingResult>(
    "Grade this essay: ..."
);
// → GeminiClient tự động generate JSON schema từ GradingResult
// → Inject vào prompt
// → Parse response thành GradingResult object
```

---

## 🚀 Tiếp Theo

Bạn **ĐÃ** có **generic AI.Core**.

Tiếp theo, **business logic layer** (IELTS-specific) sẽ được triển khai trong:

**→ [STEP 3B - Implement Business Logic (Application Layer)](./STEP_03B_APPLICATION_SERVICE.md)**

Sau đó mới tới:

**→ [STEP 4 - Implement API Endpoints](./STEP_04_API_ENDPOINTS.md)**

