namespace IELTSGrading.Core.Models;

/// <summary>
/// AI response for vocabulary suggestions
/// </summary>
public class VocabularyAnalysisResult
{
    public List<VocabularyItem> Suggestions { get; set; } = new();
}

public class VocabularyItem
{
    public required string OriginalWord { get; set; }
    public required string Context { get; set; }
    public List<AlternativeWord> Alternatives { get; set; } = new();
    public required string Explanation { get; set; }
}

public class AlternativeWord
{
    public required string Word { get; set; }
    public required string Meaning { get; set; }
    public required string Example { get; set; }
    public List<string>? Collocations { get; set; } // Make nullable in case AI doesn't return it properly
}

