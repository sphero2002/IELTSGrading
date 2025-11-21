import React from "react";
import { SeverityBadge } from "@/components/ui/quality-level-badge";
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
}

export const SentenceAnalysis: React.FC<SentenceAnalysisProps> = ({
    analysis,
    accent,
    showQualityScore = true,
    selectedIssueId,
    onSelectIssue,
}) => {
    if (!analysis || analysis.length === 0) return null;

    const accentClasses =
        accent === "orange"
            ? {
                container:
                    "bg-gradient-to-r from-orange-50 to-white border-l-4 border-orange-400",
                selected: "bg-gradient-to-r from-orange-100 to-orange-50 ring-2 ring-orange-300",
                badge: "bg-gradient-to-r from-orange-500 to-orange-600",
            }
            : accent === "red"
                ? {
                    container: "bg-gradient-to-r from-red-50 to-white border-l-4 border-red-400",
                    selected: "bg-gradient-to-r from-red-100 to-red-50 ring-2 ring-red-300",
                    badge: "bg-gradient-to-r from-red-500 to-red-600",
                }
                : accent === "green" || accent === "emerald"
                    ? {
                        container:
                            "bg-gradient-to-r from-emerald-50 to-white border-l-4 border-emerald-400",
                        selected: "bg-gradient-to-r from-emerald-100 to-emerald-50 ring-2 ring-emerald-300",
                        badge: "bg-gradient-to-r from-emerald-500 to-emerald-600",
                    }
                    : accent === "purple"
                        ? {
                            container:
                                "bg-gradient-to-r from-purple-50 to-white border-l-4 border-purple-400",
                            selected: "bg-gradient-to-r from-purple-100 to-purple-50 ring-2 ring-purple-300",
                            badge: "bg-gradient-to-r from-purple-500 to-purple-600",
                        }
                        : accent === "amber"
                            ? {
                                container:
                                    "bg-gradient-to-r from-amber-50 to-white border-l-4 border-amber-400",
                                selected: "bg-gradient-to-r from-amber-100 to-amber-50 ring-2 ring-amber-300",
                                badge: "bg-gradient-to-r from-amber-500 to-amber-600",
                            }
                            : {
                                container:
                                    "bg-gradient-to-r from-blue-50 to-white border-l-4 border-blue-400",
                                selected: "bg-gradient-to-r from-blue-100 to-blue-50 ring-2 ring-blue-300",
                                badge: "bg-gradient-to-r from-blue-500 to-blue-600",
                            };

    return (
        <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm hover:shadow-md transition-shadow duration-200">
            <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <span className="text-xl">🔍</span>
                Sentence Analysis
            </h4>
            <div className="space-y-4">
                {analysis.map((sa: any, index: number) => {
                    // Include index in key to ensure uniqueness even if positions overlap
                    const sid = `sa-${index}-${sa?.position?.start ?? index}-${sa?.position?.end ?? index
                        }`;
                    const isSelected = selectedIssueId === sid;

                    // Determine background color based on qualityLevel
                    const qualityColor = sa?.qualityLevel != null
                        ? getQualityColor(sa.qualityLevel)
                        : undefined;

                    // Determine title - Priority: issues > errorsFound > Sentence {index +1}
                    let title = `Sentence ${index + 1}`;
                    if (sa?.issues && Array.isArray(sa.issues) && sa.issues.length > 0) {
                        title = sa.issues.join(", ");
                    } else if (
                        sa?.errorsFound &&
                        Array.isArray(sa.errorsFound) &&
                        sa.errorsFound.length > 0
                    ) {
                        title = sa.errorsFound.join(", ");
                    }

                    return (
                        <div
                            key={sid}
                            data-issue-id={sid}
                            className={`${accentClasses.container
                                } p-4 rounded-lg cursor-pointer transition-all duration-200 shadow-sm ${isSelected ? `${accentClasses.selected} shadow-md` : "hover:shadow-md"
                                }`}
                            style={{
                                backgroundColor: qualityColor 
                                    ? (isSelected 
                                        ? `color-mix(in srgb, ${qualityColor} 85%, white)` 
                                        : qualityColor)
                                    : isSelected
                                    ? undefined // Use accentClasses.selected background when no qualityColor
                                    : undefined,
                            }}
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
                            <div className="flex justify-between items-center mb-3">
                                <span
                                    className={`${accentClasses.badge} text-white px-3 py-1 rounded-md text-xs font-semibold shadow-sm`}
                                >
                                    {title}
                                </span>
                                <div className="flex items-center gap-2">
                                    {sa?.qualityLevel != null && (
                                        <SeverityBadge
                                            severity={getQualitySeverity(sa.qualityLevel)}
                                            size="sm"
                                        />
                                    )}
                                    {showQualityScore &&
                                        typeof sa?.qualityScore === "number" && (
                                            <span className="px-3 py-1 rounded text-sm font-bold bg-blue-100 text-blue-800">
                                                Score {sa.qualityScore.toFixed(2)}
                                            </span>
                                        )}
                                </div>
                            </div>
                            <div className="mb-3">
                                <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm">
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
                            </div>
                            {isSelected && (
                                <>
                                    {sa?.paraphraseSuggestions &&
                                        sa.paraphraseSuggestions.length > 0 && (
                                            <div className="mb-3">
                                                <div className="text-sm font-semibold text-gray-700 mb-2">
                                                    Paraphrase Suggestions:
                                                </div>
                                                <ul className="space-y-2">
                                                    {sa.paraphraseSuggestions.map(
                                                        (p: any, i: number) => (
                                                            <li key={i} className="text-base text-gray-700">
                                                                <div className="flex flex-wrap gap-2 items-center">
                                                                    <span className="bg-gray-100 text-gray-800 px-2 py-0.5 rounded text-sm">
                                                                        {p.originalPhrase}
                                                                    </span>
                                                                    <span className="text-gray-500">→</span>
                                                                    <span className="bg-green-100 text-green-800 px-2 py-0.5 rounded text-sm">
                                                                        {p.suggestedPhrase}
                                                                    </span>
                                                                </div>
                                                                {p.explanation && (
                                                                    <div className="text-sm text-gray-600 mt-1">
                                                                        {p.explanation}
                                                                    </div>
                                                                )}
                                                                {p.alternativeOptions &&
                                                                    p.alternativeOptions.length > 0 && (
                                                                        <div className="flex flex-wrap gap-2 mt-1">
                                                                            {p.alternativeOptions.map(
                                                                                (alt: string, ai: number) => (
                                                                                    <span
                                                                                        key={ai}
                                                                                        className="bg-orange-100 text-orange-800 px-2 py-0.5 rounded text-sm"
                                                                                    >
                                                                                        {alt}
                                                                                    </span>
                                                                                )
                                                                            )}
                                                                        </div>
                                                                    )}
                                                            </li>
                                                        )
                                                    )}
                                                </ul>
                                            </div>
                                        )}
                                    {sa?.wordChoiceErrors && sa.wordChoiceErrors.length > 0 && (
                                        <div className="mb-3">
                                            <div className="text-sm font-semibold text-gray-700 mb-2">
                                                Word Choice:
                                            </div>
                                            <ul className="space-y-2">
                                                {sa.wordChoiceErrors.map((w: any, wi: number) => (
                                                    <li key={wi} className="text-base text-gray-700">
                                                        <span className="bg-red-100 text-red-800 px-2 py-0.5 rounded text-sm mr-2">
                                                            {w.incorrectWord}
                                                        </span>
                                                        <span className="text-gray-500">→</span>
                                                        <span className="bg-green-100 text-green-800 px-2 py-0.5 rounded text-sm ml-2">
                                                            {w.correctWord}
                                                        </span>
                                                        {w.explanation && (
                                                            <div className="text-sm text-gray-600 mt-1">
                                                                {w.explanation}
                                                            </div>
                                                        )}
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}
                                    {sa?.grammarErrors && sa.grammarErrors.length > 0 && (
                                        <div className="mb-3">
                                            <div className="text-sm font-semibold text-gray-700 mb-2">
                                                Grammar Errors:
                                            </div>
                                            <ul className="space-y-2">
                                                {sa.grammarErrors.map((g: any, gi: number) => (
                                                    <li key={gi} className="text-base text-gray-700">
                                                        {g.explanation && (
                                                            <div className="text-gray-800">
                                                                {g.explanation}
                                                            </div>
                                                        )}
                                                        {g.rule && (
                                                            <div className="text-sm text-gray-600 mt-1">
                                                                Rule: {g.rule}
                                                            </div>
                                                        )}
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}
                                    {sa?.structureImprovements &&
                                        sa.structureImprovements.length > 0 && (
                                            <div className="mb-3">
                                                <div className="text-sm font-semibold text-gray-700 mb-2">
                                                    Structure Improvements:
                                                </div>
                                                <ul className="space-y-2">
                                                    {sa.structureImprovements.map(
                                                        (s: any, si: number) => (
                                                            <li key={si} className="text-base text-gray-700">
                                                                {s.explanation && (
                                                                    <div className="text-gray-800">
                                                                        {s.explanation}
                                                                    </div>
                                                                )}
                                                            </li>
                                                        )
                                                    )}
                                                </ul>
                                            </div>
                                        )}
                                    {sa?.punctuationErrors &&
                                        sa.punctuationErrors.length > 0 && (
                                            <div className="mb-3">
                                                <div className="text-sm font-semibold text-gray-700 mb-2">
                                                    Punctuation:
                                                </div>
                                                <ul className="space-y-2">
                                                    {sa.punctuationErrors.map((p: any, pi: number) => (
                                                        <li key={pi} className="text-base text-gray-700">
                                                            {p.explanation && (
                                                                <div className="text-gray-800">
                                                                    {p.explanation}
                                                                </div>
                                                            )}
                                                        </li>
                                                    ))}
                                                </ul>
                                            </div>
                                        )}
                                    {sa?.correctionsApplied &&
                                        sa.correctionsApplied.length > 0 && (
                                            <div className="mb-3">
                                                <div className="text-sm font-semibold text-gray-700 mb-2">
                                                    Corrections Applied:
                                                </div>
                                                <ul className="list-disc pl-5 text-base text-gray-700 space-y-2">
                                                    {sa.correctionsApplied.map(
                                                        (c: string, ci: number) => (
                                                            <li key={ci}>{c}</li>
                                                        )
                                                    )}
                                                </ul>
                                            </div>
                                        )}
                                    {sa?.explanation && (
                                        <div className="mb-3">
                                            <div className="text-sm font-semibold text-gray-700 mb-2">
                                                Explanation:
                                            </div>
                                            <div className="text-base text-gray-800 leading-relaxed">
                                                {sa.explanation}
                                            </div>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

