using System.ComponentModel.DataAnnotations;
using IELTSGrading.Core.Models.Enums;
using Microsoft.AspNetCore.Http;

namespace IELTSGrading.Core.Models.Requests;

/// <summary>
/// Request to analyze a specific IELTS criteria
/// </summary>
public class AnalyzeCriteriaRequest
{
    [Required]
    public string Prompt { get; set; } = string.Empty;
    
    /// <summary>
    /// Essay file (txt format)
    /// </summary>
    [Required]
    public IFormFile EssayFile { get; set; } = null!;
    
    /// <summary>
    /// Criteria to analyze: task-response, coherence-cohesion, lexical-resource, grammar-accuracy
    /// </summary>
    [Required]
    public string Criteria { get; set; } = string.Empty;
    
    /// <summary>
    /// Language for feedback
    /// </summary>
    public FeedbackLanguage Language { get; set; } = FeedbackLanguage.Vietnamese;
}

