namespace IELTSGrading.API.Demo.Models.Responses;

public class GradingResponse
{
    public required ScoresDto Scores { get; set; }
    public List<FeedbackDto> Feedbacks { get; set; } = new();
    public List<SegmentAnalysisDto> SegmentAnalysis { get; set; } = new();
    public List<VocabularySuggestionDto> VocabularySuggestions { get; set; } = new();
    public LexicalResourceDetailDto? LexicalResourceDetail { get; set; }
    public GrammarDetailDto? GrammarDetail { get; set; }
    public TaskResponseDetailDto? TaskResponseDetail { get; set; }
    public CoherenceDetailDto? CoherenceDetail { get; set; }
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

public class SegmentAnalysisDto
{
    public required string SegmentType { get; set; }
    public required string Content { get; set; }
    public required string Quality { get; set; }
    public required string Analysis { get; set; }
    public List<string> Strengths { get; set; } = new();
    public List<string> Issues { get; set; } = new();
    public List<string> Suggestions { get; set; } = new();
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
    public string BandLevel { get; set; } = "7.0"; // Can be range like "7-8"
    public List<string>? Collocations { get; set; } // Nullable in case AI format is inconsistent
}

// Detailed Lexical Resource Analysis DTOs
public class LexicalResourceDetailDto
{
    public decimal BandScore { get; set; }
    public required string OverallFeedback { get; set; }
    public List<string> Strengths { get; set; } = new();
    public List<string> Weaknesses { get; set; } = new();
    public List<SentenceLevelAnalysisDto> SentenceAnalysis { get; set; } = new();
    public List<ParaphraseSuggestionDto> ParaphraseSuggestions { get; set; } = new();
    public List<WordChoiceErrorDto> WordChoiceErrors { get; set; } = new();
    public List<CollocationImprovementDto> CollocationImprovements { get; set; } = new();
    public VocabularyRangeStatsDto? VocabularyStats { get; set; }
}

public class SentenceLevelAnalysisDto
{
    public required string OriginalSentence { get; set; }
    public required string ImprovedSentence { get; set; }
    public List<string> Issues { get; set; } = new();
    public List<string> Improvements { get; set; } = new();
    public required string Explanation { get; set; }
    public decimal QualityScore { get; set; }
}

public class ParaphraseSuggestionDto
{
    public required string OriginalPhrase { get; set; }
    public required string SuggestedPhrase { get; set; }
    public required string OriginalContext { get; set; }
    public required string ImprovedContext { get; set; }
    public required string Explanation { get; set; }
    public string BandLevel { get; set; } = "7.0";
    public List<string> AlternativeOptions { get; set; } = new();
}

public class WordChoiceErrorDto
{
    public required string IncorrectWord { get; set; }
    public required string CorrectWord { get; set; }
    public required string OriginalSentence { get; set; }
    public required string CorrectedSentence { get; set; }
    public required string ErrorType { get; set; }
    public required string Explanation { get; set; }
    public List<string> AdditionalOptions { get; set; } = new();
}

public class CollocationImprovementDto
{
    public required string WeakCollocation { get; set; }
    public required string StrongCollocation { get; set; }
    public required string OriginalSentence { get; set; }
    public required string ImprovedSentence { get; set; }
    public required string Explanation { get; set; }
    public List<string> RelatedCollocations { get; set; } = new();
    public string BandLevel { get; set; } = "7.0";
}

public class VocabularyRangeStatsDto
{
    public int TotalWords { get; set; }
    public int UniqueWords { get; set; }
    public int AcademicWords { get; set; }
    public int LessCommonWords { get; set; }
    public decimal LexicalDensity { get; set; }
    public List<string> TopicSpecificVocabulary { get; set; } = new();
    public List<string> HighBandWords { get; set; } = new();
}

// Detailed Grammar Analysis DTOs
public class GrammarDetailDto
{
    public decimal BandScore { get; set; }
    public required string OverallFeedback { get; set; }
    public List<string> Strengths { get; set; } = new();
    public List<string> Weaknesses { get; set; } = new();
    public List<SentenceGrammarAnalysisDto> SentenceAnalysis { get; set; } = new();
    public List<GrammarErrorDto> GrammarErrors { get; set; } = new();
    public List<StructureImprovementDto> StructureImprovements { get; set; } = new();
    public List<PunctuationErrorDto> PunctuationErrors { get; set; } = new();
    public GrammarStatsDto? GrammarStats { get; set; }
}

public class SentenceGrammarAnalysisDto
{
    public required string OriginalSentence { get; set; }
    public required string CorrectedSentence { get; set; }
    public List<string> ErrorsFound { get; set; } = new();
    public List<string> CorrectionsApplied { get; set; } = new();
    public required string Explanation { get; set; }
    public decimal ComplexityScore { get; set; }
    public decimal AccuracyScore { get; set; }
}

public class GrammarErrorDto
{
    public required string ErrorType { get; set; }
    public required string IncorrectForm { get; set; }
    public required string CorrectForm { get; set; }
    public required string OriginalSentence { get; set; }
    public required string CorrectedSentence { get; set; }
    public required string Explanation { get; set; }
    public required string Rule { get; set; }
    public List<string> AdditionalExamples { get; set; } = new();
}

public class StructureImprovementDto
{
    public required string SimpleStructure { get; set; }
    public required string ImprovedStructure { get; set; }
    public required string OriginalSentence { get; set; }
    public required string ImprovedSentence { get; set; }
    public required string ImprovementType { get; set; }
    public required string Explanation { get; set; }
    public string BandLevel { get; set; } = "7.0";
    public List<string> AlternativeStructures { get; set; } = new();
}

public class PunctuationErrorDto
{
    public required string ErrorType { get; set; }
    public required string IncorrectPunctuation { get; set; }
    public required string CorrectPunctuation { get; set; }
    public required string OriginalSentence { get; set; }
    public required string CorrectedSentence { get; set; }
    public required string Explanation { get; set; }
    public required string Rule { get; set; }
}

public class GrammarStatsDto
{
    public int TotalSentences { get; set; }
    public int SimpleSentences { get; set; }
    public int CompoundSentences { get; set; }
    public int ComplexSentences { get; set; }
    public int CompoundComplexSentences { get; set; }
    public int TotalErrors { get; set; }
    public decimal ErrorRate { get; set; }
    public decimal AverageSentenceLength { get; set; }
    public List<string> StructureTypes { get; set; } = new();
    public List<string> TenseVariety { get; set; } = new();
}

// Task Response Detail DTOs
public class TaskResponseDetailDto
{
    public decimal BandScore { get; set; }
    public string OverallFeedback { get; set; } = string.Empty;
    public List<string> Strengths { get; set; } = new();
    public List<string> Weaknesses { get; set; } = new();
    public List<TaskAddressingAnalysisDto> TaskAddressing { get; set; } = new();
    public List<PositionAnalysisDto> PositionAnalysis { get; set; } = new();
    public List<IdeaDevelopmentDto> IdeaDevelopment { get; set; } = new();
    public List<ExampleSupportDto> ExampleSupport { get; set; } = new();
    public List<ArgumentEnhancementDto> ArgumentEnhancement { get; set; } = new();
    public TaskResponseStatsDto TaskResponseStats { get; set; } = new();
}

public class TaskAddressingAnalysisDto
{
    public string TaskPart { get; set; } = string.Empty;
    public string StudentResponse { get; set; } = string.Empty;
    public string AddressingQuality { get; set; } = string.Empty;
    public string OriginalSentence { get; set; } = string.Empty;
    public string ImprovedSentence { get; set; } = string.Empty;
    public string Explanation { get; set; } = string.Empty;
    public decimal RelevanceScore { get; set; }
    public List<string> SuggestionForImprovement { get; set; } = new();
}

public class PositionAnalysisDto
{
    public string PositionStatement { get; set; } = string.Empty;
    public string ClarityLevel { get; set; } = string.Empty;
    public string ConsistencyThroughout { get; set; } = string.Empty;
    public string OriginalSentence { get; set; } = string.Empty;
    public string ImprovedSentence { get; set; } = string.Empty;
    public string Explanation { get; set; } = string.Empty;
    public decimal PositionScore { get; set; }
    public List<string> ImprovementSuggestions { get; set; } = new();
}

public class IdeaDevelopmentDto
{
    public string MainIdea { get; set; } = string.Empty;
    public string DevelopmentLevel { get; set; } = string.Empty;
    public List<string> SupportingDetails { get; set; } = new();
    public string OriginalSentence { get; set; } = string.Empty;
    public string ImprovedSentence { get; set; } = string.Empty;
    public string Explanation { get; set; } = string.Empty;
    public decimal DevelopmentScore { get; set; }
    public List<string> SuggestedEnhancements { get; set; } = new();
}

public class ExampleSupportDto
{
    public string ExampleType { get; set; } = string.Empty;
    public string ExampleContent { get; set; } = string.Empty;
    public string RelevanceToArgument { get; set; } = string.Empty;
    public string OriginalSentence { get; set; } = string.Empty;
    public string ImprovedSentence { get; set; } = string.Empty;
    public string Explanation { get; set; } = string.Empty;
    public decimal EffectivenessScore { get; set; }
    public List<string> AlternativeExamples { get; set; } = new();
}

public class TaskResponseStatsDto
{
    public int TotalTaskParts { get; set; }
    public int AddressedTaskParts { get; set; }
    public decimal TaskCompletionRate { get; set; }
    public int MainIdeasCount { get; set; }
    public int SupportingExamplesCount { get; set; }
    public string PositionConsistency { get; set; } = string.Empty;
    public string ArgumentStrength { get; set; } = string.Empty;
    public string OverallTaskAchievement { get; set; } = string.Empty;
}

public class ArgumentEnhancementDto
{
    public string EssayPart { get; set; } = string.Empty; // Introduction, Topic Sentence, Main Point 1, etc.
    public string OriginalContent { get; set; } = string.Empty;
    public string EnhancedContent { get; set; } = string.Empty;
    public string ArgumentStrength { get; set; } = string.Empty; // Weak, Moderate, Strong
    public List<string> IssuesIdentified { get; set; } = new();
    public List<string> Improvements { get; set; } = new();
    public string Explanation { get; set; } = string.Empty;
    public decimal StrengthScore { get; set; }
    public List<string> SuggestedTechniques { get; set; } = new();
    public List<string> AlternativeApproaches { get; set; } = new();
}

// Coherence & Cohesion Detail DTOs
public class CoherenceDetailDto
{
    public decimal BandScore { get; set; }
    public string OverallFeedback { get; set; } = string.Empty;
    public List<string> Strengths { get; set; } = new();
    public List<string> Weaknesses { get; set; } = new();
    public List<ParagraphStructureAnalysisDto> ParagraphStructure { get; set; } = new();
    public List<CohesiveDeviceAnalysisDto> CohesiveDevices { get; set; } = new();
    public List<LogicalFlowAnalysisDto> LogicalFlow { get; set; } = new();
    public List<ReferencingAnalysisDto> Referencing { get; set; } = new();
    public CoherenceStatsDto CoherenceStats { get; set; } = new();
}

public class ParagraphStructureAnalysisDto
{
    public string ParagraphType { get; set; } = string.Empty; // Introduction, Body1, Body2, Conclusion
    public string OriginalStructure { get; set; } = string.Empty;
    public string ImprovedStructure { get; set; } = string.Empty;
    public string StructureQuality { get; set; } = string.Empty; // Excellent, Good, Fair, Poor
    public List<string> IssuesFound { get; set; } = new();
    public List<string> Improvements { get; set; } = new();
    public string Explanation { get; set; } = string.Empty;
    public decimal StructureScore { get; set; }
    public List<string> SuggestedImprovements { get; set; } = new();
}

public class CohesiveDeviceAnalysisDto
{
    public string DeviceType { get; set; } = string.Empty; // Linking words, Pronouns, Synonyms, etc.
    public string OriginalUsage { get; set; } = string.Empty;
    public string ImprovedUsage { get; set; } = string.Empty;
    public string OriginalSentence { get; set; } = string.Empty;
    public string ImprovedSentence { get; set; } = string.Empty;
    public string EffectivenessLevel { get; set; } = string.Empty; // Highly Effective, Effective, Ineffective
    public string Explanation { get; set; } = string.Empty;
    public decimal EffectivenessScore { get; set; }
    public List<string> AlternativeDevices { get; set; } = new();
}

public class LogicalFlowAnalysisDto
{
    public string FlowType { get; set; } = string.Empty; // Between sentences, Between paragraphs, Overall
    public string OriginalFlow { get; set; } = string.Empty;
    public string ImprovedFlow { get; set; } = string.Empty;
    public string FlowQuality { get; set; } = string.Empty; // Smooth, Adequate, Choppy
    public List<string> IssuesIdentified { get; set; } = new();
    public List<string> Improvements { get; set; } = new();
    public string Explanation { get; set; } = string.Empty;
    public decimal FlowScore { get; set; }
    public List<string> SuggestedTransitions { get; set; } = new();
}

public class ReferencingAnalysisDto
{
    public string ReferenceType { get; set; } = string.Empty; // Pronoun, Demonstrative, Substitution
    public string OriginalReference { get; set; } = string.Empty;
    public string ImprovedReference { get; set; } = string.Empty;
    public string OriginalSentence { get; set; } = string.Empty;
    public string ImprovedSentence { get; set; } = string.Empty;
    public string ClarityLevel { get; set; } = string.Empty; // Clear, Somewhat Clear, Unclear
    public string Explanation { get; set; } = string.Empty;
    public decimal ClarityScore { get; set; }
    public List<string> AlternativeReferences { get; set; } = new();
}

public class CoherenceStatsDto
{
    public int TotalParagraphs { get; set; }
    public int CohesiveDevicesCount { get; set; }
    public int LinkingWordsCount { get; set; }
    public int PronounReferencesCount { get; set; }
    public decimal OverallCoherenceScore { get; set; }
    public string ParagraphTransitionQuality { get; set; } = string.Empty;
    public string LogicalProgressionQuality { get; set; } = string.Empty;
    public List<string> CohesiveDeviceVariety { get; set; } = new();
}

