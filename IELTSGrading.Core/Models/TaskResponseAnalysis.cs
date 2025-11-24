using System.Text.Json.Serialization;
using IELTSGrading.Core.Models.Enums;

namespace IELTSGrading.Core.Models
{
    /// <summary>
    /// Internal model cho phản hồi Task Response chi tiết theo đoạn
    /// </summary>
    public class TaskResponseAnalysisResult
    {
        [JsonPropertyName("Paragraphs")]
        public List<ParagraphTaskResponseAnalysis> Paragraphs { get; set; } = new();

        [JsonPropertyName("TaskResponseStats")]
        public TaskResponseStats TaskResponseStats { get; set; } = new();
    }

    public class ParagraphTaskResponseAnalysis
    {
        [JsonPropertyName("ParagraphIndex")]
        public int ParagraphIndex { get; set; }

        [JsonPropertyName("ParagraphType")]
        public string ParagraphType { get; set; } = string.Empty; // introduction, body1, conclusion...

        [JsonPropertyName("OriginalText")]
        public string OriginalText { get; set; } = string.Empty;

        [JsonPropertyName("TopicSentence")]
        public string TopicSentence { get; set; } = string.Empty;

        [JsonPropertyName("MainClaim")]
        public string MainClaim { get; set; } = string.Empty;

        [JsonPropertyName("TaskFulfillment")]
        public string TaskFulfillment { get; set; } = string.Empty; // Fully, Partially, Off-topic

        [JsonPropertyName("CoverageLevel")]
        public string CoverageLevel { get; set; } = string.Empty;

        [JsonPropertyName("PositionAlignment")]
        public string PositionAlignment { get; set; } = string.Empty;

        [JsonPropertyName("QualityLevel")]
        public QualityLevel QualityLevel { get; set; }

        [JsonPropertyName("SupportingIdeas")]
        public List<SupportingIdeaAnalysis> SupportingIdeas { get; set; } = new();

        [JsonPropertyName("EvidenceAnalysis")]
        public List<EvidenceAnalysis> EvidenceAnalysis { get; set; } = new();

        [JsonPropertyName("MissingRequirements")]
        public List<string> MissingRequirements { get; set; } = new();

        [JsonPropertyName("LogicalGaps")]
        public List<string> LogicalGaps { get; set; } = new();

        [JsonPropertyName("SuggestedImprovements")]
        public List<string> SuggestedImprovements { get; set; } = new();
    }

    public class SupportingIdeaAnalysis
    {
        [JsonPropertyName("IdeaSummary")]
        public string IdeaSummary { get; set; } = string.Empty;

        [JsonPropertyName("DevelopmentLevel")]
        public string DevelopmentLevel { get; set; } = string.Empty; // Weak, Partial, Strong

        [JsonPropertyName("OriginalSentence")]
        public string OriginalSentence { get; set; } = string.Empty;

        [JsonPropertyName("ImprovedSentence")]
        public string ImprovedSentence { get; set; } = string.Empty;

        [JsonPropertyName("Explanation")]
        public string Explanation { get; set; } = string.Empty;

        [JsonPropertyName("EnhancementSuggestions")]
        public List<string> EnhancementSuggestions { get; set; } = new();
    }

    public class EvidenceAnalysis
    {
        [JsonPropertyName("EvidenceType")]
        public string EvidenceType { get; set; } = string.Empty; // Example, Statistic, Experience

        [JsonPropertyName("OriginalEvidence")]
        public string OriginalEvidence { get; set; } = string.Empty;

        [JsonPropertyName("Effectiveness")]
        public string Effectiveness { get; set; } = string.Empty; // Low, Medium, High

        [JsonPropertyName("Explanation")]
        public string Explanation { get; set; } = string.Empty;

        [JsonPropertyName("ImprovedEvidence")]
        public string ImprovedEvidence { get; set; } = string.Empty;

        [JsonPropertyName("AlternativeExamples")]
        public List<string> AlternativeExamples { get; set; } = new();
    }

    public class TaskResponseStats
    {
        [JsonPropertyName("TotalParagraphs")]
        public int TotalParagraphs { get; set; }

        [JsonPropertyName("ParagraphsMeetingTask")]
        public int ParagraphsMeetingTask { get; set; }

        [JsonPropertyName("TaskCompletionRate")]
        public double TaskCompletionRate { get; set; }

        [JsonPropertyName("MainIdeasCount")]
        public int MainIdeasCount { get; set; }

        [JsonPropertyName("FullyDevelopedIdeas")]
        public int FullyDevelopedIdeas { get; set; }

        [JsonPropertyName("RelevantExamplesCount")]
        public int RelevantExamplesCount { get; set; }

        [JsonPropertyName("PositionConsistency")]
        public string PositionConsistency { get; set; } = string.Empty;

        [JsonPropertyName("OverallTaskAchievement")]
        public string OverallTaskAchievement { get; set; } = string.Empty;
    }
}
