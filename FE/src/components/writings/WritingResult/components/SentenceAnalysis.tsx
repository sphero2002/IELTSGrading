import React, { useEffect, useRef } from "react";
import { SeverityBadge } from "@/components/ui/quality-level-badge";
import { Issue } from "../types";
import { getQualitySeverity, getQualityColor } from "@/constants/qualityLevels";
import { renderTextComparison } from "../utils/textComparison";

interface SentenceAnalysisProps {
    analysis: any[] | undefined;
    accent: "orange" | "red" | "green" | "blue" | "purple" | "amber" | "emerald";
    showQualityScore?: boolean;
    selectedIssueId: string | null;
    onSelectIssue: (id: string | null, range: {
        start: number;
        end: number;
        text: string;
    } | null) => void;
    idPrefix?: string;
}

export const SentenceAnalysis: React.FC<SentenceAnalysisProps> = ({
    analysis,
    accent,
    showQualityScore = true,
    selectedIssueId,
    onSelectIssue,
    idPrefix = "sa",
}) => {
    const containerRef = useRef<HTMLDivElement>(null);
    
    // Scroll to selected card when selectedIssueId changes
    useEffect(() => {
        if (!selectedIssueId || !containerRef.current) return;
        
        // Find the selected card by data-issue-id or by position match
        const selectedCard = containerRef.current.querySelector(`[data-issue-id="${selectedIssueId}"]`);
        
        if (selectedCard) {
            selectedCard.scrollIntoView({ behavior: "smooth", block: "center" });
            return;
        }
        
        // If not found by exact ID, try to find by position
        // Parse position from selectedIssueId
        const parts = selectedIssueId.split("-");
        if (parts.length >= 3) {
            const selectedEnd = parseInt(parts[parts.length - 1], 10);
            const selectedStart = parseInt(parts[parts.length - 2], 10);
            
            if (!isNaN(selectedStart) && !isNaN(selectedEnd)) {
                // Find card with matching position
                const cards = containerRef.current.querySelectorAll("[data-issue-id]");
                for (const card of cards) {
                    const cardId = card.getAttribute("data-issue-id") || "";
                    const cardParts = cardId.split("-");
                    if (cardParts.length >= 3) {
                        const cardEnd = parseInt(cardParts[cardParts.length - 1], 10);
                        const cardStart = parseInt(cardParts[cardParts.length - 2], 10);
                        
                        // Check for position match (exact or containment)
                        if (!isNaN(cardStart) && !isNaN(cardEnd)) {
                            const exactMatch = cardStart === selectedStart && cardEnd === selectedEnd;
                            const containment = (selectedStart >= cardStart && selectedEnd <= cardEnd) ||
                                              (cardStart >= selectedStart && cardEnd <= selectedEnd);
                            
                            if (exactMatch || containment) {
                                card.scrollIntoView({ behavior: "smooth", block: "center" });
                                return;
                            }
                        }
                    }
                }
            }
        }
    }, [selectedIssueId]);
    
    if (!analysis || analysis.length === 0) return null;

    const accentThemes = {
        orange: {
            border: "border-orange-200",
            ring: "ring-orange-300",
            chip: "bg-orange-50 text-orange-700",
            badge: "bg-gradient-to-r from-orange-500 to-orange-600",
            icon: "text-orange-500",
            highlight: "bg-orange-50",
        },
        red: {
            border: "border-red-200",
            ring: "ring-red-300",
            chip: "bg-red-50 text-red-700",
            badge: "bg-gradient-to-r from-red-500 to-red-600",
            icon: "text-red-500",
            highlight: "bg-red-50",
        },
        emerald: {
            border: "border-emerald-200",
            ring: "ring-emerald-300",
            chip: "bg-emerald-50 text-emerald-700",
            badge: "bg-gradient-to-r from-emerald-500 to-emerald-600",
            icon: "text-emerald-500",
            highlight: "bg-emerald-50",
        },
        green: {
            border: "border-emerald-200",
            ring: "ring-emerald-300",
            chip: "bg-emerald-50 text-emerald-700",
            badge: "bg-gradient-to-r from-emerald-500 to-emerald-600",
            icon: "text-emerald-500",
            highlight: "bg-emerald-50",
        },
        purple: {
            border: "border-purple-200",
            ring: "ring-purple-300",
            chip: "bg-purple-50 text-purple-700",
            badge: "bg-gradient-to-r from-purple-500 to-purple-600",
            icon: "text-purple-500",
            highlight: "bg-purple-50",
        },
        amber: {
            border: "border-amber-200",
            ring: "ring-amber-300",
            chip: "bg-amber-50 text-amber-700",
            badge: "bg-gradient-to-r from-amber-500 to-amber-600",
            icon: "text-amber-500",
            highlight: "bg-amber-50",
        },
        blue: {
            border: "border-blue-200",
            ring: "ring-blue-300",
            chip: "bg-blue-50 text-blue-700",
            badge: "bg-gradient-to-r from-blue-500 to-blue-600",
            icon: "text-blue-500",
            highlight: "bg-blue-50",
        },
    } as const;

    const theme =
        accentThemes[accent] ??
        accentThemes.blue;

    return (
        <div ref={containerRef} className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-200">
            <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <span className="text-xl">🔍</span>
                Sentence Analysis
            </h4>
            <div className="space-y-4">
                {analysis.map((sa: any, index: number) => {
                    // Use ID from the first issue in __issuesFromSentenceAnalysis if available
                    // This ensures the ID matches what's used in filteredIssues for essay highlighting
                    // Fallback to generating ID from position if no issues exist
                    const issueId = Array.isArray(sa?.__issuesFromSentenceAnalysis) && sa.__issuesFromSentenceAnalysis.length > 0
                        ? sa.__issuesFromSentenceAnalysis[0]?.id
                        : null;
                    const sid = issueId || `${idPrefix}-${index}-${sa?.position?.start ?? index}-${sa?.position?.end ?? index}`;
                    
                    // Check if selected by exact ID match OR by position overlap
                    // This handles cases where essay highlight uses different ID format than sentence analysis card
                    const saStart = sa?.position?.start;
                    const saEnd = sa?.position?.end;
                    const hasValidPosition = typeof saStart === "number" && typeof saEnd === "number" && saEnd > saStart;
                    
                    // Extract position from selectedIssueId if it follows sa-*-{idx}-{start}-{end} format
                    // Examples: sa-lexical-5-381-503, sa-grammar-10-100-200, lexical-paraphrase-2-50-100
                    let selectedByPosition = false;
                    if (selectedIssueId && hasValidPosition) {
                        // Parse position from ID - last two parts are start-end
                        const parts = selectedIssueId.split("-");
                        if (parts.length >= 3) {
                            const selectedEnd = parseInt(parts[parts.length - 1], 10);
                            const selectedStart = parseInt(parts[parts.length - 2], 10);
                            if (!isNaN(selectedStart) && !isNaN(selectedEnd) && selectedEnd > selectedStart) {
                                // Check if positions match exactly OR if there's significant overlap
                                const exactMatch = saStart === selectedStart && saEnd === selectedEnd;
                                // Also check for containment (issue within sentence or sentence within issue)
                                const issueContainedInSentence = selectedStart >= saStart && selectedEnd <= saEnd;
                                const sentenceContainedInIssue = saStart >= selectedStart && saEnd <= selectedEnd;
                                selectedByPosition = exactMatch || issueContainedInSentence || sentenceContainedInIssue;
                            }
                        }
                    }
                    
                    const isSelected = selectedIssueId === sid || selectedByPosition;
                    const improvementList = Array.isArray(sa?.improvements)
                        ? sa.improvements.filter(
                            (item: unknown) =>
                                typeof item === "string" && item.trim().length > 0
                        )
                        : [];

                    // Determine background color based on qualityLevel
                    const qualityColor = sa?.qualityLevel != null
                        ? getQualityColor(sa.qualityLevel)
                        : undefined;

                    const title = `Sentence ${index + 1}`;
                    const tags: string[] = [];
                    if (sa?.issues && Array.isArray(sa.issues)) {
                        tags.push(
                            ...sa.issues.filter(
                                (t: unknown) => typeof t === "string" && t.trim().length > 0
                            )
                        );
                    }
                    if (sa?.errorsFound && Array.isArray(sa.errorsFound)) {
                        tags.push(
                            ...sa.errorsFound.filter(
                                (t: unknown) => typeof t === "string" && t.trim().length > 0
                            )
                        );
                    }

                    const severityPriority = ["high", "medium-high", "medium", "low", "very-low"];
                    const defaultSeverity =
                        sa?.qualityLevel != null
                            ? getQualitySeverity(sa.qualityLevel)
                            : "medium";

                    // Get worst severity from issues - prioritize updated severity over qualityLevel
                    // This ensures consistency with essay highlighting which uses normalized severity
                    const worstSeverity =
                        Array.isArray(sa?.__issuesFromSentenceAnalysis) &&
                            sa.__issuesFromSentenceAnalysis.length > 0
                            ? sa.__issuesFromSentenceAnalysis
                                .map((issue: Issue) => {
                                    // Priority: issue.severity (updated after normalize) > qualityLevel > default
                                    // issue.severity is synced back from useFilteredIssues after normalization
                                    if (issue.severity) {
                                        return issue.severity;
                                    }
                                    const issueQuality =
                                        issue.qualityLevel !== undefined && issue.qualityLevel !== null
                                            ? issue.qualityLevel
                                            : null;
                                    return issueQuality !== null
                                        ? getQualitySeverity(issueQuality)
                                        : "medium";
                                })
                                .sort(
                                    (a, b) =>
                                        severityPriority.indexOf(a || "medium") -
                                        severityPriority.indexOf(b || "medium")
                                )[0]
                            : null;

                    return (
                        <div
                            key={sid}
                            data-issue-id={sid}
                            className={`bg-white rounded-xl border ${theme.border} cursor-pointer transition-all duration-200 shadow-sm p-5 space-y-4 ${isSelected
                                ? `ring-2 ${theme.ring} shadow-md`
                                : "hover:shadow-md hover:border-gray-300"
                                }`}
                            onClick={() => {
                                const next = selectedIssueId === sid ? null : sid;
                                if (next === null) {
                                    onSelectIssue(null, null);
                                } else if (sa?.position) {
                                    onSelectIssue(next, {
                                        start: sa.position.start,
                                        end: sa.position.end,
                                        text: sa.position.text || "",
                                    });
                                }
                            }}
                        >
                            {/* Header row with sentence title and severity */}
                            <div className="flex items-center gap-2 flex-wrap">
                                <span
                                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wide ${theme.chip}`}
                                >
                                    {title}
                                </span>
                                <SeverityBadge
                                    severity={worstSeverity || defaultSeverity}
                                    size="sm"
                                />
                                {showQualityScore &&
                                    typeof sa?.qualityScore === "number" && (
                                        <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-blue-50 text-blue-600">
                                            {sa.qualityScore.toFixed(1)}
                                        </span>
                                    )}
                            </div>
                            {/* Tags row - only show if there are tags */}
                            {tags.length > 0 && (
                                <div className="flex flex-wrap gap-1.5">
                                    {tags.map((tag, idx) => (
                                        <span
                                            key={`${sid}-tag-${idx}`}
                                            className="inline-flex items-center px-2.5 py-1 rounded-md bg-gray-100 text-gray-600 text-xs font-medium"
                                        >
                                            {tag}
                                        </span>
                                    ))}
                                </div>
                            )}
                            {/* Sentence content with comparison */}
                            <div className="bg-gradient-to-br from-gray-50 to-white border border-gray-100 rounded-lg p-4">
                                <div className="text-gray-700 leading-relaxed text-sm">
                                    {sa?.originalSentence &&
                                        (sa?.improvedSentence || sa?.correctedSentence)
                                        ? renderTextComparison(
                                            sa.originalSentence,
                                            sa.improvedSentence ?? sa.correctedSentence
                                        )
                                        : sa?.originalSentence || sa?.position?.text}
                                </div>
                            </div>
                            {/* Suggested improvements - always visible */}
                            {improvementList.length > 0 && (
                                <div className="space-y-2">
                                    <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-1.5">
                                        <span>💡</span>
                                        Suggested Improvements
                                    </div>
                                    <ul className="space-y-1.5 pl-1">
                                        {improvementList.map((item: string, idx: number) => (
                                            <li
                                                key={`${sid}-improv-${idx}`}
                                                className="flex items-start gap-2 text-sm text-gray-600"
                                            >
                                                <span className="mt-1.5 w-1 h-1 rounded-full bg-gray-400 flex-shrink-0"></span>
                                                <span>{item}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                            {/* Expanded details when selected */}
                            {isSelected && (
                                <div className="space-y-4 pt-2 border-t border-gray-100">
                                    {sa?.paraphraseSuggestions &&
                                        sa.paraphraseSuggestions.length > 0 && (
                                            <div className="space-y-2">
                                                <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-1.5">
                                                    <span>🔄</span>
                                                    Paraphrase Suggestions
                                                </div>
                                                <div className="space-y-3">
                                                    {sa.paraphraseSuggestions.map(
                                                        (p: any, i: number) => (
                                                            <div key={i} className="bg-gray-50 rounded-lg p-3 space-y-2">
                                                                <div className="flex flex-wrap gap-2 items-center">
                                                                    <span className="bg-white border border-gray-200 text-gray-700 px-2 py-1 rounded text-sm">
                                                                        {p.originalPhrase}
                                                                    </span>
                                                                    <span className="text-gray-400">→</span>
                                                                    <span className="bg-emerald-50 border border-emerald-200 text-emerald-700 px-2 py-1 rounded text-sm font-medium">
                                                                        {p.suggestedPhrase}
                                                                    </span>
                                                                </div>
                                                                {p.explanation && (
                                                                    <p className="text-sm text-gray-600">
                                                                        {p.explanation}
                                                                    </p>
                                                                )}
                                                                {p.alternativeOptions &&
                                                                    p.alternativeOptions.length > 0 && (
                                                                        <div className="flex flex-wrap gap-1.5">
                                                                            <span className="text-xs text-gray-500">Alternatives:</span>
                                                                            {p.alternativeOptions.map(
                                                                                (alt: string, ai: number) => (
                                                                                    <span
                                                                                        key={ai}
                                                                                        className="bg-amber-50 border border-amber-200 text-amber-700 px-2 py-0.5 rounded text-xs"
                                                                                    >
                                                                                        {alt}
                                                                                    </span>
                                                                                )
                                                                            )}
                                                                        </div>
                                                                    )}
                                                            </div>
                                                        )
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                    {sa?.wordChoiceErrors && sa.wordChoiceErrors.length > 0 && (
                                        <div className="space-y-2">
                                            <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-1.5">
                                                <span>📝</span>
                                                Word Choice
                                            </div>
                                            <div className="space-y-2">
                                                {sa.wordChoiceErrors.map((w: any, wi: number) => (
                                                    <div key={wi} className="bg-gray-50 rounded-lg p-3 space-y-2">
                                                        <div className="flex flex-wrap gap-2 items-center">
                                                            <span className="bg-red-50 border border-red-200 text-red-700 px-2 py-1 rounded text-sm line-through">
                                                                {w.incorrectWord}
                                                            </span>
                                                            <span className="text-gray-400">→</span>
                                                            <span className="bg-emerald-50 border border-emerald-200 text-emerald-700 px-2 py-1 rounded text-sm font-medium">
                                                                {w.correctWord}
                                                            </span>
                                                        </div>
                                                        {w.explanation && (
                                                            <p className="text-sm text-gray-600">
                                                                {w.explanation}
                                                            </p>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                    {sa?.grammarErrors && sa.grammarErrors.length > 0 && (
                                        <div className="space-y-2">
                                            <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-1.5">
                                                <span>⚠️</span>
                                                Grammar Errors
                                            </div>
                                            <div className="space-y-2">
                                                {sa.grammarErrors.map((g: any, gi: number) => (
                                                    <div key={gi} className="bg-gray-50 rounded-lg p-3 space-y-1">
                                                        {g.explanation && (
                                                            <p className="text-sm text-gray-700">
                                                                {g.explanation}
                                                            </p>
                                                        )}
                                                        {g.rule && (
                                                            <p className="text-xs text-gray-500">
                                                                <span className="font-medium">Rule:</span> {g.rule}
                                                            </p>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                    {sa?.structureImprovements &&
                                        sa.structureImprovements.length > 0 && (
                                            <div className="space-y-2">
                                                <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-1.5">
                                                    <span>📐</span>
                                                    Structure Improvements
                                                </div>
                                                <div className="space-y-2">
                                                    {sa.structureImprovements.map(
                                                        (s: any, si: number) => (
                                                            <div key={si} className="bg-gray-50 rounded-lg p-3">
                                                                {s.explanation && (
                                                                    <p className="text-sm text-gray-700">
                                                                        {s.explanation}
                                                                    </p>
                                                                )}
                                                            </div>
                                                        )
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                    {sa?.punctuationErrors &&
                                        sa.punctuationErrors.length > 0 && (
                                            <div className="space-y-2">
                                                <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-1.5">
                                                    <span>✒️</span>
                                                    Punctuation
                                                </div>
                                                <div className="space-y-2">
                                                    {sa.punctuationErrors.map((p: any, pi: number) => (
                                                        <div key={pi} className="bg-gray-50 rounded-lg p-3">
                                                            {p.explanation && (
                                                                <p className="text-sm text-gray-700">
                                                                    {p.explanation}
                                                                </p>
                                                            )}
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    {sa?.correctionsApplied &&
                                        sa.correctionsApplied.length > 0 && (
                                            <div className="space-y-2">
                                                <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-1.5">
                                                    <span>🔧</span>
                                                    Corrections Applied
                                                </div>
                                                <ul className="space-y-1 pl-1">
                                                    {sa.correctionsApplied.map(
                                                        (c: string, ci: number) => (
                                                            <li key={ci} className="flex items-start gap-2 text-sm text-gray-600">
                                                                <span className="mt-1.5 w-1 h-1 rounded-full bg-gray-400 flex-shrink-0"></span>
                                                                <span>{c}</span>
                                                            </li>
                                                        )
                                                    )}
                                                </ul>
                                            </div>
                                        )}
                                    {sa?.explanation && (
                                        <div className="space-y-2">
                                            <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-1.5">
                                                <span>ℹ️</span>
                                                Explanation
                                            </div>
                                            <div className="bg-gray-50 rounded-lg p-3">
                                                <p className="text-sm text-gray-700 leading-relaxed">
                                                    {sa.explanation}
                                                </p>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

