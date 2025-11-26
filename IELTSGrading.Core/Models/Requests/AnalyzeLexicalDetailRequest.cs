using System.ComponentModel.DataAnnotations;
using IELTSGrading.Core.Models.Enums;
using Microsoft.AspNetCore.Http;

namespace IELTSGrading.Core.Models.Requests;

/// <summary>
/// Request for detailed lexical resource analysis
/// </summary>
public class AnalyzeLexicalDetailRequest
{
    /// <summary>
    /// Essay prompt/question (đề bài)
    /// </summary>
    [Required(ErrorMessage = "Prompt is required")]
    public string Prompt { get; set; } = string.Empty;
    
    /// <summary>
    /// Essay file (txt format) - bài viết của user
    /// </summary>
    [Required(ErrorMessage = "Essay file is required")]
    public IFormFile EssayFile { get; set; } = null!;
    
    /// <summary>
    /// Language for feedback
    /// </summary>
    public FeedbackLanguage Language { get; set; } = FeedbackLanguage.Vietnamese;
    
    /// <summary>
    /// Number of sentences to process per chunk (default: 3)
    /// Smaller chunks = more detailed analysis but slower
    /// Larger chunks = faster but may cause truncation with complex essays
    /// </summary>
    [Range(1, 20, ErrorMessage = "Sentences per chunk must be between 1 and 20")]
    public int SentencesPerChunk { get; set; } = 3;
}

