using IELTSGrading.Core.Models;
using IELTSGrading.Core.Models.Responses;

namespace IELTSGrading.Core.Utilities
{
    public class TaskResponseHelper
    {
        /// <summary>
        /// Merge results from multiple Task Response chunks
        /// </summary>
        public static TaskResponseDetailDto MergeTaskResponseChunkResults(List<TaskResponseAnalysisResult> results)
        {
            if (!results.Any())
            {
                return new TaskResponseDetailDto();
            }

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
                OverallFeedback = overallFeedback,
                Strengths = allStrengths,
                Weaknesses = allWeaknesses,
                TaskAddressing = allTaskAddressing.Select(t => new TaskAddressingAnalysisDto
                {
                    TaskPart = t.TaskPart,
                    StudentResponse = t.StudentResponse,
                    AddressingQuality = t.AddressingQuality,
                    QualityLevel = t.QualityLevel,
                    OriginalSentence = t.OriginalSentence,
                    ImprovedSentence = t.ImprovedSentence,
                    Explanation = t.Explanation,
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
                    ImprovementSuggestions = p.ImprovementSuggestions
                }).ToList(),
                IdeaDevelopment = allIdeaDevelopment.Select(i => new IdeaDevelopmentDto
                {
                    MainIdea = i.MainIdea,
                    DevelopmentLevel = i.DevelopmentLevel,
                    QualityLevel = i.QualityLevel,
                    SupportingDetails = i.SupportingDetails,
                    OriginalSentence = i.OriginalSentence,
                    ImprovedSentence = i.ImprovedSentence,
                    Explanation = i.Explanation,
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
                    AlternativeExamples = e.AlternativeExamples
                }).ToList(),
                ArgumentEnhancement = allArgumentEnhancement.Select(a => new ArgumentEnhancementDto
                {
                    EssayPart = a.EssayPart,
                    OriginalContent = a.OriginalContent,
                    EnhancedContent = a.EnhancedContent,
                    ArgumentStrength = a.ArgumentStrength,
                    QualityLevel = a.QualityLevel,
                    IssuesIdentified = a.IssuesIdentified,
                    Improvements = a.Improvements,
                    Explanation = a.Explanation,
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
    }
}
