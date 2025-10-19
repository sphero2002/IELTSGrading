# IELTS Grading System - System Architecture

## 📐 Kiến Trúc Tổng Quan

Hệ thống được thiết kế theo **Clean Architecture** với các layer phân tách rõ ràng:

```
┌─────────────────────────────────────────────────────────────────┐
│                    Presentation Layer                            │
│              (IELTSGrading.API - ASP.NET Core)                   │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │  Controllers │  │ SignalR Hubs │  │ Middleware/Filters   │  │
│  └──────────────┘  └──────────────┘  └──────────────────────┘  │
└──────────────────────────┬──────────────────────────────────────┘
                           │
┌──────────────────────────▼──────────────────────────────────────┐
│                   Application Layer                              │
│              (IELTSGrading.Application)                          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │  Use Cases   │  │     DTOs     │  │    Interfaces        │  │
│  │  (Commands/  │  │  Validators  │  │   (IRepository,      │  │
│  │   Queries)   │  │   Mappers    │  │    IUnitOfWork)      │  │
│  └──────────────┘  └──────────────┘  └──────────────────────┘  │
└──────────────────────────┬──────────────────────────────────────┘
                           │
┌──────────────────────────▼──────────────────────────────────────┐
│                      Domain Layer                                │
│                (IELTSGrading.Core)                               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │   Entities   │  │ Domain Events│  │  Business Rules      │  │
│  │ Value Objects│  │  Aggregates  │  │  Domain Services     │  │
│  └──────────────┘  └──────────────┘  └──────────────────────┘  │
└──────────────────────────────────────────────────────────────────┘
                           │
┌──────────────────────────▼──────────────────────────────────────┐
│                  Infrastructure Layer                            │
│          (IELTSGrading.Data.*, IELTSGrading.*)                   │
│  ┌───────────────┐ ┌────────────┐ ┌──────────────────────────┐ │
│  │   MongoDB     │ │ PostgreSQL │ │  Redis / Kafka           │ │
│  │  Repository   │ │ Repository │ │  Background Services     │ │
│  └───────────────┘ └────────────┘ └──────────────────────────┘ │
└──────────────────────────────────────────────────────────────────┘
```

## 🏛️ Layer Descriptions

### 1. **IELTSGrading.API** (Presentation Layer)

**Trách nhiệm**:
- Xử lý HTTP requests/responses
- API versioning & routing
- Authentication & Authorization (future)
- Real-time communication (SignalR)
- SSE streaming endpoints
- Error handling & logging

**Thành phần chính**:
```
IELTSGrading.API/
├── Controllers/
│   ├── EssaysController.cs         # Submit & retrieve essays
│   ├── GradingController.cs        # Get grading results
│   └── StreamingController.cs      # SSE streaming endpoint
├── Hubs/
│   └── GradingNotificationHub.cs   # SignalR WebSocket hub
├── Middleware/
│   ├── ErrorHandlingMiddleware.cs
│   └── RequestLoggingMiddleware.cs
├── Filters/
│   └── ValidationFilter.cs
└── Program.cs                      # App configuration
```

**Key Endpoints**:
```csharp
// Essay Submission
POST   /api/v1/essays                    # Submit essay for grading
GET    /api/v1/essays/{id}               # Get essay by ID
GET    /api/v1/essays/{id}/status        # Get grading status

// Grading Results
GET    /api/v1/grading/{essayId}         # Get full grading result
GET    /api/v1/grading/{essayId}/stream  # SSE streaming endpoint

// WebSocket
WS     /hubs/grading-notifications       # SignalR hub
```

### 2. **IELTSGrading.Application** (Application Layer)

**Trách nhiệm**:
- Orchestrate business logic
- Use case implementation (CQRS pattern)
- Input validation
- DTO mapping
- Define interfaces cho infrastructure

**Thành phần chính**:
```
IELTSGrading.Application/
├── UseCases/
│   ├── Essays/
│   │   ├── Commands/
│   │   │   ├── SubmitEssayCommand.cs
│   │   │   └── SubmitEssayCommandHandler.cs
│   │   └── Queries/
│   │       ├── GetEssayByIdQuery.cs
│   │       └── GetEssayByIdQueryHandler.cs
│   └── Grading/
│       ├── Commands/
│       │   ├── StartGradingCommand.cs
│       │   └── StartGradingCommandHandler.cs
│       └── Queries/
│           ├── GetGradingResultQuery.cs
│           └── GetGradingResultQueryHandler.cs
├── DTOs/
│   ├── EssaySubmissionDto.cs
│   ├── GradingResultDto.cs
│   ├── FeedbackDto.cs
│   └── SegmentFeedbackDto.cs
├── Validators/
│   └── EssaySubmissionValidator.cs
├── Interfaces/
│   ├── Repositories/
│   │   ├── IEssayRepository.cs
│   │   └── IGradingResultRepository.cs
│   ├── Services/
│   │   ├── IAIGradingService.cs
│   │   ├── INotificationService.cs
│   │   └── IStreamingService.cs
│   └── IUnitOfWork.cs
└── Mappings/
    └── AutoMapperProfile.cs
```

**CQRS Pattern Example**:
```csharp
// Command
public record SubmitEssayCommand(
    string Prompt,
    string EssayText,
    string UserId
) : IRequest<SubmitEssayResponse>;

// Handler
public class SubmitEssayCommandHandler 
    : IRequestHandler<SubmitEssayCommand, SubmitEssayResponse>
{
    private readonly IEssayRepository _essayRepository;
    private readonly IMessageBus _messageBus;
    
    public async Task<SubmitEssayResponse> Handle(
        SubmitEssayCommand request, 
        CancellationToken ct)
    {
        // 1. Create domain entity
        var essay = Essay.Create(request.Prompt, request.EssayText);
        
        // 2. Save to database
        await _essayRepository.AddAsync(essay, ct);
        
        // 3. Publish event to Kafka
        await _messageBus.PublishAsync(
            new EssaySubmittedEvent(essay.Id), ct);
        
        return new SubmitEssayResponse(essay.Id);
    }
}
```

### 3. **IELTSGrading.Core** (Domain Layer)

**Trách nhiệm**:
- Business rules & domain logic
- Domain entities & value objects
- Domain events
- Domain services (pure business logic)

**Thành phần chính**:
```
IELTSGrading.Core/
├── Entities/
│   ├── Essay.cs
│   ├── GradingResult.cs
│   ├── Feedback.cs
│   ├── SegmentFeedback.cs
│   └── Segment.cs
├── ValueObjects/
│   ├── BandScore.cs
│   ├── FeedbackCriteria.cs
│   ├── SegmentType.cs
│   └── EssayPrompt.cs
├── Enums/
│   ├── GradingStatus.cs
│   ├── FeedbackType.cs
│   └── EventType.cs
├── DomainEvents/
│   ├── EssaySubmittedEvent.cs
│   ├── GradingStartedEvent.cs
│   ├── GradingCompletedEvent.cs
│   └── FeedbackGeneratedEvent.cs
├── Services/
│   └── BandScoreCalculator.cs
└── Exceptions/
    ├── InvalidEssayException.cs
    └── GradingException.cs
```

**Domain Model Example**:
```csharp
public class Essay : AggregateRoot
{
    public EssayId Id { get; private set; }
    public EssayPrompt Prompt { get; private set; }
    public string Content { get; private set; }
    public int WordCount { get; private set; }
    public GradingStatus Status { get; private set; }
    public DateTime SubmittedAt { get; private set; }
    
    private Essay() { } // EF Core
    
    public static Essay Create(string prompt, string content)
    {
        // Business rules
        if (string.IsNullOrWhiteSpace(content))
            throw new InvalidEssayException("Essay content cannot be empty");
            
        var wordCount = CountWords(content);
        if (wordCount < 250)
            throw new InvalidEssayException("Essay must be at least 250 words");
        
        var essay = new Essay
        {
            Id = EssayId.NewId(),
            Prompt = EssayPrompt.From(prompt),
            Content = content,
            WordCount = wordCount,
            Status = GradingStatus.Pending,
            SubmittedAt = DateTime.UtcNow
        };
        
        essay.AddDomainEvent(new EssaySubmittedEvent(essay.Id));
        return essay;
    }
}
```

### 4. **Infrastructure Layer**

#### 4.1 **IELTSGrading.Data** (Data Access Base)
```
IELTSGrading.Data/
├── Interfaces/
│   └── IDbContext.cs
├── Common/
│   ├── BaseRepository.cs
│   └── UnitOfWork.cs
└── GlobalUsings.cs
```

#### 4.2 **IELTSGrading.Data.MongoDB**
```
IELTSGrading.Data.MongoDB/
├── Context/
│   └── MongoDbContext.cs
├── Repositories/
│   ├── EssayRepository.cs
│   └── GradingResultRepository.cs
├── Configurations/
│   ├── EssayConfiguration.cs
│   └── GradingResultConfiguration.cs
└── MongoDbServiceExtensions.cs
```

**Use Case**: Store essays & grading results (document-based)

#### 4.3 **IELTSGrading.Data.Postgres**
```
IELTSGrading.Data.Postgres/
├── Context/
│   └── AppDbContext.cs
├── Repositories/
│   └── UserRepository.cs
├── Configurations/
│   └── UserConfiguration.cs
└── Migrations/
```

**Use Case**: Store user data, metadata (relational)

#### 4.4 **IELTSGrading.Redis**
```
IELTSGrading.Redis/
├── Services/
│   ├── CacheService.cs
│   └── PubSubService.cs
└── RedisServiceExtensions.cs
```

**Use Case**: Caching, real-time pub/sub

#### 4.5 **IELTSGrading.Kafka**
```
IELTSGrading.Kafka/
├── Producers/
│   └── EventProducer.cs
├── Consumers/
│   └── EssaySubmittedConsumer.cs
├── Configurations/
│   └── KafkaOptions.cs
└── KafkaServiceExtensions.cs
```

**Use Case**: Async event processing

#### 4.6 **IELTSGrading.AI** (New Project)
```
IELTSGrading.AI/
├── Services/
│   ├── GeminiGradingService.cs
│   ├── PromptBuilder.cs
│   └── ResponseParser.cs
├── Models/
│   ├── GeminiRequest.cs
│   └── GeminiResponse.cs
└── AIServiceExtensions.cs
```

**Use Case**: Gemini AI integration

## 🔄 Data Flow Architecture

### **Synchronous Flow (Query)**
```
Client → API Controller → Query Handler → Repository → Database
                                              ↓
                                          Cache (Redis)
                                              ↓
                                        Return to Client
```

### **Asynchronous Flow (Command)**
```
Client → API Controller → Command Handler → Repository → Database
                              ↓
                         Kafka Producer
                              ↓
                        Kafka Topic
                              ↓
                      Background Worker
                              ↓
                      Gemini AI Service
                              ↓
                   Stream via SSE/WebSocket
                              ↓
                       Save Results to DB
```

## 🎯 Background Service Architecture

```
┌─────────────────────────────────────────────────────────┐
│            Background Hosted Services                    │
├─────────────────────────────────────────────────────────┤
│                                                          │
│  ┌──────────────────────────────────────────────────┐  │
│  │    GradingBackgroundService                       │  │
│  │    (IHostedService)                               │  │
│  │                                                    │  │
│  │  • Consumes from Kafka                            │  │
│  │  • Orchestrates AI grading                        │  │
│  │  • Streams results via SSE                        │  │
│  │  • Publishes notifications                        │  │
│  └──────────────────────────────────────────────────┘  │
│                                                          │
│  ┌──────────────────────────────────────────────────┐  │
│  │    NotificationBackgroundService                  │  │
│  │                                                    │  │
│  │  • Subscribes to Redis Pub/Sub                    │  │
│  │  • Broadcasts via SignalR                         │  │
│  └──────────────────────────────────────────────────┘  │
│                                                          │
└──────────────────────────────────────────────────────────┘
```

**Implementation**:
```csharp
public class GradingBackgroundService : BackgroundService
{
    private readonly IKafkaConsumer _consumer;
    private readonly IAIGradingService _aiService;
    private readonly IStreamingService _streamingService;
    
    protected override async Task ExecuteAsync(
        CancellationToken stoppingToken)
    {
        await foreach (var message in _consumer.ConsumeAsync(
            "essay-submitted", stoppingToken))
        {
            var essayId = message.Value;
            
            // Stream grading process
            await _streamingService.StreamGradingAsync(
                essayId, 
                async (streamWriter) =>
                {
                    await _aiService.GradeAsync(
                        essayId, 
                        streamWriter, 
                        stoppingToken);
                },
                stoppingToken);
        }
    }
}
```

## 🌐 Real-time Communication Architecture

### **Server-Sent Events (SSE)**
```csharp
[HttpGet("{essayId}/stream")]
public async Task StreamGradingResults(
    string essayId, 
    CancellationToken ct)
{
    Response.Headers.Add("Content-Type", "text/event-stream");
    Response.Headers.Add("Cache-Control", "no-cache");
    
    await foreach (var chunk in _streamingService
        .GetGradingStreamAsync(essayId, ct))
    {
        await Response.WriteAsync(
            $"event: {chunk.EventType}\n" +
            $"data: {JsonSerializer.Serialize(chunk.Data)}\n\n", 
            ct);
        await Response.Body.FlushAsync(ct);
    }
}
```

### **WebSocket (SignalR)**
```csharp
public class GradingNotificationHub : Hub
{
    public async Task SubscribeToEssay(string essayId)
    {
        await Groups.AddToGroupAsync(
            Context.ConnectionId, 
            $"essay-{essayId}");
    }
    
    // Called by background service
    public async Task SendGradingUpdate(
        string essayId, 
        GradingUpdateDto update)
    {
        await Clients.Group($"essay-{essayId}")
            .SendAsync("ReceiveGradingUpdate", update);
    }
}
```

## 🔐 Security Architecture (Future)

```
Client → API Gateway (Rate Limiting)
            ↓
       JWT Validation
            ↓
    Authorization Policies
            ↓
        API Endpoints
```

## 📊 Monitoring & Observability

```
Application Logs (Serilog)
        ↓
    Structured Logging
        ↓
  [Console, File, Seq]
        
Health Checks
        ↓
  /health/ready
  /health/live
        ↓
   Monitoring Dashboard
```

## 🚀 Deployment Architecture

```
┌───────────────────────────────────────────────┐
│              Docker Compose                    │
├───────────────────────────────────────────────┤
│  • API Container                               │
│  • Background Worker Container                 │
│  • MongoDB Container                           │
│  • PostgreSQL Container                        │
│  • Redis Container                             │
│  • Kafka + Zookeeper Containers                │
└───────────────────────────────────────────────┘
```

---

**Next**: [Domain Design](./DOMAIN_DESIGN.md)

