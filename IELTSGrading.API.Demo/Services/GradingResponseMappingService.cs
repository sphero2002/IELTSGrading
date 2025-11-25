using System.Text.RegularExpressions;
using IELTSGrading.Core.Extensions;
using IELTSGrading.Core.Models.Enums;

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
    public GradingResponseV2 MapToV2(GradingResponse originalResponse, string essayText, string prompt)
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
            Prompt = prompt,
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
                    // Map Grammar Errors with QualityLevel from sentence analysis
                    foreach (var error in grammarAnalysis.GrammarErrors)
                    {
                        var issue = MapGrammarError(error, sentence, grammarAnalysis.QualityLevel);
                        if (issue != null) issues.Add(issue);
                    }
                    
                    // Map Punctuation Errors with QualityLevel
                    foreach (var punctError in grammarAnalysis.PunctuationErrors)
                    {
                        var issue = MapPunctuationError(punctError, sentence, grammarAnalysis.QualityLevel);
                        if (issue != null) issues.Add(issue);
                    }
                    
                    // Map Structure Improvements with QualityLevel
                    foreach (var structure in grammarAnalysis.StructureImprovements)
                    {
                        var issue = MapStructureImprovement(structure, sentence, grammarAnalysis.QualityLevel);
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
                    // Map Word Choice Errors with QualityLevel from sentence analysis
                    foreach (var wordError in lexicalAnalysis.WordChoiceErrors)
                    {
                        var issue = MapWordChoiceError(wordError, sentence, lexicalAnalysis.QualityLevel);
                        if (issue != null) issues.Add(issue);
                    }
                    
                    // Map Paraphrase Suggestions with QualityLevel
                    foreach (var paraphrase in lexicalAnalysis.ParaphraseSuggestions)
                    {
                        var issue = MapParaphraseSuggestion(paraphrase, sentence, lexicalAnalysis.QualityLevel);
                        if (issue != null) issues.Add(issue);
                    }
                    
                    // Map Collocation Improvements with QualityLevel
                    foreach (var collocation in lexicalAnalysis.CollocationImprovements)
                    {
                        var issue = MapCollocationImprovement(collocation, sentence, lexicalAnalysis.QualityLevel);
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
    private IssueDto? MapGrammarError(GrammarErrorDto error, SentencePosition sentence, QualityLevel qualityLevel)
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
            Severity = qualityLevel.ToSeverity(),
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
                HighlightColor = qualityLevel.ToHighlightColor(),
                Category = error.ErrorType,
                OriginalSentence = error.OriginalSentence,
                CorrectedSentence = error.CorrectedSentence
            }
        };
    }
    
    /// <summary>
    /// Map Punctuation Error sang IssueDto
    /// </summary>
    private IssueDto? MapPunctuationError(PunctuationErrorDto error, SentencePosition sentence, QualityLevel qualityLevel)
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
            Severity = qualityLevel.ToSeverity(),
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
                HighlightColor = qualityLevel.ToHighlightColor(),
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
                OverallFeedback = "Task Response analysis not available",
                Issues = new List<IssueDto>()
            };
        }
        
        var issues = new List<IssueDto>();

        if (original.Paragraphs != null)
        {
            foreach (var paragraphAnalysis in original.Paragraphs)
            {
                var matchedParagraph = FindParagraphForAnalysis(paragraphAnalysis, paragraphs);

                // Ensure paragraphIndex reflects the actual matched paragraph so UI grouping works
                var resolvedIndex = matchedParagraph?.Index;
                if (!resolvedIndex.HasValue &&
                    paragraphAnalysis.ParagraphIndex >= 0 &&
                    paragraphAnalysis.ParagraphIndex < paragraphs.Count)
                {
                    resolvedIndex = paragraphAnalysis.ParagraphIndex;
                }

                if (!resolvedIndex.HasValue && !string.IsNullOrWhiteSpace(paragraphAnalysis.ParagraphType))
                {
                    var fallbackByType = paragraphs.FirstOrDefault(p =>
                        string.Equals(p.Type, paragraphAnalysis.ParagraphType, StringComparison.OrdinalIgnoreCase));
                    resolvedIndex = fallbackByType?.Index;
                }

                if (resolvedIndex.HasValue)
                {
                    paragraphAnalysis.ParagraphIndex = resolvedIndex.Value;
                }

                if (ShouldCreateParagraphIssue(paragraphAnalysis))
                {
                    var paragraphIssue = MapParagraphAnalysisToIssue(paragraphAnalysis, matchedParagraph);
                    if (paragraphIssue != null) issues.Add(paragraphIssue);
                }

                foreach (var idea in paragraphAnalysis.SupportingIdeas ?? Enumerable.Empty<SupportingIdeaDto>())
                {
                    var ideaIssue = MapSupportingIdeaToIssue(paragraphAnalysis, idea, paragraphs);
                    if (ideaIssue != null) issues.Add(ideaIssue);
                }

                foreach (var evidence in paragraphAnalysis.EvidenceAnalysis ?? Enumerable.Empty<EvidenceAnalysisDto>())
                {
                    var evidenceIssue = MapEvidenceAnalysisToIssue(paragraphAnalysis, evidence, paragraphs);
                    if (evidenceIssue != null) issues.Add(evidenceIssue);
                }
            }
        }
        
        return new TaskResponseDetailV2Dto
        {
            OverallFeedback = original.OverallFeedback,
            Strengths = original.Strengths,
            Weaknesses = original.Weaknesses,
            Paragraphs = original?.Paragraphs?.OrderBy(p => p.ParagraphIndex).ToList() ?? new List<ParagraphTaskResponseDto>(),
            Issues = issues.OrderBy(i => i.Position?.Start ?? int.MaxValue).ThenBy(i => i.Position?.End ?? int.MaxValue).ToList() ?? new List<IssueDto>(),
            Stats = original?.TaskResponseStats ?? new TaskResponseStatsDto()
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
            OverallFeedback = original.OverallFeedback,
            Strengths = original.Strengths,
            Weaknesses = original.Weaknesses,
            Issues = issues.OrderBy(i => i.Position?.Start ?? int.MaxValue).ThenBy(i => i.Position?.End ?? int.MaxValue).ToList(),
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
                OverallFeedback = "Lexical Resource analysis not available",
                SentenceAnalysis = new List<SentenceLexicalAnalysisDto>(),
                Stats = new VocabularyRangeStatsDto()
            };
        }
        
        return new LexicalResourceDetailV2Dto
        {
            OverallFeedback = original.OverallFeedback,
            Strengths = original.Strengths,
            Weaknesses = original.Weaknesses,
            SentenceAnalysis = original.SentenceAnalysis ?? new List<SentenceLexicalAnalysisDto>(),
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
                OverallFeedback = "Grammar analysis not available",
                SentenceAnalysis = new List<SentenceGrammarAnalysisDto>(),
                Stats = new GrammarStatsDto()
            };
        }
        
        return new GrammarDetailV2Dto
        {
            OverallFeedback = original.OverallFeedback,
            Strengths = original.Strengths,
            Weaknesses = original.Weaknesses,
            SentenceAnalysis = original.SentenceAnalysis ?? new List<SentenceGrammarAnalysisDto>(),
            Stats = original.GrammarStats ?? new GrammarStatsDto()
        };
    }
    
    /// <summary>
    /// Xác định khi nào cần tạo issue ở mức đoạn
    /// </summary>
    private bool ShouldCreateParagraphIssue(ParagraphTaskResponseDto paragraphAnalysis)
    {
        if (paragraphAnalysis == null) return false;

        bool fulfillmentIncomplete = !string.Equals(paragraphAnalysis.TaskFulfillment, "Full", StringComparison.OrdinalIgnoreCase) &&
                                     !string.Equals(paragraphAnalysis.TaskFulfillment, "Fully", StringComparison.OrdinalIgnoreCase) &&
                                     !string.Equals(paragraphAnalysis.TaskFulfillment, "Fully Addressed", StringComparison.OrdinalIgnoreCase);

        bool qualityBelowHigh = paragraphAnalysis.QualityLevel is QualityLevel.Poor or QualityLevel.Low or QualityLevel.Medium;

        return fulfillmentIncomplete
            || qualityBelowHigh
            || (paragraphAnalysis.MissingRequirements?.Any() ?? false)
            || (paragraphAnalysis.LogicalGaps?.Any() ?? false)
            || (paragraphAnalysis.SuggestedImprovements?.Any() ?? false);
    }

    /// <summary>
    /// Map phân tích đoạn thành issue tổng quan cho đoạn
    /// </summary>
    private IssueDto? MapParagraphAnalysisToIssue(ParagraphTaskResponseDto analysis, ParagraphDto? paragraphPosition)
    {
        var position = BuildParagraphPosition(paragraphPosition, analysis.OriginalText);

        return new IssueDto
        {
            Id = $"para_{Guid.NewGuid().ToString()[..8]}",
            Type = "task-response",
            Severity = analysis.QualityLevel.ToSeverity(),
            Position = position,
            Correction = new CorrectionDto
            {
                SuggestedText = analysis.SuggestedImprovements?.FirstOrDefault() ?? analysis.MainClaim ?? analysis.TopicSentence,
                Alternatives = (analysis.SuggestedImprovements ?? new List<string>()).Skip(1).ToList(),
                Explanation = BuildParagraphExplanation(analysis),
                Examples = analysis.LogicalGaps ?? new List<string>()
            },
            Metadata = new IssueMetadataDto
            {
                CanAutoFix = false,
                HighlightColor = analysis.QualityLevel.ToHighlightColor(),
                Category = $"Paragraph {analysis.ParagraphType}",
                OriginalSentence = analysis.TopicSentence,
                CorrectedSentence = analysis.SuggestedImprovements?.FirstOrDefault()
            }
        };
    }

    /// <summary>
    /// Map supporting idea thành issue
    /// </summary>
    private IssueDto? MapSupportingIdeaToIssue(ParagraphTaskResponseDto analysis, SupportingIdeaDto idea, List<ParagraphDto> paragraphs)
    {
        if (idea == null || string.IsNullOrWhiteSpace(idea.OriginalSentence))
        {
            return null;
        }

        var (paragraph, sentence) = FindSentenceByContent(paragraphs, idea.OriginalSentence);
        var position = BuildSentencePosition(sentence, paragraph, idea.OriginalSentence);

        return new IssueDto
        {
            Id = $"idea_{Guid.NewGuid().ToString()[..8]}",
            Type = "task-response",
            Severity = analysis.QualityLevel.ToSeverity(),
            Position = position,
            Correction = new CorrectionDto
            {
                SuggestedText = idea.ImprovedSentence,
                Alternatives = idea.EnhancementSuggestions ?? new List<string>(),
                Explanation = idea.Explanation,
                Examples = idea.EnhancementSuggestions ?? new List<string>()
            },
            Metadata = new IssueMetadataDto
            {
                CanAutoFix = false,
                HighlightColor = analysis.QualityLevel.ToHighlightColor(),
                Category = $"Supporting Idea - {idea.IdeaSummary}",
                OriginalSentence = idea.OriginalSentence,
                CorrectedSentence = idea.ImprovedSentence
            }
        };
    }

    /// <summary>
    /// Map evidence analysis thành issue
    /// </summary>
    private IssueDto? MapEvidenceAnalysisToIssue(ParagraphTaskResponseDto analysis, EvidenceAnalysisDto evidence, List<ParagraphDto> paragraphs)
    {
        if (evidence == null || string.IsNullOrWhiteSpace(evidence.OriginalEvidence))
        {
            return null;
        }

        var (paragraph, sentence) = FindSentenceByContent(paragraphs, evidence.OriginalEvidence);
        var position = BuildSentencePosition(sentence, paragraph, evidence.OriginalEvidence);

        return new IssueDto
        {
            Id = $"evi_{Guid.NewGuid().ToString()[..8]}",
            Type = "task-response",
            Severity = analysis.QualityLevel.ToSeverity(),
            Position = position,
            Correction = new CorrectionDto
            {
                SuggestedText = evidence.ImprovedEvidence,
                Alternatives = evidence.AlternativeExamples ?? new List<string>(),
                Explanation = evidence.Explanation,
                Examples = evidence.AlternativeExamples ?? new List<string>()
            },
            Metadata = new IssueMetadataDto
            {
                CanAutoFix = false,
                HighlightColor = analysis.QualityLevel.ToHighlightColor(),
                Category = $"Evidence - {evidence.EvidenceType}",
                OriginalSentence = evidence.OriginalEvidence,
                CorrectedSentence = evidence.ImprovedEvidence
            }
        };
    }

    private ParagraphDto? FindParagraphForAnalysis(ParagraphTaskResponseDto analysis, List<ParagraphDto> paragraphs)
    {
        if (analysis == null) return null;

        ParagraphDto? paragraphByIndex = null;
        if (analysis.ParagraphIndex >= 0)
        {
            paragraphByIndex = paragraphs.FirstOrDefault(p => p.Index == analysis.ParagraphIndex);
            if (ParagraphMatchesAnalysis(analysis, paragraphByIndex))
            {
                return paragraphByIndex;
            }
        }

        var topicMatch = FindParagraphByContent(paragraphs, analysis.TopicSentence);
        if (topicMatch != null) return topicMatch;

        var textMatch = FindParagraphByContent(paragraphs, analysis.OriginalText);
        if (textMatch != null) return textMatch;

        return paragraphByIndex;
    }

    private ParagraphDto? FindParagraphByContent(List<ParagraphDto> paragraphs, string? content)
    {
        if (string.IsNullOrWhiteSpace(content)) return null;
        return paragraphs.FirstOrDefault(p => IsParagraphMatchingContent(p, content));
    }

    private bool ParagraphMatchesAnalysis(ParagraphTaskResponseDto analysis, ParagraphDto? paragraph)
    {
        if (analysis == null || paragraph == null) return false;

        if (!string.IsNullOrWhiteSpace(analysis.TopicSentence) &&
            IsParagraphMatchingContent(paragraph, analysis.TopicSentence))
        {
            return true;
        }

        if (!string.IsNullOrWhiteSpace(analysis.OriginalText) &&
            IsParagraphMatchingContent(paragraph, analysis.OriginalText))
        {
            return true;
        }

        return false;
    }

    private bool IsParagraphMatchingContent(ParagraphDto paragraph, string content)
    {
        if (paragraph == null || string.IsNullOrWhiteSpace(content)) return false;

        var cleanParagraph = CleanTextForMatching(paragraph.OriginalText);
        var cleanContent = CleanTextForMatching(content);

        return IsSentenceMatchCleaned(cleanParagraph, cleanContent);
    }

    private PositionDto BuildParagraphPosition(ParagraphDto? paragraph, string fallbackText)
    {
        if (paragraph != null)
        {
            return new PositionDto
            {
                Start = paragraph.StartPosition,
                End = paragraph.EndPosition,
                Text = paragraph.OriginalText
            };
        }

        return new PositionDto
        {
            Start = 0,
            End = fallbackText?.Length ?? 0,
            Text = fallbackText ?? string.Empty
        };
    }

    private PositionDto BuildSentencePosition(SentenceDto? sentence, ParagraphDto? paragraph, string fallbackText)
    {
        if (sentence != null)
        {
            return new PositionDto
            {
                Start = sentence.StartPosition,
                End = sentence.EndPosition,
                Text = sentence.OriginalText
            };
        }

        return BuildParagraphPosition(paragraph, fallbackText);
    }

    private string BuildParagraphExplanation(ParagraphTaskResponseDto analysis)
    {
        var segments = new List<string>();

        if (!string.IsNullOrWhiteSpace(analysis.TaskFulfillment))
        {
            segments.Add($"Task fulfillment: {analysis.TaskFulfillment}");
        }

        if (!string.IsNullOrWhiteSpace(analysis.CoverageLevel))
        {
            segments.Add($"Coverage: {analysis.CoverageLevel}");
        }

        if (!string.IsNullOrWhiteSpace(analysis.PositionAlignment))
        {
            segments.Add($"Position alignment: {analysis.PositionAlignment}");
        }

        if (analysis.MissingRequirements?.Any() == true)
        {
            segments.Add($"Missing: {string.Join(", ", analysis.MissingRequirements)}");
        }

        if (analysis.LogicalGaps?.Any() == true)
        {
            segments.Add($"Gaps: {string.Join(", ", analysis.LogicalGaps)}");
        }

        if (analysis.SuggestedImprovements?.Any() == true)
        {
            segments.Add($"Suggested: {string.Join(" | ", analysis.SuggestedImprovements)}");
        }

        return segments.Any()
            ? string.Join(". ", segments)
            : "Paragraph requires improvement to fully address the task.";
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
    /// Map CohesiveDevice thành IssueDto với position
    /// </summary>
    private IssueDto? MapCohesiveDeviceToIssue(CohesiveDeviceAnalysisDto device, List<ParagraphDto> paragraphs)
    {
        if (string.IsNullOrEmpty(device.OriginalUsage))
        {
            _logger.LogWarning("MapCohesiveDeviceToIssue: OriginalUsage is empty, skipping");
            return null;
        }
        
        // Step 1: Tìm sentence chứa OriginalSentence
        var (paragraph, sentence) = FindSentenceByContent(paragraphs, device.OriginalSentence);
        
        // Step 2: Validate: OriginalUsage phải tồn tại trong sentence tìm được
        if (sentence != null)
        {
            var wordPosition = TextPositionHelper.FindWordPosition(
                new SentencePosition { Text = sentence.OriginalText, StartPosition = sentence.StartPosition, EndPosition = sentence.EndPosition },
                device.OriginalUsage);
            
            // Nếu tìm thấy usage trong sentence, return issue
            if (wordPosition != null)
            {
                return new IssueDto
                {
                    Id = $"coh_{Guid.NewGuid().ToString()[..8]}",
                    Type = "coherence",
                    Severity = device.QualityLevel.ToSeverity(),
                    Position = new PositionDto
                    {
                        Start = wordPosition.StartPosition,
                        End = wordPosition.EndPosition,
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
                        HighlightColor = device.QualityLevel.ToHighlightColor(),
                        Category = $"Cohesive Device - {device.DeviceType}",
                        OriginalSentence = device.OriginalSentence,
                        CorrectedSentence = device.ImprovedSentence
                    }
                };
            }
            
            // Nếu không tìm thấy trong sentence, log warning và thử tìm sentence chứa usage trực tiếp
            _logger.LogWarning(
                "MapCohesiveDeviceToIssue: OriginalUsage '{Usage}' not found in OriginalSentence '{Sentence}'. Trying to find sentence containing usage.",
                device.OriginalUsage, device.OriginalSentence);
        }
        
        // Step 3: Fallback: Tìm sentence chứa trực tiếp OriginalUsage
        var usageSentence = FindSentenceContainingReference(paragraphs, device.OriginalUsage);
        if (usageSentence == null)
        {
            _logger.LogWarning(
                "MapCohesiveDeviceToIssue: Cannot find sentence containing OriginalUsage '{Usage}'. Skipping issue.",
                device.OriginalUsage);
            return null;
        }
        
        // Tìm vị trí của usage trong sentence này
        var fallbackWordPosition = TextPositionHelper.FindWordPosition(
            new SentencePosition { Text = usageSentence.OriginalText, StartPosition = usageSentence.StartPosition, EndPosition = usageSentence.EndPosition },
            device.OriginalUsage);
        
        if (fallbackWordPosition == null)
        {
            _logger.LogWarning(
                "MapCohesiveDeviceToIssue: Cannot find position of '{Usage}' in found sentence. Skipping issue.",
                device.OriginalUsage);
            return null;
        }
        
        return new IssueDto
        {
            Id = $"coh_{Guid.NewGuid().ToString()[..8]}",
            Type = "coherence",
            Severity = device.QualityLevel.ToSeverity(),
            Position = new PositionDto
            {
                Start = fallbackWordPosition.StartPosition,
                End = fallbackWordPosition.EndPosition,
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
                HighlightColor = device.QualityLevel.ToHighlightColor(),
                Category = $"Cohesive Device - {device.DeviceType}",
                OriginalSentence = usageSentence.OriginalText, // Use actual sentence found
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
            Severity = flow.QualityLevel.ToSeverity(),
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
                HighlightColor = flow.QualityLevel.ToHighlightColor(),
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
        if (string.IsNullOrEmpty(reference.OriginalReference))
        {
            _logger.LogWarning("MapReferencingToIssue: OriginalReference is empty, skipping");
            return null;
        }
        
        SentenceDto? targetSentence = null;
        WordPosition? wordPosition = null;
        
        // Step 1: Ưu tiên tìm sentence bằng OriginalSentence và ImprovedSentence (so sánh diff)
        if (!string.IsNullOrEmpty(reference.OriginalSentence) && !string.IsNullOrEmpty(reference.ImprovedSentence))
        {
            var (paragraph, sentence) = FindSentenceByContent(paragraphs, reference.OriginalSentence);
            
            if (sentence != null)
            {
                // Thử tìm vị trí bằng cách so sánh OriginalSentence và ImprovedSentence
                var diffPosition = FindReferencePositionByDiff(
                    sentence,
                    reference.OriginalSentence,
                    reference.ImprovedSentence,
                    reference.OriginalReference);
                
                if (diffPosition != null)
                {
                    targetSentence = sentence;
                    wordPosition = diffPosition;
                    _logger.LogInformation(
                        "MapReferencingToIssue: Found position using OriginalSentence/ImprovedSentence diff for '{Reference}'",
                        reference.OriginalReference);
                }
                else
                {
                    // Fallback: Tìm trực tiếp OriginalReference trong sentence
                    var foundPosition = TextPositionHelper.FindWordPosition(
                        new SentencePosition { Text = sentence.OriginalText, StartPosition = sentence.StartPosition, EndPosition = sentence.EndPosition },
                        reference.OriginalReference);
                    
                    if (foundPosition != null)
                    {
                        targetSentence = sentence;
                        wordPosition = foundPosition;
                        _logger.LogInformation(
                            "MapReferencingToIssue: Found position directly in OriginalSentence for '{Reference}'",
                            reference.OriginalReference);
                    }
                }
            }
        }
        
        // Step 2: Nếu không tìm được từ OriginalSentence, thử dùng ReferencePhrase
        if (targetSentence == null || wordPosition == null)
        {
            if (!string.IsNullOrEmpty(reference.ReferencePhrase))
            {
                targetSentence = FindSentenceContainingPhrase(paragraphs, reference.ReferencePhrase);
                if (targetSentence != null)
                {
                    wordPosition = TextPositionHelper.FindWordPosition(
                        new SentencePosition { Text = targetSentence.OriginalText, StartPosition = targetSentence.StartPosition, EndPosition = targetSentence.EndPosition },
                        reference.OriginalReference);
                    
                    if (wordPosition != null)
                    {
                        _logger.LogInformation(
                            "MapReferencingToIssue: Found sentence from ReferencePhrase '{Phrase}'",
                            reference.ReferencePhrase);
                    }
                }
            }
        }
        
        // Step 3: Fallback - thử extract context phrase từ explanation
        if (targetSentence == null || wordPosition == null)
        {
            var contextPhrase = ExtractContextPhraseFromExplanation(reference.Explanation, reference.OriginalReference);
            if (!string.IsNullOrEmpty(contextPhrase))
            {
                targetSentence = FindSentenceContainingPhrase(paragraphs, contextPhrase);
                if (targetSentence != null)
                {
                    wordPosition = TextPositionHelper.FindWordPosition(
                        new SentencePosition { Text = targetSentence.OriginalText, StartPosition = targetSentence.StartPosition, EndPosition = targetSentence.EndPosition },
                        reference.OriginalReference);
                    
                    if (wordPosition != null)
                    {
                        _logger.LogInformation(
                            "MapReferencingToIssue: Found sentence from explanation context phrase '{Phrase}'",
                            contextPhrase);
                    }
                }
            }
        }
        
        // Step 4: Fallback: Tìm sentence chứa trực tiếp OriginalReference
        if (targetSentence == null || wordPosition == null)
        {
            targetSentence = FindSentenceContainingReference(paragraphs, reference.OriginalReference);
            if (targetSentence != null)
            {
                wordPosition = TextPositionHelper.FindWordPosition(
                    new SentencePosition { Text = targetSentence.OriginalText, StartPosition = targetSentence.StartPosition, EndPosition = targetSentence.EndPosition },
                    reference.OriginalReference);
            }
        }
        
        // Step 5: Nếu vẫn không tìm được, skip
        if (targetSentence == null || wordPosition == null)
        {
            _logger.LogWarning(
                "MapReferencingToIssue: Cannot find sentence containing OriginalReference '{Reference}'. Skipping issue.",
                reference.OriginalReference);
            return null;
        }
        
        return new IssueDto
        {
            Id = $"ref_{Guid.NewGuid().ToString()[..8]}",
            Type = "coherence",
            Severity = reference.QualityLevel.ToSeverity(),
            Position = new PositionDto
            {
                Start = wordPosition.StartPosition,
                End = wordPosition.EndPosition,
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
                HighlightColor = reference.QualityLevel.ToHighlightColor(),
                Category = $"Referencing - {reference.ReferenceType}",
                OriginalSentence = targetSentence.OriginalText, // Use actual sentence found
                CorrectedSentence = reference.ImprovedSentence
            }
        };
    }
    
    /// <summary>
    /// Tìm vị trí của reference bằng cách so sánh OriginalSentence và ImprovedSentence
    /// </summary>
    private WordPosition? FindReferencePositionByDiff(
        SentenceDto sentence,
        string originalSentence,
        string improvedSentence,
        string originalReference)
    {
        if (string.IsNullOrEmpty(originalSentence) || string.IsNullOrEmpty(improvedSentence) || string.IsNullOrEmpty(originalReference))
            return null;
        
        // Clean texts để so sánh
        var cleanOriginal = CleanTextForMatching(originalSentence);
        var cleanImproved = CleanTextForMatching(improvedSentence);
        var cleanSentence = CleanTextForMatching(sentence.OriginalText);
        
        // Kiểm tra xem sentence có match với originalSentence không
        if (!IsSentenceMatchCleaned(cleanSentence, cleanOriginal))
            return null;
        
        // Strategy 1: Tìm OriginalReference trực tiếp trong sentence (ưu tiên nhất)
        var directIndex = sentence.OriginalText.IndexOf(originalReference, StringComparison.OrdinalIgnoreCase);
        if (directIndex >= 0)
        {
            // Verify: Kiểm tra xem reference này có nằm trong phần khác biệt giữa original và improved không
            var diffRange = FindDifferenceRange(originalSentence, improvedSentence);
            if (diffRange.HasValue)
            {
                // Map index từ sentence về originalSentence để so sánh
                var sentenceInOriginal = originalSentence.IndexOf(sentence.OriginalText, StringComparison.OrdinalIgnoreCase);
                if (sentenceInOriginal >= 0)
                {
                    var referenceInOriginal = sentenceInOriginal + directIndex;
                    // Kiểm tra xem reference có nằm trong diff range không
                    if (referenceInOriginal >= diffRange.Value.Start && referenceInOriginal <= diffRange.Value.End)
                    {
                        return new WordPosition
                        {
                            Word = originalReference,
                            StartPosition = sentence.StartPosition + directIndex,
                            EndPosition = sentence.StartPosition + directIndex + originalReference.Length,
                            RelativeStartInSentence = directIndex,
                            RelativeEndInSentence = directIndex + originalReference.Length
                        };
                    }
                }
            }
            
            // Nếu không có diff range rõ ràng, vẫn dùng direct index
            return new WordPosition
            {
                Word = originalReference,
                StartPosition = sentence.StartPosition + directIndex,
                EndPosition = sentence.StartPosition + directIndex + originalReference.Length,
                RelativeStartInSentence = directIndex,
                RelativeEndInSentence = directIndex + originalReference.Length
            };
        }
        
        // Strategy 2: Tìm phần khác biệt và kiểm tra xem có chứa OriginalReference không
        var diffRange2 = FindDifferenceRange(originalSentence, improvedSentence);
        if (diffRange2.HasValue)
        {
            var diffText = originalSentence.Substring(diffRange2.Value.Start, diffRange2.Value.End - diffRange2.Value.Start).Trim();
            
            // Kiểm tra xem diffText có chứa OriginalReference không
            if (diffText.Contains(originalReference, StringComparison.OrdinalIgnoreCase))
            {
                // Tìm vị trí của OriginalReference trong sentence
                var referenceIndex = sentence.OriginalText.IndexOf(originalReference, StringComparison.OrdinalIgnoreCase);
                if (referenceIndex >= 0)
                {
                    return new WordPosition
                    {
                        Word = originalReference,
                        StartPosition = sentence.StartPosition + referenceIndex,
                        EndPosition = sentence.StartPosition + referenceIndex + originalReference.Length,
                        RelativeStartInSentence = referenceIndex,
                        RelativeEndInSentence = referenceIndex + originalReference.Length
                    };
                }
            }
        }
        
        return null;
    }
    
    /// <summary>
    /// Tìm range (start, end) của phần khác biệt giữa hai câu
    /// </summary>
    private (int Start, int End)? FindDifferenceRange(string text1, string text2)
    {
        if (string.IsNullOrEmpty(text1) || string.IsNullOrEmpty(text2))
            return null;
        
        var diffStart = FindFirstDifferenceIndex(text1, text2);
        var diffEnd = FindLastDifferenceIndex(text1, text2);
        
        if (diffStart < 0 || diffEnd < 0 || diffStart >= diffEnd)
            return null;
        
        return (diffStart, diffEnd);
    }
    
    /// <summary>
    /// Tìm index của ký tự đầu tiên khác biệt giữa hai string
    /// </summary>
    private int FindFirstDifferenceIndex(string text1, string text2)
    {
        if (string.IsNullOrEmpty(text1) || string.IsNullOrEmpty(text2))
            return -1;
        
        var minLength = Math.Min(text1.Length, text2.Length);
        
        // Tìm từ đầu
        for (int i = 0; i < minLength; i++)
        {
            if (char.ToLowerInvariant(text1[i]) != char.ToLowerInvariant(text2[i]))
            {
                // Lùi lại để tìm đầu của word/phrase
                while (i > 0 && char.IsLetterOrDigit(text1[i - 1]))
                    i--;
                return i;
            }
        }
        
        // Nếu một string ngắn hơn, phần khác biệt bắt đầu từ minLength
        if (text1.Length != text2.Length)
            return minLength;
        
        return -1; // Không có khác biệt
    }
    
    /// <summary>
    /// Tìm index của ký tự cuối cùng khác biệt giữa hai string
    /// </summary>
    private int FindLastDifferenceIndex(string text1, string text2)
    {
        if (string.IsNullOrEmpty(text1) || string.IsNullOrEmpty(text2))
            return -1;
        
        var maxLength = Math.Max(text1.Length, text2.Length);
        var minLength = Math.Min(text1.Length, text2.Length);
        
        // Tìm từ cuối
        for (int i = 0; i < minLength; i++)
        {
            var idx1 = text1.Length - 1 - i;
            var idx2 = text2.Length - 1 - i;
            
            if (char.ToLowerInvariant(text1[idx1]) != char.ToLowerInvariant(text2[idx2]))
            {
                // Tiến lên để tìm cuối của word/phrase
                var endIdx = idx1 + 1;
                while (endIdx < text1.Length && char.IsLetterOrDigit(text1[endIdx]))
                    endIdx++;
                return endIdx;
            }
        }
        
        // Nếu một string dài hơn, phần khác biệt kết thúc ở maxLength
        if (text1.Length != text2.Length)
            return maxLength;
        
        return -1; // Không có khác biệt
    }
    
    /// <summary>
    /// Extract context phrase từ explanation (ví dụ: "it gives people an opportunity" từ explanation)
    /// </summary>
    private string? ExtractContextPhraseFromExplanation(string explanation, string reference)
    {
        if (string.IsNullOrEmpty(explanation) || string.IsNullOrEmpty(reference))
            return null;
        
        // Tìm pattern: 'reference' in 'phrase' hoặc "reference" in "phrase"
        var pattern = $@"['""]({Regex.Escape(reference)}[^'""]{{3,50}})['""]";
        var match = Regex.Match(explanation, pattern, RegexOptions.IgnoreCase);
        
        if (match.Success && match.Groups.Count > 1)
        {
            var phrase = match.Groups[1].Value.Trim();
            // Đảm bảo phrase bắt đầu bằng reference
            if (phrase.StartsWith(reference, StringComparison.OrdinalIgnoreCase))
            {
                return phrase;
            }
        }
        
        return null;
    }
    
    /// <summary>
    /// Tìm sentence chứa phrase cụ thể
    /// </summary>
    private SentenceDto? FindSentenceContainingPhrase(List<ParagraphDto> paragraphs, string phrase)
    {
        if (string.IsNullOrEmpty(phrase)) return null;
        
        var cleanPhrase = CleanTextForMatching(phrase);
        
        foreach (var paragraph in paragraphs)
        {
            foreach (var sentence in paragraph.Sentences)
            {
                var cleanSentence = CleanTextForMatching(sentence.OriginalText);
                // Check if sentence contains the phrase
                if (cleanSentence.Contains(cleanPhrase, StringComparison.OrdinalIgnoreCase))
                {
                    // Verify the phrase actually exists in the original sentence
                    if (sentence.OriginalText.Contains(phrase, StringComparison.OrdinalIgnoreCase))
                    {
                        return sentence;
                    }
                }
            }
        }
        
        return null;
    }
    
    /// <summary>
    /// Tìm sentence chứa reference word/phrase
    /// </summary>
    private SentenceDto? FindSentenceContainingReference(List<ParagraphDto> paragraphs, string reference)
    {
        if (string.IsNullOrEmpty(reference)) return null;
        
        var cleanReference = CleanTextForMatching(reference);
        
        foreach (var paragraph in paragraphs)
        {
            foreach (var sentence in paragraph.Sentences)
            {
                var cleanSentence = CleanTextForMatching(sentence.OriginalText);
                // Check if sentence contains the reference
                if (cleanSentence.Contains(cleanReference, StringComparison.OrdinalIgnoreCase))
                {
                    // Verify the reference actually exists in the original sentence (not just cleaned)
                    if (sentence.OriginalText.Contains(reference, StringComparison.OrdinalIgnoreCase))
                    {
                        return sentence;
                    }
                }
            }
        }
        
        return null;
    }
    
    /// <summary>
    /// Map StructureImprovement thành IssueDto với position
    /// </summary>
    private IssueDto? MapStructureImprovement(StructureImprovementDto structure, SentencePosition sentence, QualityLevel qualityLevel)
    {
        if (structure == null || string.IsNullOrEmpty(structure.SimpleStructure))
        {
            return null;
        }
        
        return new IssueDto
        {
            Id = $"struct_{Guid.NewGuid().ToString()[..8]}",
            Type = "grammar",
            Severity = qualityLevel.ToSeverity(),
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
                HighlightColor = qualityLevel.ToHighlightColor(),
                Category = $"Structure Improvement - {structure.ImprovementType}",
                OriginalSentence = structure.OriginalSentence,
                CorrectedSentence = structure.ImprovedSentence,
            }
        };
    }
    
    /// <summary>
    /// Map WordChoiceError thành IssueDto với position
    /// </summary>
    private IssueDto? MapWordChoiceError(WordChoiceErrorDto wordError, SentencePosition sentence, QualityLevel qualityLevel)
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
            Severity = qualityLevel.ToSeverity(),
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
                HighlightColor = qualityLevel.ToHighlightColor(),
                Category = $"Word Choice - {wordError.ErrorType}",
                OriginalSentence = sentence.Text,
                CorrectedSentence = BuildCorrectedSentence(sentence.Text, wordError.IncorrectWord, wordError.CorrectWord)
            }
        };
    }
    
    /// <summary>
    /// Map ParaphraseSuggestion thành IssueDto với position
    /// </summary>
    private IssueDto? MapParaphraseSuggestion(ParaphraseSuggestionDto paraphrase, SentencePosition sentence, QualityLevel qualityLevel)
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
                HighlightColor = qualityLevel.ToHighlightColor(),
                Category = "Paraphrase Suggestion",
                OriginalSentence = sentence.Text,
                CorrectedSentence = BuildCorrectedSentence(sentence.Text, paraphrase.OriginalPhrase, paraphrase.SuggestedPhrase)
            }
        };
    }
    
    /// <summary>
    /// Map CollocationImprovement thành IssueDto với position
    /// </summary>
    private IssueDto? MapCollocationImprovement(CollocationImprovementDto collocation, SentencePosition sentence, QualityLevel qualityLevel)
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
            Severity = qualityLevel.ToSeverity(),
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
                HighlightColor = qualityLevel.ToHighlightColor(),
                Category = "Collocation Improvement",
                OriginalSentence = sentence.Text,
                CorrectedSentence = BuildCorrectedSentence(sentence.Text, collocation.WeakCollocation, collocation.StrongCollocation)
            }
        };
    }
}
