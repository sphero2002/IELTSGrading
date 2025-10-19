# STEP 4: Implement API Endpoints (File Upload)

## 🎯 Mục Tiêu Bước Này

- Implement controllers với **file upload** (.txt)
- Sử dụng IGeminiClient (generic, không có business logic)
- Handle multipart/form-data requests
- Add error handling
- Test tất cả endpoints

**Thời gian ước tính**: 3 giờ

---

## 📋 Checklist

- [ ] Implement DemoGradingController với file upload
- [ ] Add BuildGradingPrompt helper
- [ ] Add DTO for criteria results
- [ ] Add error handling middleware
- [ ] Test multipart/form-data uploads
- [ ] Document API usage

---

## 1️⃣ Criteria Result DTO (for JSON parsing)

### File: `IELTSGrading.API.Demo/Models/CriteriaResult.cs`

```csharp
namespace IELTSGrading.API.Demo.Models;

/// <summary>
/// DTO for Gemini JSON response when grading a criteria
/// </summary>
public class CriteriaResult
{
    public decimal BandScore { get; set; }
    public string ChainOfThought { get; set; } = string.Empty;
    public string Feedback { get; set; } = string.Empty;
    public List<string> Strengths { get; set; } = new();
    public List<string> Weaknesses { get; set; } = new();
    public List<string> Suggestions { get; set; } = new();
}
```

---

## 2️⃣ Main Grading Controller

### File: `IELTSGrading.API.Demo/Controllers/DemoGradingController.cs`

```csharp
using System.Diagnostics;
using System.Text;
using IELTSGrading.AI.Core.Extensions;
using IELTSGrading.AI.Core.Services;
using IELTSGrading.API.Demo.Helpers;
using IELTSGrading.API.Demo.Models;
using IELTSGrading.API.Demo.Models.Requests;
using IELTSGrading.API.Demo.Models.Responses;
using Microsoft.AspNetCore.Mvc;

namespace IELTSGrading.API.Demo.Controllers;

[ApiController]
[Route("api/demo")]
[Produces("application/json")]
public class DemoGradingController : ControllerBase
{
    private readonly IGeminiClient _geminiClient;
    private readonly ILogger<DemoGradingController> _logger;
    
    public DemoGradingController(
        IGeminiClient geminiClient,
        ILogger<DemoGradingController> logger)
    {
        _geminiClient = geminiClient;
        _logger = logger;
    }
    
    /// <summary>
    /// Grade a full IELTS essay (all 4 criteria) - Upload txt file
    /// </summary>
    [HttpPost("grade-essay")]
    [Consumes("multipart/form-data")]
    [ProducesResponseType(typeof(GradingResponse), 200)]
    [ProducesResponseType(typeof(ErrorResponse), 400)]
    [ProducesResponseType(typeof(ErrorResponse), 500)]
    public async Task<IActionResult> GradeEssay(
        [FromForm] GradeEssayRequest request,
        CancellationToken ct)
    {
        var sw = Stopwatch.StartNew();
        
        try
        {
            // Validate file
            if (!FileHelper.IsValidTextFile(request.EssayFile, out var errorMessage))
            {
                return BadRequest(new ErrorResponse
                {
                    Error = "ValidationError",
                    Message = errorMessage!,
                    TraceId = HttpContext.TraceIdentifier
                });
            }
            
            // Read essay content from file
            var essay = await FileHelper.ReadTextFileAsync(request.EssayFile, ct);
            
            _logger.LogInformation("Grading essay: {WordCount} words, File: {FileName}", 
                essay.GetWordCount(), request.EssayFile.FileName);
            
            // Build prompts for each criteria
            var trPrompt = BuildGradingPrompt(request.Prompt, essay, "Task Response", request.Language);
            var ccPrompt = BuildGradingPrompt(request.Prompt, essay, "Coherence & Cohesion", request.Language);
            var lrPrompt = BuildGradingPrompt(request.Prompt, essay, "Lexical Resource", request.Language);
            var graPrompt = BuildGradingPrompt(request.Prompt, essay, "Grammatical Range & Accuracy", request.Language);
            
            // Grade all 4 criteria in parallel using generic client
            var taskResponse = _geminiClient.GenerateContentAsync<CriteriaResult>(trPrompt, ct);
            var coherenceCohesion = _geminiClient.GenerateContentAsync<CriteriaResult>(ccPrompt, ct);
            var lexicalResource = _geminiClient.GenerateContentAsync<CriteriaResult>(lrPrompt, ct);
            var grammarAccuracy = _geminiClient.GenerateContentAsync<CriteriaResult>(graPrompt, ct);
            
            await Task.WhenAll(taskResponse, coherenceCohesion, lexicalResource, grammarAccuracy);
            
            var trResult = await taskResponse;
            var ccResult = await coherenceCohesion;
            var lrResult = await lexicalResource;
            var graResult = await grammarAccuracy;
            
            // Calculate overall score
            var overall = ((trResult.BandScore + ccResult.BandScore + 
                           lrResult.BandScore + graResult.BandScore) / 4).RoundToBandScore();
            
            // Build response
            var response = new GradingResponse
            {
                Scores = new ScoresDto
                {
                    TaskResponse = trResult.BandScore,
                    CoherenceCohesion = ccResult.BandScore,
                    LexicalResource = lrResult.BandScore,
                    GrammarAccuracy = graResult.BandScore,
                    Overall = overall
                },
                Feedbacks = new List<FeedbackDto>
                {
                    MapToFeedbackDto(trResult, "task-response", "Task Response"),
                    MapToFeedbackDto(ccResult, "coherence-cohesion", "Coherence & Cohesion"),
                    MapToFeedbackDto(lrResult, "lexical-resource", "Lexical Resource"),
                    MapToFeedbackDto(graResult, "grammar-accuracy", "Grammatical Range & Accuracy")
                },
                ProcessingTime = $"{sw.Elapsed.TotalSeconds:F1}s"
            };
            
            sw.Stop();
            _logger.LogInformation("Essay graded successfully in {Time}s. Overall: {Score}", 
                sw.Elapsed.TotalSeconds, overall);
            
            return Ok(response);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error grading essay");
            return StatusCode(500, new ErrorResponse
            {
                Error = "GradingError",
                Message = "An error occurred while grading the essay",
                Details = ex.Message,
                TraceId = HttpContext.TraceIdentifier
            });
        }
    }
    
    /// <summary>
    /// Analyze a specific IELTS criteria
    /// </summary>
    [HttpPost("analyze-criteria/{criteria}")]
    [Consumes("multipart/form-data")]
    [ProducesResponseType(typeof(CriteriaAnalysisResponse), 200)]
    [ProducesResponseType(typeof(ErrorResponse), 400)]
    public async Task<IActionResult> AnalyzeCriteria(
        string criteria,
        [FromForm] AnalyzeCriteriaRequest request,
        CancellationToken ct)
    {
        var sw = Stopwatch.StartNew();
        
        try
        {
            // Validate file
            if (!FileHelper.IsValidTextFile(request.EssayFile, out var errorMessage))
            {
                return BadRequest(new ErrorResponse
                {
                    Error = "ValidationError",
                    Message = errorMessage!
                });
            }
            
            // Read essay from file
            var essay = await FileHelper.ReadTextFileAsync(request.EssayFile, ct);
            
            _logger.LogInformation("Analyzing criteria: {Criteria}", criteria);
            
            // Build prompt
            var prompt = BuildGradingPrompt(request.Prompt, essay, criteria, request.Language);
            
            // Call Gemini
            var result = await _geminiClient.GenerateContentAsync<CriteriaResult>(prompt, ct);
            
            sw.Stop();
            
            return Ok(new CriteriaAnalysisResponse
            {
                Criteria = criteria,
                BandScore = result.BandScore,
                ChainOfThought = result.ChainOfThought,
                Feedback = result.Feedback,
                Strengths = result.Strengths,
                Weaknesses = result.Weaknesses,
                Suggestions = result.Suggestions.Select(s => new ImprovementSuggestionDto
                {
                    Issue = "Needs improvement",
                    Suggestion = s
                }).ToList(),
                ProcessingTime = $"{sw.Elapsed.TotalSeconds:F1}s"
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error analyzing criteria: {Criteria}", criteria);
            return StatusCode(500, new ErrorResponse
            {
                Error = "AnalysisError",
                Message = $"An error occurred while analyzing {criteria}",
                Details = ex.Message
            });
        }
    }
    
    /// <summary>
    /// Suggest vocabulary improvements
    /// </summary>
    [HttpPost("suggest-vocabulary")]
    [Consumes("multipart/form-data")]
    [ProducesResponseType(typeof(VocabularySuggestionResponse), 200)]
    [ProducesResponseType(typeof(ErrorResponse), 400)]
    public async Task<IActionResult> SuggestVocabulary(
        [FromForm] SuggestVocabularyRequest request,
        CancellationToken ct)
    {
        var sw = Stopwatch.StartNew();
        
        try
        {
            // Validate & read file
            if (!FileHelper.IsValidTextFile(request.EssayFile, out var errorMessage))
            {
                return BadRequest(new ErrorResponse { Error = "ValidationError", Message = errorMessage! });
            }
            
            var essay = await FileHelper.ReadTextFileAsync(request.EssayFile, ct);
            
            _logger.LogInformation("Suggesting vocabulary for essay with {WordCount} words", 
                essay.GetWordCount());
            
            var prompt = $@"You are an IELTS vocabulary expert.

Analyze the following essay and identify {request.Limit} words/phrases that could be improved to achieve Band 7+ in Lexical Resource.

**Essay:**
{essay}

Provide vocabulary suggestions with:
- Original word
- Academic alternatives (Band 7+)
- Meaning and example for each alternative";
            
            // Use string response since vocab suggestions format is flexible
            var response = await _geminiClient.GenerateContentAsync(prompt, ct);
            
            sw.Stop();
            
            return Ok(new
            {
                suggestions = response,
                processingTime = $"{sw.Elapsed.TotalSeconds:F1}s"
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error suggesting vocabulary");
            return StatusCode(500, new ErrorResponse
            {
                Error = "VocabularyError",
                Message = "An error occurred while generating vocabulary suggestions",
                Details = ex.Message
            });
        }
    }
    
    // Helper methods
    private string BuildGradingPrompt(string essayPrompt, string essay, string criteriaName, string language)
    {
        var languageName = language == "vi" ? "Vietnamese" : "English";
        
        var sb = new StringBuilder();
        sb.AppendLine("You are an experienced IELTS examiner.");
        sb.AppendLine($"Analyze the following essay for **{criteriaName}**.");
        sb.AppendLine();
        sb.AppendLine("**Essay Question:**");
        sb.AppendLine(essayPrompt);
        sb.AppendLine();
        sb.AppendLine("**Student's Essay:**");
        sb.AppendLine(essay);
        sb.AppendLine();
        sb.AppendLine($"**Instructions:** Provide detailed feedback in {languageName}.");
        sb.AppendLine();
        sb.AppendLine("Include:");
        sb.AppendLine("- Band score (0-9, e.g., 7.5)");
        sb.AppendLine("- Chain of thought (analysis process)");
        sb.AppendLine("- Feedback (overall assessment)");
        sb.AppendLine("- Strengths (list)");
        sb.AppendLine("- Weaknesses (list)");
        sb.AppendLine("- Suggestions for improvement (list)");
        
        return sb.ToString();
    }
    
    private FeedbackDto MapToFeedbackDto(CriteriaResult result, string criteria, string title)
    {
        return new FeedbackDto
        {
            Criteria = criteria,
            Title = title,
            ChainOfThought = result.ChainOfThought,
            Score = $"Band {result.BandScore}",
            Feedback = result.Feedback
        };
    }
}
```

---

## 3️⃣ Error Handling Middleware

### File: `IELTSGrading.API.Demo/Middleware/ExceptionHandlingMiddleware.cs`

```csharp
using IELTSGrading.API.Demo.Models.Responses;
using System.Net;
using System.Text.Json;

namespace IELTSGrading.API.Demo.Middleware;

public class ExceptionHandlingMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<ExceptionHandlingMiddleware> _logger;
    
    public ExceptionHandlingMiddleware(
        RequestDelegate next,
        ILogger<ExceptionHandlingMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }
    
    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Unhandled exception occurred");
            await HandleExceptionAsync(context, ex);
        }
    }
    
    private static async Task HandleExceptionAsync(HttpContext context, Exception exception)
    {
        context.Response.ContentType = "application/json";
        context.Response.StatusCode = exception switch
        {
            ArgumentException => (int)HttpStatusCode.BadRequest,
            UnauthorizedAccessException => (int)HttpStatusCode.Unauthorized,
            _ => (int)HttpStatusCode.InternalServerError
        };
        
        var response = new ErrorResponse
        {
            Error = exception.GetType().Name,
            Message = exception.Message,
            Details = exception.StackTrace,
            TraceId = context.TraceIdentifier
        };
        
        var json = JsonSerializer.Serialize(response, new JsonSerializerOptions
        {
            PropertyNamingPolicy = JsonNamingPolicy.CamelCase
        });
        
        await context.Response.WriteAsync(json);
    }
}
```

---

## 4️⃣ Update Program.cs

```csharp
using IELTSGrading.AI.Core.Extensions;
using IELTSGrading.API.Demo.Middleware;

var builder = WebApplication.CreateBuilder(args);

// Add services
builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();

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

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(options =>
    {
        options.SwaggerEndpoint("/swagger/v1/swagger.json", "IELTS Grading Demo API v1");
        options.RoutePrefix = string.Empty; // Swagger UI at root
    });
}

app.UseHttpsRedirection();
app.UseCors("AllowAll");
app.MapControllers();

// Health check
app.MapGet("/health", () => Results.Ok(new 
{ 
    status = "healthy", 
    timestamp = DateTime.UtcNow,
    version = "1.0.0"
})).WithTags("Health");

app.Run();
```

---

## 5️⃣ Sample Requests (Multipart/Form-Data)

### File: `docs/demoAPI/samples/requests.http`

```http
### Health Check
GET http://localhost:5000/health

###

### Grade Full Essay (Upload file)
POST http://localhost:5000/api/demo/grade-essay
Content-Type: multipart/form-data; boundary=----Boundary

------Boundary
Content-Disposition: form-data; name="Prompt"

Some people believe that children should be taught by their parents about how to be good members of society. Others believe that school is the best place to learn this. Discuss both views and give your own opinion.
------Boundary
Content-Disposition: form-data; name="EssayFile"; filename="essay.txt"
Content-Type: text/plain

In modern society, there is an ongoing debate about whether children should learn social skills from their parents or at school. Although the latter opinion can be beneficial in some cases, I believe that family upbringing plays a more important role in educating children to be good parts of the community.

Schools can be considered suitable places for children to learn to be good citizens. With standardized educational methods, schools can foster children's cognitive development so that they are able to contribute to society in the future.
------Boundary
Content-Disposition: form-data; name="Language"

vi
------Boundary
Content-Disposition: form-data; name="IncludeSegmentAnalysis"

false
------Boundary
Content-Disposition: form-data; name="IncludeVocabularySuggestions"

false
------Boundary--

###

### Analyze Task Response Only
POST http://localhost:5000/api/demo/analyze-criteria/task-response
Content-Type: multipart/form-data; boundary=----Boundary

------Boundary
Content-Disposition: form-data; name="Prompt"

Some people believe...
------Boundary
Content-Disposition: form-data; name="EssayFile"; filename="essay.txt"
Content-Type: text/plain

In modern society...
------Boundary
Content-Disposition: form-data; name="Language"

vi
------Boundary--

###

### Suggest Vocabulary (Upload file)
POST http://localhost:5000/api/demo/suggest-vocabulary
Content-Type: multipart/form-data; boundary=----Boundary

------Boundary
Content-Disposition: form-data; name="EssayFile"; filename="essay.txt"
Content-Type: text/plain

Children should learn from parents. Parents are important.
------Boundary
Content-Disposition: form-data; name="Limit"

10
------Boundary
Content-Disposition: form-data; name="Language"

vi
------Boundary--

###
```

### Using curl with file upload:

```bash
# Grade essay (upload file)
curl -X POST http://localhost:5000/api/demo/grade-essay \
  -F "Prompt=Some people believe..." \
  -F "EssayFile=@essay.txt" \
  -F "Language=vi" \
  -F "IncludeSegmentAnalysis=false" \
  -F "IncludeVocabularySuggestions=false"

# Analyze criteria
curl -X POST http://localhost:5000/api/demo/analyze-criteria/task-response \
  -F "Prompt=Some people believe..." \
  -F "EssayFile=@essay.txt" \
  -F "Language=vi"

# Suggest vocabulary
curl -X POST http://localhost:5000/api/demo/suggest-vocabulary \
  -F "EssayFile=@essay.txt" \
  -F "Limit=10" \
  -F "Language=vi"
```

---

## ✅ Testing

### 1. Create test file `essay.txt`:

```text
In modern society, there is an ongoing debate about whether children should learn social skills from their parents or at school. Although the latter opinion can be beneficial in some cases, I believe that family upbringing plays a more important role in educating children to be good parts of the community.

Schools can be considered suitable places for children to learn to be good citizens. With standardized educational methods, schools can foster children's cognitive development so that they are able to contribute to society in the future.
```

### 2. Run the API:

```bash
cd IELTSGrading.API.Demo
dotnet run
```

### 3. Test via Swagger UI:

Open browser: http://localhost:5000

Upload `essay.txt` file in Swagger UI

---

## ✅ Verification Checklist

- [ ] File upload endpoints hoạt động
- [ ] .txt file validation working
- [ ] File size limit enforced (2MB)
- [ ] IGeminiClient generic methods work
- [ ] JSON parsing from Gemini successful
- [ ] Swagger UI supports file upload
- [ ] Error handling works for invalid files
- [ ] Logging đầy đủ

---

## 📝 Summary

**Đã hoàn thành:**
- ✅ Controller với file upload (multipart/form-data)
- ✅ Sử dụng IGeminiClient (generic, không business logic)
- ✅ FileHelper để validate và đọc .txt files
- ✅ Build prompts dynamically
- ✅ Parse JSON responses với generic method
- ✅ Error handling middleware
- ✅ Sample requests với curl

**Điểm khác biệt:**
- ❌ KHÔNG dùng FluentValidation (validate file trực tiếp)
- ❌ KHÔNG dùng IGeminiService (dùng IGeminiClient generic)
- ✅ Input: IFormFile thay vì string
- ✅ Consumes: multipart/form-data

---

**Tiếp theo**: [STEP 5 - Testing & Validation](./STEP_05_TESTING.md) →
