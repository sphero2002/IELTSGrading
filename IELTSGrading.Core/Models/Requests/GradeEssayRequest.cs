using System.ComponentModel.DataAnnotations;
using IELTSGrading.Core.Models.Enums;
using Microsoft.AspNetCore.Http;

namespace IELTSGrading.Core.Models.Requests;

/// <summary>
/// Request to grade a full IELTS essay - Upload txt file
/// </summary>
public class GradeEssayRequest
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
    /// Feedback language
    /// </summary>
    public FeedbackLanguage Language { get; set; } = FeedbackLanguage.Vietnamese;
    
    /// <summary>
    /// Number of sentences to process per chunk (for detailed analysis)
    /// Default: 3 to avoid response truncation with complex essays
    /// </summary>
    public int SentencesPerChunk { get; set; } = 3;
}

