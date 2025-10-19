# IELTS Grading System - API Design

## 🌐 API Overview

RESTful API sử dụng ASP.NET Core 9 với hỗ trợ:
- **REST API** cho CRUD operations
- **Server-Sent Events (SSE)** cho streaming feedback
- **SignalR WebSocket** cho real-time notifications

**Base URL**: `https://api.ieltsgrading.com/api/v1`

## 📋 API Endpoints

### 1. **Essay Management**

#### 1.1 Submit Essay
```http
POST /api/v1/essays
Content-Type: application/json
```

**Request Body**:
```json
{
  "prompt": "Some people believe that children should be taught by their parents...",
  "essayText": "In modern society, there is an ongoing debate...",
  "userId": "user-123",
  "language": "vi"
}
```

**Response** (201 Created):
```json
{
  "essayId": "c3414397-0114-49b8-bf11-de6e0f8f9527",
  "status": "pending",
  "submittedAt": "2025-10-11T10:30:00Z",
  "estimatedCompletionTime": 30
}
```

**Error Response** (400 Bad Request):
```json
{
  "error": "ValidationError",
  "message": "Essay must be at least 250 words",
  "details": {
    "wordCount": 180,
    "minRequired": 250
  }
}
```

#### 1.2 Get Essay by ID
```http
GET /api/v1/essays/{essayId}
```

**Response** (200 OK):
```json
{
  "essayId": "c3414397-0114-49b8-bf11-de6e0f8f9527",
  "prompt": "Some people believe...",
  "content": "In modern society...",
  "wordCount": 342,
  "status": "completed",
  "submittedAt": "2025-10-11T10:30:00Z",
  "gradingCompletedAt": "2025-10-11T10:30:28Z"
}
```

#### 1.3 Get Essay Status
```http
GET /api/v1/essays/{essayId}/status
```

**Response** (200 OK):
```json
{
  "essayId": "c3414397-0114-49b8-bf11-de6e0f8f9527",
  "status": "in_progress",
  "progress": 65,
  "currentStep": "Analyzing Coherence & Cohesion",
  "startedAt": "2025-10-11T10:30:05Z"
}
```

**Status values**: `pending`, `in_progress`, `completed`, `failed`

#### 1.4 List User Essays
```http
GET /api/v1/essays?userId={userId}&page=1&pageSize=20&status=completed
```

**Response** (200 OK):
```json
{
  "items": [
    {
      "essayId": "essay-1",
      "prompt": "...",
      "status": "completed",
      "overallScore": 7.5,
      "submittedAt": "2025-10-11T10:30:00Z"
    }
  ],
  "totalCount": 45,
  "page": 1,
  "pageSize": 20
}
```

### 2. **Grading Results**

#### 2.1 Get Full Grading Result
```http
GET /api/v1/grading/{essayId}
```

**Response** (200 OK):
```json
{
  "essayId": "c3414397-0114-49b8-bf11-de6e0f8f9527",
  "scores": {
    "taskResponse": 7.5,
    "coherenceCohesion": 8.0,
    "lexicalResource": 7.0,
    "grammarAccuracy": 7.5,
    "overall": 7.5
  },
  "feedbacks": [
    {
      "id": "feedback-1",
      "criteria": "task-response",
      "title": "Task Response",
      "chainOfThought": "The essay addresses both views...",
      "score": "Band 7.5",
      "feedback": "**Nhận xét**: Bài viết đã trả lời đầy đủ...",
      "createdAt": "2025-10-11T10:30:15Z"
    }
  ],
  "segmentFeedbacks": [
    {
      "id": "segment-1",
      "segmentOrder": 1,
      "segmentType": "introduction",
      "segmentTitle": "Introduction",
      "criteria": "topic-sentence-relevance",
      "chainOfThought": "The introduction clearly states...",
      "score": "Good",
      "feedback": "**Nhận xét**: Câu mở đầu rõ ràng..."
    }
  ],
  "paraphraseSuggestions": [
    {
      "originalWord": "children",
      "context": "...children should be taught...",
      "suggestions": [
        {
          "word": "youngsters",
          "meaning": "young people",
          "example": "Youngsters today face many challenges",
          "bandLevel": 7
        }
      ],
      "explanation": "Using 'youngsters' adds variety..."
    }
  ],
  "modelAnswer": "In contemporary society, there is an ongoing debate...",
  "createdAt": "2025-10-11T10:30:25Z"
}
```

#### 2.2 Get Grading Result Stream (SSE)
```http
GET /api/v1/grading/{essayId}/stream
Accept: text/event-stream
```

**Response** (200 OK - Stream):
```
event: feed_start
data: {"feedId":"29","feedTitle":"Task Response","criteria":"task-response"}

event: CHAIN_OF_THOUGHT
data: {"content":"The essay addresses both views presented in the prompt...","reused":false}

event: CHAIN_OF_THOUGHT
data: [DONE]

event: SCORING
data: {"content":"Band 7.5","reused":false}

event: SCORING
data: [DONE]

event: FEEDBACK
data: {"content":"**Nhận xét**\nBài viết đã trả lời đầy đủ yêu cầu...","reused":false}

event: FEEDBACK
data: [DONE]

event: feed_complete
data: {"feedId":"29","status":"success","feedback":["..."]}

event: segment_feed_start
data: {"feedId":"10","segmentOrder":1,"segmentType":"introduction","criteria":"topic-sentence-relevance"}

...

data: [DONE]
```

**Event Types**:
- `feed_start`: Bắt đầu feedback cho một tiêu chí
- `CHAIN_OF_THOUGHT`: Quá trình phân tích của AI
- `SCORING`: Điểm số
- `FEEDBACK`: Nhận xét chi tiết
- `feed_complete`: Hoàn thành feedback
- `segment_feed_start`: Bắt đầu phân tích segment
- `segment_feed_complete`: Hoàn thành segment

### 3. **WebSocket (SignalR)**

#### 3.1 Connect to Hub
```javascript
const connection = new signalR.HubConnectionBuilder()
    .withUrl("https://api.ieltsgrading.com/hubs/grading-notifications")
    .build();

await connection.start();
```

#### 3.2 Subscribe to Essay Updates
```javascript
// Subscribe
await connection.invoke("SubscribeToEssay", essayId);

// Listen for updates
connection.on("ReceiveGradingUpdate", (update) => {
    console.log(update);
    // {
    //   "essayId": "...",
    //   "status": "in_progress",
    //   "progress": 50,
    //   "currentStep": "Analyzing Lexical Resource"
    // }
});

// Listen for completion
connection.on("GradingCompleted", (result) => {
    console.log("Grading completed!", result.overallScore);
});
```

#### 3.3 Unsubscribe
```javascript
await connection.invoke("UnsubscribeFromEssay", essayId);
```

## 🎨 DTOs (Data Transfer Objects)

### Request DTOs

#### EssaySubmissionDto
```csharp
public record EssaySubmissionDto
{
    [Required]
    [MinLength(50, ErrorMessage = "Prompt must be at least 50 characters")]
    public string Prompt { get; init; } = string.Empty;
    
    [Required]
    [MinLength(250, ErrorMessage = "Essay must be at least 250 words")]
    [MaxLength(5000, ErrorMessage = "Essay cannot exceed 5000 characters")]
    public string EssayText { get; init; } = string.Empty;
    
    [Required]
    public string UserId { get; init; } = string.Empty;
    
    public string Language { get; init; } = "vi"; // "vi" or "en"
}
```

### Response DTOs

#### EssaySubmissionResponseDto
```csharp
public record EssaySubmissionResponseDto(
    string EssayId,
    string Status,
    DateTime SubmittedAt,
    int EstimatedCompletionTime // seconds
);
```

#### EssayDto
```csharp
public record EssayDto(
    string EssayId,
    string Prompt,
    string Content,
    int WordCount,
    string Status,
    DateTime SubmittedAt,
    DateTime? GradingCompletedAt
);
```

#### GradingResultDto
```csharp
public record GradingResultDto(
    string EssayId,
    ScoresDto Scores,
    List<FeedbackDto> Feedbacks,
    List<SegmentFeedbackDto> SegmentFeedbacks,
    List<ParaphraseSuggestionDto> ParaphraseSuggestions,
    string? ModelAnswer,
    DateTime CreatedAt
);

public record ScoresDto(
    decimal TaskResponse,
    decimal CoherenceCohesion,
    decimal LexicalResource,
    decimal GrammarAccuracy,
    decimal Overall
);

public record FeedbackDto(
    string Id,
    string Criteria,
    string Title,
    string ChainOfThought,
    string Score,
    string Feedback,
    DateTime CreatedAt
);

public record SegmentFeedbackDto(
    string Id,
    int SegmentOrder,
    string SegmentType,
    string SegmentTitle,
    string Criteria,
    string ChainOfThought,
    string Score,
    string Feedback
);

public record ParaphraseSuggestionDto(
    string OriginalWord,
    string Context,
    List<SuggestionOptionDto> Suggestions,
    string Explanation
);

public record SuggestionOptionDto(
    string Word,
    string Meaning,
    string Example,
    int BandLevel
);
```

#### EssayStatusDto
```csharp
public record EssayStatusDto(
    string EssayId,
    string Status,
    int Progress, // 0-100
    string? CurrentStep,
    DateTime? StartedAt
);
```

#### GradingUpdateDto (for WebSocket)
```csharp
public record GradingUpdateDto(
    string EssayId,
    string Status,
    int Progress,
    string CurrentStep
);
```

## 🛡️ Controllers Implementation

### EssaysController
```csharp
[ApiController]
[Route("api/v1/[controller]")]
public class EssaysController : ControllerBase
{
    private readonly IMediator _mediator;
    private readonly ILogger<EssaysController> _logger;
    
    public EssaysController(
        IMediator mediator, 
        ILogger<EssaysController> logger)
    {
        _mediator = mediator;
        _logger = logger;
    }
    
    [HttpPost]
    [ProducesResponseType(typeof(EssaySubmissionResponseDto), 201)]
    [ProducesResponseType(typeof(ProblemDetails), 400)]
    public async Task<ActionResult<EssaySubmissionResponseDto>> SubmitEssay(
        [FromBody] EssaySubmissionDto dto,
        CancellationToken ct)
    {
        var command = new SubmitEssayCommand(
            dto.Prompt, 
            dto.EssayText, 
            dto.UserId);
        
        var result = await _mediator.Send(command, ct);
        
        return CreatedAtAction(
            nameof(GetEssayById),
            new { essayId = result.EssayId },
            result);
    }
    
    [HttpGet("{essayId}")]
    [ProducesResponseType(typeof(EssayDto), 200)]
    [ProducesResponseType(404)]
    public async Task<ActionResult<EssayDto>> GetEssayById(
        string essayId,
        CancellationToken ct)
    {
        var query = new GetEssayByIdQuery(essayId);
        var result = await _mediator.Send(query, ct);
        
        if (result is null)
            return NotFound();
        
        return Ok(result);
    }
    
    [HttpGet("{essayId}/status")]
    [ProducesResponseType(typeof(EssayStatusDto), 200)]
    public async Task<ActionResult<EssayStatusDto>> GetEssayStatus(
        string essayId,
        CancellationToken ct)
    {
        var query = new GetEssayStatusQuery(essayId);
        var result = await _mediator.Send(query, ct);
        
        return Ok(result);
    }
    
    [HttpGet]
    [ProducesResponseType(typeof(PagedResult<EssayDto>), 200)]
    public async Task<ActionResult<PagedResult<EssayDto>>> ListEssays(
        [FromQuery] string userId,
        [FromQuery] string? status = null,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken ct = default)
    {
        var query = new ListEssaysQuery(userId, status, page, pageSize);
        var result = await _mediator.Send(query, ct);
        
        return Ok(result);
    }
}
```

### GradingController
```csharp
[ApiController]
[Route("api/v1/[controller]")]
public class GradingController : ControllerBase
{
    private readonly IMediator _mediator;
    private readonly IStreamingService _streamingService;
    
    public GradingController(
        IMediator mediator,
        IStreamingService streamingService)
    {
        _mediator = mediator;
        _streamingService = streamingService;
    }
    
    [HttpGet("{essayId}")]
    [ProducesResponseType(typeof(GradingResultDto), 200)]
    [ProducesResponseType(404)]
    public async Task<ActionResult<GradingResultDto>> GetGradingResult(
        string essayId,
        CancellationToken ct)
    {
        var query = new GetGradingResultQuery(essayId);
        var result = await _mediator.Send(query, ct);
        
        if (result is null)
            return NotFound();
        
        return Ok(result);
    }
    
    [HttpGet("{essayId}/stream")]
    [Produces("text/event-stream")]
    public async Task StreamGradingResult(
        string essayId,
        CancellationToken ct)
    {
        Response.Headers.Add("Content-Type", "text/event-stream");
        Response.Headers.Add("Cache-Control", "no-cache");
        Response.Headers.Add("Connection", "keep-alive");
        
        await foreach (var chunk in _streamingService
            .GetGradingStreamAsync(essayId, ct))
        {
            var eventData = chunk.EventType == "DONE" 
                ? "data: [DONE]\n\n"
                : $"event: {chunk.EventType}\n" +
                  $"data: {JsonSerializer.Serialize(chunk.Data)}\n\n";
            
            await Response.WriteAsync(eventData, ct);
            await Response.Body.FlushAsync(ct);
        }
    }
}
```

### SignalR Hub
```csharp
public class GradingNotificationHub : Hub
{
    private readonly ILogger<GradingNotificationHub> _logger;
    
    public GradingNotificationHub(ILogger<GradingNotificationHub> logger)
    {
        _logger = logger;
    }
    
    public async Task SubscribeToEssay(string essayId)
    {
        await Groups.AddToGroupAsync(Context.ConnectionId, $"essay-{essayId}");
        _logger.LogInformation(
            "Client {ConnectionId} subscribed to essay {EssayId}",
            Context.ConnectionId, essayId);
    }
    
    public async Task UnsubscribeFromEssay(string essayId)
    {
        await Groups.RemoveFromGroupAsync(
            Context.ConnectionId, 
            $"essay-{essayId}");
    }
    
    public override Task OnDisconnectedAsync(Exception? exception)
    {
        _logger.LogInformation(
            "Client {ConnectionId} disconnected",
            Context.ConnectionId);
        return base.OnDisconnectedAsync(exception);
    }
    
    // Called by background service
    public async Task SendGradingUpdate(string essayId, GradingUpdateDto update)
    {
        await Clients.Group($"essay-{essayId}")
            .SendAsync("ReceiveGradingUpdate", update);
    }
    
    public async Task SendGradingCompleted(string essayId, GradingResultDto result)
    {
        await Clients.Group($"essay-{essayId}")
            .SendAsync("GradingCompleted", result);
    }
}
```

## 🔧 Middleware

### Error Handling Middleware
```csharp
public class ErrorHandlingMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<ErrorHandlingMiddleware> _logger;
    
    public ErrorHandlingMiddleware(
        RequestDelegate next,
        ILogger<ErrorHandlingMiddleware> logger)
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
        catch (InvalidEssayException ex)
        {
            await HandleExceptionAsync(context, ex, 400);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Unhandled exception");
            await HandleExceptionAsync(context, ex, 500);
        }
    }
    
    private static async Task HandleExceptionAsync(
        HttpContext context,
        Exception exception,
        int statusCode)
    {
        context.Response.StatusCode = statusCode;
        context.Response.ContentType = "application/json";
        
        var problemDetails = new ProblemDetails
        {
            Status = statusCode,
            Title = exception.GetType().Name,
            Detail = exception.Message,
            Instance = context.Request.Path
        };
        
        await context.Response.WriteAsJsonAsync(problemDetails);
    }
}
```

### Request Logging Middleware
```csharp
public class RequestLoggingMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<RequestLoggingMiddleware> _logger;
    
    public RequestLoggingMiddleware(
        RequestDelegate next,
        ILogger<RequestLoggingMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }
    
    public async Task InvokeAsync(HttpContext context)
    {
        var sw = Stopwatch.StartNew();
        
        try
        {
            await _next(context);
        }
        finally
        {
            sw.Stop();
            _logger.LogInformation(
                "HTTP {Method} {Path} responded {StatusCode} in {ElapsedMs}ms",
                context.Request.Method,
                context.Request.Path,
                context.Response.StatusCode,
                sw.ElapsedMilliseconds);
        }
    }
}
```

## 📊 Health Checks

```csharp
builder.Services.AddHealthChecks()
    .AddCheck<DatabaseHealthCheck>("database")
    .AddCheck<KafkaHealthCheck>("kafka")
    .AddCheck<RedisHealthCheck>("redis")
    .AddCheck<AIServiceHealthCheck>("ai-service");

app.MapHealthChecks("/health/ready", new HealthCheckOptions
{
    Predicate = check => check.Tags.Contains("ready")
});

app.MapHealthChecks("/health/live", new HealthCheckOptions
{
    Predicate = _ => true
});
```

## 🔐 CORS Configuration

```csharp
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowWebApp", policy =>
    {
        policy.WithOrigins("https://ieltsscience.fun")
              .AllowAnyMethod()
              .AllowAnyHeader()
              .AllowCredentials(); // For SignalR
    });
});

app.UseCors("AllowWebApp");
```

---

**Next**: [AI Integration](./AI_INTEGRATION.md)

