namespace IELTSGrading.API.Demo.Models.Responses;

/// <summary>
/// Response model for detailed Task Response analysis
/// </summary>
public class TaskResponseDetailResponse
{
    public TaskResponseDetailDto Detail { get; set; } = new();
    public string ProcessingTime { get; set; } = string.Empty;
    public DateTime Timestamp { get; set; } = DateTime.UtcNow;
}
