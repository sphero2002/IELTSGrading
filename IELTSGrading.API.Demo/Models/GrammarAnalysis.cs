namespace IELTSGrading.API.Demo.Models;

/// <summary>
/// Detailed Grammar Analysis response from AI
/// </summary>
public class GrammarAnalysisResult
{
    public decimal BandScore { get; set; }
    public required string OverallFeedback { get; set; }
    public List<string> Strengths { get; set; } = new();
    public List<string> Weaknesses { get; set; } = new();
    public List<SentenceGrammarAnalysis> SentenceAnalysis { get; set; } = new();
    public List<GrammarError> GrammarErrors { get; set; } = new();
    public List<StructureImprovement> StructureImprovements { get; set; } = new();
    public List<PunctuationError> PunctuationErrors { get; set; } = new();
    public GrammarStats? GrammarStats { get; set; }
}

/// <summary>
/// Grammar analysis for each sentence
/// </summary>
public class SentenceGrammarAnalysis
{
    public required string OriginalSentence { get; set; }
    public required string CorrectedSentence { get; set; }
    public List<string> ErrorsFound { get; set; } = new();
    public List<string> CorrectionsApplied { get; set; } = new();
    public required string Explanation { get; set; }
    public decimal ComplexityScore { get; set; } // 0-10 rating for sentence complexity
    public decimal AccuracyScore { get; set; } // 0-10 rating for grammatical accuracy
}

/// <summary>
/// Specific grammar error with correction
/// </summary>
public class GrammarError
{
    public required string ErrorType { get; set; } // e.g., "Subject-Verb Agreement", "Article Error", "Tense Error"
    public required string IncorrectForm { get; set; }
    public required string CorrectForm { get; set; }
    public required string OriginalSentence { get; set; }
    public required string CorrectedSentence { get; set; }
    public required string Explanation { get; set; }
    public required string Rule { get; set; } // Grammar rule explanation
    public List<string> AdditionalExamples { get; set; } = new();
}

/// <summary>
/// Sentence structure improvement suggestion
/// </summary>
public class StructureImprovement
{
    public required string SimpleStructure { get; set; }
    public required string ImprovedStructure { get; set; }
    public required string OriginalSentence { get; set; }
    public required string ImprovedSentence { get; set; }
    public required string ImprovementType { get; set; } // e.g., "Complex Sentence", "Passive Voice", "Relative Clause"
    public required string Explanation { get; set; }
    public string BandLevel { get; set; } = "7.0";
    public List<string> AlternativeStructures { get; set; } = new();
}

/// <summary>
/// Punctuation error with correction
/// </summary>
public class PunctuationError
{
    public required string ErrorType { get; set; } // e.g., "Missing Comma", "Comma Splice", "Apostrophe Error"
    public required string IncorrectPunctuation { get; set; }
    public required string CorrectPunctuation { get; set; }
    public required string OriginalSentence { get; set; }
    public required string CorrectedSentence { get; set; }
    public required string Explanation { get; set; }
    public required string Rule { get; set; }
}

/// <summary>
/// Grammar statistics and complexity analysis
/// </summary>
public class GrammarStats
{
    public int TotalSentences { get; set; }
    public int SimpleSentences { get; set; }
    public int CompoundSentences { get; set; }
    public int ComplexSentences { get; set; }
    public int CompoundComplexSentences { get; set; }
    public int TotalErrors { get; set; }
    public decimal ErrorRate { get; set; } // Errors per sentence
    public decimal AverageSentenceLength { get; set; }
    public List<string> StructureTypes { get; set; } = new(); // Types of structures used
    public List<string> TenseVariety { get; set; } = new(); // Tenses used in the text
}
