using System.Net;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using IELTSGrading.AI.Core.Configuration;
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
        CancellationToken cancellationToken = default)
    {
        var request = BuildRequest(prompt);
        return await CallGeminiApiWithRetryAsync(request, cancellationToken);
    }
    
    public async Task<string> GenerateContentAsync(
        string prompt,
        GeminiGenerationConfig? config = null,
        CancellationToken cancellationToken = default)
    {
        var request = BuildRequest(prompt, config);
        return await CallGeminiApiWithRetryAsync(request, cancellationToken);
    }
    
    public async Task<T> GenerateContentAsync<T>(
        string prompt,
        GeminiGenerationConfig? config = null,
        CancellationToken cancellationToken = default) where T : class
    {
        // Generate JSON schema from type T
        var jsonSchema = GenerateJsonSchemaFromType<T>();
        
        // Enhance prompt to request JSON format with schema
        var jsonPrompt = $"{prompt}\n\n" +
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
        
        // Get raw JSON string from Gemini
        var jsonResponse = await GenerateContentAsync(jsonPrompt, config, cancellationToken);
        
        // Log FULL raw response để debug
        // _logger.LogInformation("=== FULL RAW GEMINI RESPONSE ===");
        // _logger.LogInformation("{Response}", jsonResponse);
        // _logger.LogInformation("=== END RESPONSE ===");
        
        // Clean up response (remove markdown code blocks if present)
        var cleanedJson = CleanJsonResponse(jsonResponse);
        
        // Fix unescaped newlines and other characters in JSON strings
        cleanedJson = FixJsonStringEscaping(cleanedJson);
        
        // _logger.LogInformation("=== CLEANED JSON (first 1000 chars) ===");
        // _logger.LogInformation("{CleanedJson}", cleanedJson.Length > 1000 ? cleanedJson.Substring(0, 1000) + "..." : cleanedJson);
        
        try
        {
            var options = new JsonSerializerOptions
            {
                PropertyNameCaseInsensitive = true,
                PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
                DefaultIgnoreCondition = System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull
            };
            
            var result = JsonSerializer.Deserialize<T>(cleanedJson, options);
            
            if (result == null)
            {
                throw new InvalidOperationException($"Failed to deserialize Gemini response to type {typeof(T).Name}");
            }
            
            return result;
        }
        catch (JsonException ex)
        {
            _logger.LogError(ex, "Failed to parse Gemini JSON response. Cleaned JSON (first 500 chars): {Response}", 
                cleanedJson.Length > 500 ? cleanedJson.Substring(0, 500) + "..." : cleanedJson);
            
            // Try aggressive cleaning as fallback
            var aggressivelyCleaned = AggressiveJsonClean(cleanedJson);
            
            try
            {
                // _logger.LogInformation("Attempting aggressive JSON cleaning...");
                var options = new JsonSerializerOptions
                {
                    PropertyNameCaseInsensitive = true,
                    PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
                    DefaultIgnoreCondition = System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull
                };
                
                var result = JsonSerializer.Deserialize<T>(aggressivelyCleaned, options);
                
                if (result != null)
                {
                    // _logger.LogInformation("Aggressive cleaning succeeded!");
                    return result;
                }
            }
            catch (Exception fallbackEx)
            {
                _logger.LogError(fallbackEx, "Aggressive cleaning also failed");
            }
            
            throw new InvalidOperationException($"Failed to parse Gemini response as {typeof(T).Name}: {ex.Message}", ex);
        }
    }
    
    private GeminiRequest BuildRequest(string prompt, GeminiGenerationConfig? customConfig = null)
    {
        return new GeminiRequest
        {
            Contents = new List<GeminiContent>
            {
                new GeminiContent
                {
                    Role = "user",
                    Parts = new List<GeminiPart>
                    {
                        new GeminiPart { Text = prompt }
                    }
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
                .Replace("'", "\\'")  // Escape single quotes
                .Replace("\"\"", "\"") // Fix double quotes
                .Replace("\\n", " ")   // Replace literal \n with space
                .Replace("\\r", " ")   // Replace literal \r with space
                .Replace("\\t", " ");  // Replace literal \t with space
            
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
    
    public Task<string> GenerateContentWithFilesAsync(
        string prompt,
        IEnumerable<byte[]> files,
        GeminiGenerationConfig? config = null,
        CancellationToken cancellationToken = default)
    {
        // Future implementation for OCR/image analysis
        throw new NotImplementedException("File upload will be implemented in future for handwriting OCR");
    }
    
    private async Task<string> CallGeminiApiWithRetryAsync(
        GeminiRequest request,
        CancellationToken cancellationToken)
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
                var url = $"models/{_options.Model}:generateContent"; // Không có "/" ở đầu để combine đúng với BaseAddress
                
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
                
                // Handle 429 (Rate Limit) - rotate API key
                if (response.StatusCode == HttpStatusCode.TooManyRequests)
                {
                    _logger.LogWarning("Rate limit (429) hit, rotating to next API key");
                    RotateApiKey();
                    
                    if (attempt < maxRetries)
                    {
                        var delay = TimeSpan.FromSeconds(Math.Pow(2, attempt)); // Exponential backoff
                        await Task.Delay(delay, cancellationToken);
                        continue;
                    }
                }
                
                if (!response.IsSuccessStatusCode)
                {
                    var errorContent = await response.Content.ReadAsStringAsync(cancellationToken);
                    _logger.LogError("Gemini API error: {StatusCode} - {Error}", 
                        response.StatusCode, errorContent);
                    
                    throw new HttpRequestException(
                        $"Gemini API returned {response.StatusCode}: {errorContent}");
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
}

