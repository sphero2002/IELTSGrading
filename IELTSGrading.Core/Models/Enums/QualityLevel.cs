using System.ComponentModel;
using System.Runtime.Serialization;

namespace IELTSGrading.Core.Models.Enums
{
    public enum QualityLevel : byte
    {
        /// <summary>
        /// Poor quality: Frequent errors, very basic structures/vocabulary. 
        /// Comparable to IELTS Band 4.0–5.0.
        /// </summary>
        [EnumMember(Value = "Poor")]
        [Description("Poor")]
        Poor = 0,

        /// <summary>
        /// Low quality: Noticeable errors or limitations, but communicates basic ideas.
        /// Comparable to IELTS Band 5.5.
        /// </summary>
        [EnumMember(Value = "Low")]
        [Description("Low")]
        Low = 1,

        /// <summary>
        /// Medium quality: Adequate range/accuracy with some awkwardness or errors.
        /// Comparable to IELTS Band 6.0–6.5.
        /// </summary>
        [EnumMember(Value = "Medium")]
        [Description("Medium")]
        Medium = 2,

        /// <summary>
        /// High quality: Skillful use with only minor issues; wide range shown.
        /// Comparable to IELTS Band 7.0–7.5.
        /// </summary>
        [EnumMember(Value = "High")]
        [Description("High")]
        High = 3,

        /// <summary>
        /// Excellent quality: Sophisticated, natural, and (nearly) error-free.
        /// Comparable to IELTS Band 8.0–9.0.
        /// </summary>
        [EnumMember(Value = "Excellent")]
        [Description("Excellent")]
        Excellent = 4
    }
}
