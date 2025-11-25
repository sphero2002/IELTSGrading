using System;
using System.Linq;
using IELTSGrading.Core.Models;
using IELTSGrading.Core.Models.Responses;

namespace IELTSGrading.Core.Utilities
{
    public class TaskResponseHelper
    {
        /// <summary>
        /// Merge results from multiple Task Response chunks
        /// </summary>
        public static TaskResponseDetailDto MergeTaskResponseChunkResults(List<TaskResponseAnalysisResult> results, string? synthesizedFeedback = null)
        {
            if (!results.Any())
            {
                return new TaskResponseDetailDto();
            }

            // Use synthesized feedback if provided, otherwise empty (backward compatibility)
            var overallFeedback = synthesizedFeedback ?? string.Empty;

            // Strengths/Weaknesses cũng do API khác trả về nên để trống tại đây
            var allStrengths = new List<string>();
            var allWeaknesses = new List<string>();
            var allParagraphs = results.SelectMany(r => r.Paragraphs).OrderBy(p => p.ParagraphIndex).ToList();

            // Get task response stats from the last chunk that has them
            var taskResponseStats = results
                .Select(r => r.TaskResponseStats)
                .FirstOrDefault(s => s != null);

            var paragraphDtos = allParagraphs.Select(p => new ParagraphTaskResponseDto
            {
                ParagraphIndex = p.ParagraphIndex,
                ParagraphType = p.ParagraphType,
                OriginalText = p.OriginalText,
                TopicSentence = p.TopicSentence,
                MainClaim = p.MainClaim,
                TaskFulfillment = p.TaskFulfillment,
                CoverageLevel = p.CoverageLevel,
                PositionAlignment = p.PositionAlignment,
                QualityLevel = p.QualityLevel,
                SupportingIdeas = p.SupportingIdeas.Select(si => new SupportingIdeaDto
                {
                    IdeaSummary = si.IdeaSummary,
                    DevelopmentLevel = si.DevelopmentLevel,
                    OriginalSentence = si.OriginalSentence,
                    ImprovedSentence = si.ImprovedSentence,
                    Explanation = si.Explanation,
                    EnhancementSuggestions = si.EnhancementSuggestions
                }).ToList(),
                EvidenceAnalysis = p.EvidenceAnalysis.Select(ev => new EvidenceAnalysisDto
                {
                    EvidenceType = ev.EvidenceType,
                    OriginalEvidence = ev.OriginalEvidence,
                    Effectiveness = ev.Effectiveness,
                    Explanation = ev.Explanation,
                    ImprovedEvidence = ev.ImprovedEvidence,
                    AlternativeExamples = ev.AlternativeExamples
                }).ToList(),
                MissingRequirements = p.MissingRequirements,
                LogicalGaps = p.LogicalGaps,
                SuggestedImprovements = p.SuggestedImprovements
            }).ToList();

            var statsDto = taskResponseStats != null && taskResponseStats.TotalParagraphs >= allParagraphs.Count && allParagraphs.Count > 0
                ? new TaskResponseStatsDto
                {
                    TotalParagraphs = taskResponseStats.TotalParagraphs,
                    ParagraphsMeetingTask = taskResponseStats.ParagraphsMeetingTask,
                    TaskCompletionRate = (decimal)taskResponseStats.TaskCompletionRate,
                    MainIdeasCount = taskResponseStats.MainIdeasCount,
                    FullyDevelopedIdeas = taskResponseStats.FullyDevelopedIdeas,
                    RelevantExamplesCount = taskResponseStats.RelevantExamplesCount,
                    PositionConsistency = taskResponseStats.PositionConsistency,
                    OverallTaskAchievement = taskResponseStats.OverallTaskAchievement
                }
                : BuildStatsFromParagraphs(paragraphDtos);

            return new TaskResponseDetailDto
            {
                OverallFeedback = overallFeedback,
                Strengths = allStrengths,
                Weaknesses = allWeaknesses,
                Paragraphs = paragraphDtos,
                TaskResponseStats = statsDto
            };
        }

        private static TaskResponseStatsDto BuildStatsFromParagraphs(List<ParagraphTaskResponseDto> paragraphs)
        {
            if (paragraphs == null || !paragraphs.Any())
            {
                return new TaskResponseStatsDto();
            }

            int totalParagraphs = paragraphs.Count;
            int paragraphsMeetingTask = paragraphs.Count(p =>
                string.Equals(p.TaskFulfillment, "Full", StringComparison.OrdinalIgnoreCase) ||
                string.Equals(p.TaskFulfillment, "Fully", StringComparison.OrdinalIgnoreCase) ||
                string.Equals(p.TaskFulfillment, "Fully Addressed", StringComparison.OrdinalIgnoreCase));

            int mainIdeasCount = paragraphs.Count(p => !string.IsNullOrWhiteSpace(p.MainClaim));
            int fullyDevelopedIdeas = paragraphs.Count(p =>
                p.SupportingIdeas.Any(si =>
                    string.Equals(si.DevelopmentLevel, "Strong", StringComparison.OrdinalIgnoreCase)) &&
                p.EvidenceAnalysis.Any(ev =>
                    string.Equals(ev.Effectiveness, "High", StringComparison.OrdinalIgnoreCase)));

            int relevantExamplesCount = paragraphs.Sum(p =>
                p.EvidenceAnalysis.Count(ev => !string.IsNullOrWhiteSpace(ev.OriginalEvidence)));

            var completionRate = totalParagraphs == 0
                ? 0
                : (decimal)Math.Round((double)paragraphsMeetingTask / totalParagraphs * 100, 2);

            var positionConsistency = paragraphs.All(p =>
                string.Equals(p.PositionAlignment, "Aligned", StringComparison.OrdinalIgnoreCase) ||
                string.IsNullOrWhiteSpace(p.PositionAlignment))
                ? "Consistent"
                : "Partially consistent";

            var overallAchievement = paragraphsMeetingTask switch
            {
                0 => "Not achieved",
                var value when value == totalParagraphs => "Fully achieved",
                _ => "Partially achieved"
            };

            return new TaskResponseStatsDto
            {
                TotalParagraphs = totalParagraphs,
                ParagraphsMeetingTask = paragraphsMeetingTask,
                TaskCompletionRate = completionRate,
                MainIdeasCount = mainIdeasCount,
                FullyDevelopedIdeas = fullyDevelopedIdeas,
                RelevantExamplesCount = relevantExamplesCount,
                PositionConsistency = positionConsistency,
                OverallTaskAchievement = overallAchievement
            };
        }
    }
}
