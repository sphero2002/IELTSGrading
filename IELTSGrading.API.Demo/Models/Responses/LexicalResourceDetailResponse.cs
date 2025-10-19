namespace IELTSGrading.API.Demo.Models.Responses;

/// <summary>
/// Response for detailed lexical resource analysis
/// </summary>
public class LexicalResourceDetailResponse
{
    public required LexicalResourceDetailDto Detail { get; set; }
    public required string ProcessingTime { get; set; }
    public DateTime Timestamp { get; set; } = DateTime.UtcNow;
}

