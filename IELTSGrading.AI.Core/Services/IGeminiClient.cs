using IELTSGrading.AI.Core.Models;

namespace IELTSGrading.AI.Core.Services;

/// <summary>
/// Generic Gemini API client - NO business logic
/// </summary>
public interface IGeminiClient
{
    /// <summary>
    /// Generate text content from text prompt (returns raw string)
    /// </summary>
    Task<string> GenerateContentAsync(
        string prompt,
        string? model = null,
        IEnumerable<GeminiInputFile>? files = null,
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Generate content with custom config (returns raw string)
    /// </summary>
    Task<string> GenerateContentAsync(
        string prompt,
        GeminiGenerationConfig? config = null,
        string? model = null,
        IEnumerable<GeminiInputFile>? files = null,
        CancellationToken cancellationToken = default);

    /// <summary>
    /// Generate and parse response to strongly-typed object
    /// Gemini will be instructed to return JSON format
    /// </summary>
    Task<T> GenerateContentAsync<T>(
        string prompt,
        GeminiGenerationConfig? config = null,
        string? model = null,
        IEnumerable<GeminiInputFile>? files = null,
        bool? needAddRequire = true,
        CancellationToken cancellationToken = default) where T : class;
    
    /// <summary>
    /// Generate content with files (future: for handwriting OCR)
    /// </summary>
    Task<string> GenerateContentWithFilesAsync(
        string prompt,
        IEnumerable<GeminiInputFile> files,
        GeminiGenerationConfig? config = null,
        string? model = null,
        CancellationToken cancellationToken = default);
}

