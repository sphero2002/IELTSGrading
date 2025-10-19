namespace IELTSGrading.API.Demo.Models;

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
    public string BandLevel { get; set; } = "7.0"; // AI returns ranges like "7-8" or "7.5"
    public List<string>? Collocations { get; set; } // Make nullable in case AI doesn't return it properly
}

