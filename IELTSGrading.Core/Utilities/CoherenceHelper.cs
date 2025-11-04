using IELTSGrading.Core.Models;
using IELTSGrading.Core.Models.Responses;

namespace IELTSGrading.Core.Utilities
{
    public class CoherenceHelper
    {
        /// <summary>
        /// Merge results from multiple Coherence & Cohesion chunks
        /// </summary>
        public static CoherenceDetailDto MergeCoherenceChunkResults(List<CoherenceAnalysisResult> results)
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

            var averageBandScore = 0.0;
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
                    AlternativeReferences = r.AlternativeReferences
                }).ToList(),
                CoherenceStats = coherenceStats != null ? new CoherenceStatsDto
                {
                    TotalParagraphs = coherenceStats.TotalParagraphs,
                    CohesiveDevicesCount = coherenceStats.CohesiveDevicesCount,
                    LinkingWordsCount = coherenceStats.LinkingWordsCount,
                    PronounReferencesCount = coherenceStats.PronounReferencesCount,
                    ParagraphTransitionQuality = coherenceStats.ParagraphTransitionQuality,
                    LogicalProgressionQuality = coherenceStats.LogicalProgressionQuality,
                    CohesiveDeviceVariety = coherenceStats.CohesiveDeviceVariety
                } : new CoherenceStatsDto()
            };
        }
    }
}
