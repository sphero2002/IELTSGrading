namespace IELTSGrading.API.Demo.Models.Responses;

public class CriteriaAnalysisResponse
{
    public required string Criteria { get; set; }
    public decimal BandScore { get; set; }
    public required string ChainOfThought { get; set; }
    public required string Feedback { get; set; }
    public List<string> Strengths { get; set; } = new();
    public List<string> Weaknesses { get; set; } = new();
    public List<ImprovementSuggestionDto> Suggestions { get; set; } = new();
    public required string ProcessingTime { get; set; }
}

public class ImprovementSuggestionDto
{
    public required string Issue { get; set; }
    public required string Suggestion { get; set; }
    public string? Example { get; set; }
}

