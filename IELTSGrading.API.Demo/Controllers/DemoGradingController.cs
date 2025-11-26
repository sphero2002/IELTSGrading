using System.Collections.Generic;
using System.Linq;
using IELTSGrading.AI.Core.Exceptions;
using IELTSGrading.AI.Core.Models;
using IELTSGrading.Core.Models.Enums;
using IELTSGrading.Core.Models.Requests;
using IELTSGrading.Shared.Helpers;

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
    private readonly GradingResultStorageService _storageService;

    public DemoGradingController(
        IGeminiClient geminiClient,
        ILogger<DemoGradingController> logger,
        IOptions<IELTSPromptsOptions> prompts,
        GradingResponseMappingService mappingService,
        GradingResultStorageService storageService)
    {
        _geminiClient = geminiClient;
        _logger = logger;
        _prompts = prompts.Value;
        _mappingService = mappingService;
        _storageService = storageService;
    }

    /// <summary>
    /// Grade IELTS Writing Task 1 (essay + image/diagram)
    /// </summary>
    [HttpPost("grade-essay-task1-v2")]
    [Consumes("multipart/form-data")]
    [ProducesResponseType(typeof(GradingResponseV2), 200)]
    [ProducesResponseType(typeof(ErrorResponse), 400)]
    [ProducesResponseType(typeof(ErrorResponse), 500)]
    public async Task<IActionResult> GradeEssayTask1V2(
        [FromForm] GradeEssayTask1Request request,
        CancellationToken ct)
    {
        var sw = Stopwatch.StartNew();

        try
        {
            _logger.LogInformation("Starting GradeEssayTask1V2 with image support");

            if (!FileHelper.IsValidTextFile(request.EssayFile, out var essayError))
            {
                return BadRequest(new ErrorResponse
                {
                    Error = "ValidationError",
                    Message = essayError!,
                    TraceId = HttpContext.TraceIdentifier
                });
            }

            if (request.Images == null || request.Images.Count == 0)
            {
                return BadRequest(new ErrorResponse
                {
                    Error = "ValidationError",
                    Message = "At least one image is required for Writing Task 1.",
                    TraceId = HttpContext.TraceIdentifier
                });
            }

            var imageInputs = new List<GeminiInputFile>();
            var filesToSave = new List<FileSaveDescriptor>();

            foreach (var image in request.Images)
            {
                if (!FileHelper.IsValidImageFile(image, out var imageError))
                {
                    return BadRequest(new ErrorResponse
                    {
                        Error = "ValidationError",
                        Message = imageError!,
                        TraceId = HttpContext.TraceIdentifier
                    });
                }

                var imageBytes = await FileHelper.ReadFileBytesAsync(image, ct);
                var mimeType = string.IsNullOrWhiteSpace(image.ContentType)
                    ? "image/png"
                    : image.ContentType;

                imageInputs.Add(new GeminiInputFile
                {
                    Data = imageBytes,
                    MimeType = mimeType,
                    FileName = image.FileName
                });

                filesToSave.Add(new FileSaveDescriptor
                {
                    Data = imageBytes,
                    FileName = image.FileName,
                    ContentType = mimeType
                });
            }

            var essayContent = await FileHelper.ReadTextFileAsync(request.EssayFile, ct);

            _logger.LogInformation("Processing Task 1 essay: {WordCount} words, Images: {ImageCount}",
                essayContent.GetWordCount(), imageInputs.Count);

            var legacyResult = await CallLegacyGradingLogic(request, essayContent, ct, imageInputs);

            if (legacyResult == null)
            {
                return StatusCode(500, new ErrorResponse
                {
                    Error = "GradingError",
                    Message = "Failed to get grading results from AI",
                    TraceId = HttpContext.TraceIdentifier
                });
            }

            var responseV2 = _mappingService.MapToV2(legacyResult, essayContent, request.Prompt);

            sw.Stop();
            responseV2.ProcessingTime = $"{sw.Elapsed.TotalSeconds:F1}s";

            try
            {
                var saveResult = await _storageService.SaveGradingResultAsync(
                    responseV2,
                    "writing-task-1",
                    filesToSave);

                responseV2.ImageUrls = saveResult.AssetRelativePaths;
                _logger.LogInformation("Task 1 grading result saved with ID: {Id}", saveResult.Id);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Failed to save Task 1 grading result to file, but continuing with response");
            }

            return Ok(responseV2);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error in GradeEssayTask1V2");
            return StatusCode(500, new ErrorResponse
            {
                Error = "GradingTask1Error",
                Message = "An error occurred while grading the essay with Task 1 format",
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
            var responseV2 = _mappingService.MapToV2(legacyResult, essayContent, request.Prompt);

            sw.Stop();
            responseV2.ProcessingTime = $"{sw.Elapsed.TotalSeconds:F1}s";

            _logger.LogInformation("Essay V2 graded successfully in {Time}s. Overall: {Score}, Total Issues: {Issues}",
                sw.Elapsed.TotalSeconds,
                responseV2.Overall.Scores.Overall,
                responseV2.Overall.Stats.TotalIssues);

            // Lưu JSON response vào file
            try
            {
                var saveResult = await _storageService.SaveGradingResultAsync(
                    responseV2,
                    "writing-task-2");
                responseV2.ImageUrls = saveResult.AssetRelativePaths;
                _logger.LogInformation("Grading result saved with ID: {Id}", saveResult.Id);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Failed to save grading result to file, but continuing with response");
            }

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

            var languageName = Util.GetLanguageName(request.Language);

            // Get prompt template based on criteria
            var promptTemplate = criteria.ToLower() switch
            {
                "task response" => _prompts.TaskResponse,
                "coherence & cohesion" or "coherence cohesion" => _prompts.CoherenceCohesion,
                "lexical resource" => _prompts.LexicalResource,
                "grammatical range & accuracy" or "grammatical range accuracy" or "grammar" => _prompts.GrammaticalRangeAccuracy,
                _ => _prompts.TaskResponse // Default
            };

            var prompt = Util.BuildPromptFromTemplate(promptTemplate, request.Prompt, essay, languageName);

            // Call Gemini
            var result = await _geminiClient.GenerateContentAsync<CriteriaResult>(
                prompt,
                null,
                null,
                null,
                true,
                ct);

            sw.Stop();

            return Ok(new CriteriaAnalysisResponse
            {
                Criteria = criteria,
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

            var languageName = Util.GetLanguageName(request.Language);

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

            var languageName = Util.GetLanguageName(request.Language);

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
            var languageName = Util.GetLanguageName(request.Language);

            var taskResponseDetail = await AnalyzeDetailedTaskResponseAsync(
                request.Prompt,
                essayContent,
                languageName,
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
            var languageName = Util.GetLanguageName(request.Language);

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
            var response = await _geminiClient.GenerateContentAsync(
                prompt,
                model: null,
                files: null,
                cancellationToken: ct);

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

    /// <summary>
    /// Grade essay scores only (Quick scoring without detailed analysis)
    /// </summary>
    [HttpPost("grade-scores-only")]
    [Consumes("multipart/form-data")]
    [ProducesResponseType(typeof(ScoresDto), 200)]
    [ProducesResponseType(typeof(ErrorResponse), 400)]
    [ProducesResponseType(typeof(ErrorResponse), 500)]
    public async Task<IActionResult> GradeScoresOnly(
        [FromForm] GradeEssayRequest request,
        CancellationToken ct)
    {
        var sw = Stopwatch.StartNew();

        try
        {
            // Validate & read file
            if (!FileHelper.IsValidTextFile(request.EssayFile, out var errorMessage))
            {
                return BadRequest(new ErrorResponse
                {
                    Error = "ValidationError",
                    Message = errorMessage!,
                    TraceId = HttpContext.TraceIdentifier
                });
            }

            var essay = await FileHelper.ReadTextFileAsync(request.EssayFile, ct);

            _logger.LogInformation("Grading scores only for essay with {WordCount} words", essay.GetWordCount());

            var languageName = Util.GetLanguageName(request.Language);

            // Call the scoring function directly
            var scores = await AggregateScoresFromDetailsAsync(
                request.Prompt,
                essay,
                languageName,
                null,
                ct);

            return Ok(scores);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error grading scores only");
            return StatusCode(500, new ErrorResponse
            {
                Error = "GradingError",
                Message = "An error occurred while grading scores",
                Details = ex.Message,
                TraceId = HttpContext.TraceIdentifier
            });
        }
    }

    /// <summary>
    /// Aggregate criterion scores directly from essay via AI ScoreAggregation prompt
    /// </summary>
    private async Task<ScoresDto> AggregateScoresFromDetailsAsync(
        string prompt,
        string essay,
        string language,
        IEnumerable<GeminiInputFile>? supportingFiles,
        CancellationToken ct)
    {
        var template = _prompts.ScoreAggregation;

        var filled = template
            .Replace("{prompt}", prompt ?? string.Empty)
            .Replace("{essay}", essay ?? string.Empty)
            .Replace("{language}", language ?? "English");

        var scores = await _geminiClient.GenerateContentAsync<ScoresDto>(
            filled,
            null,
            "gemini-2.5-flash",
            null,
            false,
            ct);
        return scores;
    }

    /// <summary>
    /// Perform detailed lexical resource analysis with sentence chunking
    /// </summary>
    private async Task<LexicalResourceDetailDto> AnalyzeDetailedLexicalResourceAsync(
        string essay,
        string essayPrompt,
        string language,
        int sentencesPerChunk,
        CancellationToken ct,
        IEnumerable<GeminiInputFile>? supportingFiles = null)
    {
        _logger.LogInformation("Starting detailed lexical analysis with {ChunkSize} sentences per chunk", sentencesPerChunk);

        // Split essay into chunks
        var chunks = TextHelper.ChunkTextBySentences(essay, sentencesPerChunk);

        _logger.LogInformation("Essay split into {ChunkCount} chunks", chunks.Count);

        // Analyze each chunk in parallel
        var chunkTasks = chunks.Select(chunk =>
            AnalyzeLexicalChunkAsync(chunk, essay, essayPrompt, language, ct, supportingFiles)
        ).ToList();

        var chunkResults = await Task.WhenAll(chunkTasks);

        // Merge all chunk results
        var mergedResult = await MergeLexicalChunkResultsAsync(chunkResults, essay);

        _logger.LogInformation("Detailed lexical analysis completed. Found {SentenceCount} sentence analyses",
            mergedResult.SentenceAnalysis.Count);

        return mergedResult;
    }

    /// <summary>
    /// Analyze a single chunk of text for lexical resource with retry on truncation
    /// </summary>
    private async Task<LexicalResourceAnalysisResult> AnalyzeLexicalChunkAsync(
        string chunk,
        string fullEssay,
        string essayPrompt,
        string language,
        CancellationToken ct,
        IEnumerable<GeminiInputFile>? supportingFiles = null,
        int retryDepth = 0)
    {
        const int maxRetryDepth = 2; // Maximum times to split chunk
        
        var prompt = _prompts.DetailedLexicalResourceAnalysis
            .Replace("{chunk}", chunk)
            .Replace("{essay}", fullEssay)
            .Replace("{prompt}", essayPrompt)
            .Replace("{language}", language);

        try
        {
            var result = await _geminiClient.GenerateContentAsync<LexicalResourceAnalysisResult>(
                prompt,
                null,
                null,
                supportingFiles,
                true,
                ct);
            return result;
        }
        catch (JsonTruncatedException) when (retryDepth < maxRetryDepth)
        {
            // Response was truncated - split chunk and retry with smaller pieces
            _logger.LogWarning(
                "Lexical chunk truncated (depth {Depth}), splitting and retrying. Chunk preview: {Chunk}",
                retryDepth, chunk.Substring(0, Math.Min(50, chunk.Length)));
            
            // Split the chunk into 2 smaller chunks
            var smallerChunks = TextHelper.ChunkTextBySentences(chunk, 1); // 1 sentence per chunk
            
            if (smallerChunks.Count <= 1)
            {
                // Can't split further, return empty result
                _logger.LogWarning("Cannot split chunk further, returning empty result");
                return CreateEmptyLexicalResult("Chunk too small to analyze");
            }
            
            // Analyze each smaller chunk
            var subResults = new List<LexicalResourceAnalysisResult>();
            foreach (var subChunk in smallerChunks)
            {
                var subResult = await AnalyzeLexicalChunkAsync(
                    subChunk, fullEssay, essayPrompt, language, ct, supportingFiles, retryDepth + 1);
                subResults.Add(subResult);
            }
            
            // Merge sub-results
            return MergeLexicalSubResults(subResults);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to analyze chunk: {Chunk}", chunk.Substring(0, Math.Min(50, chunk.Length)));
            return CreateEmptyLexicalResult("Analysis failed for this chunk");
        }
    }
    
    private static LexicalResourceAnalysisResult CreateEmptyLexicalResult(string feedback) =>
        new LexicalResourceAnalysisResult
        {
            OverallFeedback = feedback,
            Strengths = new List<string>(),
            Weaknesses = new List<string>(),
            SentenceAnalysis = new List<SentenceLexicalAnalysis>()
        };
    
    private static LexicalResourceAnalysisResult MergeLexicalSubResults(List<LexicalResourceAnalysisResult> results)
    {
        if (!results.Any())
            return CreateEmptyLexicalResult("No results to merge");
        
        return new LexicalResourceAnalysisResult
        {
            OverallFeedback = string.Join(" ", results.Select(r => r.OverallFeedback).Where(f => !string.IsNullOrEmpty(f))),
            Strengths = results.SelectMany(r => r.Strengths ?? new List<string>()).Distinct().ToList(),
            Weaknesses = results.SelectMany(r => r.Weaknesses ?? new List<string>()).Distinct().ToList(),
            SentenceAnalysis = results.SelectMany(r => r.SentenceAnalysis ?? new List<SentenceLexicalAnalysis>()).ToList()
        };
    }

    /// <summary>
    /// Merge multiple chunk analysis results into one comprehensive result
    /// </summary>
    private async Task<LexicalResourceDetailDto> MergeLexicalChunkResultsAsync(LexicalResourceAnalysisResult[] chunkResults, string essayText)
    {
        var validResults = chunkResults.ToList();

        if (!validResults.Any())
        {
            return new LexicalResourceDetailDto
            {
                OverallFeedback = "Unable to complete detailed lexical analysis",
                Strengths = new List<string>(),
                Weaknesses = new List<string>()
            };
        }

        // Merge all analyses first
        var allSentenceAnalyses = validResults.SelectMany(r => r.SentenceAnalysis).ToList();

        var allStrengths = validResults.SelectMany(r => r.Strengths).Distinct().ToList();
        var allWeaknesses = validResults.SelectMany(r => r.Weaknesses).Distinct().ToList();

        // Combine overall feedback from all chunks
        var allFeedbacks = validResults
            .Select(r => r.OverallFeedback)
            .Where(f => !string.IsNullOrEmpty(f))
            .Distinct()
            .ToList();
            
        var overallFeedback = allFeedbacks.Any() 
            ? await SynthesizeLexicalFeedbackAsync(allFeedbacks, allStrengths, allWeaknesses, allSentenceAnalyses.Count, CancellationToken.None)
            : $"Lexical analysis completed across {chunkResults.Length} text segments with {allSentenceAnalyses.Count} sentences analyzed.";

        // Get vocabulary stats from the last chunk that has them
        var vocabStats = validResults
            .Select(r => r.VocabularyStats)
            .FirstOrDefault(v => v != null);

        return new LexicalResourceDetailDto
        {
            OverallFeedback = overallFeedback,
            Strengths = allStrengths,
            Weaknesses = allWeaknesses,
            SentenceAnalysis = allSentenceAnalyses.Select(s => new SentenceLexicalAnalysisDto
            {
                QualityLevel = s.QualityLevel,
                Position = Util.FindSentencePosition(essayText, s.OriginalSentence),
                OriginalSentence = s.OriginalSentence,
                ImprovedSentence = s.ImprovedSentence,
                Issues = s.Issues,
                Improvements = s.Improvements,
                Explanation = s.Explanation,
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
        CancellationToken ct,
        IEnumerable<GeminiInputFile>? supportingFiles = null)
    {
        _logger.LogInformation("Starting detailed grammar analysis with {ChunkSize} sentences per chunk", sentencesPerChunk);

        // Split essay into chunks
        var chunks = TextHelper.ChunkTextBySentences(essay, sentencesPerChunk);

        _logger.LogInformation("Essay split into {ChunkCount} chunks for grammar analysis", chunks.Count);

        // Analyze each chunk in parallel
        var chunkTasks = chunks.Select(chunk =>
            AnalyzeGrammarChunkAsync(chunk, essay, essayPrompt, language, ct, supportingFiles)
        ).ToList();

        var chunkResults = await Task.WhenAll(chunkTasks);

        // Merge all chunk results
        var mergedResult = await MergeGrammarChunkResultsAsync(chunkResults, essay);
        var mergedResultJson = JsonSerializer.Serialize(mergedResult);
        _logger.LogInformation("Merged grammar analysis result: {MergedResult}", mergedResultJson);

        _logger.LogInformation("Detailed grammar analysis completed. Found {SentenceCount} sentence analyses",
            mergedResult.SentenceAnalysis.Count());

        return mergedResult;
    }

    /// <summary>
    /// Analyze a single chunk of text for grammar with retry on truncation
    /// </summary>
    private async Task<GrammarAnalysisResult> AnalyzeGrammarChunkAsync(
        string chunk,
        string fullEssay,
        string essayPrompt,
        string language,
        CancellationToken ct,
        IEnumerable<GeminiInputFile>? supportingFiles = null,
        int retryDepth = 0)
    {
        const int maxRetryDepth = 2; // Maximum times to split chunk
        
        var prompt = _prompts.DetailedGrammarAnalysis
            .Replace("{chunk}", chunk)
            .Replace("{essay}", fullEssay)
            .Replace("{prompt}", essayPrompt)
            .Replace("{language}", language);

        try
        {
            var result = await _geminiClient.GenerateContentAsync<GrammarAnalysisResult>(
                prompt,
                null,
                null,
                supportingFiles,
                true,
                ct);
            return result;
        }
        catch (JsonTruncatedException) when (retryDepth < maxRetryDepth)
        {
            // Response was truncated - split chunk and retry with smaller pieces
            _logger.LogWarning(
                "Grammar chunk truncated (depth {Depth}), splitting and retrying. Chunk preview: {Chunk}",
                retryDepth, chunk.Substring(0, Math.Min(50, chunk.Length)));
            
            // Split the chunk into smaller chunks (1 sentence each)
            var smallerChunks = TextHelper.ChunkTextBySentences(chunk, 1);
            
            if (smallerChunks.Count <= 1)
            {
                // Can't split further, return empty result
                _logger.LogWarning("Cannot split grammar chunk further, returning empty result");
                return CreateEmptyGrammarResult("Chunk too small to analyze");
            }
            
            // Analyze each smaller chunk
            var subResults = new List<GrammarAnalysisResult>();
            foreach (var subChunk in smallerChunks)
            {
                var subResult = await AnalyzeGrammarChunkAsync(
                    subChunk, fullEssay, essayPrompt, language, ct, supportingFiles, retryDepth + 1);
                subResults.Add(subResult);
            }
            
            // Merge sub-results
            return MergeGrammarSubResults(subResults);
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to analyze grammar chunk: {Chunk}", chunk.Substring(0, Math.Min(50, chunk.Length)));
            return CreateEmptyGrammarResult("Grammar analysis failed for this chunk");
        }
    }
    
    private static GrammarAnalysisResult CreateEmptyGrammarResult(string feedback) =>
        new GrammarAnalysisResult
        {
            OverallFeedback = feedback,
            Strengths = new List<string>(),
            Weaknesses = new List<string>(),
            SentenceAnalysis = new List<SentenceGrammarAnalysis>()
        };
    
    private static GrammarAnalysisResult MergeGrammarSubResults(List<GrammarAnalysisResult> results)
    {
        if (!results.Any())
            return CreateEmptyGrammarResult("No results to merge");
        
        return new GrammarAnalysisResult
        {
            OverallFeedback = string.Join(" ", results.Select(r => r.OverallFeedback).Where(f => !string.IsNullOrEmpty(f))),
            Strengths = results.SelectMany(r => r.Strengths ?? new List<string>()).Distinct().ToList(),
            Weaknesses = results.SelectMany(r => r.Weaknesses ?? new List<string>()).Distinct().ToList(),
            SentenceAnalysis = results.SelectMany(r => r.SentenceAnalysis ?? new List<SentenceGrammarAnalysis>()).ToList()
        };
    }
    
    private static CoherenceAnalysisResult MergeCoherenceSubResults(List<CoherenceAnalysisResult> results)
    {
        if (!results.Any())
            return new CoherenceAnalysisResult();
        
        return new CoherenceAnalysisResult
        {
            ParagraphStructure = results.SelectMany(r => r.ParagraphStructure ?? new List<ParagraphStructureAnalysis>()).ToList(),
            LogicalFlow = results.SelectMany(r => r.LogicalFlow ?? new List<LogicalFlowAnalysis>()).ToList(),
            CohesiveDevices = results.SelectMany(r => r.CohesiveDevices ?? new List<CohesiveDeviceAnalysis>()).ToList(),
            Referencing = results.SelectMany(r => r.Referencing ?? new List<ReferencingAnalysis>()).ToList()
        };
    }

    /// <summary>
    /// Merge multiple grammar chunk analysis results into one comprehensive result
    /// </summary>
    private async Task<GrammarDetailDto> MergeGrammarChunkResultsAsync(GrammarAnalysisResult[] chunkResults, string essayText)
    {
        var validResults = chunkResults.ToList();

        if (!validResults.Any())
        {
            return new GrammarDetailDto
            {
                OverallFeedback = "Unable to complete detailed grammar analysis",
                Strengths = new List<string>(),
                Weaknesses = new List<string>()
            };
        }

        // Merge all analyses from chunks
        var allSentenceAnalyses = validResults.SelectMany(r => r.SentenceAnalysis).ToList();

        // Collect all analysis items for statistics
        var allGrammarErrors = allSentenceAnalyses.SelectMany(r => r.GrammarErrors).ToList();
        var allStructureImprovements = allSentenceAnalyses.SelectMany(r => r.StructureImprovements).ToList();
        var allPunctuationErrors = allSentenceAnalyses.SelectMany(r => r.PunctuationErrors).ToList();
        var allStrengths = validResults.SelectMany(r => r.Strengths).Distinct().ToList();
        var allWeaknesses = validResults.SelectMany(r => r.Weaknesses).Distinct().ToList();

        // Combine overall feedback from all chunks using AI synthesis
        var allFeedbacks = validResults
            .Select(r => r.OverallFeedback)
            .Where(f => !string.IsNullOrEmpty(f))
            .Distinct()
            .ToList();
            
        var overallFeedback = allFeedbacks.Any() 
            ? await SynthesizeGrammarFeedbackAsync(allFeedbacks, allStrengths, allWeaknesses, allSentenceAnalyses.Count, CancellationToken.None)
            : $"Grammar analysis completed across {chunkResults.Length} text segments with {allSentenceAnalyses.Count} sentences analyzed.";

        // Get grammar stats from the last chunk that has them
        var grammarStats = validResults
            .Select(r => r.GrammarStats)
            .FirstOrDefault(g => g != null);

        return new GrammarDetailDto
        {
            OverallFeedback = overallFeedback,
            Strengths = allStrengths,
            Weaknesses = allWeaknesses,
            SentenceAnalysis = allSentenceAnalyses.Select(s => new SentenceGrammarAnalysisDto
            {
                Position = Util.FindSentencePosition(essayText, s.OriginalSentence),
                OriginalSentence = s.OriginalSentence,
                CorrectedSentence = s.CorrectedSentence,
                ErrorsFound = s.ErrorsFound,
                CorrectionsApplied = s.CorrectionsApplied,
                Explanation = s.Explanation,
                QualityLevel = s.QualityLevel,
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
    /// Synthesize lexical feedback from multiple chunks using AI
    /// </summary>
    private async Task<string> SynthesizeLexicalFeedbackAsync(
        List<string> chunkFeedbacks, 
        List<string> strengths, 
        List<string> weaknesses, 
        int totalSentences,
        CancellationToken ct)
    {
        var prompt = $@"You are an IELTS examiner. Synthesize the following lexical resource analysis feedback into ONE comprehensive, coherent summary.

**CHUNK FEEDBACKS:**
{string.Join("\n\n", chunkFeedbacks.Select((f, i) => $"Chunk {i + 1}: {f}"))}

**STRENGTHS IDENTIFIED:**
{string.Join("\n", strengths.Select(s => $"• {s}"))}

**WEAKNESSES IDENTIFIED:**
{string.Join("\n", weaknesses.Select(w => $"• {w}"))}

**STATISTICS:**
- Total sentences analyzed: {totalSentences}

**TASK:**
Create ONE cohesive overall feedback that:
1. Summarizes the key vocabulary and lexical patterns across all chunks
2. Highlights the most important strengths and areas for improvement
3. Provides actionable advice for vocabulary enhancement
4. Maintains professional IELTS examiner tone
5. Is 2-3 sentences maximum

**OUTPUT:** Return ONLY the synthesized feedback text, no additional formatting.";

        try
        {
            var synthesizedFeedback = await _geminiClient.GenerateContentAsync(
                prompt,
                config: null,
                model: null,
                files: null,
                cancellationToken: ct);
            return synthesizedFeedback.Trim();
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to synthesize lexical feedback, falling back to simple concatenation");
            return string.Join(" ", chunkFeedbacks);
        }
    }

    /// <summary>
    /// Synthesize grammar feedback from multiple chunks using AI
    /// </summary>
    private async Task<string> SynthesizeGrammarFeedbackAsync(
        List<string> chunkFeedbacks, 
        List<string> strengths, 
        List<string> weaknesses, 
        int totalSentences,
        CancellationToken ct)
    {
        var prompt = $@"You are an IELTS examiner. Synthesize the following grammar analysis feedback into ONE comprehensive, coherent summary.

**CHUNK FEEDBACKS:**
{string.Join("\n\n", chunkFeedbacks.Select((f, i) => $"Chunk {i + 1}: {f}"))}

**STRENGTHS IDENTIFIED:**
{string.Join("\n", strengths.Select(s => $"• {s}"))}

**WEAKNESSES IDENTIFIED:**
{string.Join("\n", weaknesses.Select(w => $"• {w}"))}

**STATISTICS:**
- Total sentences analyzed: {totalSentences}

**TASK:**
Create ONE cohesive overall feedback that:
1. Summarizes the key grammatical patterns across all chunks
2. Highlights the most important strengths and areas for improvement
3. Provides actionable advice for the student
4. Maintains professional IELTS examiner tone
5. Is 2-3 sentences maximum

**OUTPUT:** Return ONLY the synthesized feedback text, no additional formatting.";

        try
        {
            var synthesizedFeedback = await _geminiClient.GenerateContentAsync(
                prompt,
                config: null,
                model: null,
                files: null,
                cancellationToken: ct);
            return synthesizedFeedback.Trim();
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to synthesize grammar feedback, falling back to simple concatenation");
            return string.Join(" ", chunkFeedbacks);
        }
    }

    /// <summary>
    /// Analyze detailed Task Response for the entire essay by chunking
    /// </summary>
    private async Task<TaskResponseDetailDto> AnalyzeDetailedTaskResponseAsync(
        string prompt,
        string essay,
        string language,
        CancellationToken ct,
        IEnumerable<GeminiInputFile>? supportingFiles = null)
    {
        var paragraphPositions = TextPositionHelper.GetParagraphPositions(essay);
        _logger.LogInformation($"Processing Task Response analysis in {paragraphPositions.Count} paragraphs");

        var tasks = paragraphPositions.Select(paragraph => AnalyzeTaskResponseParagraphAsync(
            prompt,
            essay,
            paragraph,
            language,
            ct,
            supportingFiles));
        var results = await Task.WhenAll(tasks);

        var validResults = results.Where(r => r != null).Cast<TaskResponseAnalysisResult>().ToList();
        _logger.LogInformation($"Task Response analysis completed. Valid paragraphs: {validResults.Count}/{results.Length}");

        // Synthesize overall feedback from paragraph analyses
        var overallFeedback = await SynthesizeTaskResponseFeedbackAsync(validResults, prompt, language, ct);

        return TaskResponseHelper.MergeTaskResponseChunkResults(validResults, overallFeedback);
    }

    /// <summary>
    /// Synthesize Task Response feedback from multiple paragraph analyses using AI
    /// </summary>
    private async Task<string> SynthesizeTaskResponseFeedbackAsync(
        List<TaskResponseAnalysisResult> paragraphResults,
        string essayPrompt,
        string language,
        CancellationToken ct)
    {
        if (!paragraphResults.Any())
        {
            return "Task Response analysis could not be completed.";
        }

        var allParagraphs = paragraphResults.SelectMany(r => r.Paragraphs).ToList();
        
        // Build summary of paragraph analyses
        var paragraphSummaries = allParagraphs.Select((p, i) => 
            $"Paragraph {p.ParagraphIndex + 1} ({p.ParagraphType}): Task Fulfillment={p.TaskFulfillment}, Quality={p.QualityLevel}, " +
            $"Supporting Ideas={p.SupportingIdeas?.Count ?? 0}, Evidence={p.EvidenceAnalysis?.Count ?? 0}, " +
            $"Missing Requirements={p.MissingRequirements?.Count ?? 0}, Logical Gaps={p.LogicalGaps?.Count ?? 0}");

        var allStrengths = allParagraphs
            .Where(p => p.QualityLevel == QualityLevel.High || p.QualityLevel == QualityLevel.Excellent)
            .Select(p => $"{p.ParagraphType}: {p.MainClaim}")
            .Where(s => !string.IsNullOrWhiteSpace(s))
            .Distinct()
            .ToList();

        var allWeaknesses = allParagraphs
            .SelectMany(p => p.MissingRequirements ?? new List<string>())
            .Concat(allParagraphs.SelectMany(p => p.LogicalGaps ?? new List<string>()))
            .Distinct()
            .ToList();

        var synthesizePrompt = $@"You are an IELTS examiner providing Task Response feedback. Synthesize the following paragraph-by-paragraph analysis into ONE comprehensive, coherent summary.

**ESSAY QUESTION:**
{essayPrompt}

**PARAGRAPH ANALYSES:**
{string.Join("\n", paragraphSummaries)}

**KEY STRENGTHS:**
{(allStrengths.Any() ? string.Join("\n", allStrengths.Select(s => $"• {s}")) : "• None identified")}

**AREAS FOR IMPROVEMENT:**
{(allWeaknesses.Any() ? string.Join("\n", allWeaknesses.Take(5).Select(w => $"• {w}")) : "• None identified")}

**STATISTICS:**
- Total paragraphs: {allParagraphs.Count}
- Paragraphs with high quality: {allParagraphs.Count(p => p.QualityLevel == QualityLevel.High || p.QualityLevel == QualityLevel.Excellent)}
- Total supporting ideas: {allParagraphs.Sum(p => p.SupportingIdeas?.Count ?? 0)}
- Total evidence pieces: {allParagraphs.Sum(p => p.EvidenceAnalysis?.Count ?? 0)}

**TASK:**
Create ONE cohesive overall feedback that:
1. Evaluates how well the essay addresses ALL parts of the question
2. Assesses the development and support of main ideas
3. Comments on the clarity and consistency of the writer's position
4. Highlights key strengths and specific areas for improvement
5. Provides actionable advice for better task achievement
6. Maintains professional IELTS examiner tone
7. Is 3-4 sentences maximum

**LANGUAGE:** Provide feedback in {language}

**OUTPUT:** Return ONLY the synthesized feedback text, no additional formatting.";

        try
        {
            var synthesizedFeedback = await _geminiClient.GenerateContentAsync(
                synthesizePrompt,
                config: null,
                model: null,
                files: null,
                cancellationToken: ct);
            return synthesizedFeedback.Trim();
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to synthesize Task Response feedback, generating fallback");
            
            // Fallback: generate basic feedback from statistics
            var totalParagraphs = allParagraphs.Count;
            var highQualityCount = allParagraphs.Count(p => p.QualityLevel == QualityLevel.High || p.QualityLevel == QualityLevel.Excellent);
            var hasWeaknesses = allWeaknesses.Any();
            
            if (highQualityCount == totalParagraphs)
            {
                return "The essay demonstrates excellent task achievement with all parts of the question fully addressed. Ideas are well-developed with relevant supporting details and examples throughout.";
            }
            else if (highQualityCount > totalParagraphs / 2)
            {
                return $"The essay addresses the task adequately with {highQualityCount} out of {totalParagraphs} paragraphs showing strong development. Some areas could benefit from more detailed support or clearer connections to the main argument.";
            }
            else
            {
                return $"The essay partially addresses the task but requires improvement in idea development and support. Focus on providing more specific examples and ensuring all parts of the question are fully covered.";
            }
        }
    }

    /// <summary>
    /// Analyze a single chunk for Task Response with truncation handling
    /// </summary>
    private async Task<TaskResponseAnalysisResult?> AnalyzeTaskResponseParagraphAsync(
        string prompt,
        string essay,
        ParagraphPosition paragraph,
        string language,
        CancellationToken ct,
        IEnumerable<GeminiInputFile>? supportingFiles = null)
    {
        try
        {
            var taskResponsePrompt = _prompts.DetailedTaskResponseAnalysis
                .Replace("{prompt}", prompt)
                .Replace("{paragraph}", paragraph.Text)
                .Replace("{paragraphType}", paragraph.Type)
                .Replace("{paragraphIndex}", paragraph.Index.ToString())
                .Replace("{essay}", essay)
                .Replace("{language}", language);

            var result = await _geminiClient.GenerateContentAsync<TaskResponseAnalysisResult>(
                taskResponsePrompt,
                null,
                null,
                supportingFiles,
                true,
                ct);

            return result;
        }
        catch (JsonTruncatedException tex)
        {
            _logger.LogWarning(tex, "Task Response analysis truncated for paragraph {Index}. Returning null.", 
                paragraph.Index);
            return null;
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
    /// Analyze detailed Coherence & Cohesion by splitting essay into chunks
    /// </summary>
    private async Task<CoherenceDetailDto> AnalyzeDetailedCoherenceAsync(
        string prompt,
        string essay,
        string language,
        int sentencesPerChunk,
        CancellationToken ct,
        IEnumerable<GeminiInputFile>? supportingFiles = null)
    {
        var chunks = TextHelper.ChunkTextBySentences(essay, sentencesPerChunk);
        _logger.LogInformation($"Processing Coherence & Cohesion analysis in {chunks.Count} chunks");

        var tasks = chunks.Select(chunk => AnalyzeCoherenceChunkAsync(prompt, essay, chunk, language, ct, supportingFiles));
        var results = await Task.WhenAll(tasks);

        var validResults = results.Where(r => r != null).Cast<CoherenceAnalysisResult>().ToList();

        return CoherenceHelper.MergeCoherenceChunkResults(validResults);
    }

    /// <summary>
    /// Analyze a single chunk for Coherence & Cohesion with truncation handling
    /// </summary>
    private async Task<CoherenceAnalysisResult?> AnalyzeCoherenceChunkAsync(
        string prompt,
        string essay,
        string chunk,
        string language,
        CancellationToken ct,
        IEnumerable<GeminiInputFile>? supportingFiles = null,
        int retryDepth = 0)
    {
        const int maxRetryDepth = 2;
        
        try
        {
            var coherencePrompt = _prompts.DetailedCoherenceAnalysis
                .Replace("{prompt}", prompt)
                .Replace("{chunk}", chunk)
                .Replace("{essay}", essay)
                .Replace("{language}", language);

            var result = await _geminiClient.GenerateContentAsync<CoherenceAnalysisResult>(
                coherencePrompt,
                null,
                null,
                supportingFiles,
                true,
                ct);

            return result;
        }
        catch (JsonTruncatedException) when (retryDepth < maxRetryDepth)
        {
            // Response was truncated - split chunk and retry
            _logger.LogWarning(
                "Coherence chunk truncated (depth {Depth}), splitting and retrying. Chunk preview: {Chunk}",
                retryDepth, chunk.Substring(0, Math.Min(50, chunk.Length)));
            
            var smallerChunks = TextHelper.ChunkTextBySentences(chunk, 1);
            
            if (smallerChunks.Count <= 1)
            {
                _logger.LogWarning("Cannot split coherence chunk further, returning null");
                return null;
            }
            
            var subResults = new List<CoherenceAnalysisResult>();
            foreach (var subChunk in smallerChunks)
            {
                var subResult = await AnalyzeCoherenceChunkAsync(
                    prompt, essay, subChunk, language, ct, supportingFiles, retryDepth + 1);
                if (subResult != null)
                    subResults.Add(subResult);
            }
            
            return subResults.Any() ? MergeCoherenceSubResults(subResults) : null;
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
    /// Call legacy grading logic với parallel processing tối ưu
    /// </summary>
    private async Task<GradingResponse?> CallLegacyGradingLogic(
        GradeEssayRequest request,
        string essayContent,
        CancellationToken ct,
        IEnumerable<GeminiInputFile>? supportingFiles = null)
    {
        try
        {
            var languageName = Util.GetLanguageName(request.Language);
            var supportingFileList = supportingFiles?.ToList();

            // Start detailed analyses in parallel (replace direct criteria scoring)
            var allTasks = new List<Task>();
            var lexicalDetailTask = AnalyzeDetailedLexicalResourceAsync(
                essayContent,
                request.Prompt,
                languageName,
                request.SentencesPerChunk,
                ct,
                supportingFileList);
            allTasks.Add(lexicalDetailTask);

            var grammarDetailTask = AnalyzeDetailedGrammarAsync(
                essayContent,
                request.Prompt,
                languageName,
                request.SentencesPerChunk,
                ct,
                supportingFileList);
            allTasks.Add(grammarDetailTask);

            var taskResponseDetailTask = AnalyzeDetailedTaskResponseAsync(
                request.Prompt,
                essayContent,
                languageName,
                ct,
                supportingFileList);
            allTasks.Add(taskResponseDetailTask);

            var coherenceDetailTask = AnalyzeDetailedCoherenceAsync(
                request.Prompt,
                essayContent,
                languageName,
                request.SentencesPerChunk,
                ct,
                supportingFileList);
            allTasks.Add(coherenceDetailTask);

            // Wait for ALL tasks to complete
            await Task.WhenAll(allTasks);

            // Get detailed analyses from completed tasks
            LexicalResourceDetailDto? lexicalDetail = null;
            try { lexicalDetail = await lexicalDetailTask; } catch (Exception ex) { _logger.LogWarning(ex, "Failed to get detailed lexical analysis in legacy logic"); }

            GrammarDetailDto? grammarDetail = null;
            try { grammarDetail = await grammarDetailTask; } catch (Exception ex) { _logger.LogWarning(ex, "Failed to get detailed grammar analysis in legacy logic"); }

            TaskResponseDetailDto? taskResponseDetail = null;
            try { taskResponseDetail = await taskResponseDetailTask; } catch (Exception ex) { _logger.LogWarning(ex, "Failed to get detailed Task Response analysis in legacy logic"); }

            CoherenceDetailDto? coherenceDetail = null;
            try { coherenceDetail = await coherenceDetailTask; } catch (Exception ex) { _logger.LogWarning(ex, "Failed to get detailed Coherence analysis in legacy logic"); }

            // Aggregate criterion scores directly from essay via AI
            var aggregatedScores = await AggregateScoresFromDetailsAsync(
                request.Prompt,
                essayContent,
                languageName,
                supportingFileList,
                ct);

            // Calculate overall by IELTS rounding (0.5 step)
            var overall = ((aggregatedScores.TaskResponse + aggregatedScores.CoherenceCohesion + aggregatedScores.LexicalResource + aggregatedScores.GrammarAccuracy) / 4).RoundToBandScore();

            // Build response
            return new GradingResponse
            {
                Scores = new ScoresDto
                {
                    TaskResponse = aggregatedScores.TaskResponse,
                    CoherenceCohesion = aggregatedScores.CoherenceCohesion,
                    LexicalResource = aggregatedScores.LexicalResource,
                    GrammarAccuracy = aggregatedScores.GrammarAccuracy,
                    Overall = overall
                },
                Feedbacks = new List<FeedbackDto>
                {
                    new FeedbackDto { Criteria = "task-response", Title = "Task Response", ChainOfThought = taskResponseDetail?.OverallFeedback ?? string.Empty, Score = $"Band {aggregatedScores.TaskResponse}", Feedback = taskResponseDetail?.OverallFeedback ?? string.Empty },
                    new FeedbackDto { Criteria = "coherence-cohesion", Title = "Coherence & Cohesion", ChainOfThought = coherenceDetail?.OverallFeedback ?? string.Empty, Score = $"Band {aggregatedScores.CoherenceCohesion}", Feedback = coherenceDetail?.OverallFeedback ?? string.Empty },
                    new FeedbackDto { Criteria = "lexical-resource", Title = "Lexical Resource", ChainOfThought = lexicalDetail?.OverallFeedback ?? string.Empty, Score = $"Band {aggregatedScores.LexicalResource}", Feedback = lexicalDetail?.OverallFeedback ?? string.Empty },
                    new FeedbackDto { Criteria = "grammar-accuracy", Title = "Grammatical Range & Accuracy", ChainOfThought = grammarDetail?.OverallFeedback ?? string.Empty, Score = $"Band {aggregatedScores.GrammarAccuracy}", Feedback = grammarDetail?.OverallFeedback ?? string.Empty }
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

    /// <summary>
    /// List grading results với pagination và hỗ trợ lọc theo task
    /// </summary>
    /// <param name="page">Số trang (mặc định: 1)</param>
    /// <param name="pageSize">Số items mỗi trang (mặc định: 20, tối đa: 100)</param>
    /// <param name="task">Lọc theo task type: "writing-task-1" hoặc "writing-task-2". Để trống để lấy tất cả</param>
    /// <returns>Danh sách grading results với pagination</returns>
    [HttpGet("grading-results")]
    [ProducesResponseType(typeof(GradingResultListResponse), 200)]
    [ProducesResponseType(typeof(ErrorResponse), 400)]
    [ProducesResponseType(typeof(ErrorResponse), 500)]
    public async Task<IActionResult> ListGradingResults(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        [FromQuery] string? task = null)
    {
        try
        {
            // Validate task parameter nếu có
            if (!string.IsNullOrWhiteSpace(task))
            {
                var validTasks = new[] { "writing-task-1", "writing-task-2" };
                if (!validTasks.Contains(task, StringComparer.OrdinalIgnoreCase))
                {
                    return BadRequest(new ErrorResponse
                    {
                        Error = "ValidationError",
                        Message = $"Invalid task type. Valid values are: {string.Join(", ", validTasks)}",
                        TraceId = HttpContext.TraceIdentifier
                    });
                }
            }

            var result = await _storageService.ListGradingResultsAsync(page, pageSize, task);
            return Ok(result);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error listing grading results");
            return StatusCode(500, new ErrorResponse
            {
                Error = "ListError",
                Message = "An error occurred while listing grading results",
                Details = ex.Message,
                TraceId = HttpContext.TraceIdentifier
            });
        }
    }

    /// <summary>
    /// Get grading result detail by ID
    /// </summary>
    [HttpGet("grading-results/{id}")]
    [ProducesResponseType(typeof(GradingResponseV2), 200)]
    [ProducesResponseType(typeof(ErrorResponse), 404)]
    [ProducesResponseType(typeof(ErrorResponse), 500)]
    public async Task<IActionResult> GetGradingResult(string id)
    {
        try
        {
            var result = await _storageService.GetGradingResultAsync(id);
            
            if (result == null)
            {
                return NotFound(new ErrorResponse
                {
                    Error = "NotFound",
                    Message = $"Grading result with ID '{id}' not found",
                    TraceId = HttpContext.TraceIdentifier
                });
            }

            return Ok(result.Response);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting grading result: {Id}", id);
            return StatusCode(500, new ErrorResponse
            {
                Error = "GetError",
                Message = "An error occurred while getting grading result",
                Details = ex.Message,
                TraceId = HttpContext.TraceIdentifier
            });
        }
    }

    /// <summary>
    /// Get image file from grading results
    /// </summary>
    [HttpGet("images/{*imagePath}")]
    [ProducesResponseType(200)]
    [ProducesResponseType(typeof(ErrorResponse), 404)]
    [ProducesResponseType(typeof(ErrorResponse), 500)]
    public IActionResult GetImage(string imagePath)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(imagePath))
            {
                return BadRequest(new ErrorResponse
                {
                    Error = "ValidationError",
                    Message = "Image path is required",
                    TraceId = HttpContext.TraceIdentifier
                });
            }

            // Construct full file path
            var contentRootPath = HttpContext.RequestServices
                .GetRequiredService<IWebHostEnvironment>().ContentRootPath;
            var fullPath = Path.Combine(contentRootPath, imagePath);

            // Security: Ensure the path is within grading-results directory
            var gradingResultsPath = Path.Combine(contentRootPath, "grading-results");
            if (!fullPath.StartsWith(gradingResultsPath, StringComparison.OrdinalIgnoreCase))
            {
                return BadRequest(new ErrorResponse
                {
                    Error = "SecurityError",
                    Message = "Invalid image path",
                    TraceId = HttpContext.TraceIdentifier
                });
            }

            // Check if file exists
            if (!System.IO.File.Exists(fullPath))
            {
                _logger.LogWarning("Image not found: {Path}", fullPath);
                return NotFound(new ErrorResponse
                {
                    Error = "NotFound",
                    Message = $"Image not found: {imagePath}",
                    TraceId = HttpContext.TraceIdentifier
                });
            }

            // Determine content type from file extension
            var extension = Path.GetExtension(fullPath).ToLowerInvariant();
            var contentType = extension switch
            {
                ".png" => "image/png",
                ".jpg" or ".jpeg" => "image/jpeg",
                ".webp" => "image/webp",
                ".gif" => "image/gif",
                ".svg" => "image/svg+xml",
                _ => "application/octet-stream"
            };

            // Read and return file
            var fileBytes = System.IO.File.ReadAllBytes(fullPath);
            return File(fileBytes, contentType);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting image: {Path}", imagePath);
            return StatusCode(500, new ErrorResponse
            {
                Error = "ImageError",
                Message = "An error occurred while getting image",
                Details = ex.Message,
                TraceId = HttpContext.TraceIdentifier
            });
        }
    }
}

