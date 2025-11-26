using System.ComponentModel.DataAnnotations;
using IELTSGrading.Core.Models.Enums;
using Microsoft.AspNetCore.Http;

namespace IELTSGrading.Core.Models.Requests;

/// <summary>
/// Request model for detailed Coherence & Cohesion analysis
/// </summary>
public class AnalyzeCoherenceDetailRequest
{
    /// <summary>
    /// The essay prompt/question
    /// </summary>
    [Required(ErrorMessage = "Prompt is required")]
    public string Prompt { get; set; } = string.Empty;

    /// <summary>
    /// The essay file to analyze
    /// </summary>
    [Required(ErrorMessage = "Essay file is required")]
    public IFormFile EssayFile { get; set; } = null!;

    /// <summary>
    /// Language for feedback
    /// </summary>
    public FeedbackLanguage Language { get; set; } = FeedbackLanguage.Vietnamese;

    /// <summary>
    /// Number of sentences to process per chunk (default: 3)
    /// Smaller chunks avoid response truncation with complex essays
    /// </summary>
    [Range(1, 20, ErrorMessage = "Sentences per chunk must be between 1 and 20")]
    public int SentencesPerChunk { get; set; } = 3;
}
