using System.ComponentModel.DataAnnotations;
using IELTSGrading.Core.Models.Enums;
using Microsoft.AspNetCore.Http;

namespace IELTSGrading.Core.Models.Requests;

public class SuggestVocabularyRequest
{
    /// <summary>
    /// Essay file (txt format)
    /// </summary>
    [Required]
    public IFormFile EssayFile { get; set; } = null!;
    
    /// <summary>
    /// Maximum number of suggestions to return
    /// </summary>
    public int Limit { get; set; } = 10;
    
    /// <summary>
    /// Language for feedback
    /// </summary>
    public FeedbackLanguage Language { get; set; } = FeedbackLanguage.Vietnamese;
}

