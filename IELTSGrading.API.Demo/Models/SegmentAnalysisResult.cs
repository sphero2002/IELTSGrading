namespace IELTSGrading.API.Demo.Models;

/// <summary>
/// AI response for segment analysis
/// </summary>
public class SegmentAnalysisResult
{
    public List<SegmentItem> Segments { get; set; } = new();
}

public class SegmentItem
{
    public required string SegmentType { get; set; }
    public required string Content { get; set; }
    public required string Quality { get; set; }
    public required string Analysis { get; set; }
    public List<string> Strengths { get; set; } = new();
    public List<string> Issues { get; set; } = new();
    public List<string> Suggestions { get; set; } = new();
}

