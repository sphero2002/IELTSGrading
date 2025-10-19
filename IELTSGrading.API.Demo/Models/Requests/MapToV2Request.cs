namespace IELTSGrading.API.Demo.Models.Requests;

/// <summary>
/// Request để map GradingResponse cũ sang V2
/// </summary>
public class MapToV2Request
{
    /// <summary>
    /// JSON của GradingResponse cũ
    /// </summary>
    public required string GradingResponseJson { get; set; }
    
    /// <summary>
    /// Essay text gốc để tính position
    /// </summary>
    public required string EssayText { get; set; }
}
