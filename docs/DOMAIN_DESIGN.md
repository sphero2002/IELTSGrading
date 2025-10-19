# IELTS Grading System - Domain Design

## 🎯 Domain Model Overview

Domain layer chứa toàn bộ business logic và rules của hệ thống chấm bài IELTS. Được thiết kế theo **Domain-Driven Design (DDD)** principles.

## 📦 Aggregates & Entities

### 1. **Essay Aggregate**

```csharp
public class Essay : AggregateRoot
{
    // Identity
    public EssayId Id { get; private set; }
    
    // Properties
    public EssayPrompt Prompt { get; private set; }
    public string Content { get; private set; }
    public int WordCount { get; private set; }
    public string UserId { get; private set; }
    
    // Status
    public GradingStatus Status { get; private set; }
    
    // Timestamps
    public DateTime SubmittedAt { get; private set; }
    public DateTime? GradingStartedAt { get; private set; }
    public DateTime? GradingCompletedAt { get; private set; }
    
    // Navigation
    public GradingResult? GradingResult { get; private set; }
    
    // Domain Events
    private readonly List<IDomainEvent> _domainEvents = new();
    public IReadOnlyList<IDomainEvent> DomainEvents => _domainEvents.AsReadOnly();
    
    private Essay() { } // EF Core constructor
    
    // Factory method
    public static Essay Create(string prompt, string content, string userId)
    {
        ValidateContent(content);
        
        var essay = new Essay
        {
            Id = EssayId.NewId(),
            Prompt = EssayPrompt.From(prompt),
            Content = content,
            WordCount = CountWords(content),
            UserId = userId,
            Status = GradingStatus.Pending,
            SubmittedAt = DateTime.UtcNow
        };
        
        essay.AddDomainEvent(new EssaySubmittedEvent(essay.Id, essay.UserId));
        return essay;
    }
    
    // Business methods
    public void StartGrading()
    {
        if (Status != GradingStatus.Pending)
            throw new InvalidOperationException("Essay is not in pending status");
        
        Status = GradingStatus.InProgress;
        GradingStartedAt = DateTime.UtcNow;
        
        AddDomainEvent(new GradingStartedEvent(Id));
    }
    
    public void CompleteGrading(GradingResult result)
    {
        if (Status != GradingStatus.InProgress)
            throw new InvalidOperationException("Grading not in progress");
        
        GradingResult = result ?? throw new ArgumentNullException(nameof(result));
        Status = GradingStatus.Completed;
        GradingCompletedAt = DateTime.UtcNow;
        
        AddDomainEvent(new GradingCompletedEvent(Id, result.OverallBandScore));
    }
    
    public void FailGrading(string error)
    {
        Status = GradingStatus.Failed;
        AddDomainEvent(new GradingFailedEvent(Id, error));
    }
    
    // Private helpers
    private static void ValidateContent(string content)
    {
        if (string.IsNullOrWhiteSpace(content))
            throw new InvalidEssayException("Essay content cannot be empty");
        
        var wordCount = CountWords(content);
        if (wordCount < 250)
            throw new InvalidEssayException(
                $"Essay must be at least 250 words (current: {wordCount})");
        
        if (wordCount > 1000)
            throw new InvalidEssayException(
                $"Essay cannot exceed 1000 words (current: {wordCount})");
    }
    
    private static int CountWords(string text)
    {
        return text.Split(new[] { ' ', '\n', '\r', '\t' }, 
            StringSplitOptions.RemoveEmptyEntries).Length;
    }
    
    private void AddDomainEvent(IDomainEvent domainEvent)
    {
        _domainEvents.Add(domainEvent);
    }
}
```

### 2. **GradingResult Aggregate**

```csharp
public class GradingResult : AggregateRoot
{
    public GradingResultId Id { get; private set; }
    public EssayId EssayId { get; private set; }
    
    // Scores by criteria
    public BandScore TaskResponseScore { get; private set; }
    public BandScore CoherenceCohesionScore { get; private set; }
    public BandScore LexicalResourceScore { get; private set; }
    public BandScore GrammarScore { get; private set; }
    
    // Overall
    public BandScore OverallBandScore { get; private set; }
    
    // Feedbacks
    private readonly List<Feedback> _feedbacks = new();
    public IReadOnlyList<Feedback> Feedbacks => _feedbacks.AsReadOnly();
    
    // Segment feedbacks
    private readonly List<SegmentFeedback> _segmentFeedbacks = new();
    public IReadOnlyList<SegmentFeedback> SegmentFeedbacks => 
        _segmentFeedbacks.AsReadOnly();
    
    // Paraphrase suggestions
    private readonly List<ParaphraseSuggestion> _paraphraseSuggestions = new();
    public IReadOnlyList<ParaphraseSuggestion> ParaphraseSuggestions => 
        _paraphraseSuggestions.AsReadOnly();
    
    // Model answer (optional)
    public string? ModelAnswer { get; private set; }
    
    // Timestamps
    public DateTime CreatedAt { get; private set; }
    
    private GradingResult() { }
    
    public static GradingResult Create(
        EssayId essayId,
        BandScore taskResponse,
        BandScore coherenceCohesion,
        BandScore lexicalResource,
        BandScore grammar)
    {
        var result = new GradingResult
        {
            Id = GradingResultId.NewId(),
            EssayId = essayId,
            TaskResponseScore = taskResponse,
            CoherenceCohesionScore = coherenceCohesion,
            LexicalResourceScore = lexicalResource,
            GrammarScore = grammar,
            CreatedAt = DateTime.UtcNow
        };
        
        result.CalculateOverallScore();
        return result;
    }
    
    public void AddFeedback(Feedback feedback)
    {
        _feedbacks.Add(feedback);
    }
    
    public void AddSegmentFeedback(SegmentFeedback segmentFeedback)
    {
        _segmentFeedbacks.Add(segmentFeedback);
    }
    
    public void AddParaphraseSuggestion(ParaphraseSuggestion suggestion)
    {
        _paraphraseSuggestions.Add(suggestion);
    }
    
    public void SetModelAnswer(string modelAnswer)
    {
        if (string.IsNullOrWhiteSpace(modelAnswer))
            throw new ArgumentException("Model answer cannot be empty");
        
        ModelAnswer = modelAnswer;
    }
    
    private void CalculateOverallScore()
    {
        var average = (
            TaskResponseScore.Value +
            CoherenceCohesionScore.Value +
            LexicalResourceScore.Value +
            GrammarScore.Value
        ) / 4.0m;
        
        OverallBandScore = BandScore.From(average);
    }
}
```

### 3. **Feedback Entity**

```csharp
public class Feedback : Entity
{
    public FeedbackId Id { get; private set; }
    public FeedbackCriteria Criteria { get; private set; }
    public string FeedbackTitle { get; private set; }
    public string ChainOfThought { get; private set; }
    public string ScoreContent { get; private set; }
    public string FeedbackContent { get; private set; }
    public FeedbackLanguage Language { get; private set; }
    public DateTime CreatedAt { get; private set; }
    
    private Feedback() { }
    
    public static Feedback Create(
        FeedbackCriteria criteria,
        string title,
        string chainOfThought,
        string scoreContent,
        string feedbackContent,
        FeedbackLanguage language = FeedbackLanguage.Vietnamese)
    {
        return new Feedback
        {
            Id = FeedbackId.NewId(),
            Criteria = criteria,
            FeedbackTitle = title,
            ChainOfThought = chainOfThought,
            ScoreContent = scoreContent,
            FeedbackContent = feedbackContent,
            Language = language,
            CreatedAt = DateTime.UtcNow
        };
    }
}
```

### 4. **SegmentFeedback Entity**

```csharp
public class SegmentFeedback : Entity
{
    public SegmentFeedbackId Id { get; private set; }
    public int SegmentOrder { get; private set; }
    public SegmentType SegmentType { get; private set; }
    public string SegmentTitle { get; private set; }
    public string SegmentContent { get; private set; }
    public FeedbackCriteria Criteria { get; private set; }
    public string ChainOfThought { get; private set; }
    public string ScoreContent { get; private set; }
    public string FeedbackContent { get; private set; }
    public DateTime CreatedAt { get; private set; }
    
    private SegmentFeedback() { }
    
    public static SegmentFeedback Create(
        int order,
        SegmentType type,
        string title,
        string content,
        FeedbackCriteria criteria,
        string chainOfThought,
        string score,
        string feedback)
    {
        return new SegmentFeedback
        {
            Id = SegmentFeedbackId.NewId(),
            SegmentOrder = order,
            SegmentType = type,
            SegmentTitle = title,
            SegmentContent = content,
            Criteria = criteria,
            ChainOfThought = chainOfThought,
            ScoreContent = score,
            FeedbackContent = feedback,
            CreatedAt = DateTime.UtcNow
        };
    }
}
```

### 5. **ParaphraseSuggestion Entity**

```csharp
public class ParaphraseSuggestion : Entity
{
    public ParaphraseSuggestionId Id { get; private set; }
    public string OriginalWord { get; private set; }
    public string Context { get; private set; }
    
    private readonly List<SuggestionOption> _suggestions = new();
    public IReadOnlyList<SuggestionOption> Suggestions => 
        _suggestions.AsReadOnly();
    
    public string Explanation { get; private set; }
    
    private ParaphraseSuggestion() { }
    
    public static ParaphraseSuggestion Create(
        string originalWord,
        string context,
        List<SuggestionOption> suggestions,
        string explanation)
    {
        var paraphrase = new ParaphraseSuggestion
        {
            Id = ParaphraseSuggestionId.NewId(),
            OriginalWord = originalWord,
            Context = context,
            Explanation = explanation
        };
        
        paraphrase._suggestions.AddRange(suggestions);
        return paraphrase;
    }
}

public record SuggestionOption(
    string Word,
    string Meaning,
    string Example,
    int BandLevel
);
```

## 🎨 Value Objects

### 1. **BandScore**

```csharp
public record BandScore
{
    public decimal Value { get; init; }
    
    private BandScore(decimal value)
    {
        Value = value;
    }
    
    public static BandScore From(decimal value)
    {
        if (value < 0 || value > 9)
            throw new ArgumentException("Band score must be between 0 and 9");
        
        // IELTS uses 0.5 increments
        var rounded = Math.Round(value * 2, MidpointRounding.AwayFromZero) / 2;
        
        return new BandScore(rounded);
    }
    
    public static BandScore Zero => new(0);
    public static BandScore Perfect => new(9);
    
    public override string ToString() => Value.ToString("0.0");
}
```

### 2. **FeedbackCriteria**

```csharp
public record FeedbackCriteria
{
    public string Value { get; init; }
    
    private FeedbackCriteria(string value)
    {
        Value = value;
    }
    
    // Predefined criteria
    public static FeedbackCriteria TaskResponse => 
        new("task-response");
    public static FeedbackCriteria CoherenceCohesion => 
        new("coherence-cohesion");
    public static FeedbackCriteria LexicalResource => 
        new("lexical-resource");
    public static FeedbackCriteria GrammarAccuracy => 
        new("grammar-accuracy");
    public static FeedbackCriteria Referencing => 
        new("referencing");
    public static FeedbackCriteria TopicSentenceRelevance => 
        new("topic-sentence-relevance");
    
    public static FeedbackCriteria From(string value)
    {
        if (string.IsNullOrWhiteSpace(value))
            throw new ArgumentException("Criteria cannot be empty");
        
        return new FeedbackCriteria(value.ToLowerInvariant());
    }
}
```

### 3. **EssayPrompt**

```csharp
public record EssayPrompt
{
    public string Value { get; init; }
    public PromptType Type { get; init; }
    
    private EssayPrompt(string value, PromptType type)
    {
        Value = value;
        Type = type;
    }
    
    public static EssayPrompt From(string prompt)
    {
        if (string.IsNullOrWhiteSpace(prompt))
            throw new ArgumentException("Prompt cannot be empty");
        
        var type = DetectPromptType(prompt);
        return new EssayPrompt(prompt, type);
    }
    
    private static PromptType DetectPromptType(string prompt)
    {
        var lower = prompt.ToLowerInvariant();
        
        if (lower.Contains("discuss both views") || 
            lower.Contains("discuss both sides"))
            return PromptType.DiscussBothViews;
        
        if (lower.Contains("to what extent do you agree"))
            return PromptType.OpinionAgreeDisagree;
        
        if (lower.Contains("advantages") && lower.Contains("disadvantages"))
            return PromptType.AdvantagesDisadvantages;
        
        if (lower.Contains("problem") || lower.Contains("solution"))
            return PromptType.ProblemSolution;
        
        return PromptType.Other;
    }
}
```

### 4. **Strongly-Typed IDs**

```csharp
public record EssayId
{
    public string Value { get; init; }
    
    private EssayId(string value) => Value = value;
    
    public static EssayId NewId() => new(Guid.NewGuid().ToString());
    public static EssayId From(string value) => new(value);
    
    public override string ToString() => Value;
}

public record GradingResultId
{
    public string Value { get; init; }
    private GradingResultId(string value) => Value = value;
    public static GradingResultId NewId() => new(Guid.NewGuid().ToString());
    public static GradingResultId From(string value) => new(value);
}

public record FeedbackId
{
    public string Value { get; init; }
    private FeedbackId(string value) => Value = value;
    public static FeedbackId NewId() => new(Guid.NewGuid().ToString());
    public static FeedbackId From(string value) => new(value);
}

// Similar for SegmentFeedbackId, ParaphraseSuggestionId, etc.
```

## 🔢 Enumerations

### 1. **GradingStatus**

```csharp
public enum GradingStatus
{
    Pending = 0,
    InProgress = 1,
    Completed = 2,
    Failed = 3
}
```

### 2. **SegmentType**

```csharp
public enum SegmentType
{
    Introduction = 1,
    ThesisStatement = 2,
    TopicSentence = 3,
    BodyParagraph = 4,
    Conclusion = 5,
    Unknown = 0
}
```

### 3. **PromptType**

```csharp
public enum PromptType
{
    DiscussBothViews,
    OpinionAgreeDisagree,
    AdvantagesDisadvantages,
    ProblemSolution,
    TwoPart,
    Other
}
```

### 4. **EventType** (for SSE streaming)

```csharp
public enum EventType
{
    FeedStart,
    ChainOfThought,
    Scoring,
    Feedback,
    FeedComplete,
    SegmentFeedStart,
    SegmentFeedComplete
}
```

### 5. **FeedbackLanguage**

```csharp
public enum FeedbackLanguage
{
    Vietnamese = 1,
    English = 2
}
```

## 🎭 Domain Events

```csharp
public interface IDomainEvent
{
    DateTime OccurredAt { get; }
}

public record EssaySubmittedEvent(EssayId EssayId, string UserId) : IDomainEvent
{
    public DateTime OccurredAt { get; init; } = DateTime.UtcNow;
}

public record GradingStartedEvent(EssayId EssayId) : IDomainEvent
{
    public DateTime OccurredAt { get; init; } = DateTime.UtcNow;
}

public record GradingCompletedEvent(
    EssayId EssayId, 
    BandScore OverallScore
) : IDomainEvent
{
    public DateTime OccurredAt { get; init; } = DateTime.UtcNow;
}

public record GradingFailedEvent(EssayId EssayId, string Error) : IDomainEvent
{
    public DateTime OccurredAt { get; init; } = DateTime.UtcNow;
}

public record FeedbackGeneratedEvent(
    EssayId EssayId,
    FeedbackCriteria Criteria
) : IDomainEvent
{
    public DateTime OccurredAt { get; init; } = DateTime.UtcNow;
}
```

## 🏛️ Domain Services

### 1. **BandScoreCalculator**

```csharp
public class BandScoreCalculator
{
    public BandScore CalculateOverall(
        BandScore taskResponse,
        BandScore coherenceCohesion,
        BandScore lexicalResource,
        BandScore grammar)
    {
        var sum = taskResponse.Value + 
                  coherenceCohesion.Value + 
                  lexicalResource.Value + 
                  grammar.Value;
        
        var average = sum / 4;
        
        return BandScore.From(average);
    }
    
    public BandScore ParseFromAIResponse(string scoreText)
    {
        // Parse AI response like "Band 7.5" or "Good (7.0-8.0)"
        var match = Regex.Match(scoreText, @"(\d+\.?\d*)");
        
        if (match.Success && decimal.TryParse(match.Groups[1].Value, out var score))
        {
            return BandScore.From(score);
        }
        
        // Fallback: map text to band score
        return scoreText.ToLowerInvariant() switch
        {
            var s when s.Contains("excellent") => BandScore.From(8.5m),
            var s when s.Contains("very good") => BandScore.From(8.0m),
            var s when s.Contains("good") => BandScore.From(7.0m),
            var s when s.Contains("satisfactory") => BandScore.From(6.0m),
            var s when s.Contains("modest") => BandScore.From(5.0m),
            _ => BandScore.From(6.0m) // default
        };
    }
}
```

### 2. **SegmentDetector**

```csharp
public class SegmentDetector
{
    public List<Segment> DetectSegments(string essayContent)
    {
        var paragraphs = essayContent.Split(
            new[] { "\n\n", "\r\n\r\n" }, 
            StringSplitOptions.RemoveEmptyEntries);
        
        var segments = new List<Segment>();
        
        for (int i = 0; i < paragraphs.Length; i++)
        {
            var type = i switch
            {
                0 => SegmentType.Introduction,
                _ when i == paragraphs.Length - 1 => SegmentType.Conclusion,
                _ => SegmentType.BodyParagraph
            };
            
            segments.Add(new Segment(i + 1, type, paragraphs[i].Trim()));
        }
        
        return segments;
    }
}

public record Segment(int Order, SegmentType Type, string Content);
```

## ⚠️ Domain Exceptions

```csharp
public class InvalidEssayException : DomainException
{
    public InvalidEssayException(string message) : base(message) { }
}

public class GradingException : DomainException
{
    public GradingException(string message) : base(message) { }
    public GradingException(string message, Exception inner) 
        : base(message, inner) { }
}

public abstract class DomainException : Exception
{
    protected DomainException(string message) : base(message) { }
    protected DomainException(string message, Exception inner) 
        : base(message, inner) { }
}
```

## 📐 Base Classes

```csharp
public abstract class Entity
{
    public override bool Equals(object? obj)
    {
        if (obj is not Entity other)
            return false;
        
        if (ReferenceEquals(this, other))
            return true;
        
        if (GetType() != other.GetType())
            return false;
        
        return GetHashCode() == other.GetHashCode();
    }
    
    public override int GetHashCode() => GetType().GetHashCode();
}

public abstract class AggregateRoot : Entity
{
    // Aggregate roots can raise domain events
}
```

---

**Next**: [API Design](./API_DESIGN.md)

