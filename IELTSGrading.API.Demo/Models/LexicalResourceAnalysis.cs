namespace IELTSGrading.API.Demo.Models;

/// <summary>
/// Detailed Lexical Resource analysis response from AI - simplified structure
/// </summary>
public class LexicalResourceAnalysisResult
{
    public decimal BandScore { get; set; }
    public required string OverallFeedback { get; set; }
    public List<string> Strengths { get; set; } = new();
    public List<string> Weaknesses { get; set; } = new();
    public List<SentenceLevelAnalysis> SentenceAnalysis { get; set; } = new();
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
    public decimal QualityScore { get; set; } // 0-7 rating
    public List<ParaphraseSuggestion> ParaphraseSuggestions { get; set; } = new();
    public List<WordChoiceError> WordChoiceErrors { get; set; } = new();
    public List<CollocationImprovement> CollocationImprovements { get; set; } = new();
}

/// <summary>
/// Paraphrase suggestion - simplified for AI
/// </summary>
public class ParaphraseSuggestion
{
    public required string OriginalPhrase { get; set; }
    public required string SuggestedPhrase { get; set; }
    public required string Explanation { get; set; }
}

/// <summary>
/// Word choice error - simplified for AI
/// </summary>
public class WordChoiceError
{
    public required string IncorrectWord { get; set; }
    public required string CorrectWord { get; set; }
    public required string Explanation { get; set; }
}

/// <summary>
/// Collocation improvement - simplified for AI
/// </summary>
public class CollocationImprovement
{
    public required string WeakCollocation { get; set; }
    public required string StrongCollocation { get; set; }
    public required string Explanation { get; set; }
}

/// <summary>
/// Vocabulary statistics - simplified for AI
/// </summary>
public class VocabularyRangeStats
{
    public int TotalWords { get; set; }
    public int UniqueWords { get; set; }
    public decimal LexicalDensity { get; set; }
    public List<string> TopicSpecificVocabulary { get; set; } = new();
}

