namespace IELTSGrading.AI.Core.Exceptions;

/// <summary>
/// Exception thrown when JSON response from AI is truncated (incomplete)
/// This typically happens when the response exceeds maxOutputTokens limit
/// </summary>
public class JsonTruncatedException : Exception
{
    /// <summary>
    /// The truncated JSON response
    /// </summary>
    public string TruncatedJson { get; }
    
    /// <summary>
    /// Estimated percentage of JSON that was received before truncation
    /// </summary>
    public int EstimatedCompletionPercent { get; }

    public JsonTruncatedException(string message, string truncatedJson, int estimatedCompletionPercent = 0)
        : base(message)
    {
        TruncatedJson = truncatedJson;
        EstimatedCompletionPercent = estimatedCompletionPercent;
    }

    public JsonTruncatedException(string message, string truncatedJson, Exception innerException)
        : base(message, innerException)
    {
        TruncatedJson = truncatedJson;
        EstimatedCompletionPercent = 0;
    }
}

