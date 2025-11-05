using IELTSGrading.Core.Models.Enums;
using System.Text.Json.Serialization;
using System.Text.Json;

namespace IELTSGrading.Core.Models;

/// <summary>
/// Detailed Grammar Analysis response from AI
/// </summary>
public class GrammarAnalysisResult
{
    public required string OverallFeedback { get; set; }
    public List<string> Strengths { get; set; } = new();
    public List<string> Weaknesses { get; set; } = new();
    public List<SentenceGrammarAnalysis> SentenceAnalysis { get; set; } = new();
    public GrammarStats? GrammarStats { get; set; }
}

/// <summary>
/// Grammar analysis for each sentence
/// </summary>
public class SentenceGrammarAnalysis
{
    public required string OriginalSentence { get; set; }
    public required string CorrectedSentence { get; set; }
    public List<string> ErrorsFound { get; set; } = new();
    public List<string> CorrectionsApplied { get; set; } = new();
    public required string Explanation { get; set; }
    public required QualityLevel QualityLevel { get; set; }
    [JsonConverter(typeof(GrammarErrorListJsonConverter))]
    public List<GrammarError> GrammarErrors { get; set; } = new();
    public List<StructureImprovement> StructureImprovements { get; set; } = new();
    public List<PunctuationError> PunctuationErrors { get; set; } = new();
}

/// <summary>
/// Specific grammar error with correction
/// </summary>
[JsonConverter(typeof(GrammarErrorJsonConverter))]
public class GrammarError
{
    [JsonPropertyName("errorType")]
    public required string ErrorType { get; set; } // e.g., "Subject-Verb Agreement", "Article Error", "Tense Error"
    
    [JsonPropertyName("incorrectForm")]
    public required string IncorrectForm { get; set; }
    
    [JsonPropertyName("correctForm")]
    public required string CorrectForm { get; set; }
    
    [JsonPropertyName("originalSentence")]
    public required string OriginalSentence { get; set; }
    
    [JsonPropertyName("correctedSentence")]
    public required string CorrectedSentence { get; set; }
    
    [JsonPropertyName("explanation")]
    public required string Explanation { get; set; }
    
    [JsonPropertyName("rule")]
    public required string Rule { get; set; } // Grammar rule explanation
    
    [JsonPropertyName("additionalExamples")]
    public List<string> AdditionalExamples { get; set; } = new();
}

/// <summary>
/// Custom JSON converter for GrammarError that handles missing required fields gracefully
/// </summary>
public class GrammarErrorJsonConverter : JsonConverter<GrammarError>
{
    public override GrammarError? Read(ref Utf8JsonReader reader, Type typeToConvert, JsonSerializerOptions options)
    {
        if (reader.TokenType != JsonTokenType.StartObject)
        {
            return null;
        }

        string? errorType = null;
        string? incorrectForm = null;
        string? correctForm = null;
        string? originalSentence = null;
        string? correctedSentence = null;
        string? explanation = null;
        string? rule = null;
        var additionalExamples = new List<string>();

        try
        {
            while (reader.Read())
            {
                if (reader.TokenType == JsonTokenType.EndObject)
                {
                    break;
                }

                if (reader.TokenType == JsonTokenType.PropertyName)
                {
                    var propertyName = reader.GetString();
                    reader.Read();

                    switch (propertyName)
                    {
                        case "errorType":
                            errorType = reader.GetString();
                            break;
                        case "incorrectForm":
                            incorrectForm = reader.GetString();
                            break;
                        case "correctForm":
                            correctForm = reader.GetString();
                            break;
                        case "originalSentence":
                            originalSentence = reader.GetString();
                            break;
                        case "correctedSentence":
                            correctedSentence = reader.GetString();
                            break;
                        case "explanation":
                            explanation = reader.GetString();
                            break;
                        case "rule":
                            rule = reader.GetString();
                            break;
                        case "additionalExamples":
                            try
                            {
                                if (reader.TokenType == JsonTokenType.StartArray)
                                {
                                    while (reader.Read() && reader.TokenType != JsonTokenType.EndArray)
                                    {
                                        if (reader.TokenType == JsonTokenType.String)
                                        {
                                            var example = reader.GetString();
                                            if (!string.IsNullOrEmpty(example))
                                            {
                                                // Clean up arrow syntax if present
                                                example = example.Replace(" -> ", " → ");
                                                additionalExamples.Add(example);
                                            }
                                        }
                                    }
                                }
                            }
                            catch
                            {
                                // Skip malformed additionalExamples array
                                reader.Skip();
                            }
                            break;
                        default:
                            // Skip unknown properties
                            try
                            {
                                reader.Skip();
                            }
                            catch
                            {
                                // If skip fails, return null to skip this entire object
                                return null;
                            }
                            break;
                    }
                }
            }
        }
        catch
        {
            // If any parsing fails, return null to skip this object
            return null;
        }

        // Return null if any required field is missing - this will cause the item to be skipped
        if (string.IsNullOrEmpty(errorType) || 
            string.IsNullOrEmpty(incorrectForm) || 
            string.IsNullOrEmpty(correctForm) ||
            string.IsNullOrEmpty(originalSentence) ||
            string.IsNullOrEmpty(correctedSentence) ||
            string.IsNullOrEmpty(explanation) ||
            string.IsNullOrEmpty(rule))
        {
            return null;
        }

        return new GrammarError
        {
            ErrorType = errorType,
            IncorrectForm = incorrectForm,
            CorrectForm = correctForm,
            OriginalSentence = originalSentence,
            CorrectedSentence = correctedSentence,
            Explanation = explanation,
            Rule = rule,
            AdditionalExamples = additionalExamples
        };
    }

    public override void Write(Utf8JsonWriter writer, GrammarError value, JsonSerializerOptions options)
    {
        writer.WriteStartObject();
        writer.WriteString("errorType", value.ErrorType);
        writer.WriteString("incorrectForm", value.IncorrectForm);
        writer.WriteString("correctForm", value.CorrectForm);
        writer.WriteString("originalSentence", value.OriginalSentence);
        writer.WriteString("correctedSentence", value.CorrectedSentence);
        writer.WriteString("explanation", value.Explanation);
        writer.WriteString("rule", value.Rule);
        
        writer.WriteStartArray("additionalExamples");
        foreach (var example in value.AdditionalExamples)
        {
            writer.WriteStringValue(example);
        }
        writer.WriteEndArray();
        
        writer.WriteEndObject();
    }
}

/// <summary>
/// Custom JSON converter for List<GrammarError> that filters out null values
/// </summary>
public class GrammarErrorListJsonConverter : JsonConverter<List<GrammarError>>
{
    public override List<GrammarError> Read(ref Utf8JsonReader reader, Type typeToConvert, JsonSerializerOptions options)
    {
        var result = new List<GrammarError>();
        
        if (reader.TokenType != JsonTokenType.StartArray)
        {
            return result;
        }

        var converter = new GrammarErrorJsonConverter();
        
        while (reader.Read() && reader.TokenType != JsonTokenType.EndArray)
        {
            if (reader.TokenType == JsonTokenType.StartObject)
            {
                var error = converter.Read(ref reader, typeof(GrammarError), options);
                if (error != null)
                {
                    result.Add(error);
                }
            }
        }

        return result;
    }

    public override void Write(Utf8JsonWriter writer, List<GrammarError> value, JsonSerializerOptions options)
    {
        writer.WriteStartArray();
        var converter = new GrammarErrorJsonConverter();
        
        foreach (var error in value)
        {
            converter.Write(writer, error, options);
        }
        
        writer.WriteEndArray();
    }
}

/// <summary>
/// Sentence structure improvement suggestion
/// </summary>
public class StructureImprovement
{
    public required string SimpleStructure { get; set; }
    public required string ImprovedStructure { get; set; }
    public required string OriginalSentence { get; set; }
    public required string ImprovedSentence { get; set; }
    public required string ImprovementType { get; set; } // e.g., "Complex Sentence", "Passive Voice", "Relative Clause"
    public required string Explanation { get; set; }
    public List<string> AlternativeStructures { get; set; } = new();
}

/// <summary>
/// Punctuation error with correction
/// </summary>
public class PunctuationError
{
    public required string ErrorType { get; set; } // e.g., "Missing Comma", "Comma Splice", "Apostrophe Error"
    public required string IncorrectPunctuation { get; set; }
    public required string CorrectPunctuation { get; set; }
    public required string OriginalSentence { get; set; }
    public required string CorrectedSentence { get; set; }
    public required string Explanation { get; set; }
    public required string Rule { get; set; }
}

/// <summary>
/// Grammar statistics and complexity analysis
/// </summary>
public class GrammarStats
{
    public int TotalSentences { get; set; }
    public int SimpleSentences { get; set; }
    public int CompoundSentences { get; set; }
    public int ComplexSentences { get; set; }
    public int CompoundComplexSentences { get; set; }
    public int TotalErrors { get; set; }
    public decimal ErrorRate { get; set; } // Errors per sentence
    public decimal AverageSentenceLength { get; set; }
    public List<string> StructureTypes { get; set; } = new(); // Types of structures used
    public List<string> TenseVariety { get; set; } = new(); // Tenses used in the text
}
