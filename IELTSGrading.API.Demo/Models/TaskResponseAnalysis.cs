using System.Text.Json.Serialization;

namespace IELTSGrading.API.Demo.Models
{
    /// <summary>
    /// Internal model for AI's detailed Task Response analysis response
    /// </summary>
    public class TaskResponseAnalysisResult
    {
        [JsonPropertyName("BandScore")]
        public double BandScore { get; set; }

        [JsonPropertyName("OverallFeedback")]
        public string OverallFeedback { get; set; } = string.Empty;

        [JsonPropertyName("Strengths")]
        public List<string> Strengths { get; set; } = new();

        [JsonPropertyName("Weaknesses")]
        public List<string> Weaknesses { get; set; } = new();

        [JsonPropertyName("TaskAddressing")]
        public List<TaskAddressingAnalysis> TaskAddressing { get; set; } = new();

        [JsonPropertyName("PositionAnalysis")]
        public List<PositionAnalysis> PositionAnalysis { get; set; } = new();

        [JsonPropertyName("IdeaDevelopment")]
        public List<IdeaDevelopment> IdeaDevelopment { get; set; } = new();

        [JsonPropertyName("ExampleSupport")]
        public List<ExampleSupport> ExampleSupport { get; set; } = new();

        [JsonPropertyName("ArgumentEnhancement")]
        public List<ArgumentEnhancement> ArgumentEnhancement { get; set; } = new();

        [JsonPropertyName("TaskResponseStats")]
        public TaskResponseStats TaskResponseStats { get; set; } = new();
    }

    public class TaskAddressingAnalysis
    {
        [JsonPropertyName("TaskPart")]
        public string TaskPart { get; set; } = string.Empty;

        [JsonPropertyName("StudentResponse")]
        public string StudentResponse { get; set; } = string.Empty;

        [JsonPropertyName("AddressingQuality")]
        public string AddressingQuality { get; set; } = string.Empty;

        [JsonPropertyName("OriginalSentence")]
        public string OriginalSentence { get; set; } = string.Empty;

        [JsonPropertyName("ImprovedSentence")]
        public string ImprovedSentence { get; set; } = string.Empty;

        [JsonPropertyName("Explanation")]
        public string Explanation { get; set; } = string.Empty;

        [JsonPropertyName("RelevanceScore")]
        public double RelevanceScore { get; set; }

        [JsonPropertyName("SuggestionForImprovement")]
        public List<string> SuggestionForImprovement { get; set; } = new();
    }

    public class PositionAnalysis
    {
        [JsonPropertyName("PositionStatement")]
        public string PositionStatement { get; set; } = string.Empty;

        [JsonPropertyName("ClarityLevel")]
        public string ClarityLevel { get; set; } = string.Empty;

        [JsonPropertyName("ConsistencyThroughout")]
        public string ConsistencyThroughout { get; set; } = string.Empty;

        [JsonPropertyName("OriginalSentence")]
        public string OriginalSentence { get; set; } = string.Empty;

        [JsonPropertyName("ImprovedSentence")]
        public string ImprovedSentence { get; set; } = string.Empty;

        [JsonPropertyName("Explanation")]
        public string Explanation { get; set; } = string.Empty;

        [JsonPropertyName("PositionScore")]
        public double PositionScore { get; set; }

        [JsonPropertyName("ImprovementSuggestions")]
        public List<string> ImprovementSuggestions { get; set; } = new();
    }

    public class IdeaDevelopment
    {
        [JsonPropertyName("MainIdea")]
        public string MainIdea { get; set; } = string.Empty;

        [JsonPropertyName("DevelopmentLevel")]
        public string DevelopmentLevel { get; set; } = string.Empty;

        [JsonPropertyName("SupportingDetails")]
        public List<string> SupportingDetails { get; set; } = new();

        [JsonPropertyName("OriginalSentence")]
        public string OriginalSentence { get; set; } = string.Empty;

        [JsonPropertyName("ImprovedSentence")]
        public string ImprovedSentence { get; set; } = string.Empty;

        [JsonPropertyName("Explanation")]
        public string Explanation { get; set; } = string.Empty;

        [JsonPropertyName("DevelopmentScore")]
        public double DevelopmentScore { get; set; }

        [JsonPropertyName("SuggestedEnhancements")]
        public List<string> SuggestedEnhancements { get; set; } = new();
    }

    public class ExampleSupport
    {
        [JsonPropertyName("ExampleType")]
        public string ExampleType { get; set; } = string.Empty;

        [JsonPropertyName("ExampleContent")]
        public string ExampleContent { get; set; } = string.Empty;

        [JsonPropertyName("RelevanceToArgument")]
        public string RelevanceToArgument { get; set; } = string.Empty;

        [JsonPropertyName("OriginalSentence")]
        public string OriginalSentence { get; set; } = string.Empty;

        [JsonPropertyName("ImprovedSentence")]
        public string ImprovedSentence { get; set; } = string.Empty;

        [JsonPropertyName("Explanation")]
        public string Explanation { get; set; } = string.Empty;

        [JsonPropertyName("EffectivenessScore")]
        public double EffectivenessScore { get; set; }

        [JsonPropertyName("AlternativeExamples")]
        public List<string> AlternativeExamples { get; set; } = new();
    }

    public class TaskResponseStats
    {
        [JsonPropertyName("TotalTaskParts")]
        public int TotalTaskParts { get; set; }

        [JsonPropertyName("AddressedTaskParts")]
        public int AddressedTaskParts { get; set; }

        [JsonPropertyName("TaskCompletionRate")]
        public double TaskCompletionRate { get; set; }

        [JsonPropertyName("MainIdeasCount")]
        public int MainIdeasCount { get; set; }

        [JsonPropertyName("SupportingExamplesCount")]
        public int SupportingExamplesCount { get; set; }

        [JsonPropertyName("PositionConsistency")]
        public string PositionConsistency { get; set; } = string.Empty;

        [JsonPropertyName("ArgumentStrength")]
        public string ArgumentStrength { get; set; } = string.Empty;

        [JsonPropertyName("OverallTaskAchievement")]
        public string OverallTaskAchievement { get; set; } = string.Empty;
    }

    public class ArgumentEnhancement
    {
        [JsonPropertyName("EssayPart")]
        public string EssayPart { get; set; } = string.Empty; // Introduction, Topic Sentence, Main Point 1, etc.

        [JsonPropertyName("OriginalContent")]
        public string OriginalContent { get; set; } = string.Empty;

        [JsonPropertyName("EnhancedContent")]
        public string EnhancedContent { get; set; } = string.Empty;

        [JsonPropertyName("ArgumentStrength")]
        public string ArgumentStrength { get; set; } = string.Empty; // Weak, Moderate, Strong

        [JsonPropertyName("IssuesIdentified")]
        public List<string> IssuesIdentified { get; set; } = new();

        [JsonPropertyName("Improvements")]
        public List<string> Improvements { get; set; } = new();

        [JsonPropertyName("Explanation")]
        public string Explanation { get; set; } = string.Empty;

        [JsonPropertyName("StrengthScore")]
        public double StrengthScore { get; set; }

        [JsonPropertyName("SuggestedTechniques")]
        public List<string> SuggestedTechniques { get; set; } = new();

        [JsonPropertyName("AlternativeApproaches")]
        public List<string> AlternativeApproaches { get; set; } = new();
    }
}
