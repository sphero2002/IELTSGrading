using System;
using System.Linq;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace IELTSGrading.AI.Core.Services
{
    /// <summary>
    /// A factory that provides a tolerant enum converter for enums named "QualityLevel"
    /// without referencing the specific enum type from another project.
    /// </summary>
    internal sealed class FlexibleQualityEnumConverterFactory : JsonConverterFactory
    {
        public override bool CanConvert(Type typeToConvert)
        {
            return typeToConvert.IsEnum && string.Equals(typeToConvert.Name, "QualityLevel", StringComparison.Ordinal);
        }

        public override JsonConverter CreateConverter(Type typeToConvert, JsonSerializerOptions options)
        {
            var converterType = typeof(FlexibleQualityEnumConverter<>).MakeGenericType(typeToConvert);
            return (JsonConverter)Activator.CreateInstance(converterType)!;
        }

        private sealed class FlexibleQualityEnumConverter<TEnum> : JsonConverter<TEnum> where TEnum : struct, Enum
        {
            public override TEnum Read(ref Utf8JsonReader reader, Type typeToConvert, JsonSerializerOptions options)
            {
                if (reader.TokenType == JsonTokenType.Number)
                {
                    var num = reader.GetInt32();
                    // map 0/1/2 -> Low/Medium/High by name if present
                    var name = num switch
                    {
                        2 => "High",
                        1 => "Medium",
                        _ => "Low"
                    };
                    return ParseOrDefault(name);
                }

                if (reader.TokenType == JsonTokenType.String)
                {
                    var raw = reader.GetString() ?? string.Empty;
                    var v = raw.Trim().ToLowerInvariant();

                    // direct names
                    if (v is "low" or "medium" or "high")
                    {
                        return ParseOrDefault(char.ToUpperInvariant(v[0]) + v.Substring(1));
                    }

                    // synonyms
                    var mapped = v switch
                    {
                        // Low
                        "minor" or "poor" or "weak" or "limited" or "basic" or "low quality" or "needs improvement" => "Low",
                        // Medium
                        "moderate" or "fair" or "average" or "adequate" or "acceptable" or "mixed" => "Medium",
                        // High
                        "good" or "strong" or "excellent" or "advanced" or "high quality" or "very good" => "High",
                        _ => raw
                    };

                    return ParseOrDefault(mapped);
                }

                return ParseOrDefault("Low");
            }

            public override void Write(Utf8JsonWriter writer, TEnum value, JsonSerializerOptions options)
            {
                // Write as camelCase to align with default enum converter
                var name = value.ToString();
                var camel = string.IsNullOrEmpty(name) ? "low" : char.ToLowerInvariant(name[0]) + name.Substring(1);
                writer.WriteStringValue(camel);
            }

            private static TEnum ParseOrDefault(string raw)
            {
                if (Enum.TryParse<TEnum>(raw, ignoreCase: true, out var parsed))
                {
                    return parsed;
                }

                // try numeric words
                var t = raw.Trim().ToLowerInvariant();
                if (t is "0" or "zero") return ParseOrDefault("Low");
                if (t is "1" or "one") return ParseOrDefault("Medium");
                if (t is "2" or "two") return ParseOrDefault("High");

                // fallback to first defined value
                var first = Enum.GetValues(typeof(TEnum)).Cast<TEnum>().FirstOrDefault();
                return first;
            }
        }
    }
}


