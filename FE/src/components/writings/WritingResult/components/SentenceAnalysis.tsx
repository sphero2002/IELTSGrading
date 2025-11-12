import React from "react";
import { SeverityBadge } from "@/components/ui/quality-level-badge";
import { getQualitySeverity } from "@/constants/qualityLevels";
import { renderTextComparison } from "../utils/textComparison";

interface SentenceAnalysisProps {
  analysis: any[] | undefined;
  accent: "orange" | "red" | "green" | "blue";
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
            "bg-orange-50 border-l-4 border-orange-500 hover:bg-orange-100",
          selected: "bg-orange-100 ring-2 ring-orange-300",
          badge: "bg-orange-500",
        }
      : accent === "red"
      ? {
          container: "bg-red-50 border-l-4 border-red-500 hover:bg-red-100",
          selected: "bg-red-100 ring-2 ring-red-300",
          badge: "bg-red-500",
        }
      : accent === "green"
      ? {
          container:
            "bg-green-50 border-l-4 border-green-500 hover:bg-green-100",
          selected: "bg-green-100 ring-2 ring-green-300",
          badge: "bg-green-500",
        }
      : {
          container:
            "bg-blue-50 border-l-4 border-blue-500 hover:bg-blue-100",
          selected: "bg-blue-100 ring-2 ring-blue-300",
          badge: "bg-blue-500",
        };

  return (
    <div className="bg-white rounded-lg p-4 border border-gray-200">
      <h4 className="text-lg font-semibold text-gray-800 mb-3">
        🔍 Sentence Analysis
      </h4>
      <div className="space-y-4">
        {analysis.map((sa: any, index: number) => {
          // Include index in key to ensure uniqueness even if positions overlap
          const sid = `sa-${index}-${sa?.position?.start ?? index}-${
            sa?.position?.end ?? index
          }`;
          const isSelected = selectedIssueId === sid;
          return (
            <div
              key={sid}
              data-issue-id={sid}
              className={`${
                accentClasses.container
              } p-4 rounded cursor-pointer transition-colors ${
                isSelected ? accentClasses.selected : ""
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
              <div className="flex justify-between items-center mb-3">
                <span
                  className={`${accentClasses.badge} text-white px-3 py-1 rounded text-sm font-bold`}
                >
                  Sentence {index + 1}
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
                <div className="bg-gray-50 p-4 rounded border">
                  <div className="text-gray-800 leading-relaxed">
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
                        <div className="text-sm font-semibold text-gray-600 mb-1">
                          Paraphrase Suggestions:
                        </div>
                        <ul className="space-y-2">
                          {sa.paraphraseSuggestions.map(
                            (p: any, i: number) => (
                              <li key={i} className="text-sm text-gray-700">
                                <div className="flex flex-wrap gap-2 items-center">
                                  <span className="bg-gray-100 text-gray-800 px-2 py-0.5 rounded text-xs">
                                    {p.originalPhrase}
                                  </span>
                                  <span className="text-gray-500">→</span>
                                  <span className="bg-green-100 text-green-800 px-2 py-0.5 rounded text-xs">
                                    {p.suggestedPhrase}
                                  </span>
                                </div>
                                {p.explanation && (
                                  <div className="text-xs text-gray-500 mt-1">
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
                                            className="bg-orange-100 text-orange-800 px-2 py-0.5 rounded text-xs"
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
                      <div className="text-sm font-semibold text-gray-600 mb-1">
                        Word Choice:
                      </div>
                      <ul className="space-y-1">
                        {sa.wordChoiceErrors.map((w: any, wi: number) => (
                          <li key={wi} className="text-sm text-gray-700">
                            <span className="bg-red-100 text-red-800 px-2 py-0.5 rounded text-xs mr-2">
                              {w.incorrectWord}
                            </span>
                            <span className="text-gray-500">→</span>
                            <span className="bg-green-100 text-green-800 px-2 py-0.5 rounded text-xs ml-2">
                              {w.correctWord}
                            </span>
                            {w.explanation && (
                              <div className="text-xs text-gray-500 mt-1">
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
                      <div className="text-sm font-semibold text-gray-600 mb-1">
                        Grammar Errors:
                      </div>
                      <ul className="space-y-1">
                        {sa.grammarErrors.map((g: any, gi: number) => (
                          <li key={gi} className="text-sm text-gray-700">
                            {g.explanation && (
                              <div className="text-gray-700">
                                {g.explanation}
                              </div>
                            )}
                            {g.rule && (
                              <div className="text-xs text-gray-500 mt-0.5">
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
                        <div className="text-sm font-semibold text-gray-600 mb-1">
                          Structure Improvements:
                        </div>
                        <ul className="space-y-1">
                          {sa.structureImprovements.map(
                            (s: any, si: number) => (
                              <li key={si} className="text-sm text-gray-700">
                                {s.explanation && (
                                  <div className="text-gray-700">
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
                        <div className="text-sm font-semibold text-gray-600 mb-1">
                          Punctuation:
                        </div>
                        <ul className="space-y-1">
                          {sa.punctuationErrors.map((p: any, pi: number) => (
                            <li key={pi} className="text-sm text-gray-700">
                              {p.explanation && (
                                <div className="text-gray-700">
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
                      <div className="mb-1">
                        <div className="text-sm font-semibold text-gray-600 mb-1">
                          Corrections Applied:
                        </div>
                        <ul className="list-disc pl-5 text-sm text-gray-700 space-y-1">
                          {sa.correctionsApplied.map(
                            (c: string, ci: number) => (
                              <li key={ci}>{c}</li>
                            )
                          )}
                        </ul>
                      </div>
                    )}
                  {sa?.explanation && (
                    <div className="mb-1">
                      <div className="text-sm font-semibold text-gray-600 mb-1">
                        Explanation:
                      </div>
                      <div className="text-gray-700 text-sm leading-relaxed">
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

