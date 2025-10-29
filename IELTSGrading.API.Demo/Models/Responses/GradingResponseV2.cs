namespace IELTSGrading.API.Demo.Models.Responses;

/// <summary>
/// GradingResponse V2 với cấu trúc hierarchical và position information
/// </summary>
public class GradingResponseV2
{
    // Overall summary - dễ hiển thị tổng quan
    public required OverallSummaryDto Overall { get; set; }
    
    // Essay structure với position information - cho text editor
    public required EssayStructureDto EssayStructure { get; set; }
    
    // Detailed analysis cho từng criteria - luôn có 4 phần
    public required CriteriaDetailsDto CriteriaDetails { get; set; }
    
    // Metadata
    public required string ProcessingTime { get; set; }
    public DateTime Timestamp { get; set; } = DateTime.UtcNow;
}

/// <summary>
/// Overall summary - thông tin tổng quan dễ hiển thị
/// </summary>
public class OverallSummaryDto
{
    public required ScoresDto Scores { get; set; }
    public List<FeedbackDto> Feedbacks { get; set; } = new();
    public required EssayStatsDto Stats { get; set; }
    public required string OverallFeedback { get; set; }
}

/// <summary>
/// Detailed analysis cho 4 criteria - luôn có đầy đủ
/// </summary>
public class CriteriaDetailsDto
{
    public required TaskResponseDetailV2Dto TaskResponse { get; set; }
    public required CoherenceDetailV2Dto CoherenceCohesion { get; set; }
    public required LexicalResourceDetailV2Dto LexicalResource { get; set; }
    public required GrammarDetailV2Dto GrammarAccuracy { get; set; }
}

/// <summary>
/// Task Response Detail V2 - với position information
/// </summary>
public class TaskResponseDetailV2Dto
{
    public decimal BandScore { get; set; }
    public required string OverallFeedback { get; set; }
    public List<string> Strengths { get; set; } = new();
    public List<string> Weaknesses { get; set; } = new();
    
    // Issues với position information
    public List<IssueDto> Issues { get; set; } = new();
    
    // Statistics
    public TaskResponseStatsDto Stats { get; set; } = new();
}

/// <summary>
/// Coherence & Cohesion Detail V2 - với position information
/// </summary>
public class CoherenceDetailV2Dto
{
    public decimal BandScore { get; set; }
    public required string OverallFeedback { get; set; }
    public List<string> Strengths { get; set; } = new();
    public List<string> Weaknesses { get; set; } = new();
    
    // Issues với position information
    public List<IssueDto> Issues { get; set; } = new();
    
    // Statistics
    public CoherenceStatsDto Stats { get; set; } = new();
}

/// <summary>
/// Lexical Resource Detail V2 - với position information
/// </summary>
public class LexicalResourceDetailV2Dto
{
    public decimal BandScore { get; set; }
    public required string OverallFeedback { get; set; }
    public List<string> Strengths { get; set; } = new();
    public List<string> Weaknesses { get; set; } = new();
    
    // Issues với position information
    public List<IssueDto> Issues { get; set; } = new();
    
    // Sentence-level analysis từ AI
    public List<SentenceLevelAnalysisDto> SentenceAnalysis { get; set; } = new();
    
    // Statistics
    public VocabularyRangeStatsDto Stats { get; set; } = new();
}

/// <summary>
/// Grammar Detail V2 - với position information
/// </summary>
public class GrammarDetailV2Dto
{
    public decimal BandScore { get; set; }
    public required string OverallFeedback { get; set; }
    public List<string> Strengths { get; set; } = new();
    public List<string> Weaknesses { get; set; } = new();
    
    // Issues với position information
    public List<IssueDto> Issues { get; set; } = new();
    
    // Sentence-level analysis từ AI
    public List<SentenceGrammarAnalysisDto> SentenceAnalysis { get; set; } = new();
    
    // Structure improvements từ AI
    public List<StructureImprovementDto> StructureImprovements { get; set; } = new();
    
    // Statistics
    public GrammarStatsDto Stats { get; set; } = new();
}

/// <summary>
/// Cấu trúc essay với paragraphs và positions
/// </summary>
public class EssayStructureDto
{
    public required string OriginalText { get; set; }
    public List<ParagraphDto> Paragraphs { get; set; } = new();
}

/// <summary>
/// Thông tin đoạn văn với position
/// </summary>
public class ParagraphDto
{
    public int Index { get; set; }
    public required string Type { get; set; } // introduction, body, conclusion
    public required string OriginalText { get; set; }
    public string? ImprovedText { get; set; }
    public int StartPosition { get; set; }
    public int EndPosition { get; set; }
    public List<SentenceDto> Sentences { get; set; } = new();
}

/// <summary>
/// Thông tin câu với issues và positions
/// </summary>
public class SentenceDto
{
    public int Index { get; set; }
    public required string OriginalText { get; set; }
    public string? ImprovedText { get; set; }
    public int StartPosition { get; set; }
    public int EndPosition { get; set; }
    public List<IssueDto> Issues { get; set; } = new();
}

/// <summary>
/// Issue thống nhất cho tất cả loại lỗi
/// </summary>
public class IssueDto
{
    public required string Id { get; set; }
    public required string Type { get; set; } // grammar, vocabulary, punctuation, paraphrase, coherence
    public required string Severity { get; set; } // low, medium, high
    public required PositionDto Position { get; set; }
    public required CorrectionDto Correction { get; set; }
    public required IssueMetadataDto Metadata { get; set; }
}

/// <summary>
/// Vị trí chính xác của issue trong text
/// </summary>
public class PositionDto
{
    public int Start { get; set; }
    public int End { get; set; }
    public required string Text { get; set; }
}

/// <summary>
/// Thông tin correction cho issue
/// </summary>
public class CorrectionDto
{
    public required string SuggestedText { get; set; }
    public List<string> Alternatives { get; set; } = new();
    public required string Explanation { get; set; }
    public string? Rule { get; set; }
    public List<string> Examples { get; set; } = new();
}

/// <summary>
/// Metadata để frontend biết cách render
/// </summary>
public class IssueMetadataDto
{
    public bool CanAutoFix { get; set; }
    public required string HighlightColor { get; set; }
    public required string Category { get; set; }
    
    // Thông tin từ AI response gốc
    public string? OriginalSentence { get; set; }
    public string? CorrectedSentence { get; set; }
    public string? BandLevel { get; set; }
}

/// <summary>
/// Statistics tổng quan về essay
/// </summary>
public class EssayStatsDto
{
    public int TotalParagraphs { get; set; }
    public int TotalSentences { get; set; }
    public int TotalWords { get; set; }
    public int TotalIssues { get; set; }
    
    // Issues breakdown
    public int GrammarIssues { get; set; }
    public int VocabularyIssues { get; set; }
    public int PunctuationIssues { get; set; }
    public int ParaphraseIssues { get; set; }
    
    // Severity breakdown
    public int HighSeverityIssues { get; set; }
    public int MediumSeverityIssues { get; set; }
    public int LowSeverityIssues { get; set; }
}
