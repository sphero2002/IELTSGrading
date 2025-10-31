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
    /// Include segment analysis
    /// </summary>
    public bool IncludeSegmentAnalysis { get; set; } = true;
    
    /// <summary>
    /// Include vocabulary suggestions
    /// </summary>
    public bool IncludeVocabularySuggestions { get; set; } = true;
    
    /// <summary>
    /// Include detailed lexical resource analysis (sentence-by-sentence)
    /// </summary>
    public bool IncludeDetailedLexicalAnalysis { get; set; } = false;
    
    /// <summary>
    /// Include detailed grammar analysis (sentence-by-sentence)
    /// </summary>
    public bool IncludeDetailedGrammarAnalysis { get; set; } = false;
    
    /// <summary>
    /// Include detailed Task Response analysis (sentence-by-sentence)
    /// </summary>
    public bool IncludeDetailedTaskResponseAnalysis { get; set; } = false;
    
    /// <summary>
    /// Include detailed Coherence & Cohesion analysis (sentence-by-sentence)
    /// </summary>
    public bool IncludeDetailedCoherenceAnalysis { get; set; } = false;
    
    /// <summary>
    /// Number of sentences to process per chunk (for detailed analysis)
    /// </summary>
    public int SentencesPerChunk { get; set; } = 5;
}

