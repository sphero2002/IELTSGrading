namespace IELTSGrading.API.Demo.Models.Responses;

public class ErrorResponse
{
    public required string Error { get; set; }
    public required string Message { get; set; }
    public string? Details { get; set; }
    public DateTime Timestamp { get; set; } = DateTime.UtcNow;
    public string? TraceId { get; set; }
}

