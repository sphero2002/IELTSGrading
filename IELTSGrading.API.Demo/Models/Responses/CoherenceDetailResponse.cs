namespace IELTSGrading.API.Demo.Models.Responses;

/// <summary>
/// Response model for detailed Coherence & Cohesion analysis
/// </summary>
public class CoherenceDetailResponse
{
    public CoherenceDetailDto Detail { get; set; } = new();
    public string ProcessingTime { get; set; } = string.Empty;
    public DateTime Timestamp { get; set; } = DateTime.UtcNow;
}
