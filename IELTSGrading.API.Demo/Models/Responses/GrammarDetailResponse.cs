namespace IELTSGrading.API.Demo.Models.Responses;

/// <summary>
/// Response for detailed grammar analysis
/// </summary>
public class GrammarDetailResponse
{
    public required GrammarDetailDto Detail { get; set; }
    public required string ProcessingTime { get; set; }
    public DateTime Timestamp { get; set; } = DateTime.UtcNow;
}
