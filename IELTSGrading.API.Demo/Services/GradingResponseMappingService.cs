using IELTSGrading.API.Demo.Helpers;
using IELTSGrading.API.Demo.Models.Responses;

namespace IELTSGrading.API.Demo.Services;

/// <summary>
/// Service để map GradingResponse cũ sang cấu trúc mới với position information
/// </summary>
public class GradingResponseMappingService
{
    private readonly ILogger<GradingResponseMappingService> _logger;
    
    public GradingResponseMappingService(ILogger<GradingResponseMappingService> logger)
    {
        _logger = logger;
    }
    
    /// <summary>
    /// Map GradingResponse cũ sang GradingResponseV2 với position information
    /// </summary>
    public GradingResponseV2 MapToV2(GradingResponse originalResponse, string essayText)
    {
        _logger.LogInformation("Starting mapping to GradingResponseV2");
        
        // Step 1: Chia essay thành paragraphs và sentences với positions
        var paragraphPositions = TextPositionHelper.GetParagraphPositions(essayText);
        
        // Step 2: Map paragraphs với issues
        var paragraphs = MapParagraphs(paragraphPositions, originalResponse);
        
        // Step 3: Tạo cấu trúc mới
        var response = new GradingResponseV2
        {
            Overall = new OverallSummaryDto
            {
                Scores = originalResponse.Scores,
                Feedbacks = originalResponse.Feedbacks,
                Stats = CalculateEssayStats(paragraphs, essayText),
                OverallFeedback = GenerateOverallFeedback(originalResponse)
            },
            
            EssayStructure = new EssayStructureDto
            {
                OriginalText = essayText,
                Paragraphs = paragraphs
            },
            
            CriteriaDetails = new CriteriaDetailsDto
            {
                TaskResponse = MapTaskResponseDetail(originalResponse.TaskResponseDetail, paragraphs),
                CoherenceCohesion = MapCoherenceDetail(originalResponse.CoherenceDetail, paragraphs),
                LexicalResource = MapLexicalResourceDetail(originalResponse.LexicalResourceDetail, paragraphs),
                GrammarAccuracy = MapGrammarDetail(originalResponse.GrammarDetail, paragraphs)
            },
            
            ProcessingTime = originalResponse.ProcessingTime,
            Timestamp = originalResponse.Timestamp
        };
        
        _logger.LogInformation("Mapping completed. Found {ParagraphCount} paragraphs, {TotalIssues} total issues",
            response.EssayStructure.Paragraphs.Count,
            response.Overall.Stats.TotalIssues);
        
        return response;
    }
    
    /// <summary>
    /// Map paragraphs với position information
    /// </summary>
    private List<ParagraphDto> MapParagraphs(List<ParagraphPosition> paragraphPositions, GradingResponse originalResponse)
    {
        var paragraphs = new List<ParagraphDto>();
        
        foreach (var paragraphPos in paragraphPositions)
        {
            var paragraph = new ParagraphDto
            {
                Index = paragraphPos.Index,
                Type = paragraphPos.Type,
                OriginalText = paragraphPos.Text,
                StartPosition = paragraphPos.StartPosition,
                EndPosition = paragraphPos.EndPosition,
                Sentences = MapSentences(paragraphPos.Sentences, originalResponse)
            };
            
            paragraphs.Add(paragraph);
        }
        
        return paragraphs;
    }
    
    /// <summary>
    /// Map sentences với issues từ AI response
    /// </summary>
    private List<SentenceDto> MapSentences(List<SentencePosition> sentencePositions, GradingResponse originalResponse)
    {
        var sentences = new List<SentenceDto>();
        
        foreach (var sentencePos in sentencePositions)
        {
            var sentence = new SentenceDto
            {
                Index = sentencePos.Index,
                OriginalText = sentencePos.Text,
                StartPosition = sentencePos.StartPosition,
                EndPosition = sentencePos.EndPosition,
                Issues = ExtractIssuesForSentence(sentencePos, originalResponse)
            };
            
            // Tạo improved text nếu có issues
            sentence.ImprovedText = GenerateImprovedText(sentence);
            
            sentences.Add(sentence);
        }
        
        return sentences;
    }
    
    /// <summary>
    /// Extract tất cả issues cho một sentence từ AI response
    /// </summary>
    private List<IssueDto> ExtractIssuesForSentence(SentencePosition sentence, GradingResponse originalResponse)
    {
        var issues = new List<IssueDto>();
        
        // Extract Grammar Issues
        if (originalResponse.GrammarDetail?.SentenceAnalysis != null)
        {
            foreach (var grammarAnalysis in originalResponse.GrammarDetail.SentenceAnalysis)
            {
                if (IsSentenceMatch(sentence.Text, grammarAnalysis.OriginalSentence))
                {
                    // Map Grammar Errors
                    foreach (var error in grammarAnalysis.GrammarErrors)
                    {
                        var issue = MapGrammarError(error, sentence);
                        if (issue != null) issues.Add(issue);
                    }
                    
                    // Map Punctuation Errors
                    foreach (var punctError in grammarAnalysis.PunctuationErrors)
                    {
                        var issue = MapPunctuationError(punctError, sentence);
                        if (issue != null) issues.Add(issue);
                    }
                    
                    // Map Structure Improvements
                    foreach (var structure in grammarAnalysis.StructureImprovements)
                    {
                        var issue = MapStructureImprovement(structure, sentence);
                        if (issue != null) issues.Add(issue);
                    }
                }
            }
        }
        
        // Extract Lexical Resource Issues
        if (originalResponse.LexicalResourceDetail?.SentenceAnalysis != null)
        {
            foreach (var lexicalAnalysis in originalResponse.LexicalResourceDetail.SentenceAnalysis)
            {
                if (IsSentenceMatch(sentence.Text, lexicalAnalysis.OriginalSentence))
                {
                    // Map Word Choice Errors
                    foreach (var wordError in lexicalAnalysis.WordChoiceErrors)
                    {
                        var issue = MapWordChoiceError(wordError, sentence);
                        if (issue != null) issues.Add(issue);
                    }
                    
                    // Map Paraphrase Suggestions
                    foreach (var paraphrase in lexicalAnalysis.ParaphraseSuggestions)
                    {
                        var issue = MapParaphraseSuggestion(paraphrase, sentence);
                        if (issue != null) issues.Add(issue);
                    }
                    
                    // Map Collocation Improvements
                    foreach (var collocation in lexicalAnalysis.CollocationImprovements)
                    {
                        var issue = MapCollocationImprovement(collocation, sentence);
                        if (issue != null) issues.Add(issue);
                    }
                }
            }
        }
        
        return issues;
    }
    
    /// <summary>
    /// Map Grammar Error sang IssueDto
    /// </summary>
    private IssueDto? MapGrammarError(GrammarErrorDto error, SentencePosition sentence)
    {
        // Validate error object to prevent null reference exceptions
        if (error == null || string.IsNullOrEmpty(error.IncorrectForm))
        {
            return null;
        }
        
        var wordPosition = TextPositionHelper.FindWordPosition(sentence, error.IncorrectForm);
        if (wordPosition == null) return null;
        
        return new IssueDto
        {
            Id = $"gram_{Guid.NewGuid().ToString()[..8]}",
            Type = "grammar",
            Severity = DetermineSeverity(error.ErrorType),
            Position = new PositionDto
            {
                Start = wordPosition.StartPosition,
                End = wordPosition.EndPosition,
                Text = error.IncorrectForm
            },
            Correction = new CorrectionDto
            {
                SuggestedText = error.CorrectForm,
                Explanation = error.Explanation,
                Rule = error.Rule,
                Examples = error.AdditionalExamples
            },
            Metadata = new IssueMetadataDto
            {
                CanAutoFix = true,
                HighlightColor = "#FFE6E6", // Light red
                Category = error.ErrorType,
                OriginalSentence = error.OriginalSentence,
                CorrectedSentence = error.CorrectedSentence
            }
        };
    }
    
    /// <summary>
    /// Map Punctuation Error sang IssueDto
    /// </summary>
    private IssueDto? MapPunctuationError(PunctuationErrorDto error, SentencePosition sentence)
    {
        // Validate error object to prevent null reference exceptions
        if (error == null || string.IsNullOrEmpty(error.IncorrectPunctuation))
        {
            return null;
        }
        
        var wordPosition = TextPositionHelper.FindWordPosition(sentence, error.IncorrectPunctuation);
        if (wordPosition == null) return null;
        
        return new IssueDto
        {
            Id = $"punct_{Guid.NewGuid().ToString()[..8]}",
            Type = "punctuation",
            Severity = "low",
            Position = new PositionDto
            {
                Start = wordPosition.StartPosition,
                End = wordPosition.EndPosition,
                Text = error.IncorrectPunctuation ?? "N/A"
            },
            Correction = new CorrectionDto
            {
                SuggestedText = error.CorrectPunctuation ?? "N/A",
                Explanation = error.Explanation ?? "No explanation provided",
                Rule = error.Rule ?? "No rule specified"
            },
            Metadata = new IssueMetadataDto
            {
                CanAutoFix = true,
                HighlightColor = "#E6F3FF", // Light blue
                Category = error.ErrorType ?? "Punctuation Error",
                OriginalSentence = error.OriginalSentence ?? "N/A",
                CorrectedSentence = error.CorrectedSentence ?? "N/A"
            }
        };
    }
    
    /// <summary>
    /// Tạo câu corrected bằng cách thay thế cụm từ gốc bằng gợi ý
    /// </summary>
    private string BuildCorrectedSentence(string originalSentence, string originalPhrase, string suggestedPhrase)
    {
        if (string.IsNullOrWhiteSpace(originalSentence) || string.IsNullOrWhiteSpace(originalPhrase))
        {
            return originalSentence;
        }
        var index = originalSentence.IndexOf(originalPhrase, StringComparison.Ordinal);
        if (index < 0)
        {
            // Không tìm thấy cụm, trả về bản gốc
            return originalSentence;
        }
        return originalSentence.Substring(0, index) + suggestedPhrase + originalSentence.Substring(index + originalPhrase.Length);
    }
    
    /// <summary>
    /// Generate improved text cho sentence dựa trên issues
    /// </summary>
    private string? GenerateImprovedText(SentenceDto sentence)
    {
        if (!sentence.Issues.Any()) return null;
        
        var improvedText = sentence.OriginalText;
        
        // Apply corrections theo thứ tự từ cuối về đầu để không ảnh hưởng positions
        var sortedIssues = sentence.Issues
            .Where(i => i.Metadata.CanAutoFix)
            .OrderByDescending(i => i.Position.Start)
            .ToList();
        
        foreach (var issue in sortedIssues)
        {
            var relativeStart = issue.Position.Start - sentence.StartPosition;
            var relativeEnd = issue.Position.End - sentence.StartPosition;
            
            if (relativeStart >= 0 && relativeEnd <= improvedText.Length)
            {
                improvedText = improvedText.Substring(0, relativeStart) + 
                              issue.Correction.SuggestedText + 
                              improvedText.Substring(relativeEnd);
            }
        }
        
        return improvedText != sentence.OriginalText ? improvedText : null;
    }
    
    /// <summary>
    /// Check xem sentence có match với original sentence từ AI không
    /// </summary>
    private bool IsSentenceMatch(string sentenceText, string originalSentence)
    {
        if (string.IsNullOrEmpty(originalSentence)) return false;
        
        // Clean both texts trước khi so sánh
        var cleanSentence = CleanTextForMatching(sentenceText);
        var cleanOriginal = CleanTextForMatching(originalSentence);
        
        return IsSentenceMatchCleaned(cleanSentence, cleanOriginal);
    }
    
    /// <summary>
    /// Calculate similarity giữa 2 strings (simple implementation)
    /// </summary>
    private double CalculateSimilarity(string text1, string text2)
    {
        var words1 = text1.ToLowerInvariant().Split(' ', StringSplitOptions.RemoveEmptyEntries);
        var words2 = text2.ToLowerInvariant().Split(' ', StringSplitOptions.RemoveEmptyEntries);
        
        var commonWords = words1.Intersect(words2).Count();
        var totalWords = Math.Max(words1.Length, words2.Length);
        
        return totalWords > 0 ? (double)commonWords / totalWords : 0;
    }
    
    /// <summary>
    /// Determine severity dựa trên error type
    /// </summary>
    private string DetermineSeverity(string errorType)
    {
        return errorType.ToLowerInvariant() switch
        {
            "subject-verb agreement" => "high",
            "tense consistency" => "high",
            "article usage" => "medium",
            "preposition" => "medium",
            "word form" => "medium",
            "spelling" => "low",
            _ => "medium"
        };
    }
    
    /// <summary>
    /// Calculate essay statistics từ paragraphs
    /// </summary>
    private EssayStatsDto CalculateEssayStats(List<ParagraphDto> paragraphs, string essayText)
    {
        var allIssues = paragraphs
            .SelectMany(p => p.Sentences)
            .SelectMany(s => s.Issues)
            .ToList();
        
        return new EssayStatsDto
        {
            TotalParagraphs = paragraphs.Count,
            TotalSentences = paragraphs.Sum(p => p.Sentences.Count),
            TotalWords = essayText.Split(' ', StringSplitOptions.RemoveEmptyEntries).Length,
            TotalIssues = allIssues.Count,
            
            // Issues breakdown
            GrammarIssues = allIssues.Count(i => i.Type == "grammar"),
            VocabularyIssues = allIssues.Count(i => i.Type == "vocabulary"),
            PunctuationIssues = allIssues.Count(i => i.Type == "punctuation"),
            ParaphraseIssues = allIssues.Count(i => i.Type == "paraphrase"),
            
            // Severity breakdown
            HighSeverityIssues = allIssues.Count(i => i.Severity == "high"),
            MediumSeverityIssues = allIssues.Count(i => i.Severity == "medium"),
            LowSeverityIssues = allIssues.Count(i => i.Severity == "low")
        };
    }
    
    /// <summary>
    /// Generate overall feedback từ các feedbacks
    /// </summary>
    private string GenerateOverallFeedback(GradingResponse originalResponse)
    {
        var feedbacks = originalResponse.Feedbacks.Select(f => f.Feedback);
        return string.Join(" ", feedbacks);
    }
    
    /// <summary>
    /// Map Task Response Detail sang V2
    /// </summary>
    private TaskResponseDetailV2Dto MapTaskResponseDetail(TaskResponseDetailDto? original, List<ParagraphDto> paragraphs)
    {
        if (original == null)
        {
            return new TaskResponseDetailV2Dto
            {
                BandScore = 0,
                OverallFeedback = "Task Response analysis not available",
                Issues = new List<IssueDto>()
            };
        }
        
        var issues = new List<IssueDto>();
        
        // Map ArgumentEnhancement thành issues với position
        if (original.ArgumentEnhancement != null)
        {
            foreach (var enhancement in original.ArgumentEnhancement)
            {
                var issue = MapArgumentEnhancementToIssue(enhancement, paragraphs);
                if (issue != null) issues.Add(issue);
            }
        }
        
        // Map TaskAddressing thành issues với position
        if (original.TaskAddressing != null)
        {
            foreach (var addressing in original.TaskAddressing)
            {
                var issue = MapTaskAddressingToIssue(addressing, paragraphs);
                if (issue != null) issues.Add(issue);
            }
        }
        
        // Map IdeaDevelopment thành issues với position
        if (original.IdeaDevelopment != null)
        {
            foreach (var idea in original.IdeaDevelopment)
            {
                var issue = MapIdeaDevelopmentToIssue(idea, paragraphs);
                if (issue != null) issues.Add(issue);
            }
        }
        
        return new TaskResponseDetailV2Dto
        {
            BandScore = original.BandScore,
            OverallFeedback = original.OverallFeedback,
            Strengths = original.Strengths,
            Weaknesses = original.Weaknesses,
            Issues = issues,
            Stats = original.TaskResponseStats
        };
    }
    
    /// <summary>
    /// Map Coherence Detail sang V2
    /// </summary>
    private CoherenceDetailV2Dto MapCoherenceDetail(CoherenceDetailDto? original, List<ParagraphDto> paragraphs)
    {
        if (original == null)
        {
            return new CoherenceDetailV2Dto
            {
                BandScore = 0,
                OverallFeedback = "Coherence & Cohesion analysis not available",
                Issues = new List<IssueDto>()
            };
        }
        
        var issues = new List<IssueDto>();
        
        // Map CohesiveDevices thành issues với position
        if (original.CohesiveDevices != null)
        {
            foreach (var device in original.CohesiveDevices)
            {
                var issue = MapCohesiveDeviceToIssue(device, paragraphs);
                if (issue != null) issues.Add(issue);
            }
        }
        
        // Map LogicalFlow thành issues với position
        if (original.LogicalFlow != null)
        {
            foreach (var flow in original.LogicalFlow)
            {
                var issue = MapLogicalFlowToIssue(flow, paragraphs);
                if (issue != null) issues.Add(issue);
            }
        }
        
        // Map Referencing thành issues với position
        if (original.Referencing != null)
        {
            foreach (var reference in original.Referencing)
            {
                var issue = MapReferencingToIssue(reference, paragraphs);
                if (issue != null) issues.Add(issue);
            }
        }
        
        return new CoherenceDetailV2Dto
        {
            BandScore = original.BandScore,
            OverallFeedback = original.OverallFeedback,
            Strengths = original.Strengths,
            Weaknesses = original.Weaknesses,
            Issues = issues,
            Stats = original.CoherenceStats
        };
    }
    
    /// <summary>
    /// Map Lexical Resource Detail sang V2
    /// </summary>
    private LexicalResourceDetailV2Dto MapLexicalResourceDetail(LexicalResourceDetailDto? original, List<ParagraphDto> paragraphs)
    {
        if (original == null)
        {
            return new LexicalResourceDetailV2Dto
            {
                BandScore = 0,
                OverallFeedback = "Lexical Resource analysis not available",
                SentenceAnalysis = new List<SentenceLevelAnalysisDto>(),
                Stats = new VocabularyRangeStatsDto()
            };
        }
        
        return new LexicalResourceDetailV2Dto
        {
            BandScore = original.BandScore,
            OverallFeedback = original.OverallFeedback,
            Strengths = original.Strengths,
            Weaknesses = original.Weaknesses,
            SentenceAnalysis = original.SentenceAnalysis ?? new List<SentenceLevelAnalysisDto>(),
            Stats = original.VocabularyStats ?? new VocabularyRangeStatsDto()
        };
    }
    
    /// <summary>
    /// Map Grammar Detail sang V2
    /// </summary>
    private GrammarDetailV2Dto MapGrammarDetail(GrammarDetailDto? original, List<ParagraphDto> paragraphs)
    {
        if (original == null)
        {
            return new GrammarDetailV2Dto
            {
                BandScore = 0,
                OverallFeedback = "Grammar analysis not available",
                SentenceAnalysis = new List<SentenceGrammarAnalysisDto>(),
                Stats = new GrammarStatsDto()
            };
        }
        
        return new GrammarDetailV2Dto
        {
            BandScore = original.BandScore,
            OverallFeedback = original.OverallFeedback,
            Strengths = original.Strengths,
            Weaknesses = original.Weaknesses,
            SentenceAnalysis = original.SentenceAnalysis ?? new List<SentenceGrammarAnalysisDto>(),
            Stats = original.GrammarStats ?? new GrammarStatsDto()
        };
    }
    
    /// <summary>
    /// Extract issues theo type từ paragraphs
    /// </summary>
    private List<IssueDto> ExtractIssuesByType(List<ParagraphDto> paragraphs)
    {
        return paragraphs
            .SelectMany(p => p.Sentences)
            .SelectMany(s => s.Issues)
            .ToList();
    }
    
    /// <summary>
    /// Map ArgumentEnhancement thành IssueDto với position
    /// </summary>
    private IssueDto? MapArgumentEnhancementToIssue(ArgumentEnhancementDto enhancement, List<ParagraphDto> paragraphs)
    {
        // Tìm paragraph và sentence chứa OriginalContent
        var (paragraph, sentence) = FindSentenceByContent(paragraphs, enhancement.OriginalContent);
        if (sentence == null) return null;
        
        return new IssueDto
        {
            Id = $"task_{Guid.NewGuid().ToString()[..8]}",
            Type = "task-response",
            Severity = DetermineTaskResponseSeverity(enhancement.ArgumentStrength),
            Position = new PositionDto
            {
                Start = sentence.StartPosition,
                End = sentence.EndPosition,
                Text = enhancement.OriginalContent
            },
            Correction = new CorrectionDto
            {
                SuggestedText = enhancement.EnhancedContent,
                Explanation = enhancement.Explanation,
                Examples = enhancement.SuggestedTechniques
            },
            Metadata = new IssueMetadataDto
            {
                CanAutoFix = false, // Task response cần human decision
                HighlightColor = "#E8F4FD", // Light blue
                Category = $"Argument Enhancement - {enhancement.EssayPart}",
                OriginalSentence = enhancement.OriginalContent,
                CorrectedSentence = enhancement.EnhancedContent
            }
        };
    }
    
    /// <summary>
    /// Map TaskAddressing thành IssueDto với position
    /// </summary>
    private IssueDto? MapTaskAddressingToIssue(TaskAddressingAnalysisDto addressing, List<ParagraphDto> paragraphs)
    {
        var (paragraph, sentence) = FindSentenceByContent(paragraphs, addressing.OriginalSentence);
        if (sentence == null) return null;
        
        return new IssueDto
        {
            Id = $"addr_{Guid.NewGuid().ToString()[..8]}",
            Type = "task-response",
            Severity = DetermineRelevanceSeverity(addressing.RelevanceScore),
            Position = new PositionDto
            {
                Start = sentence.StartPosition,
                End = sentence.EndPosition,
                Text = addressing.OriginalSentence
            },
            Correction = new CorrectionDto
            {
                SuggestedText = addressing.ImprovedSentence,
                Explanation = addressing.Explanation,
                Examples = addressing.SuggestionForImprovement
            },
            Metadata = new IssueMetadataDto
            {
                CanAutoFix = false,
                HighlightColor = "#FFF8E1", // Light amber
                Category = $"Task Addressing - {addressing.TaskPart}",
                OriginalSentence = addressing.OriginalSentence,
                CorrectedSentence = addressing.ImprovedSentence
            }
        };
    }
    
    /// <summary>
    /// Map IdeaDevelopment thành IssueDto với position
    /// </summary>
    private IssueDto? MapIdeaDevelopmentToIssue(IdeaDevelopmentDto idea, List<ParagraphDto> paragraphs)
    {
        var (paragraph, sentence) = FindSentenceByContent(paragraphs, idea.OriginalSentence);
        if (sentence == null) return null;
        
        return new IssueDto
        {
            Id = $"idea_{Guid.NewGuid().ToString()[..8]}",
            Type = "task-response",
            Severity = DetermineDevelopmentSeverity(idea.DevelopmentScore),
            Position = new PositionDto
            {
                Start = sentence.StartPosition,
                End = sentence.EndPosition,
                Text = idea.OriginalSentence
            },
            Correction = new CorrectionDto
            {
                SuggestedText = idea.ImprovedSentence,
                Explanation = idea.Explanation,
                Examples = idea.SuggestedEnhancements
            },
            Metadata = new IssueMetadataDto
            {
                CanAutoFix = false,
                HighlightColor = "#F3E5F5", // Light purple
                Category = $"Idea Development - {idea.MainIdea}",
                OriginalSentence = idea.OriginalSentence,
                CorrectedSentence = idea.ImprovedSentence
            }
        };
    }
    
    /// <summary>
    /// Tìm sentence chứa content cụ thể
    /// </summary>
    private (ParagraphDto? paragraph, SentenceDto? sentence) FindSentenceByContent(List<ParagraphDto> paragraphs, string content)
    {
        if (string.IsNullOrEmpty(content)) return (null, null);
        
        var cleanContent = CleanTextForMatching(content);
        
        foreach (var paragraph in paragraphs)
        {
            foreach (var sentence in paragraph.Sentences)
            {
                var cleanSentence = CleanTextForMatching(sentence.OriginalText);
                if (IsSentenceMatchCleaned(cleanSentence, cleanContent))
                {
                    return (paragraph, sentence);
                }
            }
        }
        
        return (null, null);
    }
    
    /// <summary>
    /// Clean text để matching chính xác hơn - bỏ dấu câu, khoảng trắng thừa
    /// </summary>
    private string CleanTextForMatching(string text)
    {
        if (string.IsNullOrEmpty(text)) return string.Empty;
        
        // Bỏ dấu câu và ký tự đặc biệt
        var cleaned = System.Text.RegularExpressions.Regex.Replace(text, @"[^\w\s]", "");
        
        // Bỏ khoảng trắng thừa và chuyển về lowercase
        cleaned = System.Text.RegularExpressions.Regex.Replace(cleaned, @"\s+", " ");
        
        return cleaned.Trim().ToLowerInvariant();
    }
    
    /// <summary>
    /// Check sentence match với cleaned text
    /// </summary>
    private bool IsSentenceMatchCleaned(string cleanSentence, string cleanContent)
    {
        if (string.IsNullOrEmpty(cleanContent)) return false;
        
        // Exact match
        if (cleanSentence.Equals(cleanContent, StringComparison.OrdinalIgnoreCase))
            return true;
        
        // Partial match (sentence chứa trong content hoặc ngược lại)
        if (cleanSentence.Contains(cleanContent, StringComparison.OrdinalIgnoreCase) ||
            cleanContent.Contains(cleanSentence, StringComparison.OrdinalIgnoreCase))
            return true;
        
        // Similarity match với cleaned text
        var similarity = CalculateCleanedSimilarity(cleanSentence, cleanContent);
        return similarity > 0.8; // 80% similarity threshold
    }
    
    /// <summary>
    /// Calculate similarity với cleaned text
    /// </summary>
    private double CalculateCleanedSimilarity(string cleanText1, string cleanText2)
    {
        var words1 = cleanText1.Split(' ', StringSplitOptions.RemoveEmptyEntries);
        var words2 = cleanText2.Split(' ', StringSplitOptions.RemoveEmptyEntries);
        
        var commonWords = words1.Intersect(words2, StringComparer.OrdinalIgnoreCase).Count();
        var totalWords = Math.Max(words1.Length, words2.Length);
        
        return totalWords > 0 ? (double)commonWords / totalWords : 0;
    }
    
    /// <summary>
    /// Determine severity cho Task Response dựa trên argument strength
    /// </summary>
    private string DetermineTaskResponseSeverity(string argumentStrength)
    {
        return argumentStrength.ToLowerInvariant() switch
        {
            "weak" => "high",
            "moderate" => "medium",
            "strong" => "low",
            _ => "medium"
        };
    }
    
    /// <summary>
    /// Determine severity dựa trên relevance score
    /// </summary>
    private string DetermineRelevanceSeverity(decimal relevanceScore)
    {
        return relevanceScore switch
        {
            < 3 => "high",
            < 6 => "medium",
            _ => "low"
        };
    }
    
    /// <summary>
    /// Determine severity dựa trên development score
    /// </summary>
    private string DetermineDevelopmentSeverity(decimal developmentScore)
    {
        return developmentScore switch
        {
            < 3 => "high",
            < 6 => "medium",
            _ => "low"
        };
    }
    
    /// <summary>
    /// Map CohesiveDevice thành IssueDto với position
    /// </summary>
    private IssueDto? MapCohesiveDeviceToIssue(CohesiveDeviceAnalysisDto device, List<ParagraphDto> paragraphs)
    {
        var (paragraph, sentence) = FindSentenceByContent(paragraphs, device.OriginalSentence);
        if (sentence == null) return null;
        
        // Tìm vị trí chính xác của device trong sentence
        var wordPosition = TextPositionHelper.FindWordPosition(
            new SentencePosition { Text = sentence.OriginalText, StartPosition = sentence.StartPosition, EndPosition = sentence.EndPosition },
            device.OriginalUsage);
        
        return new IssueDto
        {
            Id = $"coh_{Guid.NewGuid().ToString()[..8]}",
            Type = "coherence",
            Severity = DetermineCoherenceSeverity(device.EffectivenessLevel),
            Position = new PositionDto
            {
                Start = wordPosition?.StartPosition ?? sentence.StartPosition,
                End = wordPosition?.EndPosition ?? sentence.EndPosition,
                Text = device.OriginalUsage
            },
            Correction = new CorrectionDto
            {
                SuggestedText = device.ImprovedUsage,
                Alternatives = device.AlternativeDevices,
                Explanation = device.Explanation
            },
            Metadata = new IssueMetadataDto
            {
                CanAutoFix = true,
                HighlightColor = "#E1F5FE", // Light cyan
                Category = $"Cohesive Device - {device.DeviceType}",
                OriginalSentence = device.OriginalSentence,
                CorrectedSentence = device.ImprovedSentence
            }
        };
    }
    
    /// <summary>
    /// Map LogicalFlow thành IssueDto với position
    /// </summary>
    private IssueDto? MapLogicalFlowToIssue(LogicalFlowAnalysisDto flow, List<ParagraphDto> paragraphs)
    {
        var (paragraph, sentence) = FindSentenceByContent(paragraphs, flow.OriginalFlow);
        if (sentence == null) return null;
        
        return new IssueDto
        {
            Id = $"flow_{Guid.NewGuid().ToString()[..8]}",
            Type = "coherence",
            Severity = DetermineFlowSeverity(flow.FlowQuality),
            Position = new PositionDto
            {
                Start = sentence.StartPosition,
                End = sentence.EndPosition,
                Text = flow.OriginalFlow
            },
            Correction = new CorrectionDto
            {
                SuggestedText = flow.ImprovedFlow,
                Alternatives = flow.SuggestedTransitions,
                Explanation = flow.Explanation
            },
            Metadata = new IssueMetadataDto
            {
                CanAutoFix = false, // Flow cần human decision
                HighlightColor = "#F1F8E9", // Light green
                Category = $"Logical Flow - {flow.FlowType}",
                OriginalSentence = flow.OriginalFlow,
                CorrectedSentence = flow.ImprovedFlow
            }
        };
    }
    
    /// <summary>
    /// Map Referencing thành IssueDto với position
    /// </summary>
    private IssueDto? MapReferencingToIssue(ReferencingAnalysisDto reference, List<ParagraphDto> paragraphs)
    {
        var (paragraph, sentence) = FindSentenceByContent(paragraphs, reference.OriginalSentence);
        if (sentence == null) return null;
        
        var wordPosition = TextPositionHelper.FindWordPosition(
            new SentencePosition { Text = sentence.OriginalText, StartPosition = sentence.StartPosition, EndPosition = sentence.EndPosition },
            reference.OriginalReference);
        
        return new IssueDto
        {
            Id = $"ref_{Guid.NewGuid().ToString()[..8]}",
            Type = "coherence",
            Severity = DetermineClaritySeverity(reference.ClarityLevel),
            Position = new PositionDto
            {
                Start = wordPosition?.StartPosition ?? sentence.StartPosition,
                End = wordPosition?.EndPosition ?? sentence.EndPosition,
                Text = reference.OriginalReference
            },
            Correction = new CorrectionDto
            {
                SuggestedText = reference.ImprovedReference,
                Alternatives = reference.AlternativeReferences,
                Explanation = reference.Explanation
            },
            Metadata = new IssueMetadataDto
            {
                CanAutoFix = true,
                HighlightColor = "#FCE4EC", // Light pink
                Category = $"Referencing - {reference.ReferenceType}",
                OriginalSentence = reference.OriginalSentence,
                CorrectedSentence = reference.ImprovedSentence
            }
        };
    }
    
    /// <summary>
    /// Determine severity cho Coherence dựa trên effectiveness level
    /// </summary>
    private string DetermineCoherenceSeverity(string effectivenessLevel)
    {
        return effectivenessLevel.ToLowerInvariant() switch
        {
            "ineffective" => "high",
            "effective" => "medium",
            "highly effective" => "low",
            _ => "medium"
        };
    }
    
    /// <summary>
    /// Determine severity dựa trên flow quality
    /// </summary>
    private string DetermineFlowSeverity(string flowQuality)
    {
        return flowQuality.ToLowerInvariant() switch
        {
            "choppy" => "high",
            "adequate" => "medium",
            "smooth" => "low",
            _ => "medium"
        };
    }
    
    /// <summary>
    /// Determine severity dựa trên clarity level
    /// </summary>
    private string DetermineClaritySeverity(string clarityLevel)
    {
        return clarityLevel.ToLowerInvariant() switch
        {
            "unclear" => "high",
            "somewhat clear" => "medium",
            "clear" => "low",
            _ => "medium"
        };
    }
    
    /// <summary>
    /// Map StructureImprovement thành IssueDto với position
    /// </summary>
    private IssueDto? MapStructureImprovement(StructureImprovementDto structure, SentencePosition sentence)
    {
        if (structure == null || string.IsNullOrEmpty(structure.SimpleStructure))
        {
            return null;
        }
        
        return new IssueDto
        {
            Id = $"struct_{Guid.NewGuid().ToString()[..8]}",
            Type = "grammar",
            Severity = DetermineStructureSeverity(structure.BandLevel),
            Position = new PositionDto
            {
                Start = sentence.StartPosition,
                End = sentence.EndPosition,
                Text = structure.SimpleStructure
            },
            Correction = new CorrectionDto
            {
                SuggestedText = structure.ImprovedStructure,
                Explanation = structure.Explanation,
                Alternatives = structure.AlternativeStructures
            },
            Metadata = new IssueMetadataDto
            {
                CanAutoFix = false, // Structure cần human decision
                HighlightColor = "#FFF3E0", // Light orange
                Category = $"Structure Improvement - {structure.ImprovementType}",
                OriginalSentence = structure.OriginalSentence,
                CorrectedSentence = structure.ImprovedSentence,
                BandLevel = structure.BandLevel
            }
        };
    }
    
    /// <summary>
    /// Map WordChoiceError thành IssueDto với position
    /// </summary>
    private IssueDto? MapWordChoiceError(WordChoiceErrorDto wordError, SentencePosition sentence)
    {
        if (wordError == null || string.IsNullOrEmpty(wordError.IncorrectWord))
        {
            return null;
        }
        
        var wordPosition = TextPositionHelper.FindWordPosition(sentence, wordError.IncorrectWord);
        if (wordPosition == null) return null;
        
        return new IssueDto
        {
            Id = $"word_{Guid.NewGuid().ToString()[..8]}",
            Type = "vocabulary",
            Severity = DetermineWordChoiceSeverity(wordError.ErrorType),
            Position = new PositionDto
            {
                Start = wordPosition.StartPosition,
                End = wordPosition.EndPosition,
                Text = wordError.IncorrectWord
            },
            Correction = new CorrectionDto
            {
                SuggestedText = wordError.CorrectWord,
                Explanation = wordError.Explanation,
                Alternatives = wordError.AdditionalOptions
            },
            Metadata = new IssueMetadataDto
            {
                CanAutoFix = true,
                HighlightColor = "#E8F5E8", // Light green
                Category = $"Word Choice - {wordError.ErrorType}",
                OriginalSentence = sentence.Text,
                CorrectedSentence = BuildCorrectedSentence(sentence.Text, wordError.IncorrectWord, wordError.CorrectWord)
            }
        };
    }
    
    /// <summary>
    /// Map ParaphraseSuggestion thành IssueDto với position
    /// </summary>
    private IssueDto? MapParaphraseSuggestion(ParaphraseSuggestionDto paraphrase, SentencePosition sentence)
    {
        if (paraphrase == null || string.IsNullOrEmpty(paraphrase.OriginalPhrase))
        {
            return null;
        }
        
        var phrasePosition = TextPositionHelper.FindWordPosition(sentence, paraphrase.OriginalPhrase);
        if (phrasePosition == null) return null;
        
        return new IssueDto
        {
            Id = $"para_{Guid.NewGuid().ToString()[..8]}",
            Type = "paraphrase",
            Severity = "medium",
            Position = new PositionDto
            {
                Start = phrasePosition.StartPosition,
                End = phrasePosition.EndPosition,
                Text = paraphrase.OriginalPhrase
            },
            Correction = new CorrectionDto
            {
                SuggestedText = paraphrase.SuggestedPhrase,
                Explanation = paraphrase.Explanation,
                Alternatives = paraphrase.AlternativeOptions
            },
            Metadata = new IssueMetadataDto
            {
                CanAutoFix = true,
                HighlightColor = "#F3E5F5", // Light purple
                Category = "Paraphrase Suggestion",
                OriginalSentence = sentence.Text,
                CorrectedSentence = BuildCorrectedSentence(sentence.Text, paraphrase.OriginalPhrase, paraphrase.SuggestedPhrase)
            }
        };
    }
    
    /// <summary>
    /// Map CollocationImprovement thành IssueDto với position
    /// </summary>
    private IssueDto? MapCollocationImprovement(CollocationImprovementDto collocation, SentencePosition sentence)
    {
        if (collocation == null || string.IsNullOrEmpty(collocation.WeakCollocation))
        {
            return null;
        }
        
        var collocationPosition = TextPositionHelper.FindWordPosition(sentence, collocation.WeakCollocation);
        if (collocationPosition == null) return null;
        
        return new IssueDto
        {
            Id = $"coll_{Guid.NewGuid().ToString()[..8]}",
            Type = "vocabulary",
            Severity = "medium",
            Position = new PositionDto
            {
                Start = collocationPosition.StartPosition,
                End = collocationPosition.EndPosition,
                Text = collocation.WeakCollocation
            },
            Correction = new CorrectionDto
            {
                SuggestedText = collocation.StrongCollocation,
                Explanation = collocation.Explanation,
                Alternatives = collocation.RelatedCollocations
            },
            Metadata = new IssueMetadataDto
            {
                CanAutoFix = true,
                HighlightColor = "#E1F5FE", // Light cyan
                Category = "Collocation Improvement",
                OriginalSentence = sentence.Text,
                CorrectedSentence = BuildCorrectedSentence(sentence.Text, collocation.WeakCollocation, collocation.StrongCollocation)
            }
        };
    }
    
    /// <summary>
    /// Determine severity dựa trên structure band level
    /// </summary>
    private string DetermineStructureSeverity(string bandLevel)
    {
        if (string.IsNullOrEmpty(bandLevel)) return "medium";
        
        if (bandLevel.Contains("5") || bandLevel.Contains("6")) return "high";
        if (bandLevel.Contains("7")) return "medium";
        return "low";
    }
    
    /// <summary>
    /// Determine severity dựa trên word choice error type
    /// </summary>
    private string DetermineWordChoiceSeverity(string errorType)
    {
        return errorType.ToLowerInvariant() switch
        {
            "inappropriate word" => "high",
            "wrong register" => "high",
            "imprecise meaning" => "medium",
            "repetitive word" => "low",
            _ => "medium"
        };
    }
}
