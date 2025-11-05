using IELTSGrading.Core.Models.Enums;

namespace IELTSGrading.Core.Extensions;

/// <summary>
/// Extension methods for QualityLevel enum
/// </summary>
public static class QualityLevelExtensions
{
    /// <summary>
    /// Get highlight color for quality level
    /// Used for consistent UI highlighting across the application
    /// </summary>
    /// <param name="level">Quality level</param>
    /// <returns>Hex color code</returns>
    public static string ToHighlightColor(this QualityLevel level)
    {
        return level switch
        {
            QualityLevel.Poor => "#FFCDD2",      // Light red - serious issues
            QualityLevel.Low => "#FFE6E6",       // Lighter red - noticeable issues
            QualityLevel.Medium => "#FFF8E1",    // Light amber - adequate but improvable
            QualityLevel.High => "#E8F5E9",      // Light green - good quality
            QualityLevel.Excellent => "#E8F4FD", // Light blue - excellent quality
            _ => "#F5F5F5"                       // Default gray
        };
    }
    
    /// <summary>
    /// Get severity level for issue mapping
    /// Maps quality level to severity (inverse relationship)
    /// </summary>
    /// <param name="level">Quality level</param>
    /// <returns>Severity string: "high", "medium", or "low"</returns>
    public static string ToSeverity(this QualityLevel level)
    {
        return level switch
        {
            QualityLevel.Poor => "high",         // Poor quality = high severity
            QualityLevel.Low => "high",          // Low quality = high severity
            QualityLevel.Medium => "medium",     // Medium quality = medium severity
            QualityLevel.High => "low",          // High quality = low severity
            QualityLevel.Excellent => "low",     // Excellent = low/no severity
            _ => "medium"
        };
    }
    
    /// <summary>
    /// Get user-friendly description
    /// </summary>
    public static string ToDescription(this QualityLevel level)
    {
        return level switch
        {
            QualityLevel.Poor => "Poor - Needs significant improvement",
            QualityLevel.Low => "Low - Below adequate standard",
            QualityLevel.Medium => "Medium - Adequate but improvable",
            QualityLevel.High => "High - Good quality with minor issues",
            QualityLevel.Excellent => "Excellent - Near perfect",
            _ => "Unknown"
        };
    }
}

