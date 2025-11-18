using System;
using System.Text.Json.Serialization;

namespace IELTSGrading.AI.Core.Models;

/// <summary>
/// Gemini API request - generic, no business logic
/// </summary>
public class GeminiRequest
{
    [JsonPropertyName("contents")]
    public List<GeminiContent> Contents { get; set; } = new();
    
    [JsonPropertyName("generationConfig")]
    public GeminiGenerationConfig? GenerationConfig { get; set; }
    
    [JsonPropertyName("safetySettings")]
    public List<GeminiSafetySetting>? SafetySettings { get; set; }
}

public class GeminiContent
{
    [JsonPropertyName("role")]
    public string Role { get; set; } = "user";
    
    [JsonPropertyName("parts")]
    public List<GeminiPart> Parts { get; set; } = new();
}

public class GeminiPart
{
    [JsonPropertyName("text")]
    public string? Text { get; set; }
    
    [JsonPropertyName("inlineData")]
    public GeminiInlineData? InlineData { get; set; }  // For future file upload
}

public class GeminiInlineData
{
    [JsonPropertyName("mimeType")]
    public string MimeType { get; set; } = string.Empty;
    
    [JsonPropertyName("data")]
    public string Data { get; set; } = string.Empty;  // Base64 encoded
}

/// <summary>
/// Represents an input file (e.g. image) to send to Gemini using inlineData.
/// </summary>
public class GeminiInputFile
{
    /// <summary>
    /// Raw binary contents of the file
    /// </summary>
    public byte[] Data { get; set; } = Array.Empty<byte>();

    /// <summary>
    /// MIME type (e.g. image/png, image/jpeg)
    /// </summary>
    public string MimeType { get; set; } = "image/png";

    /// <summary>
    /// Optional descriptive name (not sent to API but useful for logging/debugging)
    /// </summary>
    public string? FileName { get; set; }

    public bool HasData => Data?.Length > 0;
}

public class GeminiGenerationConfig
{
    [JsonPropertyName("temperature")]
    public double Temperature { get; set; } = 0.7;
    
    [JsonPropertyName("topK")]
    public int TopK { get; set; } = 40;
    
    [JsonPropertyName("topP")]
    public double TopP { get; set; } = 0.95;
    
    [JsonPropertyName("maxOutputTokens")]
    public int MaxOutputTokens { get; set; } = 4096;
}

public class GeminiSafetySetting
{
    [JsonPropertyName("category")]
    public string Category { get; set; } = string.Empty;
    
    [JsonPropertyName("threshold")]
    public string Threshold { get; set; } = "BLOCK_NONE";
}

