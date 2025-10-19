using System.ComponentModel;

namespace IELTSGrading.API.Demo.Models.Enums;

/// <summary>
/// Language options for feedback
/// </summary>
public enum FeedbackLanguage
{
    /// <summary>
    /// English feedback
    /// </summary>
    [Description("English")]
    English = 1,
    
    /// <summary>
    /// Vietnamese feedback
    /// </summary>
    [Description("Vietnamese")]
    Vietnamese = 2
}
