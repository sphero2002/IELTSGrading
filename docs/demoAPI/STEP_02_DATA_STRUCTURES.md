# STEP 2: Design Data Structures

## 🎯 Mục Tiêu Bước Này

- Design Request/Response models cho Demo API
- Design DTOs cho Gemini AI communication
- Define validation rules
- Create enums và constants

**Thời gian ước tính**: 2 giờ

---

## 📋 Checklist

- [ ] Create Request models
- [ ] Create Response models  
- [ ] Create Gemini DTOs
- [ ] Create enums
- [ ] Create validators
- [ ] Test models serialization/deserialization

---

## 1️⃣ Enums & Constants

### File: `IELTSGrading.AI.Core/Models/Enums.cs`

```csharp
namespace IELTSGrading.AI.Core.Models;

/// <summary>
/// IELTS Writing Task 2 criteria
/// </summary>
public enum GradingCriteria
{
    TaskResponse,
    CoherenceCohesion,
    LexicalResource,
    GrammarAccuracy
}

/// <summary>
    /// Essay segment types
/// </summary>
public enum SegmentType
{
    Unknown = 0,
    Introduction = 1,
    ThesisStatement = 2,
    BodyParagraph = 3,
    TopicSentence = 4,
    Conclusion = 5
}

/// <summary>
/// Feedback language
/// </summary>
public enum FeedbackLanguage
{
    Vietnamese,
    English
}

/// <summary>
/// Processing status
/// </summary>
public enum ProcessingStatus
{
    Pending,
    InProgress,
    Completed,
    Failed
}
```

### File: `IELTSGrading.AI.Core/Models/Constants.cs`

```csharp
namespace IELTSGrading.AI.Core.Models;

public static class Constants
{
    // Band score constants
    public const decimal MIN_BAND_SCORE = 0.0m;
    public const decimal MAX_BAND_SCORE = 9.0m;
    public const decimal BAND_INCREMENT = 0.5m;
    
    // Criteria identifiers
    public static class CriteriaNames
    {
        public const string TASK_RESPONSE = "task-response";
        public const string COHERENCE_COHESION = "coherence-cohesion";
        public const string LEXICAL_RESOURCE = "lexical-resource";
        public const string GRAMMAR_ACCURACY = "grammar-accuracy";
    }
}
```

---

## 2️⃣ API Request Models

### File: `IELTSGrading.API.Demo/Models/Requests/GradeEssayRequest.cs`

```csharp
using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Http;

namespace IELTSGrading.API.Demo.Models.Requests;

/// <summary>
/// Request to grade a full IELTS essay - Upload txt file
/// </summary>
public class GradeEssayRequest
{
    /// <summary>
    /// Essay prompt/question (đề bài)
    /// </summary>
    [Required(ErrorMessage = "Prompt is required")]
    public string Prompt { get; set; } = string.Empty;
    
    /// <summary>
    /// Essay file (txt format) - bài viết của user
    /// </summary>
    [Required(ErrorMessage = "Essay file is required")]
    public IFormFile EssayFile { get; set; } = null!;
    
    /// <summary>
    /// Feedback language (vi or en)
    /// </summary>
    public string Language { get; set; } = "vi";
    
    /// <summary>
    /// Include segment analysis
    /// </summary>
    public bool IncludeSegmentAnalysis { get; set; } = true;
    
    /// <summary>
    /// Include vocabulary suggestions
    /// </summary>
    public bool IncludeVocabularySuggestions { get; set; } = true;
}
```

### File: `IELTSGrading.API.Demo/Models/Requests/AnalyzeCriteriaRequest.cs`

```csharp
using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Http;

namespace IELTSGrading.API.Demo.Models.Requests;

/// <summary>
/// Request to analyze a specific IELTS criteria
/// </summary>
public class AnalyzeCriteriaRequest
{
    [Required]
    public string Prompt { get; set; } = string.Empty;
    
    /// <summary>
    /// Essay file (txt format)
    /// </summary>
    [Required]
    public IFormFile EssayFile { get; set; } = null!;
    
    /// <summary>
    /// Criteria to analyze: task-response, coherence-cohesion, lexical-resource, grammar-accuracy
    /// </summary>
    [Required]
    public string Criteria { get; set; } = string.Empty;
    
    public string Language { get; set; } = "vi";
}
```

### File: `IELTSGrading.API.Demo/Models/Requests/SuggestVocabularyRequest.cs`

```csharp
using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Http;

namespace IELTSGrading.API.Demo.Models.Requests;

public class SuggestVocabularyRequest
{
    /// <summary>
    /// Essay file (txt format)
    /// </summary>
    [Required]
    public IFormFile EssayFile { get; set; } = null!;
    
    /// <summary>
    /// Maximum number of suggestions to return
    /// </summary>
    public int Limit { get; set; } = 10;
    
    public string Language { get; set; } = "vi";
}
```

### File: `IELTSGrading.API.Demo/Models/Requests/AnalyzeSegmentRequest.cs`

```csharp
using System.ComponentModel.DataAnnotations;

namespace IELTSGrading.API.Demo.Models.Requests;

public class AnalyzeSegmentRequest
{
    [Required]
    public string Prompt { get; set; } = string.Empty;
    
    [Required]
    public string Segment { get; set; } = string.Empty;
    
    /// <summary>
    /// Type of segment: introduction, body, conclusion
    /// </summary>
    [Required]
    public string SegmentType { get; set; } = string.Empty;
    
    public string Language { get; set; } = "vi";
}
```

---

## 3️⃣ API Response Models

### File: `IELTSGrading.API.Demo/Models/Responses/GradingResponse.cs`

```csharp
namespace IELTSGrading.API.Demo.Models.Responses;

public class GradingResponse
{
    public required ScoresDto Scores { get; set; }
    public List<FeedbackDto> Feedbacks { get; set; } = new();
    public List<SegmentAnalysisDto> SegmentAnalysis { get; set; } = new();
    public List<VocabularySuggestionDto> VocabularySuggestions { get; set; } = new();
    public required string ProcessingTime { get; set; }
    public DateTime Timestamp { get; set; } = DateTime.UtcNow;
}

public class ScoresDto
{
    public decimal TaskResponse { get; set; }
    public decimal CoherenceCohesion { get; set; }
    public decimal LexicalResource { get; set; }
    public decimal GrammarAccuracy { get; set; }
    public decimal Overall { get; set; }
}

public class FeedbackDto
{
    public required string Criteria { get; set; }
    public required string Title { get; set; }
    public required string ChainOfThought { get; set; }
    public required string Score { get; set; }
    public required string Feedback { get; set; }
}
```

### File: `IELTSGrading.API.Demo/Models/Responses/CriteriaAnalysisResponse.cs`

```csharp
namespace IELTSGrading.API.Demo.Models.Responses;

public class CriteriaAnalysisResponse
{
    public required string Criteria { get; set; }
    public decimal BandScore { get; set; }
    public required string ChainOfThought { get; set; }
    public required string Feedback { get; set; }
    public List<string> Strengths { get; set; } = new();
    public List<string> Weaknesses { get; set; } = new();
    public List<ImprovementSuggestionDto> Suggestions { get; set; } = new();
    public required string ProcessingTime { get; set; }
}

public class ImprovementSuggestionDto
{
    public required string Issue { get; set; }
    public required string Suggestion { get; set; }
    public string? Example { get; set; }
}
```

### File: `IELTSGrading.API.Demo/Models/Responses/VocabularySuggestionResponse.cs`

```csharp
namespace IELTSGrading.API.Demo.Models.Responses;

public class VocabularySuggestionResponse
{
    public List<VocabularySuggestionDto> Suggestions { get; set; } = new();
    public required string ProcessingTime { get; set; }
}

public class VocabularySuggestionDto
{
    public required string OriginalWord { get; set; }
    public required string Context { get; set; }
    public List<AlternativeWordDto> Alternatives { get; set; } = new();
    public required string Explanation { get; set; }
}

public class AlternativeWordDto
{
    public required string Word { get; set; }
    public required string Meaning { get; set; }
    public required string Example { get; set; }
    public decimal BandLevel { get; set; }
    public List<string> Collocations { get; set; } = new();
}
```

### File: `IELTSGrading.API.Demo/Models/Responses/SegmentAnalysisResponse.cs`

```csharp
namespace IELTSGrading.API.Demo.Models.Responses;

public class SegmentAnalysisResponse
{
    public required SegmentAnalysisDto Analysis { get; set; }
    public required string ProcessingTime { get; set; }
}

public class SegmentAnalysisDto
{
    public required string SegmentType { get; set; }
    public required string Content { get; set; }
    public required string Quality { get; set; } // Good, Satisfactory, Needs Improvement
    public required string Analysis { get; set; }
    public List<string> Strengths { get; set; } = new();
    public List<string> Issues { get; set; } = new();
    public List<string> Suggestions { get; set; } = new();
}
```

### File: `IELTSGrading.API.Demo/Models/Responses/ErrorResponse.cs`

```csharp
namespace IELTSGrading.API.Demo.Models.Responses;

public class ErrorResponse
{
    public required string Error { get; set; }
    public required string Message { get; set; }
    public string? Details { get; set; }
    public DateTime Timestamp { get; set; } = DateTime.UtcNow;
    public string? TraceId { get; set; }
}
```

---

## 4️⃣ Gemini AI Models

### File: `IELTSGrading.AI.Core/Models/GeminiRequest.cs`

```csharp
using System.Text.Json.Serialization;

namespace IELTSGrading.AI.Core.Models;

/// <summary>
/// Request to Gemini API
/// </summary>
public class GeminiRequest
{
    [JsonPropertyName("contents")]
    public List<Content> Contents { get; set; } = new();
    
    [JsonPropertyName("generationConfig")]
    public GenerationConfig? GenerationConfig { get; set; }
    
    [JsonPropertyName("safetySettings")]
    public List<SafetySetting>? SafetySettings { get; set; }
}

public class Content
{
    [JsonPropertyName("role")]
    public string Role { get; set; } = "user";
    
    [JsonPropertyName("parts")]
    public List<Part> Parts { get; set; } = new();
}

public class Part
{
    [JsonPropertyName("text")]
    public string Text { get; set; } = string.Empty;
}

public class GenerationConfig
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

public class SafetySetting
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

public class GeminiResponse
{
    [JsonPropertyName("candidates")]
    public List<Candidate> Candidates { get; set; } = new();
    
    [JsonPropertyName("usageMetadata")]
    public UsageMetadata? UsageMetadata { get; set; }
}

public class Candidate
{
    [JsonPropertyName("content")]
    public Content? Content { get; set; }
    
    [JsonPropertyName("finishReason")]
    public string? FinishReason { get; set; }
    
    [JsonPropertyName("safetyRatings")]
    public List<SafetyRating>? SafetyRatings { get; set; }
}

public class SafetyRating
{
    [JsonPropertyName("category")]
    public string Category { get; set; } = string.Empty;
    
    [JsonPropertyName("probability")]
    public string Probability { get; set; } = string.Empty;
}

public class UsageMetadata
{
    [JsonPropertyName("promptTokenCount")]
    public int PromptTokenCount { get; set; }
    
    [JsonPropertyName("candidatesTokenCount")]
    public int CandidatesTokenCount { get; set; }
    
    [JsonPropertyName("totalTokenCount")]
    public int TotalTokenCount { get; set; }
}
```

### File: `IELTSGrading.AI.Core/Models/GradingResult.cs`

```csharp
namespace IELTSGrading.AI.Core.Models;

/// <summary>
/// Parsed grading result from AI
/// </summary>
public class GradingResult
{
    public decimal BandScore { get; set; }
    public string ChainOfThought { get; set; } = string.Empty;
    public string Feedback { get; set; } = string.Empty;
    public List<string> Strengths { get; set; } = new();
    public List<string> Weaknesses { get; set; } = new();
    public List<ImprovementSuggestion> Suggestions { get; set; } = new();
}

public class ImprovementSuggestion
{
    public string Issue { get; set; } = string.Empty;
    public string Suggestion { get; set; } = string.Empty;
    public string? Example { get; set; }
}

public class VocabularySuggestion
{
    public string OriginalWord { get; set; } = string.Empty;
    public string Context { get; set; } = string.Empty;
    public List<AlternativeWord> Alternatives { get; set; } = new();
    public string Explanation { get; set; } = string.Empty;
}

public class AlternativeWord
{
    public string Word { get; set; } = string.Empty;
    public string Meaning { get; set; } = string.Empty;
    public string Example { get; set; } = string.Empty;
    public decimal BandLevel { get; set; }
    public List<string> Collocations { get; set; } = new();
}

public class SegmentAnalysis
{
    public string SegmentType { get; set; } = string.Empty;
    public string Content { get; set; } = string.Empty;
    public string Quality { get; set; } = string.Empty;
    public string Analysis { get; set; } = string.Empty;
    public List<string> Strengths { get; set; } = new();
    public List<string> Issues { get; set; } = new();
    public List<string> Suggestions { get; set; } = new();
}
```

---

## 5️⃣ Request Validation (File Upload)

**Note**: Validation được thực hiện khi đọc file, không cần FluentValidation phức tạp

- File extension validation: Chỉ chấp nhận `.txt`
- File size limit: Max 2MB
- Content validation: File không được rỗng
- Sử dụng `FileHelper` để validate và đọc file

---

## 6️⃣ Helper Extensions

### File: `IELTSGrading.API.Demo/Extensions/ValidationExtensions.cs`

```csharp
using IELTSGrading.API.Demo.Models.Responses;
using Microsoft.AspNetCore.Mvc;

namespace IELTSGrading.API.Demo.Extensions;

public static class ValidationExtensions
{
    public static IActionResult ToErrorResponse(this FluentValidation.Results.ValidationResult validationResult)
    {
        var errors = validationResult.Errors
            .Select(e => $"{e.PropertyName}: {e.ErrorMessage}");
        
        return new BadRequestObjectResult(new ErrorResponse
        {
            Error = "ValidationError",
            Message = "One or more validation errors occurred",
            Details = string.Join("; ", errors)
        });
    }
}
```

### File: `IELTSGrading.API.Demo/Helpers/FileHelper.cs`

```csharp
using Microsoft.AspNetCore.Http;

namespace IELTSGrading.API.Demo.Helpers;

/// <summary>
/// Helper for reading uploaded text files
/// </summary>
public static class FileHelper
{
    /// <summary>
    /// Read text content from uploaded .txt file
    /// </summary>
    public static async Task<string> ReadTextFileAsync(
        IFormFile file, 
        CancellationToken cancellationToken = default)
    {
        if (file == null || file.Length == 0)
            throw new ArgumentException("File is empty or null");
        
        // Validate file extension
        var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (extension != ".txt")
            throw new ArgumentException($"Only .txt files are allowed. Got: {extension}");
        
        // Read file content with UTF-8 encoding
        using var stream = file.OpenReadStream();
        using var reader = new StreamReader(stream, System.Text.Encoding.UTF8);
        
        var content = await reader.ReadToEndAsync(cancellationToken);
        
        if (string.IsNullOrWhiteSpace(content))
            throw new ArgumentException("File content is empty");
        
        return content.Trim();
    }
    
    /// <summary>
    /// Validate uploaded file
    /// </summary>
    public static bool IsValidTextFile(IFormFile? file, out string? errorMessage)
    {
        errorMessage = null;
        
        if (file == null || file.Length == 0)
        {
            errorMessage = "File is required";
            return false;
        }
        
        // Check extension
        var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (extension != ".txt")
        {
            errorMessage = $"Only .txt files are allowed. Got: {extension}";
            return false;
        }
        
        // Optional: Check file size (max 2MB for essays)
        const long maxSizeBytes = 2 * 1024 * 1024; // 2MB
        if (file.Length > maxSizeBytes)
        {
            errorMessage = $"File size exceeds limit ({maxSizeBytes / (1024 * 1024)}MB)";
            return false;
        }
        
        return true;
    }
}
```

### File: `IELTSGrading.AI.Core/Extensions/StringExtensions.cs`

```csharp
namespace IELTSGrading.AI.Core.Extensions;

public static class StringExtensions
{
    public static int GetWordCount(this string text)
    {
        if (string.IsNullOrWhiteSpace(text))
            return 0;
        
        return text.Split(new[] { ' ', '\n', '\r', '\t' }, 
            StringSplitOptions.RemoveEmptyEntries).Length;
    }
    
    public static decimal RoundToBandScore(this decimal score)
    {
        // Round to nearest 0.5
        return Math.Round(score * 2, MidpointRounding.AwayFromZero) / 2;
    }
}
```

---

## 7️⃣ Update Program.cs với Validators

Update `IELTSGrading.API.Demo/Program.cs`:

```csharp
using FluentValidation;
using IELTSGrading.AI.Core.Configuration;
using IELTSGrading.AI.Core.Extensions;
using IELTSGrading.API.Demo.Validators;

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

// Register FluentValidation
builder.Services.AddValidatorsFromAssemblyContaining<GradeEssayRequestValidator>();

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

app.MapGet("/health", () => Results.Ok(new 
{ 
    status = "healthy", 
    timestamp = DateTime.UtcNow 
}));

app.Run();
```

---

## ✅ Verification

### Test JSON Serialization

Tạo test controller để verify serialization:

```csharp
// IELTSGrading.API.Demo/Controllers/TestController.cs
using IELTSGrading.API.Demo.Models.Requests;
using IELTSGrading.API.Demo.Models.Responses;
using Microsoft.AspNetCore.Mvc;

namespace IELTSGrading.API.Demo.Controllers;

[ApiController]
[Route("api/[controller]")]
public class TestController : ControllerBase
{
    [HttpGet("sample-request")]
    public IActionResult GetSampleRequest()
    {
        return Ok(new GradeEssayRequest
        {
            Prompt = "Some people believe...",
            Essay = "In modern society...",
            Language = "vi",
            IncludeSegmentAnalysis = true,
            IncludeVocabularySuggestions = true
        });
    }
    
    [HttpGet("sample-response")]
    public IActionResult GetSampleResponse()
    {
        return Ok(new GradingResponse
        {
            Scores = new ScoresDto
            {
                TaskResponse = 7.5m,
                CoherenceCohesion = 8.0m,
                LexicalResource = 7.0m,
                GrammarAccuracy = 7.5m,
                Overall = 7.5m
            },
            Feedbacks = new List<FeedbackDto>
            {
                new FeedbackDto
                {
                    Criteria = "task-response",
                    Title = "Task Response",
                    ChainOfThought = "Analysis...",
                    Score = "Band 7.5",
                    Feedback = "Good response..."
                }
            },
            ProcessingTime = "12.5s"
        });
    }
    
    [HttpPost("validate")]
    public IActionResult ValidateRequest([FromBody] GradeEssayRequest request)
    {
        return Ok(new { success = true, message = "Validation passed" });
    }
}
```

### Run Tests

```bash
cd IELTSGrading.API.Demo
dotnet run
```

Test endpoints:
```bash
# Sample request
curl http://localhost:5000/api/test/sample-request

# Sample response
curl http://localhost:5000/api/test/sample-response

# Test validation
curl -X POST http://localhost:5000/api/test/validate \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "Some people believe that children should be taught by their parents...",
    "essay": "In modern society, there is an ongoing debate about whether children should learn social skills from their parents or at school...",
    "language": "vi"
  }'
```

---

## ✅ Verification Checklist

- [ ] All models compile without errors
- [ ] JSON serialization/deserialization works
- [ ] Validators catch invalid inputs
- [ ] Sample requests/responses return correctly
- [ ] Enums có đủ values cần thiết
- [ ] Constants được define đầy đủ
- [ ] Extensions hoạt động đúng (word count, rounding)

---

## 📝 Summary

Đã hoàn thành:
- ✅ Created all Request models
- ✅ Created all Response models
- ✅ Created Gemini DTOs
- ✅ Created enums và constants
- ✅ Created validators
- ✅ Verified serialization works

---

**Tiếp theo**: [STEP 3 - Implement AI Core](./STEP_03_AI_CORE.md) →

