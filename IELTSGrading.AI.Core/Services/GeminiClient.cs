using System;
using System.Linq;
using System.Net;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using IELTSGrading.AI.Core.Configuration;
using IELTSGrading.AI.Core.Exceptions;
using IELTSGrading.AI.Core.Models;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace IELTSGrading.AI.Core.Services;

/// <summary>
/// Generic Gemini API client - handles HTTP communication only
/// NO business logic, NO domain-specific knowledge
/// </summary>
public class GeminiClient : IGeminiClient
{
    private readonly HttpClient _httpClient;
    private readonly GeminiOptions _options;
    private readonly ILogger<GeminiClient> _logger;
    private int _currentApiKeyIndex = 0;
    private int _currentModelIndex = 0;
    
    public GeminiClient(
        HttpClient httpClient,
        IOptions<GeminiOptions> options,
        ILogger<GeminiClient> logger)
    {
        _httpClient = httpClient;
        _options = options.Value;
        _logger = logger;
        
        _options.Validate();
    }
    
    public async Task<string> GenerateContentAsync(
        string prompt,
        string? model = null,
        IEnumerable<GeminiInputFile>? files = null,
        CancellationToken cancellationToken = default)
    {
        var request = BuildRequest(prompt, null, files);
        return await CallGeminiApiWithRetryAsync(request, cancellationToken, model);
    }
    
    public async Task<string> GenerateContentAsync(
        string prompt,
        GeminiGenerationConfig? config = null,
        string? model = null,
        IEnumerable<GeminiInputFile>? files = null,
        CancellationToken cancellationToken = default)
    {
        var request = BuildRequest(prompt, config, files);
        return await CallGeminiApiWithRetryAsync(request, cancellationToken, model);
    }
    
    public async Task<T> GenerateContentAsync<T>(
        string prompt,
        GeminiGenerationConfig? config = null,
        string? model = null,
        IEnumerable<GeminiInputFile>? files = null,
        bool? needAddRequire = true,
        CancellationToken cancellationToken = default) where T : class
    {
        // Generate JSON schema from type T
        var jsonSchema = GenerateJsonSchemaFromType<T>();

        var jsonPrompt = prompt;
        if(needAddRequire == true)
        {
            jsonPrompt = $"{prompt}\n\n" +
            "**CRITICAL JSON REQUIREMENTS:**\n" +
            "Return ONLY a valid JSON object matching this EXACT structure:\n\n" +
            $"{jsonSchema}\n\n" +
            "**MANDATORY RULES:**\n" +
            "- Return ONLY raw JSON (no markdown, no explanations, no code blocks)\n" +
            "- Use EXACT field names as shown above (case-sensitive)\n" +
            "- All strings must be properly escaped\n" +
            "- No additional fields beyond what is specified\n" +
            "- Arrays must contain at least one element if data exists\n" +
            "- Decimal numbers use format like 7.5 (not 7,5)\n" +
            "- Boolean values: true/false (not True/False)\n" +
            "- No trailing commas in objects or arrays\n" +
            "- Ensure all required fields are present";
        }
        // Enhance prompt to request JSON format with schema
        
        // Get raw JSON string from Gemini
        var jsonResponse = await GenerateContentAsync(jsonPrompt, config, model, files, cancellationToken);
        
        // Log FULL raw response để debug
        // _logger.LogInformation("=== FULL RAW GEMINI RESPONSE ===");
        // _logger.LogInformation("{Response}", jsonResponse);
        // _logger.LogInformation("=== END RESPONSE ===");
        
        // Clean up response (remove markdown code blocks if present)
        var cleanedJson = CleanJsonResponse(jsonResponse);
        
        // Fix unescaped newlines and other characters in JSON strings
        cleanedJson = FixJsonStringEscaping(cleanedJson);

        // Normalize enum-like values for qualityLevel to strict low|medium|high
        cleanedJson = NormalizeQualityLevels(cleanedJson);
        
        // Check for truncated JSON BEFORE attempting to parse
        if (IsJsonTruncated(cleanedJson))
        {
            _logger.LogWarning("Detected truncated JSON response. Length: {Length}. Last 100 chars: {LastChars}",
                cleanedJson.Length,
                cleanedJson.Length > 100 ? cleanedJson.Substring(cleanedJson.Length - 100) : cleanedJson);
            
            throw new JsonTruncatedException(
                "JSON response was truncated. The response exceeded the maximum output token limit.",
                cleanedJson,
                EstimateJsonCompletionPercent(cleanedJson));
        }
        
        // _logger.LogInformation("=== CLEANED JSON (first 1000 chars) ===");
        // _logger.LogInformation("{CleanedJson}", cleanedJson.Length > 1000 ? cleanedJson.Substring(0, 1000) + "..." : cleanedJson);
        
        try
        {
            var options = new JsonSerializerOptions
            {
                PropertyNameCaseInsensitive = true,
                // Remove PropertyNamingPolicy to respect JsonPropertyName attributes
                DefaultIgnoreCondition = System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull
            };
            // Keep enum strings as camelCase; quality level normalization is handled pre-deserialization
            options.Converters.Add(new JsonStringEnumConverter(JsonNamingPolicy.CamelCase, allowIntegerValues: true));
            
            var result = JsonSerializer.Deserialize<T>(cleanedJson, options);
            
            if (result == null)
            {
                throw new InvalidOperationException($"Failed to deserialize Gemini response to type {typeof(T).Name}");
            }
            
            return result;
        }
        catch (JsonException ex)
        {
            var contextSnippet = ExtractErrorContextSnippet(cleanedJson, ex, 260);
            var fieldSnippet = TryExtractFieldSnippet(cleanedJson, ex.Path);
            _logger.LogError(ex,
                "Failed to parse Gemini JSON response. Path: {Path}, Line: {Line}, BytePos: {BytePos}.\nContext around error: {Context}\nField snippet: {Field}\nCleaned JSON (first 500 chars): {Response}",
                ex.Path,
                ex.LineNumber,
                ex.BytePositionInLine,
                contextSnippet,
                fieldSnippet,
                cleanedJson.Length > 500 ? cleanedJson.Substring(0, 500) + "..." : cleanedJson);
            
            // Try aggressive cleaning as fallback
            var aggressivelyCleaned = AggressiveJsonClean(cleanedJson);
            
            try
            {
                // _logger.LogInformation("Attempting aggressive JSON cleaning...");
                var options = new JsonSerializerOptions
                {
                    PropertyNameCaseInsensitive = true,
                    // Remove PropertyNamingPolicy to respect JsonPropertyName attributes
                    DefaultIgnoreCondition = System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull
                };
                // Keep enum strings as camelCase; quality level normalization is handled pre-deserialization
                options.Converters.Add(new JsonStringEnumConverter(JsonNamingPolicy.CamelCase, allowIntegerValues: true));
                
                // Also normalize after aggressive cleaning
                aggressivelyCleaned = NormalizeQualityLevels(aggressivelyCleaned);
                var result = JsonSerializer.Deserialize<T>(aggressivelyCleaned, options);
                
                if (result != null)
                {
                    // _logger.LogInformation("Aggressive cleaning succeeded!");
                    return result;
                }
            }
            catch (Exception fallbackEx)
            {
                if (fallbackEx is JsonException jex)
                {
                    var contextSnippet2 = ExtractErrorContextSnippet(cleanedJson, jex, 260);
                    var fieldSnippet2 = TryExtractFieldSnippet(cleanedJson, jex.Path);
                    _logger.LogError(fallbackEx,
                        "Aggressive cleaning also failed. Path: {Path}, Line: {Line}, BytePos: {BytePos}.\nContext around error: {Context}\nField snippet: {Field}",
                        jex.Path,
                        jex.LineNumber,
                        jex.BytePositionInLine,
                        contextSnippet2,
                        fieldSnippet2);
                }
                else
                {
                    _logger.LogError(fallbackEx, "Aggressive cleaning also failed");
                }
            }
            
            throw new InvalidOperationException($"Failed to parse Gemini response as {typeof(T).Name}: {ex.Message}", ex);
        }
    }
    
    private GeminiRequest BuildRequest(
        string prompt,
        GeminiGenerationConfig? customConfig = null,
        IEnumerable<GeminiInputFile>? files = null)
    {
        var parts = new List<GeminiPart>();

        if (files != null)
        {
            foreach (var file in files)
            {
                if (file?.Data == null || file.Data.Length == 0)
                {
                    continue;
                }

                var mimeType = string.IsNullOrWhiteSpace(file.MimeType)
                    ? "application/octet-stream"
                    : file.MimeType;

                parts.Add(new GeminiPart
                {
                    InlineData = new GeminiInlineData
                    {
                        MimeType = mimeType,
                        Data = Convert.ToBase64String(file.Data)
                    }
                });
            }
        }

        parts.Add(new GeminiPart { Text = prompt });

        return new GeminiRequest
        {
            Contents = new List<GeminiContent>
            {
                new GeminiContent
                {
                    Role = "user",
                    Parts = parts
                }
            },
            GenerationConfig = customConfig ?? new GeminiGenerationConfig
            {
                Temperature = _options.Temperature,
                TopK = _options.TopK,
                TopP = _options.TopP,
                MaxOutputTokens = _options.MaxTokens
            },
            SafetySettings = GetDefaultSafetySettings()
        };
    }
    
    private static string GenerateJsonSchemaFromType<T>()
    {
        var type = typeof(T);
        return GenerateJsonSchemaFromTypeRecursive(type, 0);
    }
    
    private static string GenerateJsonSchemaFromTypeRecursive(Type type, int depth)
    {
        // Prevent infinite recursion
        if (depth > 3) return "{}";
        
        var properties = type.GetProperties();
        var schema = new StringBuilder();
        var indent = new string(' ', depth * 2);
        
        schema.AppendLine("{");
        
        for (int i = 0; i < properties.Length; i++)
        {
            var prop = properties[i];
            var propName = JsonNamingPolicy.CamelCase.ConvertName(prop.Name);
            var propType = GetJsonTypeDetailed(prop.PropertyType, depth);
            
            schema.Append($"{indent}  \"{propName}\": ");
            
            // If it's a multi-line (nested object or array), add proper indentation
            if (propType.Contains('\n'))
            {
                schema.AppendLine(propType);
            }
            else
            {
                schema.Append(propType);
            }
            
            if (i < properties.Length - 1)
                schema.AppendLine(",");
            else
                schema.AppendLine();
        }
        
        schema.AppendLine($"{indent}}}");
        
        return schema.ToString();
    }
    
    private static string GetJsonType(Type type)
    {
        // Handle nullable types
        var underlyingType = Nullable.GetUnderlyingType(type) ?? type;
        
        if (underlyingType == typeof(string))
            return "\"string\"";
        if (underlyingType == typeof(int) || underlyingType == typeof(long) || 
            underlyingType == typeof(decimal) || underlyingType == typeof(double) || 
            underlyingType == typeof(float))
            return "0";
        if (underlyingType == typeof(bool))
            return "true";
        if (underlyingType == typeof(DateTime))
            return "\"2024-01-01T00:00:00Z\"";
        
        // Handle arrays and lists
        if (type.IsArray || (type.IsGenericType && 
            (type.GetGenericTypeDefinition() == typeof(List<>) || 
             type.GetGenericTypeDefinition() == typeof(IEnumerable<>))))
        {
            var elementType = type.IsArray ? type.GetElementType()! : type.GetGenericArguments()[0];
            var elementExample = GetJsonType(elementType);
            return $"[{elementExample}]";
        }
        
        // Complex object
        return "{}";
    }
    
    private static string GetJsonTypeDetailed(Type type, int depth)
    {
        // Handle nullable types
        var underlyingType = Nullable.GetUnderlyingType(type) ?? type;
        
        if (underlyingType == typeof(string))
            return "\"example text\"";
        if (underlyingType.IsEnum)
        {
            // Show explicit allowed values array in lowercase to guide the LLM
            var names = Enum.GetNames(underlyingType)
                .Select(n => JsonNamingPolicy.CamelCase.ConvertName(n))
                .Distinct()
                .ToArray();
            var values = string.Join(", ", names.Select(n => $"\"{n}\""));
            return $"[{values}]";
        }
        if (underlyingType == typeof(int) || underlyingType == typeof(long))
            return "0";
        if (underlyingType == typeof(decimal) || underlyingType == typeof(double) || 
            underlyingType == typeof(float))
            return "7.5";
        if (underlyingType == typeof(bool))
            return "true";
        if (underlyingType == typeof(DateTime))
            return "\"2024-01-01T00:00:00Z\"";
        
        // Handle arrays and lists
        if (type.IsArray || (type.IsGenericType && 
            (type.GetGenericTypeDefinition() == typeof(List<>) || 
             type.GetGenericTypeDefinition() == typeof(IEnumerable<>))))
        {
            var elementType = type.IsArray ? type.GetElementType()! : type.GetGenericArguments()[0];
            var indent = new string(' ', (depth + 1) * 2);
            
            // For primitive types in arrays, show simple example
            if (elementType == typeof(string))
                return "[\"example1\", \"example2\"]";
            
            // For complex types, recursively generate full structure
            var elementExample = GetJsonTypeDetailed(elementType, depth + 1);
            
            // If element is nested object/array, add proper line breaks and indentation
            if (elementExample.Contains('\n'))
            {
                return $"[{elementExample}\n{new string(' ', depth * 2)}]";
            }
            
            return $"[{elementExample}]";
        }
        
        // Complex object - generate detailed structure
        if (underlyingType.IsClass && underlyingType != typeof(string) && depth <= 3)
        {
            return GenerateJsonSchemaFromTypeRecursive(underlyingType, depth);
        }
        
        return "{}";
    }
    
    private static string CleanJsonResponse(string response)
    {
        // Remove markdown code blocks if present
        var cleaned = response.Trim();
        
        // Remove ```json and ```
        if (cleaned.StartsWith("```json", StringComparison.OrdinalIgnoreCase))
        {
            cleaned = cleaned.Substring(cleaned.IndexOf('\n') + 1);
        }
        else if (cleaned.StartsWith("```"))
        {
            cleaned = cleaned.Substring(cleaned.IndexOf('\n') + 1);
        }
        
        if (cleaned.EndsWith("```"))
        {
            cleaned = cleaned.Substring(0, cleaned.LastIndexOf("```"));
        }
        
        // Remove any remaining markdown formatting inside JSON strings
        cleaned = CleanMarkdownInJsonStrings(cleaned);
        
        // Fix arrow syntax that AI commonly uses
        cleaned = System.Text.RegularExpressions.Regex.Replace(
            cleaned, 
            @"""([^""]*)""\s*->\s*""([^""]*)""", 
            @"""$1 → $2""");
        
        return cleaned.Trim();
    }
    
    private static string CleanMarkdownInJsonStrings(string json)
    {
        var result = new StringBuilder();
        bool inString = false;
        bool escapeNext = false;
        
        for (int i = 0; i < json.Length; i++)
        {
            char c = json[i];
            
            if (escapeNext)
            {
                result.Append(c);
                escapeNext = false;
                continue;
            }
            
            if (c == '\\')
            {
                result.Append(c);
                escapeNext = true;
                continue;
            }
            
            if (c == '"')
            {
                inString = !inString;
                result.Append(c);
                continue;
            }
            
            if (inString)
            {
                // Inside a JSON string, clean markdown formatting and fix issues
                switch (c)
                {
                    case '*':
                        // Look ahead to see if this is markdown formatting
                        if (i + 1 < json.Length && json[i + 1] == '*')
                        {
                            // Skip ** (bold markdown)
                            i++; // Skip the second *
                            continue;
                        }
                        else
                        {
                            // Single *, might be list or emphasis, skip it
                            continue;
                        }
                    
                    case '\'':
                        // Single quotes inside JSON strings should be escaped or handled
                        result.Append(c);
                        break;
                        
                    case '\n':
                    case '\r':
                        // Replace newlines with space to avoid breaking JSON
                        result.Append(' ');
                        break;
                        
                    default:
                        result.Append(c);
                        break;
                }
            }
            else
            {
                // Outside string, handle structural issues
                if (c == ',' && i + 1 < json.Length)
                {
                    // Check for trailing comma before } or ]
                    int nextNonWhitespace = i + 1;
                    while (nextNonWhitespace < json.Length && char.IsWhiteSpace(json[nextNonWhitespace]))
                        nextNonWhitespace++;
                    
                    if (nextNonWhitespace < json.Length && (json[nextNonWhitespace] == '}' || json[nextNonWhitespace] == ']'))
                    {
                        // Skip trailing comma
                        continue;
                    }
                }
                
                result.Append(c);
            }
        }
        
        return result.ToString();
    }
    
    private static string AggressiveJsonClean(string json)
    {
        // Very aggressive cleaning for broken JSON
        var lines = json.Split('\n');
        var cleanedLines = new List<string>();
        
        foreach (var line in lines)
        {
            var cleanLine = line.Trim();
            
            // Skip empty lines
            if (string.IsNullOrEmpty(cleanLine)) continue;
            
            // Fix common issues
            cleanLine = cleanLine
                .Replace("\\'", "'")  // Remove invalid escaping of single quotes
                .Replace("\"\"", "\"") // Fix double quotes
                .Replace("\\n", " ")   // Replace literal \n with space
                .Replace("\\r", " ")   // Replace literal \r with space
                .Replace("\\t", " ");  // Replace literal \t with space
            
            // Fix arrow syntax in JSON strings (AI often uses "old" -> "new" format)
            cleanLine = System.Text.RegularExpressions.Regex.Replace(
                cleanLine, 
                @"""([^""]*)""\s*->\s*""([^""]*)""", 
                @"""$1 → $2""");  // Replace -> with → symbol
            
            // Remove trailing commas before } or ]
            cleanLine = System.Text.RegularExpressions.Regex.Replace(cleanLine, @",\s*([}\]])", "$1");
            
            cleanedLines.Add(cleanLine);
        }
        
        var result = string.Join(" ", cleanedLines);
        
        // Final cleanup
        result = System.Text.RegularExpressions.Regex.Replace(result, @"\s+", " "); // Multiple spaces to single
        result = System.Text.RegularExpressions.Regex.Replace(result, @",\s*([}\]])", "$1"); // Trailing commas
        
        return result.Trim();
    }
    
    private static string FixJsonStringEscaping(string json)
    {
        // Fix unescaped characters in JSON string values (newlines, tabs, etc.)
        var result = new StringBuilder();
        bool inString = false;
        bool escapeNext = false;
        
        for (int i = 0; i < json.Length; i++)
        {
            char c = json[i];
            
            if (escapeNext)
            {
                // Already escaped, keep as is
                result.Append(c);
                escapeNext = false;
                continue;
            }
            
            if (c == '\\')
            {
                result.Append(c);
                escapeNext = true;
                continue;
            }
            
            if (c == '"')
            {
                // Toggle string state
                inString = !inString;
                result.Append(c);
                continue;
            }
            
            if (inString)
            {
                // Inside a string, escape special characters
                switch (c)
                {
                    case '\n':
                        result.Append("\\n");
                        break;
                    case '\r':
                        result.Append("\\r");
                        break;
                    case '\t':
                        result.Append("\\t");
                        break;
                    case '\b':
                        result.Append("\\b");
                        break;
                    case '\f':
                        result.Append("\\f");
                        break;
                    default:
                        result.Append(c);
                        break;
                }
            }
            else
            {
                // Outside string, keep as is
                result.Append(c);
            }
        }
        
        return result.ToString();
    }
    
    private static string ExtractErrorContextSnippet(string json, JsonException ex, int radius = 200)
    {
        try
        {
            if (string.IsNullOrEmpty(json)) return string.Empty;
            var absIndex = GetAbsoluteIndexFromLineInfo(json, ex.LineNumber, ex.BytePositionInLine);
            if (absIndex < 0) return string.Empty;
            var start = Math.Max(0, absIndex - radius);
            var length = Math.Min(json.Length - start, radius * 2);
            var snippet = json.Substring(start, length);
            return snippet;
        }
        catch
        {
            return string.Empty;
        }
    }

    private static int GetAbsoluteIndexFromLineInfo(string json, long? lineNumber, long? bytePositionInLine)
    {
        if (lineNumber is null || bytePositionInLine is null) return -1;
        try
        {
            var currentLine = 0L;
            var index = 0;
            while (index < json.Length && currentLine < lineNumber)
            {
                if (json[index] == '\n') currentLine++;
                index++;
            }
            // index is now at the beginning of desired line (or end)
            var abs = (int)Math.Min(json.Length, index + bytePositionInLine.Value);
            return abs;
        }
        catch
        {
            return -1;
        }
    }

    private static string TryExtractFieldSnippet(string json, string? path)
    {
        try
        {
            if (string.IsNullOrEmpty(json)) return string.Empty;
            // If path contains a terminal property, try to extract its value region
            var field = path?.Split('.', StringSplitOptions.RemoveEmptyEntries).LastOrDefault();
            if (string.IsNullOrEmpty(field)) field = "qualityLevel"; // best-effort default

            var patternProperty = "\\\""
                + System.Text.RegularExpressions.Regex.Escape(field)
                + "\\\"\\s*:\\s*(\\\".*?\\\"|[0-9]+|\\\\{\\\\}|\\\\[.*?\\\\])";
            var match = System.Text.RegularExpressions.Regex.Match(json, patternProperty, System.Text.RegularExpressions.RegexOptions.Singleline);
            if (match.Success)
            {
                return match.Value.Length > 500 ? match.Value.Substring(0, 500) + "..." : match.Value;
            }
            return string.Empty;
        }
        catch
        {
            return string.Empty;
        }
    }
    
    private static string NormalizeQualityLevels(string json)
    {
        // Normalize values for keys named "qualityLevel" to low|medium|high
        // Handles common synonyms and numeric strings
        try
        {
            // First, convert array forms ["medium"] to scalar "medium"
            string ArrayEvaluator(System.Text.RegularExpressions.Match m)
            {
                var inner = m.Groups[1].Value;
                // If multiple values, take the first token before comma
                var first = inner.Split(',', 2)[0].Trim();
                // Strip quotes if any
                if (first.StartsWith("\"") && first.EndsWith("\""))
                {
                    first = first.Substring(1, first.Length - 2);
                }
                var v = first.Trim().ToLowerInvariant();
                string mapped = v switch
                {
                    "low" => "low",
                    "medium" => "medium",
                    "high" => "high",
                    _ => "low"
                };
                return $"\"qualityLevel\": \"{mapped}\"";
            }

            json = System.Text.RegularExpressions.Regex.Replace(
                json,
                "\\\"qualityLevel\\\"\\s*:\\s*\\[(.*?)\\]",
                new System.Text.RegularExpressions.MatchEvaluator(ArrayEvaluator),
                System.Text.RegularExpressions.RegexOptions.Singleline);

            string Evaluator(System.Text.RegularExpressions.Match m)
            {
                var original = m.Groups[1].Value;
                var v = original.Trim().ToLowerInvariant();
                string mapped = v switch
                {
                    // direct
                    "low" => "low",
                    "medium" => "medium",
                    "high" => "high",
                    // numeric
                    "0" or "zero" => "low",
                    "1" or "one" => "medium",
                    "2" or "two" => "high",
                    // low synonyms
                    "minor" or "poor" or "weak" or "limited" or "basic" or "low quality" or "needs improvement" => "low",
                    // medium synonyms
                    "moderate" or "fair" or "average" or "adequate" or "acceptable" or "mixed" => "medium",
                    // high synonyms
                    "good" or "strong" or "excellent" or "advanced" or "high quality" or "very good" => "high",
                    _ => "low"
                };
                return $"\"qualityLevel\": \"{mapped}\"";
            }

            // Replace "qualityLevel": "..." cases
            json = System.Text.RegularExpressions.Regex.Replace(
                json,
                "\\\"qualityLevel\\\"\\s*:\\s*\\\"(.*?)\\\"",
                new System.Text.RegularExpressions.MatchEvaluator(Evaluator));

            // Replace "qualityLevel": number cases (unquoted)
            string EvaluatorNum(System.Text.RegularExpressions.Match m)
            {
                var num = m.Groups[1].Value.Trim();
                var mapped = num switch
                {
                    "2" => "high",
                    "1" => "medium",
                    _ => "low"
                };
                return $"\"qualityLevel\": \"{mapped}\"";
            }

            json = System.Text.RegularExpressions.Regex.Replace(
                json,
                "\\\"qualityLevel\\\"\\s*:\\s*([0-9]+)",
                new System.Text.RegularExpressions.MatchEvaluator(EvaluatorNum));

            return json;
        }
        catch
        {
            // If normalization fails, return original json
            return json;
        }
    }
    
    public async Task<string> GenerateContentWithFilesAsync(
        string prompt,
        IEnumerable<GeminiInputFile> files,
        GeminiGenerationConfig? config = null,
        string? model = null,
        CancellationToken cancellationToken = default)
    {
        if (files == null)
        {
            throw new ArgumentNullException(nameof(files));
        }

        var fileList = files
            .Where(f => f != null && f.Data != null && f.Data.Length > 0)
            .ToList();

        if (fileList.Count == 0)
        {
            throw new ArgumentException("At least one file with data must be provided.", nameof(files));
        }

        var request = BuildRequest(prompt, config, fileList);
        return await CallGeminiApiWithRetryAsync(request, cancellationToken, model);
    }
    
    private async Task<string> CallGeminiApiWithRetryAsync(
        GeminiRequest request,
        CancellationToken cancellationToken,
        string? modelOverride)
    {
        const int maxRetries = 1000;
        int attempt = 0;
        
        while (attempt < maxRetries)
        {
            try
            {
                attempt++;
                // _logger.LogInformation(
                //     "Calling Gemini API (attempt {Attempt}/{MaxRetries}), prompt length: {Length}", 
                //     attempt, maxRetries, request.Contents[0].Parts[0].Text?.Length ?? 0);
                
                var apiKey = GetCurrentApiKey();
                var modelToUse = GetCurrentModel(modelOverride);
                var url = $"models/{modelToUse}:generateContent"; // Không có "/" ở đầu để combine đúng với BaseAddress
                
                // Log để debug
                // _logger.LogInformation("HttpClient BaseAddress: {BaseAddress}", _httpClient.BaseAddress?.ToString() ?? "NULL");
                // _logger.LogInformation("Relative URL: {Url}", url);
                // _logger.LogInformation("Full URL will be: {FullUrl}", new Uri(_httpClient.BaseAddress!, url).ToString());
                
                var jsonOptions = new JsonSerializerOptions
                {
                    PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
                    DefaultIgnoreCondition = System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull
                };
                
                // Tạo request message với header x-goog-api-key thay vì query parameter
                using var httpRequest = new HttpRequestMessage(HttpMethod.Post, url);
                httpRequest.Headers.Add("x-goog-api-key", apiKey);
                httpRequest.Content = JsonContent.Create(request, options: jsonOptions);
                
                var response = await _httpClient.SendAsync(httpRequest, cancellationToken);
                
                // Handle 429 (Rate Limit) - rotate API key (and optionally model)
                if (response.StatusCode == HttpStatusCode.TooManyRequests)
                {
                    _logger.LogWarning("Rate limit (429) hit, rotating to next API key");
                    RotateApiKey();

                    // Optionally also rotate model when not using an explicit override
                    if (string.IsNullOrEmpty(modelOverride))
                    {
                        _logger.LogWarning("Also rotating Gemini model due to 429 rate limit on model '{Model}'", modelToUse);
                        RotateModel();
                    }
                    
                    if (attempt < maxRetries)
                    {
                        var delay = TimeSpan.FromSeconds(Math.Pow(2, attempt)); // Exponential backoff
                        await Task.Delay(delay, cancellationToken);
                        continue;
                    }
                }
                
                var errorContentFull = string.Empty;

                // Handle 503 (Service Unavailable / model overloaded) - rotate model
                if (response.StatusCode == HttpStatusCode.ServiceUnavailable && string.IsNullOrEmpty(modelOverride))
                {
                    errorContentFull = await response.Content.ReadAsStringAsync(cancellationToken);

                    // Google Gemini commonly returns "The model is overloaded. Please try again later." in this case
                    if (errorContentFull.IndexOf("model is overloaded", StringComparison.OrdinalIgnoreCase) >= 0)
                    {
                        _logger.LogWarning(
                            "Gemini model '{Model}' is overloaded (503). Rotating to next configured model.",
                            modelToUse);
                        
                        RotateModel();
                        
                        if (attempt < maxRetries)
                        {
                            var delay = TimeSpan.FromSeconds(Math.Pow(2, attempt));
                            await Task.Delay(delay, cancellationToken);
                            continue;
                        }
                    }
                    
                    _logger.LogError("Gemini API 503 ServiceUnavailable: {Error}", errorContentFull);
                    
                    throw new HttpRequestException(
                        $"Gemini API returned {response.StatusCode}: {errorContentFull}");
                }

                // Handle 404 NotFound for unsupported/invalid models - rotate model
                if (response.StatusCode == HttpStatusCode.NotFound && string.IsNullOrEmpty(modelOverride))
                {
                    errorContentFull = await response.Content.ReadAsStringAsync(cancellationToken);

                    // Typical Gemini error: "models/xxx is not found for API version v1beta, or is not supported for generateContent"
                    if (errorContentFull.IndexOf("is not found for API version", StringComparison.OrdinalIgnoreCase) >= 0 ||
                        errorContentFull.IndexOf("not supported for generateContent", StringComparison.OrdinalIgnoreCase) >= 0)
                    {
                        _logger.LogWarning(
                            "Gemini model '{Model}' is not available for this API version or method. Rotating to next configured model.",
                            modelToUse);
                        
                        RotateModel();
                        
                        if (attempt < maxRetries)
                        {
                            var delay = TimeSpan.FromSeconds(Math.Pow(2, attempt));
                            await Task.Delay(delay, cancellationToken);
                            continue;
                        }
                    }

                    _logger.LogError("Gemini API 404 NotFound: {Error}", errorContentFull);

                    throw new HttpRequestException(
                        $"Gemini API returned {response.StatusCode}: {errorContentFull}");
                }
                
                if (!response.IsSuccessStatusCode)
                {
                    errorContentFull = await response.Content.ReadAsStringAsync(cancellationToken);
                    _logger.LogError("Gemini API error: {StatusCode} - {Error}", 
                        response.StatusCode, errorContentFull);
                    
                    throw new HttpRequestException(
                        $"Gemini API returned {response.StatusCode}: {errorContentFull}");
                }
                
                var geminiResponse = await response.Content.ReadFromJsonAsync<GeminiResponse>(
                    jsonOptions, cancellationToken);
                
                if (geminiResponse?.Candidates == null || geminiResponse.Candidates.Count == 0)
                {
                    throw new InvalidOperationException("No candidates returned from Gemini API");
                }
                
                var text = geminiResponse.Candidates[0].Content?.Parts?[0].Text ?? string.Empty;
                
                // _logger.LogInformation("Gemini API response received. Length: {Length}, Tokens: {Tokens}", 
                //     text.Length, 
                //     geminiResponse.UsageMetadata?.TotalTokenCount ?? 0);
                
                return text;
            }
            catch (HttpRequestException ex) when (attempt < maxRetries)
            {
                _logger.LogWarning(ex, "HTTP request failed (attempt {Attempt}), retrying...", attempt);
                
                var delay = TimeSpan.FromSeconds(Math.Pow(2, attempt));
                await Task.Delay(delay, cancellationToken);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error calling Gemini API");
                throw;
            }
        }
        
        throw new HttpRequestException($"Failed to call Gemini API after {maxRetries} attempts");
    }
    
    private string GetCurrentApiKey()
    {
        return _options.ApiKeys[_currentApiKeyIndex % _options.ApiKeys.Count];
    }
    
    /// <summary>
    /// Get the current model to use, respecting per-call override and configured fallbacks
    /// </summary>
    private string GetCurrentModel(string? overrideModel)
    {
        if (!string.IsNullOrWhiteSpace(overrideModel))
        {
            return overrideModel!;
        }

        // If ModelFallbacks is configured, rotate within that list
        if (_options.ModelFallbacks != null && _options.ModelFallbacks.Count > 0)
        {
            var index = Math.Abs(_currentModelIndex) % _options.ModelFallbacks.Count;
            return _options.ModelFallbacks[index];
        }

        // Fallback to single Model
        return _options.Model;
    }
    
    /// <summary>
    /// Rotate to next configured model (used when current model is overloaded / 503)
    /// </summary>
    private void RotateModel()
    {
        if (_options.ModelFallbacks != null && _options.ModelFallbacks.Count > 1)
        {
            _currentModelIndex = (_currentModelIndex + 1) % _options.ModelFallbacks.Count;
            _logger.LogInformation("Rotated to Gemini model index: {Index}, model: {Model}",
                _currentModelIndex,
                _options.ModelFallbacks[_currentModelIndex]);
        }
        else
        {
            // No fallback list configured; nothing to rotate
            _logger.LogWarning("RotateModel called but no ModelFallbacks configured. Using single model: {Model}",
                _options.Model);
        }
    }
    
    private void RotateApiKey()
    {
        if (_options.ApiKeys != null && _options.ApiKeys.Count > 1)
        {
            _currentApiKeyIndex = (_currentApiKeyIndex + 1) % _options.ApiKeys.Count;
            _logger.LogInformation("Rotated to API key index: {Index}", _currentApiKeyIndex);
        }
    }
    
    private static List<GeminiSafetySetting> GetDefaultSafetySettings()
    {
        return new List<GeminiSafetySetting>
        {
            new GeminiSafetySetting { Category = "HARM_CATEGORY_HARASSMENT", Threshold = "BLOCK_NONE" },
            new GeminiSafetySetting { Category = "HARM_CATEGORY_HATE_SPEECH", Threshold = "BLOCK_NONE" },
            new GeminiSafetySetting { Category = "HARM_CATEGORY_SEXUALLY_EXPLICIT", Threshold = "BLOCK_NONE" },
            new GeminiSafetySetting { Category = "HARM_CATEGORY_DANGEROUS_CONTENT", Threshold = "BLOCK_NONE" }
        };
    }
    
    /// <summary>
    /// Detect if JSON response was truncated (incomplete)
    /// </summary>
    private static bool IsJsonTruncated(string json)
    {
        if (string.IsNullOrWhiteSpace(json))
            return true;
        
        var trimmed = json.Trim();
        
        // Check basic structure: must start with { or [ and end with } or ]
        if (trimmed.Length < 2)
            return true;
            
        var firstChar = trimmed[0];
        var lastChar = trimmed[trimmed.Length - 1];
        
        // Valid JSON must start and end with matching brackets
        if (firstChar == '{' && lastChar != '}')
            return true;
        if (firstChar == '[' && lastChar != ']')
            return true;
        
        // Count brackets to detect incomplete nesting
        int braceCount = 0;
        int bracketCount = 0;
        bool inString = false;
        bool escapeNext = false;
        
        foreach (char c in trimmed)
        {
            if (escapeNext)
            {
                escapeNext = false;
                continue;
            }
            
            if (c == '\\')
            {
                escapeNext = true;
                continue;
            }
            
            if (c == '"')
            {
                inString = !inString;
                continue;
            }
            
            if (!inString)
            {
                switch (c)
                {
                    case '{': braceCount++; break;
                    case '}': braceCount--; break;
                    case '[': bracketCount++; break;
                    case ']': bracketCount--; break;
                }
            }
        }
        
        // If we ended inside a string, it's truncated
        if (inString)
            return true;
        
        // If brackets don't match, it's truncated
        if (braceCount != 0 || bracketCount != 0)
            return true;
        
        return false;
    }
    
    /// <summary>
    /// Estimate how much of the JSON was completed before truncation
    /// </summary>
    private static int EstimateJsonCompletionPercent(string json)
    {
        if (string.IsNullOrWhiteSpace(json))
            return 0;
        
        var trimmed = json.Trim();
        
        // Count opening and closing braces/brackets
        int openBraces = 0, closeBraces = 0;
        int openBrackets = 0, closeBrackets = 0;
        bool inString = false;
        bool escapeNext = false;
        
        foreach (char c in trimmed)
        {
            if (escapeNext)
            {
                escapeNext = false;
                continue;
            }
            
            if (c == '\\')
            {
                escapeNext = true;
                continue;
            }
            
            if (c == '"')
            {
                inString = !inString;
                continue;
            }
            
            if (!inString)
            {
                switch (c)
                {
                    case '{': openBraces++; break;
                    case '}': closeBraces++; break;
                    case '[': openBrackets++; break;
                    case ']': closeBrackets++; break;
                }
            }
        }
        
        int totalOpen = openBraces + openBrackets;
        int totalClose = closeBraces + closeBrackets;
        
        if (totalOpen == 0)
            return 0;
        
        // Estimate: if we have 10 opens and 8 closes, we're ~80% complete
        return (int)((double)totalClose / totalOpen * 100);
    }
}

