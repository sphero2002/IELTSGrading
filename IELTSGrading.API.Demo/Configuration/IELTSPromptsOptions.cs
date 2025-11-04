namespace IELTSGrading.API.Demo.Configuration;

public class IELTSPromptsOptions
{
    public const string SectionName = "IELTSPrompts";
    
    public string TaskResponse { get; set; } = string.Empty;
    public string CoherenceCohesion { get; set; } = string.Empty;
    public string LexicalResource { get; set; } = string.Empty;
    public string GrammaticalRangeAccuracy { get; set; } = string.Empty;
    public string SegmentAnalysis { get; set; } = string.Empty;
    public string VocabularySuggestions { get; set; } = string.Empty;
    public string DetailedLexicalResourceAnalysis { get; set; } = string.Empty;
    public string DetailedGrammarAnalysis { get; set; } = string.Empty;
    public string DetailedTaskResponseAnalysis { get; set; } = string.Empty;
    public string DetailedCoherenceAnalysis { get; set; } = string.Empty;
    public string ScoreAggregation { get; set; } = string.Empty;
}

