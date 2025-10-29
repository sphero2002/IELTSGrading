using System.Diagnostics;
using System.Text;
using IELTSGrading.AI.Core.Extensions;
using IELTSGrading.AI.Core.Services;
using IELTSGrading.API.Demo.Configuration;
using IELTSGrading.API.Demo.Helpers;
using IELTSGrading.API.Demo.Models;
using IELTSGrading.API.Demo.Models.Enums;
using IELTSGrading.API.Demo.Models.Requests;
using IELTSGrading.API.Demo.Models.Responses;
using IELTSGrading.API.Demo.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;
using System.Text.Json;

namespace IELTSGrading.API.Demo.Controllers;

[ApiController]
[Route("api/demo")]
[Produces("application/json")]
public class DemoGradingController : ControllerBase
{
    private readonly IGeminiClient _geminiClient;
    private readonly ILogger<DemoGradingController> _logger;
    private readonly IELTSPromptsOptions _prompts;
    private readonly GradingResponseMappingService _mappingService;
    
    public DemoGradingController(
        IGeminiClient geminiClient,
        ILogger<DemoGradingController> logger,
        IOptions<IELTSPromptsOptions> prompts,
        GradingResponseMappingService mappingService)
    {
        _geminiClient = geminiClient;
        _logger = logger;
        _prompts = prompts.Value;
        _mappingService = mappingService;
    }
    
    /// <summary>
    /// Grade a full IELTS essay (all 4 criteria) - Upload txt file
    /// </summary>
    [HttpPost("grade-essay")]
    [Consumes("multipart/form-data")]
    [ProducesResponseType(typeof(GradingResponse), 200)]
    [ProducesResponseType(typeof(ErrorResponse), 400)]
    [ProducesResponseType(typeof(ErrorResponse), 500)]
    public async Task<IActionResult> GradeEssay(
        [FromForm] GradeEssayRequest request,
        CancellationToken ct)
    {
        var sw = Stopwatch.StartNew();
        
        try
        {
            _logger.LogInformation("Starting essay grading. File: {FileName}, Size: {FileSize} bytes", 
                request.EssayFile?.FileName ?? "null", 
                request.EssayFile?.Length ?? 0);
            
            // Validate file
            if (!FileHelper.IsValidTextFile(request.EssayFile, out var errorMessage))
            {
                _logger.LogWarning("File validation failed: {Error}", errorMessage);
                return BadRequest(new ErrorResponse
                {
                    Error = "ValidationError",
                    Message = errorMessage!,
                    TraceId = HttpContext.TraceIdentifier
                });
            }
            
            // Read essay content from file with additional logging
            _logger.LogInformation("Reading file content...");
            var essay = await FileHelper.ReadTextFileAsync(request.EssayFile!, ct);
            _logger.LogInformation("File content read successfully. Length: {ContentLength} characters", essay.Length);
            
            _logger.LogInformation("Grading essay: {WordCount} words, File: {FileName}", 
                essay.GetWordCount(), request.EssayFile?.FileName ?? "unknown");
            
            var languageName = GetLanguageName(request.Language);
            
            // Build prompts for each criteria from config
            _logger.LogInformation("Building AI prompts for all criteria...");
            var trPrompt = BuildPromptFromTemplate(_prompts.TaskResponse, request.Prompt, essay, languageName);
            var ccPrompt = BuildPromptFromTemplate(_prompts.CoherenceCohesion, request.Prompt, essay, languageName);
            var lrPrompt = BuildPromptFromTemplate(_prompts.LexicalResource, request.Prompt, essay, languageName);
            var graPrompt = BuildPromptFromTemplate(_prompts.GrammaticalRangeAccuracy, request.Prompt, essay, languageName);
            
            // Start ALL AI tasks in parallel - including optional ones
            _logger.LogInformation("Starting ALL AI analysis tasks in parallel...");
            var allTasks = new List<Task>();
            
            // Core 4 criteria (always required)
            var taskResponse = _geminiClient.GenerateContentAsync<CriteriaResult>(trPrompt, null, ct);
            var coherenceCohesion = _geminiClient.GenerateContentAsync<CriteriaResult>(ccPrompt, null, ct);
            var lexicalResource = _geminiClient.GenerateContentAsync<CriteriaResult>(lrPrompt, null, ct);
            var grammarAccuracy = _geminiClient.GenerateContentAsync<CriteriaResult>(graPrompt, null, ct);
            
            allTasks.AddRange(new[] { taskResponse, coherenceCohesion, lexicalResource, grammarAccuracy });
            
            // Optional: Segment analysis
            Task<SegmentAnalysisResult>? segmentTask = null;
            if (request.IncludeSegmentAnalysis)
            {
                var segmentPrompt = BuildPromptFromTemplate(_prompts.SegmentAnalysis, request.Prompt, essay, languageName);
                segmentTask = GetSegmentAnalysisAsync(segmentPrompt, ct);
                allTasks.Add(segmentTask);
            }
            
            // Optional: Vocabulary suggestions
            Task<VocabularyAnalysisResult>? vocabTask = null;
            if (request.IncludeVocabularySuggestions)
            {
                var vocabPrompt = BuildPromptFromTemplate(_prompts.VocabularySuggestions, request.Prompt, essay, languageName)
                    .Replace("{limit}", "5"); // Default 5 suggestions
                vocabTask = _geminiClient.GenerateContentAsync<VocabularyAnalysisResult>(vocabPrompt, null, ct);
                allTasks.Add(vocabTask);
            }
            
            // Optional: Detailed analyses (these can also run in parallel with core criteria)
            Task<LexicalResourceDetailDto>? lexicalDetailTask = null;
            if (request.IncludeDetailedLexicalAnalysis)
            {
                lexicalDetailTask = AnalyzeDetailedLexicalResourceAsync(essay, request.Prompt, languageName, request.SentencesPerChunk, ct);
                allTasks.Add(lexicalDetailTask);
            }
            
            Task<GrammarDetailDto>? grammarDetailTask = null;
            if (request.IncludeDetailedGrammarAnalysis)
            {
                grammarDetailTask = AnalyzeDetailedGrammarAsync(essay, request.Prompt, languageName, request.SentencesPerChunk, ct);
                allTasks.Add(grammarDetailTask);
            }
            
            Task<TaskResponseDetailDto>? taskResponseDetailTask = null;
            if (request.IncludeDetailedTaskResponseAnalysis)
            {
                taskResponseDetailTask = AnalyzeDetailedTaskResponseAsync(request.Prompt, essay, languageName, request.SentencesPerChunk, ct);
                allTasks.Add(taskResponseDetailTask);
            }
            
            Task<CoherenceDetailDto>? coherenceDetailTask = null;
            if (request.IncludeDetailedCoherenceAnalysis)
            {
                coherenceDetailTask = AnalyzeDetailedCoherenceAsync(request.Prompt, essay, languageName, request.SentencesPerChunk, ct);
                allTasks.Add(coherenceDetailTask);
            }
            
            // Wait for ALL tasks to complete in parallel
            _logger.LogInformation("Waiting for {TaskCount} AI analysis tasks to complete in parallel...", allTasks.Count);
            await Task.WhenAll(allTasks);
            
            _logger.LogInformation("All AI analysis completed. Getting results...");
            var trResult = await taskResponse;
            var ccResult = await coherenceCohesion;
            var lrResult = await lexicalResource;
            var graResult = await grammarAccuracy;
            
            // Calculate overall score
            var overall = ((trResult.BandScore + ccResult.BandScore + 
                           lrResult.BandScore + graResult.BandScore) / 4).RoundToBandScore();
            
            // Get segment analysis if requested
            List<SegmentAnalysisDto> segmentAnalysis = new();
            if (segmentTask != null)
            {
                try
                {
                    var segmentResult = await segmentTask;
                    segmentAnalysis = segmentResult.Segments.Select(s => new SegmentAnalysisDto
                    {
                        SegmentType = s.SegmentType,
                        Content = s.Content,
                        Quality = s.Quality,
                        Analysis = s.Analysis,
                        Strengths = s.Strengths,
                        Issues = s.Issues,
                        Suggestions = s.Suggestions
                    }).ToList();
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex, "Failed to get segment analysis");
                }
            }
            
            // Get vocabulary suggestions if requested
            List<VocabularySuggestionDto> vocabSuggestions = new();
            if (vocabTask != null)
            {
                try
                {
                    var vocabResult = await vocabTask;
                    vocabSuggestions = vocabResult.Suggestions.Select(v => new VocabularySuggestionDto
                    {
                        OriginalWord = v.OriginalWord,
                        Context = v.Context,
                        Alternatives = v.Alternatives.Select(a => new AlternativeWordDto
                        {
                            Word = a.Word,
                            Meaning = a.Meaning,
                            Example = a.Example,
                            BandLevel = a.BandLevel ?? "7.0",
                            Collocations = a.Collocations ?? new List<string>()
                        }).ToList(),
                        Explanation = v.Explanation
                    }).ToList();
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex, "Failed to get vocabulary suggestions");
                }
            }
            
            // Get detailed analyses from completed tasks
            LexicalResourceDetailDto? lexicalDetail = null;
            if (lexicalDetailTask != null)
            {
                try
                {
                    lexicalDetail = await lexicalDetailTask;
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex, "Failed to get detailed lexical analysis");
                }
            }
            
            GrammarDetailDto? grammarDetail = null;
            if (grammarDetailTask != null)
            {
                try
                {
                    grammarDetail = await grammarDetailTask;
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex, "Failed to get detailed grammar analysis");
                }
            }
            
            TaskResponseDetailDto? taskResponseDetail = null;
            if (taskResponseDetailTask != null)
            {
                try
                {
                    taskResponseDetail = await taskResponseDetailTask;
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex, "Failed to get detailed Task Response analysis");
                }
            }
            
            CoherenceDetailDto? coherenceDetail = null;
            if (coherenceDetailTask != null)
            {
                try
                {
                    coherenceDetail = await coherenceDetailTask;
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex, "Failed to get detailed Coherence & Cohesion analysis");
                }
            }
            
            // Build response
            var response = new GradingResponse
            {
                Scores = new ScoresDto
                {
                    TaskResponse = trResult.BandScore,
                    CoherenceCohesion = ccResult.BandScore,
                    LexicalResource = lrResult.BandScore,
                    GrammarAccuracy = graResult.BandScore,
                    Overall = overall
                },
                Feedbacks = new List<FeedbackDto>
                {
                    MapToFeedbackDto(trResult, "task-response", "Task Response"),
                    MapToFeedbackDto(ccResult, "coherence-cohesion", "Coherence & Cohesion"),
                    MapToFeedbackDto(lrResult, "lexical-resource", "Lexical Resource"),
                    MapToFeedbackDto(graResult, "grammar-accuracy", "Grammatical Range & Accuracy")
                },
                SegmentAnalysis = segmentAnalysis,
                VocabularySuggestions = vocabSuggestions,
                LexicalResourceDetail = lexicalDetail,
                GrammarDetail = grammarDetail,
                TaskResponseDetail = taskResponseDetail,
                CoherenceDetail = coherenceDetail,
                ProcessingTime = $"{sw.Elapsed.TotalSeconds:F1}s"
            };
            
            sw.Stop();
            _logger.LogInformation("Essay graded successfully in {Time}s. Overall: {Score}", 
                sw.Elapsed.TotalSeconds, overall);
            
            return Ok(response);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error grading essay");
            return StatusCode(500, new ErrorResponse
            {
                Error = "GradingError",
                Message = "An error occurred while grading the essay",
                Details = ex.Message,
                TraceId = HttpContext.TraceIdentifier
            });
        }
    }
    
    /// <summary>
    /// Grade a full IELTS essay V2 - With position information and hierarchical structure
    /// </summary>
    [HttpPost("grade-essay-v2")]
    [Consumes("multipart/form-data")]
    [ProducesResponseType(typeof(GradingResponseV2), 200)]
    [ProducesResponseType(typeof(ErrorResponse), 400)]
    [ProducesResponseType(typeof(ErrorResponse), 500)]
    public async Task<IActionResult> GradeEssayV2(
        [FromForm] GradeEssayRequest request,
        CancellationToken ct)
    {
        var sw = Stopwatch.StartNew();
        
        try
        {
            _logger.LogInformation("Starting GradeEssayV2 with enhanced position mapping");
            
            // Step 1: Validate và đọc essay content
            if (!FileHelper.IsValidTextFile(request.EssayFile, out var errorMessage))
            {
                return BadRequest(new ErrorResponse
                {
                    Error = "ValidationError",
                    Message = errorMessage!,
                    TraceId = HttpContext.TraceIdentifier
                });
            }
            
            var essayContent = await FileHelper.ReadTextFileAsync(request.EssayFile, ct);
            
            _logger.LogInformation("Processing essay V2: {WordCount} words, File: {FileName}", 
                essayContent.GetWordCount(), request.EssayFile.FileName);
            
            // Step 2: Gọi AI như cũ - reuse existing logic
            var legacyResult = await CallLegacyGradingLogic(request, essayContent, ct);
            
            if (legacyResult == null)
            {
                return StatusCode(500, new ErrorResponse
                {
                    Error = "GradingError",
                    Message = "Failed to get grading results from AI",
                    TraceId = HttpContext.TraceIdentifier
                });
            }
            
            // Step 3: Map sang cấu trúc V2 với position information
            var responseV2 = _mappingService.MapToV2(legacyResult, essayContent);
            
            sw.Stop();
            responseV2.ProcessingTime = $"{sw.Elapsed.TotalSeconds:F1}s";
            
            _logger.LogInformation("Essay V2 graded successfully in {Time}s. Overall: {Score}, Total Issues: {Issues}", 
                sw.Elapsed.TotalSeconds, 
                responseV2.Overall.Scores.Overall,
                responseV2.Overall.Stats.TotalIssues);
            
            return Ok(responseV2);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error in GradeEssayV2");
            return StatusCode(500, new ErrorResponse
            {
                Error = "GradingV2Error",
                Message = "An error occurred while grading the essay with V2 format",
                Details = ex.Message,
                TraceId = HttpContext.TraceIdentifier
            });
        }
    }
    
    /// <summary>
    /// Map existing GradingResponse JSON to V2 format - For testing purposes
    /// </summary>
    [HttpPost("map-to-v2")]
    [Consumes("multipart/form-data")]
    [ProducesResponseType(typeof(GradingResponseV2), 200)]
    [ProducesResponseType(typeof(ErrorResponse), 400)]
    [ProducesResponseType(typeof(ErrorResponse), 500)]
    public async Task<IActionResult> MapToV2(
        [FromForm] string gradingResponseJson,
        [FromForm] string essayText,
        CancellationToken ct)
    {
        var sw = Stopwatch.StartNew();
        
        try
        {
            _logger.LogInformation("Starting MapToV2 conversion");
            
            // Validate input
            if (string.IsNullOrWhiteSpace(gradingResponseJson))
            {
                return BadRequest(new ErrorResponse
                {
                    Error = "ValidationError",
                    Message = "gradingResponseJson is required",
                    TraceId = HttpContext.TraceIdentifier
                });
            }
            
            if (string.IsNullOrWhiteSpace(essayText))
            {
                return BadRequest(new ErrorResponse
                {
                    Error = "ValidationError",
                    Message = "essayText is required",
                    TraceId = HttpContext.TraceIdentifier
                });
            }
            
            // Parse JSON to GradingResponse
            GradingResponse? legacyResponse;
            try
            {
                legacyResponse = JsonSerializer.Deserialize<GradingResponse>(
                    gradingResponseJson, 
                    new JsonSerializerOptions 
                    { 
                        PropertyNameCaseInsensitive = true,
                        PropertyNamingPolicy = JsonNamingPolicy.CamelCase
                    });
                
                if (legacyResponse == null)
                {
                    return BadRequest(new ErrorResponse
                    {
                        Error = "ParseError",
                        Message = "Failed to parse GradingResponse JSON",
                        TraceId = HttpContext.TraceIdentifier
                    });
                }
            }
            catch (JsonException ex)
            {
                return BadRequest(new ErrorResponse
                {
                    Error = "JsonParseError",
                    Message = "Invalid JSON format for GradingResponse",
                    Details = ex.Message,
                    TraceId = HttpContext.TraceIdentifier
                });
            }
            
            _logger.LogInformation("Successfully parsed legacy GradingResponse. Converting to V2...");
            
            // Map to V2 format
            var responseV2 = _mappingService.MapToV2(legacyResponse, essayText);
            
            sw.Stop();
            responseV2.ProcessingTime = $"{sw.Elapsed.TotalSeconds:F1}s";
            
            _logger.LogInformation("MapToV2 completed successfully in {Time}s. Total Issues: {Issues}", 
                sw.Elapsed.TotalSeconds,
                responseV2.Overall.Stats.TotalIssues);
            
            return Ok(responseV2);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error in MapToV2");
            return StatusCode(500, new ErrorResponse
            {
                Error = "MappingError",
                Message = "An error occurred while mapping to V2 format",
                Details = ex.Message,
                TraceId = HttpContext.TraceIdentifier
            });
        }
    }
    
    /// <summary>
    /// Analyze a specific IELTS criteria
    /// </summary>
    [HttpPost("analyze-criteria/{criteria}")]
    [Consumes("multipart/form-data")]
    [ProducesResponseType(typeof(CriteriaAnalysisResponse), 200)]
    [ProducesResponseType(typeof(ErrorResponse), 400)]
    public async Task<IActionResult> AnalyzeCriteria(
        string criteria,
        [FromForm] AnalyzeCriteriaRequest request,
        CancellationToken ct)
    {
        var sw = Stopwatch.StartNew();
        
        try
        {
            // Validate file
            if (!FileHelper.IsValidTextFile(request.EssayFile, out var errorMessage))
            {
                return BadRequest(new ErrorResponse
                {
                    Error = "ValidationError",
                    Message = errorMessage!
                });
            }
            
            // Read essay from file
            var essay = await FileHelper.ReadTextFileAsync(request.EssayFile, ct);
            
            _logger.LogInformation("Analyzing criteria: {Criteria}", criteria);
            
            var languageName = GetLanguageName(request.Language);
            
            // Get prompt template based on criteria
            var promptTemplate = criteria.ToLower() switch
            {
                "task response" => _prompts.TaskResponse,
                "coherence & cohesion" or "coherence cohesion" => _prompts.CoherenceCohesion,
                "lexical resource" => _prompts.LexicalResource,
                "grammatical range & accuracy" or "grammatical range accuracy" or "grammar" => _prompts.GrammaticalRangeAccuracy,
                _ => _prompts.TaskResponse // Default
            };
            
            var prompt = BuildPromptFromTemplate(promptTemplate, request.Prompt, essay, languageName);
            
            // Call Gemini
            var result = await _geminiClient.GenerateContentAsync<CriteriaResult>(prompt, null, ct);
            
            sw.Stop();
            
            return Ok(new CriteriaAnalysisResponse
            {
                Criteria = criteria,
                BandScore = result.BandScore,
                ChainOfThought = result.ChainOfThought,
                Feedback = result.Feedback,
                Strengths = result.Strengths,
                Weaknesses = result.Weaknesses,
                Suggestions = result.Suggestions.Select(s => new ImprovementSuggestionDto
                {
                    Issue = "Needs improvement",
                    Suggestion = s
                }).ToList(),
                ProcessingTime = $"{sw.Elapsed.TotalSeconds:F1}s"
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error analyzing criteria: {Criteria}", criteria);
            return StatusCode(500, new ErrorResponse
            {
                Error = "AnalysisError",
                Message = $"An error occurred while analyzing {criteria}",
                Details = ex.Message
            });
        }
    }
    
    /// <summary>
    /// Analyze detailed lexical resource (sentence-by-sentence with before/after)
    /// </summary>
    [HttpPost("analyze-lexical-detail")]
    [Consumes("multipart/form-data")]
    [ProducesResponseType(typeof(LexicalResourceDetailResponse), 200)]
    [ProducesResponseType(typeof(ErrorResponse), 400)]
    public async Task<IActionResult> AnalyzeLexicalDetail(
        [FromForm] AnalyzeLexicalDetailRequest request,
        CancellationToken ct)
    {
        var sw = Stopwatch.StartNew();
        
        try
        {
            // Validate & read file
            if (!FileHelper.IsValidTextFile(request.EssayFile, out var errorMessage))
            {
                return BadRequest(new ErrorResponse { Error = "ValidationError", Message = errorMessage! });
            }
            
            var essay = await FileHelper.ReadTextFileAsync(request.EssayFile, ct);
            
            _logger.LogInformation("Analyzing detailed lexical resource for essay with {WordCount} words", 
                essay.GetWordCount());
            
            var languageName = GetLanguageName(request.Language);
            
            var lexicalDetail = await AnalyzeDetailedLexicalResourceAsync(
                essay, 
                request.Prompt, 
                languageName, 
                request.SentencesPerChunk, 
                ct);
            
            sw.Stop();
            
            return Ok(new LexicalResourceDetailResponse
            {
                Detail = lexicalDetail,
                ProcessingTime = $"{sw.Elapsed.TotalSeconds:F1}s",
                Timestamp = DateTime.UtcNow
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error analyzing detailed lexical resource");
            return StatusCode(500, new ErrorResponse
            {
                Error = "AnalysisError",
                Message = "An error occurred while analyzing lexical resource",
                Details = ex.Message
            });
        }
    }
    
    /// <summary>
    /// Analyze detailed grammar (sentence-by-sentence with error corrections)
    /// </summary>
    [HttpPost("analyze-grammar-detail")]
    [Consumes("multipart/form-data")]
    [ProducesResponseType(typeof(GrammarDetailResponse), 200)]
    [ProducesResponseType(typeof(ErrorResponse), 400)]
    public async Task<IActionResult> AnalyzeGrammarDetail(
        [FromForm] AnalyzeGrammarDetailRequest request,
        CancellationToken ct)
    {
        var sw = Stopwatch.StartNew();
        
        try
        {
            // Validate & read file
            if (!FileHelper.IsValidTextFile(request.EssayFile, out var errorMessage))
            {
                return BadRequest(new ErrorResponse { Error = "ValidationError", Message = errorMessage! });
            }
            
            var essay = await FileHelper.ReadTextFileAsync(request.EssayFile, ct);
            
            _logger.LogInformation("Analyzing detailed grammar for essay with {WordCount} words", 
                essay.GetWordCount());
            
            var languageName = GetLanguageName(request.Language);
            
            var grammarDetail = await AnalyzeDetailedGrammarAsync(
                essay, 
                request.Prompt, 
                languageName, 
                request.SentencesPerChunk, 
                ct);
            
            sw.Stop();
            
            return Ok(new GrammarDetailResponse
            {
                Detail = grammarDetail,
                ProcessingTime = $"{sw.Elapsed.TotalSeconds:F1}s",
                Timestamp = DateTime.UtcNow
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error analyzing detailed grammar");
            return StatusCode(500, new ErrorResponse
            {
                Error = "AnalysisError",
                Message = "An error occurred while analyzing grammar",
                Details = ex.Message
            });
        }
    }
    
    /// <summary>
    /// Analyze detailed Task Response (sentence-by-sentence analysis)
    /// </summary>
    [HttpPost("analyze-task-response-detail")]
    [Consumes("multipart/form-data")]
    [ProducesResponseType(typeof(TaskResponseDetailResponse), 200)]
    [ProducesResponseType(typeof(ErrorResponse), 400)]
    public async Task<IActionResult> AnalyzeTaskResponseDetail(
        [FromForm] AnalyzeTaskResponseDetailRequest request,
        CancellationToken ct)
    {
        var sw = Stopwatch.StartNew();
        
        try
        {
            var essayContent = await FileHelper.ReadTextFileAsync(request.EssayFile, ct);
            var languageName = GetLanguageName(request.Language);
            
            var taskResponseDetail = await AnalyzeDetailedTaskResponseAsync(
                request.Prompt, 
                essayContent, 
                languageName, 
                request.SentencesPerChunk, 
                ct);
            
            sw.Stop();
            
            return Ok(new TaskResponseDetailResponse
            {
                Detail = taskResponseDetail,
                ProcessingTime = $"{sw.Elapsed.TotalSeconds:F1}s",
                Timestamp = DateTime.UtcNow
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error analyzing detailed Task Response");
            return StatusCode(500, new ErrorResponse
            {
                Error = "AnalysisError",
                Message = "An error occurred while analyzing Task Response",
                Details = ex.Message
            });
        }
    }
    
    /// <summary>
    /// Analyze detailed Coherence & Cohesion (sentence-by-sentence analysis)
    /// </summary>
    [HttpPost("analyze-coherence-detail")]
    [Consumes("multipart/form-data")]
    [ProducesResponseType(typeof(CoherenceDetailResponse), 200)]
    [ProducesResponseType(typeof(ErrorResponse), 400)]
    public async Task<IActionResult> AnalyzeCoherenceDetail(
        [FromForm] AnalyzeCoherenceDetailRequest request,
        CancellationToken ct)
    {
        var sw = Stopwatch.StartNew();
        
        try
        {
            var essayContent = await FileHelper.ReadTextFileAsync(request.EssayFile, ct);
            var languageName = GetLanguageName(request.Language);
            
            var coherenceDetail = await AnalyzeDetailedCoherenceAsync(
                request.Prompt, 
                essayContent, 
                languageName, 
                request.SentencesPerChunk, 
                ct);
            
            sw.Stop();
            
            return Ok(new CoherenceDetailResponse
            {
                Detail = coherenceDetail,
                ProcessingTime = $"{sw.Elapsed.TotalSeconds:F1}s",
                Timestamp = DateTime.UtcNow
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error analyzing detailed Coherence & Cohesion");
            return StatusCode(500, new ErrorResponse
            {
                Error = "AnalysisError",
                Message = "An error occurred while analyzing Coherence & Cohesion",
                Details = ex.Message
            });
        }
    }
    
    /// <summary>
    /// Suggest vocabulary improvements
    /// </summary>
    [HttpPost("suggest-vocabulary")]
    [Consumes("multipart/form-data")]
    [ProducesResponseType(typeof(VocabularySuggestionDto), 200)]
    [ProducesResponseType(typeof(ErrorResponse), 400)]
    public async Task<IActionResult> SuggestVocabulary(
        [FromForm] SuggestVocabularyRequest request,
        CancellationToken ct)
    {
        var sw = Stopwatch.StartNew();
        
        try
        {
            // Validate & read file
            if (!FileHelper.IsValidTextFile(request.EssayFile, out var errorMessage))
            {
                return BadRequest(new ErrorResponse { Error = "ValidationError", Message = errorMessage! });
            }
            
            var essay = await FileHelper.ReadTextFileAsync(request.EssayFile, ct);
            
            _logger.LogInformation("Suggesting vocabulary for essay with {WordCount} words", 
                essay.GetWordCount());
            
            var prompt = $@"You are an IELTS vocabulary expert.

Analyze the following essay and identify {request.Limit} words/phrases that could be improved to achieve Band 7+ in Lexical Resource.

**Essay:**
{essay}

Provide vocabulary suggestions with:
- Original word
- Academic alternatives (Band 7+)
- Meaning and example for each alternative";
            
            // Use string response since vocab suggestions format is flexible
            var response = await _geminiClient.GenerateContentAsync(prompt, null, ct);
            
            sw.Stop();
            
            return Ok(new
            {
                suggestions = response,
                processingTime = $"{sw.Elapsed.TotalSeconds:F1}s"
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error suggesting vocabulary");
            return StatusCode(500, new ErrorResponse
            {
                Error = "VocabularyError",
                Message = "An error occurred while generating vocabulary suggestions",
                Details = ex.Message
            });
        }
    }
    
    // Helper methods
    private string BuildPromptFromTemplate(string template, string essayPrompt, string essay, string language)
    {
        return template
            .Replace("{prompt}", essayPrompt)
            .Replace("{essay}", essay)
            .Replace("{language}", language);
    }
    
    /// <summary>
    /// Tạo tất cả AI tasks cần thiết và chạy song song
    /// </summary>
    private async Task<(CriteriaResult tr, CriteriaResult cc, CriteriaResult lr, CriteriaResult gra, 
                       SegmentAnalysisResult? segment, VocabularyAnalysisResult? vocab,
                       LexicalResourceDetailDto? lexicalDetail, GrammarDetailDto? grammarDetail,
                       TaskResponseDetailDto? taskResponseDetail, CoherenceDetailDto? coherenceDetail)> 
        ExecuteAllAITasksInParallel(GradeEssayRequest request, string essay, string languageName, CancellationToken ct)
    {
        // Build prompts for core criteria
        var trPrompt = BuildPromptFromTemplate(_prompts.TaskResponse, request.Prompt, essay, languageName);
        var ccPrompt = BuildPromptFromTemplate(_prompts.CoherenceCohesion, request.Prompt, essay, languageName);
        var lrPrompt = BuildPromptFromTemplate(_prompts.LexicalResource, request.Prompt, essay, languageName);
        var graPrompt = BuildPromptFromTemplate(_prompts.GrammaticalRangeAccuracy, request.Prompt, essay, languageName);
        
        // Start ALL tasks in parallel
        var allTasks = new List<Task>();
        
        // Core 4 criteria (always required)
        var taskResponse = _geminiClient.GenerateContentAsync<CriteriaResult>(trPrompt, null, ct);
        var coherenceCohesion = _geminiClient.GenerateContentAsync<CriteriaResult>(ccPrompt, null, ct);
        var lexicalResource = _geminiClient.GenerateContentAsync<CriteriaResult>(lrPrompt, null, ct);
        var grammarAccuracy = _geminiClient.GenerateContentAsync<CriteriaResult>(graPrompt, null, ct);
        
        allTasks.AddRange(new[] { taskResponse, coherenceCohesion, lexicalResource, grammarAccuracy });
        
        // Optional tasks
        Task<SegmentAnalysisResult>? segmentTask = null;
        if (request.IncludeSegmentAnalysis)
        {
            var segmentPrompt = BuildPromptFromTemplate(_prompts.SegmentAnalysis, request.Prompt, essay, languageName);
            segmentTask = GetSegmentAnalysisAsync(segmentPrompt, ct);
            allTasks.Add(segmentTask);
        }
        
        Task<VocabularyAnalysisResult>? vocabTask = null;
        if (request.IncludeVocabularySuggestions)
        {
            var vocabPrompt = BuildPromptFromTemplate(_prompts.VocabularySuggestions, request.Prompt, essay, languageName)
                .Replace("{limit}", "5");
            vocabTask = _geminiClient.GenerateContentAsync<VocabularyAnalysisResult>(vocabPrompt, null, ct);
            allTasks.Add(vocabTask);
        }
        
        Task<LexicalResourceDetailDto>? lexicalDetailTask = null;
        if (request.IncludeDetailedLexicalAnalysis)
        {
            lexicalDetailTask = AnalyzeDetailedLexicalResourceAsync(essay, request.Prompt, languageName, request.SentencesPerChunk, ct);
            allTasks.Add(lexicalDetailTask);
        }
        
        Task<GrammarDetailDto>? grammarDetailTask = null;
        if (request.IncludeDetailedGrammarAnalysis)
        {
            grammarDetailTask = AnalyzeDetailedGrammarAsync(essay, request.Prompt, languageName, request.SentencesPerChunk, ct);
            allTasks.Add(grammarDetailTask);
        }
        
        Task<TaskResponseDetailDto>? taskResponseDetailTask = null;
        if (request.IncludeDetailedTaskResponseAnalysis)
        {
            taskResponseDetailTask = AnalyzeDetailedTaskResponseAsync(request.Prompt, essay, languageName, request.SentencesPerChunk, ct);
            allTasks.Add(taskResponseDetailTask);
        }
        
        Task<CoherenceDetailDto>? coherenceDetailTask = null;
        if (request.IncludeDetailedCoherenceAnalysis)
        {
            coherenceDetailTask = AnalyzeDetailedCoherenceAsync(request.Prompt, essay, languageName, request.SentencesPerChunk, ct);
            allTasks.Add(coherenceDetailTask);
        }
        
        // Wait for ALL tasks to complete
        await Task.WhenAll(allTasks);
        
        // Return results with null-safe handling
        return (
            await taskResponse,
            await coherenceCohesion,
            await lexicalResource,
            await grammarAccuracy,
            segmentTask != null ? await segmentTask : null,
            vocabTask != null ? await vocabTask : null,
            lexicalDetailTask != null ? await lexicalDetailTask : null,
            grammarDetailTask != null ? await grammarDetailTask : null,
            taskResponseDetailTask != null ? await taskResponseDetailTask : null,
            coherenceDetailTask != null ? await coherenceDetailTask : null
        );
    }
    
    private FeedbackDto MapToFeedbackDto(CriteriaResult result, string criteria, string title)
    {
        return new FeedbackDto
        {
            Criteria = criteria,
            Title = title,
            ChainOfThought = result.ChainOfThought,
            Score = $"Band {result.BandScore}",
            Feedback = result.Feedback
        };
    }
    
    /// <summary>
    /// Tối ưu hóa performance bằng cách sử dụng ConfigureAwait(false) cho tất cả async calls
    /// </summary>
    private async Task<T> ExecuteWithOptimizedAsync<T>(Func<Task<T>> asyncOperation, string operationName)
    {
        try
        {
            return await asyncOperation().ConfigureAwait(false);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error in {OperationName}", operationName);
            throw;
        }
    }
    
    /// <summary>
    /// Perform detailed lexical resource analysis with sentence chunking
    /// </summary>
    private async Task<LexicalResourceDetailDto> AnalyzeDetailedLexicalResourceAsync(
        string essay,
        string essayPrompt,
        string language,
        int sentencesPerChunk,
        CancellationToken ct)
    {
        _logger.LogInformation("Starting detailed lexical analysis with {ChunkSize} sentences per chunk", sentencesPerChunk);
        
        // Split essay into chunks
        var chunks = TextHelper.ChunkTextBySentences(essay, sentencesPerChunk);
        
        _logger.LogInformation("Essay split into {ChunkCount} chunks", chunks.Count);
        
        // Analyze each chunk in parallel
        var chunkTasks = chunks.Select(chunk => 
            AnalyzeLexicalChunkAsync(chunk, essay, essayPrompt, language, ct)
        ).ToList();
        
        var chunkResults = await Task.WhenAll(chunkTasks);
        
        // Merge all chunk results
        var mergedResult = MergeLexicalChunkResults(chunkResults, essay);
        
        _logger.LogInformation("Detailed lexical analysis completed. Found {SentenceCount} sentence analyses",
            mergedResult.SentenceAnalysis.Count);
        
        return mergedResult;
    }
    
    /// <summary>
    /// Analyze a single chunk of text for lexical resource
    /// </summary>
    private async Task<LexicalResourceAnalysisResult> AnalyzeLexicalChunkAsync(
        string chunk,
        string fullEssay,
        string essayPrompt,
        string language,
        CancellationToken ct)
    {
        var prompt = _prompts.DetailedLexicalResourceAnalysis
            .Replace("{chunk}", chunk)
            .Replace("{essay}", fullEssay)
            .Replace("{prompt}", essayPrompt)
            .Replace("{language}", language);
        
        try
        {
            var result = await _geminiClient.GenerateContentAsync<LexicalResourceAnalysisResult>(prompt, null, ct);
            return result;
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to analyze chunk: {Chunk}", chunk.Substring(0, Math.Min(50, chunk.Length)));
            
            // Return empty result on failure
            return new LexicalResourceAnalysisResult
            {
                BandScore = 0,
                OverallFeedback = "Analysis failed for this chunk",
                Strengths = new List<string>(),
                Weaknesses = new List<string>(),
                SentenceAnalysis = new List<SentenceLevelAnalysis>()
            };
        }
    }
    
    /// <summary>
    /// Calculate quality score based on number of issues and improvements: Max 7 - (issues × 1) - (improvements × 0.25)
    /// </summary>
    private decimal CalculateQualityScore(List<string> issues, List<string> improvements)
    {
        var issueCount = issues?.Count ?? 0;
        var improvementCount = improvements?.Count ?? 0;
        var calculatedScore = Math.Max(0, 7.0m - (issueCount * 1m) - (improvementCount * 0.25m));
        return Math.Min(7.0m, calculatedScore);
    }
    
    /// <summary>
    /// Calculate complexity score based on number of errors and corrections: Max 7 - (errors × 1) - (corrections × 0.25)
    /// </summary>
    private decimal CalculateComplexityScore(List<string> errorsFound, List<string> correctionsApplied)
    {
        var errorCount = errorsFound?.Count ?? 0;
        var correctionCount = correctionsApplied?.Count ?? 0;
        var calculatedScore = Math.Max(0, 7.0m - (errorCount * 1m) - (correctionCount * 0.25m));
        return Math.Min(7.0m, calculatedScore);
    }
    
    /// <summary>
    /// Calculate accuracy score based on number of errors and corrections: Max 7 - (errors × 1) - (corrections × 0.25)
    /// </summary>
    private decimal CalculateAccuracyScore(List<string> errorsFound, List<string> correctionsApplied)
    {
        var errorCount = errorsFound?.Count ?? 0;
        var correctionCount = correctionsApplied?.Count ?? 0;
        var calculatedScore = Math.Max(0, 7.0m - (errorCount * 1m) - (correctionCount * 0.25m));
        return Math.Min(7.0m, calculatedScore);
    }
    
    /// <summary>
    /// Merge multiple chunk analysis results into one comprehensive result
    /// </summary>
    private LexicalResourceDetailDto MergeLexicalChunkResults(LexicalResourceAnalysisResult[] chunkResults, string essayText)
    {
        var validResults = chunkResults.Where(r => r.BandScore > 0).ToList();
        
        if (!validResults.Any())
        {
            return new LexicalResourceDetailDto
            {
                BandScore = 0,
                OverallFeedback = "Unable to complete detailed lexical analysis",
                Strengths = new List<string>(),
                Weaknesses = new List<string>()
            };
        }
        
        // Merge all analyses first
        var allSentenceAnalyses = validResults.SelectMany(r => r.SentenceAnalysis).ToList();
        
        // Calculate average band score from sentence quality scores
        var allQualityScores = allSentenceAnalyses.Select(s => CalculateQualityScore(s.Issues, s.Improvements)).ToList();
        var avgBandScore = allQualityScores.Any() ? allQualityScores.Average() : 0;
        
        var allStrengths = validResults.SelectMany(r => r.Strengths).Distinct().ToList();
        var allWeaknesses = validResults.SelectMany(r => r.Weaknesses).Distinct().ToList();
        
        // Build overall feedback
        var totalParaphrases = allSentenceAnalyses.Sum(s => s.ParaphraseSuggestions.Count);
        var totalWordErrors = allSentenceAnalyses.Sum(s => s.WordChoiceErrors.Count);
        var totalCollocations = allSentenceAnalyses.Sum(s => s.CollocationImprovements.Count);
        
        var overallFeedback = $"Detailed analysis completed across {chunkResults.Length} text segments. " +
                             $"Average lexical quality: Band {avgBandScore:F1}. " +
                             $"Found {allSentenceAnalyses.Count} sentences analyzed, " +
                             $"{totalParaphrases} paraphrase opportunities, " +
                             $"{totalWordErrors} word choice issues, " +
                             $"and {totalCollocations} collocation improvements.";
        
        // Get vocabulary stats from the last chunk that has them
        var vocabStats = validResults
            .Select(r => r.VocabularyStats)
            .FirstOrDefault(v => v != null);
        
        return new LexicalResourceDetailDto
        {
            BandScore = avgBandScore,
            OverallFeedback = overallFeedback,
            Strengths = allStrengths,
            Weaknesses = allWeaknesses,
            SentenceAnalysis = allSentenceAnalyses.Select(s => new SentenceLevelAnalysisDto
            {
                Position = FindSentencePosition(essayText, s.OriginalSentence),
                OriginalSentence = s.OriginalSentence,
                ImprovedSentence = s.ImprovedSentence,
                Issues = s.Issues,
                Improvements = s.Improvements,
                Explanation = s.Explanation,
                    QualityScore = CalculateQualityScore(s.Issues, s.Improvements),
                    ParaphraseSuggestions = s.ParaphraseSuggestions.Select(p => new ParaphraseSuggestionDto
                    {
                        OriginalPhrase = p.OriginalPhrase,
                        SuggestedPhrase = p.SuggestedPhrase,
                        Explanation = p.Explanation,
                        AlternativeOptions = new List<string>()
                    }).ToList(),
                    WordChoiceErrors = s.WordChoiceErrors.Select(w => new WordChoiceErrorDto
                    {
                        IncorrectWord = w.IncorrectWord,
                        CorrectWord = w.CorrectWord,
                        ErrorType = "Word Choice",
                        Explanation = w.Explanation,
                        AdditionalOptions = new List<string>()
                    }).ToList(),
                    CollocationImprovements = s.CollocationImprovements.Select(c => new CollocationImprovementDto
                    {
                        WeakCollocation = c.WeakCollocation,
                        StrongCollocation = c.StrongCollocation,
                        Explanation = c.Explanation,
                        RelatedCollocations = new List<string>()
                    }).ToList()
            }).ToList(),
            VocabularyStats = vocabStats != null ? new VocabularyRangeStatsDto
            {
                TotalWords = vocabStats.TotalWords,
                UniqueWords = vocabStats.UniqueWords,
                AcademicWords = 0, // Not available in simplified structure
                LessCommonWords = 0, // Not available in simplified structure
                LexicalDensity = vocabStats.LexicalDensity,
                TopicSpecificVocabulary = vocabStats.TopicSpecificVocabulary,
                HighBandWords = new List<string>() // Not available in simplified structure
            } : null
        };
    }
    
    /// <summary>
    /// Perform detailed grammar analysis with sentence chunking
    /// </summary>
    private async Task<GrammarDetailDto> AnalyzeDetailedGrammarAsync(
        string essay,
        string essayPrompt,
        string language,
        int sentencesPerChunk,
        CancellationToken ct)
    {
        _logger.LogInformation("Starting detailed grammar analysis with {ChunkSize} sentences per chunk", sentencesPerChunk);
        
        // Split essay into chunks
        var chunks = TextHelper.ChunkTextBySentences(essay, sentencesPerChunk);
        
        _logger.LogInformation("Essay split into {ChunkCount} chunks for grammar analysis", chunks.Count);
        
        // Analyze each chunk in parallel
        var chunkTasks = chunks.Select(chunk => 
            AnalyzeGrammarChunkAsync(chunk, essay, essayPrompt, language, ct)
        ).ToList();
        
        var chunkResults = await Task.WhenAll(chunkTasks);
        
        // Merge all chunk results
        var mergedResult = MergeGrammarChunkResults(chunkResults, essay);
        
        _logger.LogInformation("Detailed grammar analysis completed. Found {SentenceCount} sentence analyses",
            mergedResult.SentenceAnalysis.Count());
        
        return mergedResult;
    }
    
    /// <summary>
    /// Analyze a single chunk of text for grammar
    /// </summary>
    private async Task<GrammarAnalysisResult> AnalyzeGrammarChunkAsync(
        string chunk,
        string fullEssay,
        string essayPrompt,
        string language,
        CancellationToken ct)
    {
        var prompt = _prompts.DetailedGrammarAnalysis
            .Replace("{chunk}", chunk)
            .Replace("{essay}", fullEssay)
            .Replace("{prompt}", essayPrompt)
            .Replace("{language}", language);
        
        try
        {
            var result = await _geminiClient.GenerateContentAsync<GrammarAnalysisResult>(prompt, null, ct);
            return result;
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to analyze grammar chunk: {Chunk}", chunk.Substring(0, Math.Min(50, chunk.Length)));
            
            // Return empty result on failure
            return new GrammarAnalysisResult
            {
                BandScore = 0,
                OverallFeedback = "Grammar analysis failed for this chunk",
                Strengths = new List<string>(),
                Weaknesses = new List<string>(),
                SentenceAnalysis = new List<SentenceGrammarAnalysis>()
            };
        }
    }
    
    /// <summary>
    /// Merge multiple grammar chunk analysis results into one comprehensive result
    /// </summary>
    private GrammarDetailDto MergeGrammarChunkResults(GrammarAnalysisResult[] chunkResults, string essayText)
    {
        var validResults = chunkResults.Where(r => r.BandScore > 0).ToList();
        
        if (!validResults.Any())
        {
            return new GrammarDetailDto
            {
                BandScore = 0,
                OverallFeedback = "Unable to complete detailed grammar analysis",
                Strengths = new List<string>(),
                Weaknesses = new List<string>()
            };
        }
        
        // Merge all analyses first
        var allSentenceAnalyses = validResults.SelectMany(r => r.SentenceAnalysis).ToList();
        
        // Calculate average band score from sentence accuracy scores
        var allAccuracyScores = allSentenceAnalyses.Select(s => CalculateAccuracyScore(s.ErrorsFound, s.CorrectionsApplied)).ToList();
        var avgBandScore = allAccuracyScores.Any() ? allAccuracyScores.Average() : 0;
        var allGrammarErrors = allSentenceAnalyses.SelectMany(r => r.GrammarErrors).ToList();
        var allStructureImprovements = allSentenceAnalyses.SelectMany(r => r.StructureImprovements).ToList();
        var allPunctuationErrors = allSentenceAnalyses.SelectMany(r => r.PunctuationErrors).ToList();
        var allStrengths = validResults.SelectMany(r => r.Strengths).Distinct().ToList();
        var allWeaknesses = validResults.SelectMany(r => r.Weaknesses).Distinct().ToList();
        
        // Build overall feedback
        var overallFeedback = $"Detailed grammar analysis completed across {chunkResults.Length} text segments. " +
                             $"Average grammatical quality: Band {avgBandScore:F1}. " +
                             $"Found {allSentenceAnalyses.Count} sentences analyzed.";
        
        // Get grammar stats from the last chunk that has them
        var grammarStats = validResults
            .Select(r => r.GrammarStats)
            .FirstOrDefault(g => g != null);
        
        return new GrammarDetailDto
        {
            BandScore = avgBandScore,
            OverallFeedback = overallFeedback,
            Strengths = allStrengths,
            Weaknesses = allWeaknesses,
            SentenceAnalysis = allSentenceAnalyses.Select(s => new SentenceGrammarAnalysisDto
            {
                Position = FindSentencePosition(essayText, s.OriginalSentence),
                OriginalSentence = s.OriginalSentence,
                CorrectedSentence = s.CorrectedSentence,
                ErrorsFound = s.ErrorsFound,
                CorrectionsApplied = s.CorrectionsApplied,
                Explanation = s.Explanation,
                ComplexityScore = CalculateComplexityScore(s.ErrorsFound, s.CorrectionsApplied),
                AccuracyScore = CalculateAccuracyScore(s.ErrorsFound, s.CorrectionsApplied),
                GrammarErrors = s.GrammarErrors.Select(g => new GrammarErrorDto
                {
                    ErrorType = g.ErrorType,
                    IncorrectForm = g.IncorrectForm,
                    CorrectForm = g.CorrectForm,
                    OriginalSentence = g.OriginalSentence,
                    CorrectedSentence = g.CorrectedSentence,
                    Explanation = g.Explanation,
                    Rule = g.Rule,
                    AdditionalExamples = g.AdditionalExamples
                }).ToList(),
                PunctuationErrors = s.PunctuationErrors.Select(p => new PunctuationErrorDto
                {
                    ErrorType = p.ErrorType,
                    IncorrectPunctuation = p.IncorrectPunctuation,
                    CorrectPunctuation = p.CorrectPunctuation,
                    OriginalSentence = p.OriginalSentence,
                    CorrectedSentence = p.CorrectedSentence,
                    Explanation = p.Explanation,
                    Rule = p.Rule
                }).ToList(),
                StructureImprovements = s.StructureImprovements.Select(si => new StructureImprovementDto
                {
                    SimpleStructure = si.SimpleStructure,
                    ImprovedStructure = si.ImprovedStructure,
                    OriginalSentence = si.OriginalSentence,
                    ImprovedSentence = si.ImprovedSentence,
                    ImprovementType = si.ImprovementType,
                    Explanation = si.Explanation,
                    BandLevel = si.BandLevel,
                    AlternativeStructures = si.AlternativeStructures
                }).ToList()
            }).ToList(),
            GrammarStats = grammarStats != null ? new GrammarStatsDto
            {
                TotalSentences = grammarStats.TotalSentences,
                SimpleSentences = grammarStats.SimpleSentences,
                CompoundSentences = grammarStats.CompoundSentences,
                ComplexSentences = grammarStats.ComplexSentences,
                CompoundComplexSentences = grammarStats.CompoundComplexSentences,
                TotalErrors = grammarStats.TotalErrors,
                ErrorRate = grammarStats.ErrorRate,
                AverageSentenceLength = grammarStats.AverageSentenceLength,
                StructureTypes = grammarStats.StructureTypes,
                TenseVariety = grammarStats.TenseVariety
            } : null
        };
    }
    
    /// <summary>
    /// Analyze detailed Task Response for the entire essay by chunking
    /// </summary>
    private async Task<TaskResponseDetailDto> AnalyzeDetailedTaskResponseAsync(
        string prompt, 
        string essay, 
        string language, 
        int sentencesPerChunk, 
        CancellationToken ct)
    {
        var chunks = TextHelper.ChunkTextBySentences(essay, sentencesPerChunk);
        _logger.LogInformation($"Processing Task Response analysis in {chunks.Count} chunks");
        
        var tasks = chunks.Select(chunk => AnalyzeTaskResponseChunkAsync(prompt, essay, chunk, language, ct));
        var results = await Task.WhenAll(tasks);
        
        var validResults = results.Where(r => r != null).Cast<TaskResponseAnalysisResult>().ToList();
        _logger.LogInformation($"Task Response analysis completed. Valid chunks: {validResults.Count}/{results.Length}");
        
        return MergeTaskResponseChunkResults(validResults);
    }
    
    /// <summary>
    /// Analyze a single chunk for Task Response
    /// </summary>
    private async Task<TaskResponseAnalysisResult?> AnalyzeTaskResponseChunkAsync(
        string prompt, 
        string essay, 
        string chunk, 
        string language, 
        CancellationToken ct)
    {
        try
        {
            var taskResponsePrompt = _prompts.DetailedTaskResponseAnalysis
                .Replace("{prompt}", prompt)
                .Replace("{chunk}", chunk)
                .Replace("{essay}", essay)
                .Replace("{language}", language);
            
            var result = await _geminiClient.GenerateContentAsync<TaskResponseAnalysisResult>(taskResponsePrompt, null, ct);
            
            return result;
        }
        catch (JsonException ex)
        {
            _logger.LogError(ex, "JSON parsing error in Task Response chunk analysis. Response: {Response}", 
                ex.Data.Contains("Response") ? ex.Data["Response"] : "N/A");
            return null;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error analyzing Task Response chunk");
            return null;
        }
    }
    
    /// <summary>
    /// Merge results from multiple Task Response chunks
    /// </summary>
    private TaskResponseDetailDto MergeTaskResponseChunkResults(List<TaskResponseAnalysisResult> results)
    {
        if (!results.Any())
        {
            return new TaskResponseDetailDto();
        }
        
        // Calculate average band score
        var avgBandScore = (decimal)results.Average(r => r.BandScore);
        
        // Combine feedback
        var overallFeedback = string.Join(" ", results.Select(r => r.OverallFeedback).Where(f => !string.IsNullOrEmpty(f)));
        
        // Merge all lists
        var allStrengths = results.SelectMany(r => r.Strengths).Distinct().ToList();
        var allWeaknesses = results.SelectMany(r => r.Weaknesses).Distinct().ToList();
        var allTaskAddressing = results.SelectMany(r => r.TaskAddressing).ToList();
        var allPositionAnalysis = results.SelectMany(r => r.PositionAnalysis).ToList();
        var allIdeaDevelopment = results.SelectMany(r => r.IdeaDevelopment).ToList();
        var allExampleSupport = results.SelectMany(r => r.ExampleSupport).ToList();
        var allArgumentEnhancement = results.SelectMany(r => r.ArgumentEnhancement).ToList();
        
        // Get task response stats from the last chunk that has them
        var taskResponseStats = results
            .Select(r => r.TaskResponseStats)
            .FirstOrDefault(s => s != null);
        
        return new TaskResponseDetailDto
        {
            BandScore = avgBandScore,
            OverallFeedback = overallFeedback,
            Strengths = allStrengths,
            Weaknesses = allWeaknesses,
            TaskAddressing = allTaskAddressing.Select(t => new TaskAddressingAnalysisDto
            {
                TaskPart = t.TaskPart,
                StudentResponse = t.StudentResponse,
                AddressingQuality = t.AddressingQuality,
                OriginalSentence = t.OriginalSentence,
                ImprovedSentence = t.ImprovedSentence,
                Explanation = t.Explanation,
                RelevanceScore = (decimal)t.RelevanceScore,
                SuggestionForImprovement = t.SuggestionForImprovement
            }).ToList(),
            PositionAnalysis = allPositionAnalysis.Select(p => new PositionAnalysisDto
            {
                PositionStatement = p.PositionStatement,
                ClarityLevel = p.ClarityLevel,
                ConsistencyThroughout = p.ConsistencyThroughout,
                OriginalSentence = p.OriginalSentence,
                ImprovedSentence = p.ImprovedSentence,
                Explanation = p.Explanation,
                PositionScore = (decimal)p.PositionScore,
                ImprovementSuggestions = p.ImprovementSuggestions
            }).ToList(),
            IdeaDevelopment = allIdeaDevelopment.Select(i => new IdeaDevelopmentDto
            {
                MainIdea = i.MainIdea,
                DevelopmentLevel = i.DevelopmentLevel,
                SupportingDetails = i.SupportingDetails,
                OriginalSentence = i.OriginalSentence,
                ImprovedSentence = i.ImprovedSentence,
                Explanation = i.Explanation,
                DevelopmentScore = (decimal)i.DevelopmentScore,
                SuggestedEnhancements = i.SuggestedEnhancements
            }).ToList(),
            ExampleSupport = allExampleSupport.Select(e => new ExampleSupportDto
            {
                ExampleType = e.ExampleType,
                ExampleContent = e.ExampleContent,
                RelevanceToArgument = e.RelevanceToArgument,
                OriginalSentence = e.OriginalSentence,
                ImprovedSentence = e.ImprovedSentence,
                Explanation = e.Explanation,
                EffectivenessScore = (decimal)e.EffectivenessScore,
                AlternativeExamples = e.AlternativeExamples
            }).ToList(),
            ArgumentEnhancement = allArgumentEnhancement.Select(a => new ArgumentEnhancementDto
            {
                EssayPart = a.EssayPart,
                OriginalContent = a.OriginalContent,
                EnhancedContent = a.EnhancedContent,
                ArgumentStrength = a.ArgumentStrength,
                IssuesIdentified = a.IssuesIdentified,
                Improvements = a.Improvements,
                Explanation = a.Explanation,
                StrengthScore = (decimal)a.StrengthScore,
                SuggestedTechniques = a.SuggestedTechniques,
                AlternativeApproaches = a.AlternativeApproaches
            }).ToList(),
            TaskResponseStats = taskResponseStats != null ? new TaskResponseStatsDto
            {
                TotalTaskParts = taskResponseStats.TotalTaskParts,
                AddressedTaskParts = taskResponseStats.AddressedTaskParts,
                TaskCompletionRate = (decimal)taskResponseStats.TaskCompletionRate,
                MainIdeasCount = taskResponseStats.MainIdeasCount,
                SupportingExamplesCount = taskResponseStats.SupportingExamplesCount,
                PositionConsistency = taskResponseStats.PositionConsistency,
                ArgumentStrength = taskResponseStats.ArgumentStrength,
                OverallTaskAchievement = taskResponseStats.OverallTaskAchievement
            } : new TaskResponseStatsDto()
        };
    }
    
    /// <summary>
    /// Analyze detailed Coherence & Cohesion by splitting essay into chunks
    /// </summary>
    private async Task<CoherenceDetailDto> AnalyzeDetailedCoherenceAsync(
        string prompt, 
        string essay, 
        string language, 
        int sentencesPerChunk, 
        CancellationToken ct)
    {
        var chunks = TextHelper.ChunkTextBySentences(essay, sentencesPerChunk);
        _logger.LogInformation($"Processing Coherence & Cohesion analysis in {chunks.Count} chunks");

        var tasks = chunks.Select(chunk => AnalyzeCoherenceChunkAsync(prompt, essay, chunk, language, ct));
        var results = await Task.WhenAll(tasks);

        var validResults = results.Where(r => r != null).Cast<CoherenceAnalysisResult>().ToList();
        _logger.LogInformation($"Coherence & Cohesion analysis completed. Valid chunks: {validResults.Count}/{results.Length}");

        return MergeCoherenceChunkResults(validResults);
    }

    /// <summary>
    /// Analyze a single chunk for Coherence & Cohesion
    /// </summary>
    private async Task<CoherenceAnalysisResult?> AnalyzeCoherenceChunkAsync(
        string prompt, 
        string essay, 
        string chunk, 
        string language, 
        CancellationToken ct)
    {
        try
        {
            var coherencePrompt = _prompts.DetailedCoherenceAnalysis
                .Replace("{prompt}", prompt)
                .Replace("{chunk}", chunk)
                .Replace("{essay}", essay)
                .Replace("{language}", language);
            
            var result = await _geminiClient.GenerateContentAsync<CoherenceAnalysisResult>(coherencePrompt, null, ct);
            
            return result;
        }
        catch (JsonException ex)
        {
            _logger.LogError(ex, "JSON parsing error in Coherence & Cohesion chunk analysis. Response: {Response}", 
                ex.Data.Contains("Response") ? ex.Data["Response"] : "N/A");
            return null;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error analyzing Coherence & Cohesion chunk");
            return null;
        }
    }

    /// <summary>
    /// Merge results from multiple Coherence & Cohesion chunks
    /// </summary>
    private CoherenceDetailDto MergeCoherenceChunkResults(List<CoherenceAnalysisResult> results)
    {
        if (!results.Any())
        {
            return new CoherenceDetailDto
            {
                BandScore = 0,
                OverallFeedback = "No valid analysis results found"
            };
        }

        var allParagraphStructure = results.SelectMany(r => r.ParagraphStructure).ToList();
        var allCohesiveDevices = results.SelectMany(r => r.CohesiveDevices).ToList();
        var allLogicalFlow = results.SelectMany(r => r.LogicalFlow).ToList();
        var allReferencing = results.SelectMany(r => r.Referencing).ToList();
        var allStrengths = results.SelectMany(r => r.Strengths).Distinct().ToList();
        var allWeaknesses = results.SelectMany(r => r.Weaknesses).Distinct().ToList();

        var averageBandScore = results.Average(r => r.BandScore);
        var combinedFeedback = string.Join(" ", results.Select(r => r.OverallFeedback));

        // Get the most comprehensive stats (usually from the largest chunk)
        var coherenceStats = results
            .OrderByDescending(r => r.CoherenceStats.TotalParagraphs)
            .FirstOrDefault()?.CoherenceStats;

        return new CoherenceDetailDto
        {
            BandScore = (decimal)averageBandScore,
            OverallFeedback = combinedFeedback,
            Strengths = allStrengths,
            Weaknesses = allWeaknesses,
            ParagraphStructure = allParagraphStructure.Select(p => new ParagraphStructureAnalysisDto
            {
                ParagraphType = p.ParagraphType,
                OriginalStructure = p.OriginalStructure,
                ImprovedStructure = p.ImprovedStructure,
                StructureQuality = p.StructureQuality,
                IssuesFound = p.IssuesFound,
                Improvements = p.Improvements,
                Explanation = p.Explanation,
                StructureScore = (decimal)p.StructureScore,
                SuggestedImprovements = p.SuggestedImprovements
            }).ToList(),
            CohesiveDevices = allCohesiveDevices.Select(c => new CohesiveDeviceAnalysisDto
            {
                DeviceType = c.DeviceType,
                OriginalUsage = c.OriginalUsage,
                ImprovedUsage = c.ImprovedUsage,
                OriginalSentence = c.OriginalSentence,
                ImprovedSentence = c.ImprovedSentence,
                EffectivenessLevel = c.EffectivenessLevel,
                Explanation = c.Explanation,
                EffectivenessScore = (decimal)c.EffectivenessScore,
                AlternativeDevices = c.AlternativeDevices
            }).ToList(),
            LogicalFlow = allLogicalFlow.Select(l => new LogicalFlowAnalysisDto
            {
                FlowType = l.FlowType,
                OriginalFlow = l.OriginalFlow,
                ImprovedFlow = l.ImprovedFlow,
                FlowQuality = l.FlowQuality,
                IssuesIdentified = l.IssuesIdentified,
                Improvements = l.Improvements,
                Explanation = l.Explanation,
                FlowScore = (decimal)l.FlowScore,
                SuggestedTransitions = l.SuggestedTransitions
            }).ToList(),
            Referencing = allReferencing.Select(r => new ReferencingAnalysisDto
            {
                ReferenceType = r.ReferenceType,
                OriginalReference = r.OriginalReference,
                ImprovedReference = r.ImprovedReference,
                OriginalSentence = r.OriginalSentence,
                ImprovedSentence = r.ImprovedSentence,
                ClarityLevel = r.ClarityLevel,
                Explanation = r.Explanation,
                ClarityScore = (decimal)r.ClarityScore,
                AlternativeReferences = r.AlternativeReferences
            }).ToList(),
            CoherenceStats = coherenceStats != null ? new CoherenceStatsDto
            {
                TotalParagraphs = coherenceStats.TotalParagraphs,
                CohesiveDevicesCount = coherenceStats.CohesiveDevicesCount,
                LinkingWordsCount = coherenceStats.LinkingWordsCount,
                PronounReferencesCount = coherenceStats.PronounReferencesCount,
                OverallCoherenceScore = (decimal)coherenceStats.OverallCoherenceScore,
                ParagraphTransitionQuality = coherenceStats.ParagraphTransitionQuality,
                LogicalProgressionQuality = coherenceStats.LogicalProgressionQuality,
                CohesiveDeviceVariety = coherenceStats.CohesiveDeviceVariety
            } : new CoherenceStatsDto()
        };
    }
    
    /// <summary>
    /// Get segment analysis with flexible JSON parsing
    /// </summary>
    private async Task<SegmentAnalysisResult> GetSegmentAnalysisAsync(string prompt, CancellationToken ct)
    {
        try
        {
            // First try to get as SegmentAnalysisResult (expected format: {"segments": [...]})
            return await _geminiClient.GenerateContentAsync<SegmentAnalysisResult>(prompt, null, ct);
        }
        catch (JsonException)
        {
            try
            {
                // If that fails, try to get as array directly and wrap it
                var segmentItems = await _geminiClient.GenerateContentAsync<List<SegmentItem>>(prompt, null, ct);
                return new SegmentAnalysisResult { Segments = segmentItems };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to parse segment analysis response in both formats");
                return new SegmentAnalysisResult { Segments = new List<SegmentItem>() };
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to get segment analysis");
            return new SegmentAnalysisResult { Segments = new List<SegmentItem>() };
        }
    }
    
    /// <summary>
    /// Get standardized language name from enum
    /// </summary>
    private static string GetLanguageName(FeedbackLanguage language)
    {
        return language == FeedbackLanguage.English ? "English" : "Vietnamese";
    }
    
    /// <summary>
    /// Get standardized language name from string (for backward compatibility)
    /// </summary>
    private static string GetLanguageName(string language)
    {
        var lang = language.ToLowerInvariant().Trim();
        
        // Check for numeric values first
        if (lang == "1")
        {
            return "English";
        }
        if (lang == "2")
        {
            return "Vietnamese";
        }
        
        // Fallback to text variations for backward compatibility
        if (lang == "vi" || lang == "vietnamese" || lang == "vn" || lang == "vietnam")
        {
            return "Vietnamese";
        }
        
        // Default to English
        return "English";
    }
    
    /// <summary>
    /// Find position of sentence in essay text
    /// </summary>
    private PositionDto FindSentencePosition(string essayText, string sentence)
    {
        if (string.IsNullOrEmpty(essayText) || string.IsNullOrEmpty(sentence))
        {
            return new PositionDto
            {
                Start = 0,
                End = sentence?.Length ?? 0,
                Text = sentence ?? ""
            };
        }
        
        // Clean both texts for better matching
        var cleanEssay = CleanTextForMatching(essayText);
        var cleanSentence = CleanTextForMatching(sentence);
        
        // Try exact match first
        var index = cleanEssay.IndexOf(cleanSentence, StringComparison.OrdinalIgnoreCase);
        
        if (index >= 0)
        {
            // Map back to original text positions
            var originalStart = MapCleanPositionToOriginal(essayText, index);
            var originalEnd = MapCleanPositionToOriginal(essayText, index + cleanSentence.Length);
            
            return new PositionDto
            {
                Start = originalStart,
                End = originalEnd,
                Text = sentence
            };
        }
        
        // If exact match fails, try similarity matching
        var sentences = essayText.Split(new[] { '.', '!', '?' }, StringSplitOptions.RemoveEmptyEntries);
        var bestMatch = sentences
            .Select((s, i) => new { Sentence = s.Trim(), Index = i, Similarity = CalculateSimilarity(s.Trim(), sentence) })
            .OrderByDescending(x => x.Similarity)
            .FirstOrDefault();
        
        if (bestMatch != null && bestMatch.Similarity > 0.7)
        {
            var sentenceStart = essayText.IndexOf(bestMatch.Sentence, StringComparison.OrdinalIgnoreCase);
            if (sentenceStart >= 0)
            {
                return new PositionDto
                {
                    Start = sentenceStart,
                    End = sentenceStart + bestMatch.Sentence.Length,
                    Text = sentence
                };
            }
        }
        
        // Fallback to default position
        return new PositionDto
        {
            Start = 0,
            End = sentence.Length,
            Text = sentence
        };
    }
    
    /// <summary>
    /// Clean text for matching by removing punctuation and extra spaces
    /// </summary>
    private string CleanTextForMatching(string text)
    {
        if (string.IsNullOrEmpty(text)) return string.Empty;
        
        // Remove punctuation and normalize spaces
        var cleaned = System.Text.RegularExpressions.Regex.Replace(text, @"[^\w\s]", "");
        cleaned = System.Text.RegularExpressions.Regex.Replace(cleaned, @"\s+", " ");
        
        return cleaned.Trim().ToLowerInvariant();
    }
    
    /// <summary>
    /// Map position from cleaned text back to original text
    /// </summary>
    private int MapCleanPositionToOriginal(string originalText, int cleanPosition)
    {
        if (cleanPosition <= 0) return 0;
        if (cleanPosition >= originalText.Length) return originalText.Length;
        
        // Simple approximation - in real implementation, you'd need more sophisticated mapping
        var ratio = (double)cleanPosition / CleanTextForMatching(originalText).Length;
        return Math.Min((int)(ratio * originalText.Length), originalText.Length);
    }
    
    /// <summary>
    /// Calculate similarity between two strings
    /// </summary>
    private double CalculateSimilarity(string text1, string text2)
    {
        if (string.IsNullOrEmpty(text1) || string.IsNullOrEmpty(text2)) return 0;
        
        var words1 = text1.ToLowerInvariant().Split(' ', StringSplitOptions.RemoveEmptyEntries);
        var words2 = text2.ToLowerInvariant().Split(' ', StringSplitOptions.RemoveEmptyEntries);
        
        var commonWords = words1.Intersect(words2).Count();
        var totalWords = Math.Max(words1.Length, words2.Length);
        
        return totalWords > 0 ? (double)commonWords / totalWords : 0;
    }
    
    /// <summary>
    /// Call legacy grading logic với parallel processing tối ưu
    /// </summary>
    private async Task<GradingResponse?> CallLegacyGradingLogic(GradeEssayRequest request, string essayContent, CancellationToken ct)
    {
        try
        {
            var languageName = GetLanguageName(request.Language);
            
            // Build prompts for each criteria from config
            var trPrompt = BuildPromptFromTemplate(_prompts.TaskResponse, request.Prompt, essayContent, languageName);
            var ccPrompt = BuildPromptFromTemplate(_prompts.CoherenceCohesion, request.Prompt, essayContent, languageName);
            var lrPrompt = BuildPromptFromTemplate(_prompts.LexicalResource, request.Prompt, essayContent, languageName);
            var graPrompt = BuildPromptFromTemplate(_prompts.GrammaticalRangeAccuracy, request.Prompt, essayContent, languageName);
            
            // Start ALL tasks in parallel - including detailed analyses
            var allTasks = new List<Task>();
            
            // Core 4 criteria
            var taskResponse = _geminiClient.GenerateContentAsync<CriteriaResult>(trPrompt, null, ct);
            var coherenceCohesion = _geminiClient.GenerateContentAsync<CriteriaResult>(ccPrompt, null, ct);
            var lexicalResource = _geminiClient.GenerateContentAsync<CriteriaResult>(lrPrompt, null, ct);
            var grammarAccuracy = _geminiClient.GenerateContentAsync<CriteriaResult>(graPrompt, null, ct);
            
            allTasks.AddRange(new[] { taskResponse, coherenceCohesion, lexicalResource, grammarAccuracy });
            
            // Optional detailed analyses - run in parallel with core criteria
            Task<LexicalResourceDetailDto>? lexicalDetailTask = null;
            if (request.IncludeDetailedLexicalAnalysis)
            {
                lexicalDetailTask = AnalyzeDetailedLexicalResourceAsync(essayContent, request.Prompt, languageName, request.SentencesPerChunk, ct);
                allTasks.Add(lexicalDetailTask);
            }
            
            Task<GrammarDetailDto>? grammarDetailTask = null;
            if (request.IncludeDetailedGrammarAnalysis)
            {
                grammarDetailTask = AnalyzeDetailedGrammarAsync(essayContent, request.Prompt, languageName, request.SentencesPerChunk, ct);
                allTasks.Add(grammarDetailTask);
            }
            
            Task<TaskResponseDetailDto>? taskResponseDetailTask = null;
            if (request.IncludeDetailedTaskResponseAnalysis)
            {
                taskResponseDetailTask = AnalyzeDetailedTaskResponseAsync(request.Prompt, essayContent, languageName, request.SentencesPerChunk, ct);
                allTasks.Add(taskResponseDetailTask);
            }
            
            Task<CoherenceDetailDto>? coherenceDetailTask = null;
            if (request.IncludeDetailedCoherenceAnalysis)
            {
                coherenceDetailTask = AnalyzeDetailedCoherenceAsync(request.Prompt, essayContent, languageName, request.SentencesPerChunk, ct);
                allTasks.Add(coherenceDetailTask);
            }
            
            // Wait for ALL tasks to complete
            await Task.WhenAll(allTasks);
            
            var trResult = await taskResponse;
            var ccResult = await coherenceCohesion;
            var lrResult = await lexicalResource;
            var graResult = await grammarAccuracy;
            
            // Calculate overall score
            var overall = ((trResult.BandScore + ccResult.BandScore + 
                           lrResult.BandScore + graResult.BandScore) / 4).RoundToBandScore();
            
            // Get detailed analyses from completed tasks
            LexicalResourceDetailDto? lexicalDetail = null;
            if (lexicalDetailTask != null)
            {
                try
                {
                    lexicalDetail = await lexicalDetailTask;
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex, "Failed to get detailed lexical analysis in legacy logic");
                }
            }
            
            GrammarDetailDto? grammarDetail = null;
            if (grammarDetailTask != null)
            {
                try
                {
                    grammarDetail = await grammarDetailTask;
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex, "Failed to get detailed grammar analysis in legacy logic");
                }
            }
            
            TaskResponseDetailDto? taskResponseDetail = null;
            if (taskResponseDetailTask != null)
            {
                try
                {
                    taskResponseDetail = await taskResponseDetailTask;
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex, "Failed to get detailed Task Response analysis in legacy logic");
                }
            }
            
            CoherenceDetailDto? coherenceDetail = null;
            if (coherenceDetailTask != null)
            {
                try
                {
                    coherenceDetail = await coherenceDetailTask;
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex, "Failed to get detailed Coherence analysis in legacy logic");
                }
            }
            
            // Build response
            return new GradingResponse
            {
                Scores = new ScoresDto
                {
                    TaskResponse = trResult.BandScore,
                    CoherenceCohesion = ccResult.BandScore,
                    LexicalResource = lrResult.BandScore,
                    GrammarAccuracy = graResult.BandScore,
                    Overall = overall
                },
                Feedbacks = new List<FeedbackDto>
                {
                    MapToFeedbackDto(trResult, "task-response", "Task Response"),
                    MapToFeedbackDto(ccResult, "coherence-cohesion", "Coherence & Cohesion"),
                    MapToFeedbackDto(lrResult, "lexical-resource", "Lexical Resource"),
                    MapToFeedbackDto(graResult, "grammar-accuracy", "Grammatical Range & Accuracy")
                },
                LexicalResourceDetail = lexicalDetail,
                GrammarDetail = grammarDetail,
                TaskResponseDetail = taskResponseDetail,
                CoherenceDetail = coherenceDetail,
                ProcessingTime = "0s" // Will be updated by caller
            };
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error in CallLegacyGradingLogic");
            return null;
        }
    }
    
}

