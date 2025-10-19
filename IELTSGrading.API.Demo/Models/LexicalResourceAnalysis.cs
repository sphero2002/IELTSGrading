namespace IELTSGrading.API.Demo.Models;

/// <summary>
/// Detailed Lexical Resource analysis response from AI
/// </summary>
public class LexicalResourceAnalysisResult
{
    public decimal BandScore { get; set; }
    public required string OverallFeedback { get; set; }
    public List<string> Strengths { get; set; } = new();
    public List<string> Weaknesses { get; set; } = new();
    public List<SentenceLevelAnalysis> SentenceAnalysis { get; set; } = new();
    public List<ParaphraseSuggestion> ParaphraseSuggestions { get; set; } = new();
    public List<WordChoiceError> WordChoiceErrors { get; set; } = new();
    public List<CollocationImprovement> CollocationImprovements { get; set; } = new();
    public VocabularyRangeStats? VocabularyStats { get; set; }
}

/// <summary>
/// Analysis for each sentence or sentence group
/// </summary>
public class SentenceLevelAnalysis
{
    public required string OriginalSentence { get; set; }
    public required string ImprovedSentence { get; set; }
    public List<string> Issues { get; set; } = new();
    public List<string> Improvements { get; set; } = new();
    public required string Explanation { get; set; }
    public decimal QualityScore { get; set; } // 0-10 rating
}

/// <summary>
/// Paraphrase suggestion with before/after
/// </summary>
public class ParaphraseSuggestion
{
    public required string OriginalPhrase { get; set; }
    public required string SuggestedPhrase { get; set; }
    public required string OriginalContext { get; set; } // Full sentence before
    public required string ImprovedContext { get; set; } // Full sentence after
    public required string Explanation { get; set; }
    public string BandLevel { get; set; } = "7.0";
    public List<string> AlternativeOptions { get; set; } = new(); // Other ways to say it
}

/// <summary>
/// Word choice error with correction
/// </summary>
public class WordChoiceError
{
    public required string IncorrectWord { get; set; }
    public required string CorrectWord { get; set; }
    public required string OriginalSentence { get; set; }
    public required string CorrectedSentence { get; set; }
    public required string ErrorType { get; set; } // e.g., "Word Form", "Wrong Choice", "Spelling"
    public required string Explanation { get; set; }
    public List<string> AdditionalOptions { get; set; } = new();
}

/// <summary>
/// Collocation improvement suggestion
/// </summary>
public class CollocationImprovement
{
    public required string WeakCollocation { get; set; }
    public required string StrongCollocation { get; set; }
    public required string OriginalSentence { get; set; }
    public required string ImprovedSentence { get; set; }
    public required string Explanation { get; set; }
    public List<string> RelatedCollocations { get; set; } = new();
    public string BandLevel { get; set; } = "7.0";
}

/// <summary>
/// Vocabulary statistics
/// </summary>
public class VocabularyRangeStats
{
    public int TotalWords { get; set; }
    public int UniqueWords { get; set; }
    public int AcademicWords { get; set; }
    public int LessCommonWords { get; set; }
    public decimal LexicalDensity { get; set; }
    public List<string> TopicSpecificVocabulary { get; set; } = new();
    public List<string> HighBandWords { get; set; } = new(); // Band 7+ words used
}

