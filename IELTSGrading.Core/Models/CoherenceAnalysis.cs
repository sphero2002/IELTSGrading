using System.Text.Json.Serialization;
using IELTSGrading.Core.Models.Enums;

namespace IELTSGrading.Core.Models
{
    /// <summary>
    /// Internal model for AI's detailed Coherence & Cohesion analysis response
    /// </summary>
    public class CoherenceAnalysisResult
    {
        [JsonPropertyName("OverallFeedback")]
        public string OverallFeedback { get; set; } = string.Empty;

        [JsonPropertyName("Strengths")]
        public List<string> Strengths { get; set; } = new();

        [JsonPropertyName("Weaknesses")]
        public List<string> Weaknesses { get; set; } = new();

        [JsonPropertyName("ParagraphStructure")]
        public List<ParagraphStructureAnalysis> ParagraphStructure { get; set; } = new();

        [JsonPropertyName("CohesiveDevices")]
        public List<CohesiveDeviceAnalysis> CohesiveDevices { get; set; } = new();

        [JsonPropertyName("LogicalFlow")]
        public List<LogicalFlowAnalysis> LogicalFlow { get; set; } = new();

        [JsonPropertyName("Referencing")]
        public List<ReferencingAnalysis> Referencing { get; set; } = new();

        [JsonPropertyName("CoherenceStats")]
        public CoherenceStats CoherenceStats { get; set; } = new();
    }

    public class ParagraphStructureAnalysis
    {
        [JsonPropertyName("ParagraphType")]
        public string ParagraphType { get; set; } = string.Empty; // Introduction, Body1, Body2, Conclusion

        [JsonPropertyName("OriginalStructure")]
        public string OriginalStructure { get; set; } = string.Empty;

        [JsonPropertyName("ImprovedStructure")]
        public string ImprovedStructure { get; set; } = string.Empty;

        [JsonPropertyName("StructureQuality")]
        public string StructureQuality { get; set; } = string.Empty; // Excellent, Good, Fair, Poor

        [JsonPropertyName("QualityLevel")]
        public QualityLevel QualityLevel { get; set; }

        [JsonPropertyName("IssuesFound")]
        public List<string> IssuesFound { get; set; } = new();

        [JsonPropertyName("Improvements")]
        public List<string> Improvements { get; set; } = new();

        [JsonPropertyName("Explanation")]
        public string Explanation { get; set; } = string.Empty;

        [JsonPropertyName("SuggestedImprovements")]
        public List<string> SuggestedImprovements { get; set; } = new();
    }

    public class CohesiveDeviceAnalysis
    {
        [JsonPropertyName("DeviceType")]
        public string DeviceType { get; set; } = string.Empty; // Linking words, Pronouns, Synonyms, etc.

        [JsonPropertyName("OriginalUsage")]
        public string OriginalUsage { get; set; } = string.Empty;

        [JsonPropertyName("ImprovedUsage")]
        public string ImprovedUsage { get; set; } = string.Empty;

        [JsonPropertyName("OriginalSentence")]
        public string OriginalSentence { get; set; } = string.Empty;

        [JsonPropertyName("ImprovedSentence")]
        public string ImprovedSentence { get; set; } = string.Empty;

        [JsonPropertyName("EffectivenessLevel")]
        public string EffectivenessLevel { get; set; } = string.Empty; // Highly Effective, Effective, Ineffective

        [JsonPropertyName("QualityLevel")]
        public QualityLevel QualityLevel { get; set; }

        [JsonPropertyName("Explanation")]
        public string Explanation { get; set; } = string.Empty;

        [JsonPropertyName("AlternativeDevices")]
        public List<string> AlternativeDevices { get; set; } = new();
    }

    public class LogicalFlowAnalysis
    {
        [JsonPropertyName("FlowType")]
        public string FlowType { get; set; } = string.Empty; // Between sentences, Between paragraphs, Overall

        [JsonPropertyName("OriginalFlow")]
        public string OriginalFlow { get; set; } = string.Empty;

        [JsonPropertyName("ImprovedFlow")]
        public string ImprovedFlow { get; set; } = string.Empty;

        [JsonPropertyName("FlowQuality")]
        public string FlowQuality { get; set; } = string.Empty; // Smooth, Adequate, Choppy

        [JsonPropertyName("QualityLevel")]
        public QualityLevel QualityLevel { get; set; }

        [JsonPropertyName("IssuesIdentified")]
        public List<string> IssuesIdentified { get; set; } = new();

        [JsonPropertyName("Improvements")]
        public List<string> Improvements { get; set; } = new();

        [JsonPropertyName("Explanation")]
        public string Explanation { get; set; } = string.Empty;

        [JsonPropertyName("SuggestedTransitions")]
        public List<string> SuggestedTransitions { get; set; } = new();
    }

    public class ReferencingAnalysis
    {
        [JsonPropertyName("ReferenceType")]
        public string ReferenceType { get; set; } = string.Empty; // Pronoun, Demonstrative, Substitution

        [JsonPropertyName("OriginalReference")]
        public string OriginalReference { get; set; } = string.Empty;

        [JsonPropertyName("ImprovedReference")]
        public string ImprovedReference { get; set; } = string.Empty;

        [JsonPropertyName("ReferencePhrase")]
        public string ReferencePhrase { get; set; } = string.Empty; // Cụm từ đầy đủ chứa reference (ví dụ: "it gives people an opportunity")

        [JsonPropertyName("OriginalSentence")]
        public string OriginalSentence { get; set; } = string.Empty;

        [JsonPropertyName("ImprovedSentence")]
        public string ImprovedSentence { get; set; } = string.Empty;

        [JsonPropertyName("ClarityLevel")]
        public string ClarityLevel { get; set; } = string.Empty; // Clear, Somewhat Clear, Unclear

        [JsonPropertyName("QualityLevel")]
        public QualityLevel QualityLevel { get; set; }

        [JsonPropertyName("Explanation")]
        public string Explanation { get; set; } = string.Empty;

        [JsonPropertyName("AlternativeReferences")]
        public List<string> AlternativeReferences { get; set; } = new();
    }

    public class CoherenceStats
    {
        [JsonPropertyName("TotalParagraphs")]
        public int TotalParagraphs { get; set; }

        [JsonPropertyName("CohesiveDevicesCount")]
        public int CohesiveDevicesCount { get; set; }

        [JsonPropertyName("LinkingWordsCount")]
        public int LinkingWordsCount { get; set; }

        [JsonPropertyName("PronounReferencesCount")]
        public int PronounReferencesCount { get; set; }

        [JsonPropertyName("ParagraphTransitionQuality")]
        public string ParagraphTransitionQuality { get; set; } = string.Empty;

        [JsonPropertyName("LogicalProgressionQuality")]
        public string LogicalProgressionQuality { get; set; } = string.Empty;

        [JsonPropertyName("CohesiveDeviceVariety")]
        public List<string> CohesiveDeviceVariety { get; set; } = new();
    }
}
