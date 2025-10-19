namespace IELTSGrading.AI.Core.Configuration;

/// <summary>
/// Gemini configuration - simple and focused
/// </summary>
public class GeminiOptions
{
    public const string SectionName = "Gemini";
    
    // ============ API Connection ============
    
    /// <summary>
    /// Multiple API keys for rotation (if rate limit 429)
    /// </summary>
    public List<string> ApiKeys { get; set; } = new();
    
    /// <summary>
    /// Gemini model to use
    /// </summary>
    public string Model { get; set; } = "gemini-2.5-pro";
    
    // ============ AI Generation Parameters ============
    
    /// <summary>
    /// Controls randomness (0.0 = deterministic, 1.0 = creative)
    /// </summary>
    public double Temperature { get; set; } = 0.7;
    
    /// <summary>
    /// Max tokens to generate
    /// </summary>
    public int MaxTokens { get; set; } = 4096;
    
    /// <summary>
    /// Top-p sampling (nucleus sampling)
    /// </summary>
    public double TopP { get; set; } = 0.95;
    
    /// <summary>
    /// Top-k sampling
    /// </summary>
    public int TopK { get; set; } = 40;
    
    /// <summary>
    /// HTTP timeout in seconds
    /// </summary>
    public int TimeoutSeconds { get; set; } = 300;
    
    // ============ Internal (with defaults) ============
    
    internal string ApiUrl { get; } = "https://generativelanguage.googleapis.com/v1beta/";
    
    // ============ Validation ============
    
    public void Validate()
    {
        if (ApiKeys == null || ApiKeys.Count == 0)
            throw new InvalidOperationException("At least one Gemini API Key is required");
        
        if (string.IsNullOrWhiteSpace(Model))
            throw new InvalidOperationException("Gemini Model is required");
    }
}

