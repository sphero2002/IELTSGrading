import React from "react";
import {
  EvidenceAnalysis,
  Issue,
  ParagraphTaskResponse,
  SupportingIdea,
} from "../types";
import {
  QualityLevelBadge,
  SeverityBadge,
} from "@/components/ui/quality-level-badge";
import { getQualitySeverity } from "@/constants/qualityLevels";

type EssayParagraphRef = {
  index?: number;
  type?: string;
  originalText?: string;
  startPosition?: number;
  endPosition?: number;
};

interface TaskParagraphAnalysisProps {
  paragraphs?: ParagraphTaskResponse[];
  issues?: Issue[];
  essayParagraphs?: EssayParagraphRef[];
  selectedIssueId: string | null;
  onSelectIssue: (issue: Issue) => void;
}

const normalizeText = (text?: string) =>
  text?.replace(/\s+/g, " ").trim().toLowerCase() ?? "";

const hasValues = (items?: string[]) =>
  Array.isArray(items) && items.length > 0;

export const TaskParagraphAnalysis: React.FC<TaskParagraphAnalysisProps> = ({
  paragraphs = [],
  issues = [],
  essayParagraphs = [],
  selectedIssueId,
  onSelectIssue,
}) => {
  const sortedParagraphs = React.useMemo(
    () =>
      [...paragraphs].sort(
        (a, b) => (a.paragraphIndex ?? 0) - (b.paragraphIndex ?? 0)
      ),
    [paragraphs]
  );

  const paragraphRefs = React.useMemo(() => {
    const map = new Map<number, EssayParagraphRef>();
    (essayParagraphs || []).forEach((para) => {
      if (typeof para?.index === "number") {
        map.set(para.index, para);
      }
    });
    return map;
  }, [essayParagraphs]);

  const issueBySentence = React.useMemo(() => {
    const map = new Map<string, Issue>();
    (issues || []).forEach((issue) => {
      const source =
        issue?.metadata?.originalSentence || issue?.position?.text || "";
      const key = normalizeText(source);
      if (key && !map.has(key)) {
        map.set(key, issue);
      }
    });
    return map;
  }, [issues]);

  const paragraphIssueBuckets = React.useMemo(() => {
    const buckets = new Map<number, Issue[]>();
    const paragraphsArray = Array.from(paragraphRefs.values());

    const findParagraphIndexForIssue = (issue: Issue) => {
      const start = issue?.position?.start;
      if (typeof start === "number") {
        const byPosition = paragraphsArray.find(
          (para) =>
            typeof para.startPosition === "number" &&
            typeof para.endPosition === "number" &&
            start >= para.startPosition &&
            start <= para.endPosition
        );
        if (byPosition?.index !== undefined) {
          return byPosition.index;
        }
      }

      const normalizedIssueText = normalizeText(
        issue?.metadata?.originalSentence || issue?.position?.text
      );
      if (normalizedIssueText) {
        const byContent = paragraphsArray.find((para) =>
          normalizeText(para.originalText).includes(normalizedIssueText)
        );
        if (byContent?.index !== undefined) {
          return byContent.index;
        }
      }

      return undefined;
    };

    (issues || []).forEach((issue) => {
      const paragraphIndex = findParagraphIndexForIssue(issue);
      if (paragraphIndex === undefined) return;

      if (!buckets.has(paragraphIndex)) {
        buckets.set(paragraphIndex, []);
      }
      buckets.get(paragraphIndex)!.push(issue);
    });

    return buckets;
  }, [issues, paragraphRefs]);

  const getIssueForSentence = React.useCallback(
    (text?: string) => {
      const normalized = normalizeText(text);
      if (!normalized) return undefined;
      return issueBySentence.get(normalized);
    },
    [issueBySentence]
  );

  const handleIssueSelect =
    (issue?: Issue) => (event: React.MouseEvent<HTMLDivElement>) => {
      if (!issue) return;
      event.preventDefault();
      event.stopPropagation();
      onSelectIssue(issue);
    };

  if (sortedParagraphs.length === 0) {
    return null;
  }

  return (
    <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="text-lg font-semibold text-emerald-700 flex items-center gap-2">
            <span className="text-2xl">🧱</span>
            Paragraph breakdown
          </h4>
          <p className="text-sm text-gray-500">
            Click a paragraph insight to highlight it in the essay.
          </p>
        </div>

      {sortedParagraphs.map((paragraph) => {
          const paragraphIndex = paragraph.paragraphIndex ?? -1;
          const bucket = paragraphIssueBuckets.get(paragraphIndex) || [];
          const paragraphIssue = bucket.find((issue) => {
            const category = issue?.metadata?.category
              ? issue.metadata.category.toLowerCase()
              : "";
            return category.startsWith("paragraph");
          });
          const isParagraphSelected = bucket.some(
            (issue) => issue.id === selectedIssueId
          );
          const topicIssue = getIssueForSentence(paragraph.topicSentence);
          const highlightIssue = paragraphIssue || topicIssue;

          const summarySections = [
            hasValues(paragraph.missingRequirements)
              ? {
                  key: "missing",
                  title: "Missing requirements",
                  subtitle: "Cover these points explicitly",
                  icon: "⚠️",
                  items: paragraph.missingRequirements!,
                  containerClass: "border-rose-100 bg-rose-50/70",
                  iconClass: "bg-rose-100 text-rose-600",
                  badgeClass: "text-rose-700",
                  bulletClass: "text-rose-400",
                }
              : null,
            hasValues(paragraph.logicalGaps)
              ? {
                  key: "logic",
                  title: "Logical gaps",
                  subtitle: "Clarify reasoning or add bridges",
                  icon: "🧩",
                  items: paragraph.logicalGaps!,
                  containerClass: "border-amber-100 bg-amber-50/70",
                  iconClass: "bg-amber-100 text-amber-700",
                  badgeClass: "text-amber-700",
                  bulletClass: "text-amber-400",
                }
              : null,
            hasValues(paragraph.suggestedImprovements)
              ? {
                  key: "suggestions",
                  title: "Suggested improvements",
                  subtitle: "Quick wins to elevate the paragraph",
                  icon: "✨",
                  items: paragraph.suggestedImprovements!,
                  containerClass: "border-emerald-100 bg-emerald-50/70",
                  iconClass: "bg-emerald-100 text-emerald-700",
                  badgeClass: "text-emerald-700",
                  bulletClass: "text-emerald-400",
                }
              : null,
          ].filter(Boolean) as Array<{
            key: string;
            title: string;
            subtitle: string;
            icon: string;
            items: string[];
            containerClass: string;
            iconClass: string;
            badgeClass: string;
            bulletClass: string;
          }>;

          const cardClasses = [
            "bg-white",
            "rounded-xl",
            "border",
            "border-emerald-100",
            "shadow-sm",
            "p-6",
            "transition-all",
            "duration-200",
            "hover:shadow-md",
            "hover:border-emerald-200",
          ];

          if (isParagraphSelected) {
            cardClasses.push(
              "ring-2",
              "ring-emerald-300",
              "border-emerald-300",
              "shadow-md"
            );
          }

          return (
            <div
              key={`paragraph-${paragraphIndex}`}
              data-issue-id={highlightIssue?.id}
              className={cardClasses.join(" ")}
              onClick={
                highlightIssue ? handleIssueSelect(highlightIssue) : undefined
              }
              role={highlightIssue ? "button" : undefined}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-wide text-emerald-600">
                    Paragraph {paragraphIndex + 1} •{" "}
                    {paragraph.paragraphType || "Paragraph"}
                  </p>
                  <h5 className="text-xl font-semibold text-gray-900">
                    {paragraph.topicSentence || paragraph.mainClaim || "Summary"}
                  </h5>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  {paragraph.qualityLevel && (
                    <QualityLevelBadge
                      level={paragraph.qualityLevel}
                      size="md"
                    />
                  )}
                  <SeverityBadge
                    severity={getQualitySeverity(paragraph.qualityLevel)}
                    size="sm"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2 mt-4">
                {paragraph.taskFulfillment && (
                  <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                    Task Fulfillment: {paragraph.taskFulfillment}
                  </span>
                )}
                {paragraph.coverageLevel && (
                  <span className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                    Coverage: {paragraph.coverageLevel}
                  </span>
                )}
                {paragraph.positionAlignment && (
                  <span className="inline-flex items-center gap-2 rounded-full bg-purple-50 px-3 py-1 text-xs font-semibold text-purple-700">
                    Position Alignment: {paragraph.positionAlignment}
                  </span>
                )}
              </div>

              {(paragraph.mainClaim || paragraph.originalText) && (
                <div className="mt-4 space-y-2 text-gray-700">
                  {paragraph.mainClaim && (
                    <p className="text-base">
                      <span className="font-semibold text-gray-900">
                        Main claim:
                      </span>{" "}
                      {paragraph.mainClaim}
                    </p>
                  )}
                  {paragraph.originalText && (
                    <p className="text-sm text-gray-600 leading-relaxed bg-gray-50 border border-gray-100 rounded-lg p-3">
                      {paragraph.originalText}
                    </p>
                  )}
                </div>
              )}

              {paragraph.supportingIdeas && paragraph.supportingIdeas.length > 0 && (
                <div className="mt-6 space-y-3">
                  <h6 className="text-sm font-semibold text-gray-900 uppercase tracking-wide">
                    Supporting ideas
                  </h6>
                  {paragraph.supportingIdeas.map(
                    (idea: SupportingIdea, ideaIdx: number) => {
                      const ideaIssue = getIssueForSentence(
                        idea.originalSentence
                      );
                      const isIdeaSelected =
                        ideaIssue?.id === selectedIssueId;
                      return (
                        <div
                          key={`paragraph-${paragraphIndex}-idea-${ideaIdx}`}
                          data-issue-id={ideaIssue?.id}
                          className={`border rounded-lg p-4 bg-gradient-to-br from-white to-emerald-50 ${
                            isIdeaSelected
                              ? "ring-2 ring-emerald-400 shadow-md"
                              : "hover:border-emerald-200"
                          }`}
                          onClick={
                            ideaIssue ? handleIssueSelect(ideaIssue) : undefined
                          }
                          role={ideaIssue ? "button" : undefined}
                        >
                          <div className="flex items-center justify-between gap-3 flex-wrap">
                            <div>
                              <p className="text-sm font-semibold text-gray-800">
                                {idea.ideaSummary || "Idea"}
                              </p>
                              {idea.developmentLevel && (
                                <p className="text-xs text-gray-500">
                                  Development: {idea.developmentLevel}
                                </p>
                              )}
                            </div>
                            {idea.enhancementSuggestions &&
                              idea.enhancementSuggestions.length > 0 && (
                                <div className="flex flex-wrap gap-1">
                                  {idea.enhancementSuggestions.slice(0, 2).map(
                                    (suggestion, idx) => (
                                      <span
                                        key={`suggestion-${idx}`}
                                        className="text-xs bg-white border border-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full"
                                      >
                                        {suggestion}
                                      </span>
                                    )
                                  )}
                                </div>
                              )}
                          </div>

                          {idea.explanation && (
                            <p className="mt-3 text-sm text-gray-700 leading-relaxed">
                              {idea.explanation}
                            </p>
                          )}

                          {(idea.originalSentence || idea.improvedSentence) && (
                            <div className="mt-3 grid gap-3 md:grid-cols-2">
                              {idea.originalSentence && (
                                <div>
                                  <p className="text-xs uppercase font-semibold text-gray-500">
                                    Original
                                  </p>
                                  <p className="text-sm text-gray-800 bg-white border border-gray-100 rounded-lg p-3">
                                    {idea.originalSentence}
                                  </p>
                                </div>
                              )}
                              {idea.improvedSentence && (
                                <div>
                                  <p className="text-xs uppercase font-semibold text-gray-500">
                                    Suggested
                                  </p>
                                  <p className="text-sm text-gray-800 bg-white border border-gray-100 rounded-lg p-3">
                                    {idea.improvedSentence}
                                  </p>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    }
                  )}
                </div>
              )}

              {paragraph.evidenceAnalysis &&
                paragraph.evidenceAnalysis.length > 0 && (
                  <div className="mt-6 space-y-3">
                    <h6 className="text-sm font-semibold text-gray-900 uppercase tracking-wide">
                      Evidence checks
                    </h6>
                    {paragraph.evidenceAnalysis.map(
                      (evidence: EvidenceAnalysis, evidenceIdx: number) => {
                        const evidenceIssue = getIssueForSentence(
                          evidence.originalEvidence
                        );
                        const isEvidenceSelected =
                          evidenceIssue?.id === selectedIssueId;
                        return (
                          <div
                            key={`paragraph-${paragraphIndex}-evidence-${evidenceIdx}`}
                            data-issue-id={evidenceIssue?.id}
                            className={`border rounded-lg p-4 bg-gradient-to-br from-white to-blue-50 ${
                              isEvidenceSelected
                                ? "ring-2 ring-blue-400 shadow-md"
                                : "hover:border-blue-200"
                            }`}
                            onClick={
                              evidenceIssue
                                ? handleIssueSelect(evidenceIssue)
                                : undefined
                            }
                            role={evidenceIssue ? "button" : undefined}
                          >
                            <div className="flex items-center justify-between gap-3 flex-wrap">
                              <div>
                                <p className="text-sm font-semibold text-gray-800">
                                  {evidence.evidenceType || "Evidence"}
                                </p>
                                {evidence.effectiveness && (
                                  <p className="text-xs text-gray-500">
                                    Effectiveness: {evidence.effectiveness}
                                  </p>
                                )}
                              </div>
                              {evidence.alternativeExamples &&
                                evidence.alternativeExamples.length > 0 && (
                                  <div className="flex flex-wrap gap-1">
                                    {evidence.alternativeExamples
                                      .slice(0, 2)
                                      .map((example, idx) => (
                                        <span
                                          key={`example-${idx}`}
                                          className="text-xs bg-white border border-blue-100 text-blue-700 px-2 py-0.5 rounded-full"
                                        >
                                          {example}
                                        </span>
                                      ))}
                                  </div>
                                )}
                            </div>

                            {evidence.explanation && (
                              <p className="mt-3 text-sm text-gray-700 leading-relaxed">
                                {evidence.explanation}
                              </p>
                            )}
                            {(evidence.originalEvidence ||
                              evidence.improvedEvidence) && (
                              <div className="mt-3 grid gap-3 md:grid-cols-2">
                                {evidence.originalEvidence && (
                                  <div>
                                    <p className="text-xs uppercase font-semibold text-gray-500">
                                      Original
                                    </p>
                                    <p className="text-sm text-gray-800 bg-white border border-gray-100 rounded-lg p-3">
                                      {evidence.originalEvidence}
                                    </p>
                                  </div>
                                )}
                                {evidence.improvedEvidence && (
                                  <div>
                                    <p className="text-xs uppercase font-semibold text-gray-500">
                                      Suggested
                                    </p>
                                    <p className="text-sm text-gray-800 bg-white border border-gray-100 rounded-lg p-3">
                                      {evidence.improvedEvidence}
                                    </p>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      }
                    )}
                  </div>
                )}

              {summarySections.length > 0 && (
                <div className="mt-8 space-y-4">
                  <div className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.3em] text-emerald-600">
                    <span className="h-px flex-1 bg-emerald-100" />
                    Key refinements
                    <span className="h-px flex-1 bg-emerald-100" />
                  </div>
                  <div
                    className={`grid gap-4 ${
                      summarySections.length >= 3
                        ? "md:grid-cols-3"
                        : summarySections.length === 2
                        ? "md:grid-cols-2"
                        : "md:grid-cols-1"
                    }`}
                  >
                    {summarySections.map((section) => (
                      <div
                        key={`${section.key}-${paragraphIndex}`}
                        className={`rounded-2xl border p-5 shadow-sm ${section.containerClass}`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div
                              className={`flex h-10 w-10 items-center justify-center rounded-xl ${section.iconClass}`}
                            >
                              <span className="text-lg">{section.icon}</span>
                            </div>
                            <div>
                              <p
                                className={`text-sm font-semibold uppercase tracking-wide ${section.badgeClass}`}
                              >
                                {section.title}
                              </p>
                              <p className="text-xs text-gray-500">
                                {section.subtitle}
                              </p>
                            </div>
                          </div>
                          <span className="text-xs font-semibold text-gray-500">
                            {section.items.length} item
                            {section.items.length > 1 ? "s" : ""}
                          </span>
                        </div>
                        <ul className="mt-4 space-y-2 text-sm text-gray-800">
                          {section.items.map((item, idx) => (
                            <li
                              key={`${section.key}-${paragraphIndex}-${idx}`}
                              className="flex items-start gap-3"
                            >
                              <span
                                className={`mt-1 text-base ${section.bulletClass}`}
                              >
                                •
                              </span>
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
      })}
    </div>
  );
};


