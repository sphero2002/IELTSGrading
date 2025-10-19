namespace IELTSGrading.API.Demo.Models;

/// <summary>
/// DTO for Gemini JSON response when grading a criteria
/// </summary>
public class CriteriaResult
{
    public decimal BandScore { get; set; }
    public string ChainOfThought { get; set; } = string.Empty;
    public string Feedback { get; set; } = string.Empty;
    public List<string> Strengths { get; set; } = new();
    public List<string> Weaknesses { get; set; } = new();
    public List<string> Suggestions { get; set; } = new();
}

