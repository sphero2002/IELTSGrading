"use client";

import React from "react";
import {
  getQualityColor,
  getQualitySeverity,
  getIssueTypeColor,
} from "@/constants/qualityLevels";
import {
  QualityLevelBadge,
  SeverityBadge,
} from "@/components/ui/quality-level-badge";

// Import from refactored modules
import { TABS, CRITERIA_META } from "./WritingResult/constants";
import { WritingResultProps, Suggestion, Issue, CriterionKey } from "./WritingResult/types";
import {
  useIssues,
  useCriteriaFeedback,
  useSentenceRange,
  useFilteredIssues,
  useVocabularySuggestions,
} from "./WritingResult/hooks";
import { renderTextComparison } from "./WritingResult/utils/textComparison";
import {
  highlightTextWithIssues,
  renderTextWithIssuesWithinRange,
} from "./WritingResult/utils/textHighlighting";
import { mergeIssuesBySentence } from "./WritingResult/utils/issueHelpers";
import { IssueDetails, StatsSection, SentenceAnalysis } from "./WritingResult/components";
import { WritingGradeResult } from "@/services/writing";

const WritingResutlDemo: React.FC = () => {
  const [apiResponse, setApiResponse] = React.useState<WritingGradeResult | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [currentAnswer, setCurrentAnswer] = React.useState<string>("");
  const [showPrompt, setShowPrompt] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState<CriterionKey | "overview">("lexical");
  const [selectedIssueId, setSelectedIssueId] = React.useState<string | null>(
    null
  );
  const [hoveredIssue, setHoveredIssue] = React.useState<Issue | null>(null);
  const [tooltipPos, setTooltipPos] = React.useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });
  const [showAnalysis, setShowAnalysis] = React.useState(true);
  const tabContentRef = React.useRef<HTMLDivElement>(null);

  // Track selected sentence range for left-side focus
  const [selectedSentenceRange, setSelectedSentenceRange] = React.useState<{
    start: number;
    end: number;
    text: string;
  } | null>(null);

  // Load JSON from file
  React.useEffect(() => {
    const loadDemoData = async () => {
      try {
        const response = await fetch("/api-response.txt");
        const text = await response.text();
        const jsonData = JSON.parse(text);
        setApiResponse(jsonData);
        setIsLoading(false);
      } catch (error) {
        console.error("Error loading demo data:", error);
        setIsLoading(false);
      }
    };
    loadDemoData();
  }, []);

  const submittedEssay = apiResponse?.essayStructure?.originalText || "";
  const title = "Writing Result";
  const lessonName = "IELTS Writing";
  const testName = "Demo Test";

  // Use custom hooks
  const { allIssues, essayIssues, criteriaIssues } = useIssues(apiResponse, submittedEssay);
  const { getCriterionBundle } = useCriteriaFeedback(apiResponse);
  const { getSentenceRangeForIssue } = useSentenceRange(currentAnswer);
  const { getFilteredIssuesForActiveTab } = useFilteredIssues(
    activeTab,
    apiResponse,
    essayIssues,
    criteriaIssues,
    currentAnswer,
    getSentenceRangeForIssue
  );
  const listComment = useVocabularySuggestions(essayIssues);

  const selectIssueAndSentence = (issue: any) => {
    setSelectedIssueId((prev) => {
      const next = prev === issue?.id ? null : issue?.id;
      if (next === null) {
        setSelectedSentenceRange(null);
      } else {
        const range = getSentenceRangeForIssue(issue, currentAnswer);
        setSelectedSentenceRange(range);
        const issueType = issue?.type;
        if (issueType === "vocabulary" || issueType === "lexical-resource") {
          setActiveTab("lexical");
        } else if (
          issueType === "grammar" ||
          issueType === "grammar-accuracy"
        ) {
          setActiveTab("grammar");
        } else if (issueType === "task-response") {
          setActiveTab("task");
        } else if (
          issueType === "coherence-cohesion" ||
          issueType === "coherence"
        ) {
          setActiveTab("coherence");
        }
      }
      return next;
    });
  };

  // Initialize currentAnswer from API response
  React.useEffect(() => {
    if (apiResponse) {
      setCurrentAnswer(
        apiResponse?.essayStructure?.originalText || submittedEssay
      );
    }
  }, [apiResponse, submittedEssay]);

  // Scroll to selected issue when selectedIssueId changes
  React.useEffect(() => {
    if (selectedIssueId && tabContentRef.current) {
      console.log("Scrolling to issue:", selectedIssueId);
      // Wait for tab content to render
      setTimeout(() => {
        const selectedElement = tabContentRef.current?.querySelector(
          `[data-issue-id="${selectedIssueId}"]`
        );
        console.log("Found element:", selectedElement);
        if (selectedElement) {
          selectedElement.scrollIntoView({
            behavior: "smooth",
            block: "center",
          });
          // Also add a visual highlight
          selectedElement.classList.add("ring-2", "ring-blue-400");
          setTimeout(() => {
            selectedElement.classList.remove("ring-2", "ring-blue-400");
          }, 2000);
        } else {
          console.log("Element not found, trying alternative selector");
          // Try to find by issue ID in a different way
          const allElements =
            tabContentRef.current?.querySelectorAll("[data-issue-id]");
          console.log("All elements with data-issue-id:", allElements);
        }
      }, 200);
    }
  }, [selectedIssueId, activeTab]);

  // Reset selection when switching tabs
  React.useEffect(() => {
    setSelectedIssueId(null);
    setSelectedSentenceRange(null);
  }, [activeTab]);

  const overallScore = React.useMemo(() => {
    return apiResponse?.overall?.scores?.overall || 6.0;
  }, [apiResponse]);

  // Show loading state - MUST be after all hooks
  if (isLoading) {
    return (
      <div className="fixed inset-0 bg-gray-100 flex items-center justify-center">
        <div className="flex flex-col items-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mb-4"></div>
          <div className="text-lg font-medium text-gray-700">
            Đang tải dữ liệu demo...
          </div>
        </div>
      </div>
    );
  }

  // Show error state if no data - MUST be after all hooks
  if (!apiResponse) {
    return (
      <div className="fixed inset-0 bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="text-lg font-medium text-gray-700 mb-2">
            Không thể tải dữ liệu demo
          </div>
          <div className="text-sm text-gray-500">
            Vui lòng kiểm tra file api-response.txt
          </div>
        </div>
      </div>
    );
  }

  const tabs = TABS;

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    try {
      // Note: This component is for display only, not for re-grading
      // The actual grading should be done in the form component
      console.log("Update requested but this component is for display only");
    } catch (err) {
      console.error("Update failed", err);
    }
  }

  const donutPct = Math.max(0, Math.min(100, (overallScore / 9) * 100));

  // getFilteredIssuesForActiveTab is now provided by useFilteredIssues hook

  // Wrapper for highlightTextWithIssues to add onClick handlers
  const highlightTextWithIssuesWithHandlers = (
    text: string,
    issues: Issue[]
  ) => {
    const highlighted = highlightTextWithIssues(text, issues, selectedIssueId);
    // Add onClick handlers to highlighted spans
    return React.Children.map(highlighted, (child) => {
      if (React.isValidElement(child)) {
        const props = child.props as { "data-issue-id"?: string };
        if (props["data-issue-id"]) {
          const issueId = props["data-issue-id"];
          const issue = issues.find((i) => i.id === issueId);
          if (issue) {
            return React.cloneElement(child as React.ReactElement<any>, {
              onClick: () => {
                console.log("Clicked issue:", issue.id, issue.type);
                selectIssueAndSentence(issue);
              },
              onMouseEnter: (e: React.MouseEvent) => {
                // Ensure severity is mapped from qualityLevel if available
                const normalizedIssue = issue.qualityLevel !== undefined && issue.qualityLevel !== null
                  ? { ...issue, severity: getQualitySeverity(issue.qualityLevel) }
                  : issue;
                setHoveredIssue(normalizedIssue);
                setTooltipPos({ x: e.clientX + 12, y: e.clientY + 12 });
              },
              onMouseMove: (e: React.MouseEvent) => {
                setTooltipPos({ x: e.clientX + 12, y: e.clientY + 12 });
              },
              onMouseLeave: () => setHoveredIssue(null),
            });
          }
        }
      }
      return child;
    });
  };

  // renderStatsSection and renderIssueDetails are now provided by components

  // Helper to handle sentence selection
  const handleSentenceSelect = (id: string | null, range: {
    start: number;
    end: number;
    text: string;
  } | null) => {
    setSelectedIssueId(id);
    setSelectedSentenceRange(range);
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case "overview":
        return (
          <div className="space-y-4">
            {/* Overall Feedback */}
            <div className="bg-white rounded-lg p-4 border border-gray-200">
              <h3 className="text-lg font-semibold text-gray-800 mb-3">
                Overall Feedback
              </h3>
              <div className="text-gray-700 leading-relaxed">
                {apiResponse?.overall?.overallFeedback ||
                  "No overall feedback available"}
              </div>
            </div>

            {/* Issues Summary */}
            <div className="bg-white rounded-lg p-4 border border-gray-200">
              <h3 className="text-lg font-semibold text-gray-800 mb-3">
                Issues Summary
              </h3>
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-red-600">
                    {
                      allIssues.filter((issue) => issue.severity === "high")
                        .length
                    }
                  </div>
                  <div className="text-sm text-gray-600">High Priority</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-yellow-600">
                    {
                      allIssues.filter((issue) => issue.severity === "medium")
                        .length
                    }
                  </div>
                  <div className="text-sm text-gray-600">Medium Priority</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">
                    {
                      allIssues.filter((issue) => issue.severity === "low")
                        .length
                    }
                  </div>
                  <div className="text-sm text-gray-600">Low Priority</div>
                </div>
              </div>
            </div>

            {/* Issue Categories */}
            <div className="bg-white rounded-lg p-4 border border-gray-200">
              <h3 className="text-lg font-semibold text-gray-800 mb-3">
                Issue Categories
              </h3>
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center">
                  <div className="text-xl font-bold text-purple-600">
                    {
                      allIssues.filter((issue) =>
                        issue.type.includes("grammar")
                      ).length
                    }
                  </div>
                  <div className="text-sm text-gray-600">Grammar</div>
                </div>
                <div className="text-center">
                  <div className="text-xl font-bold text-green-600">
                    {
                      allIssues.filter((issue) =>
                        issue.type.includes("vocabulary")
                      ).length
                    }
                  </div>
                  <div className="text-sm text-gray-600">Vocabulary</div>
                </div>
                <div className="text-center">
                  <div className="text-xl font-bold text-orange-600">
                    {
                      allIssues.filter((issue) =>
                        issue.type.includes("paraphrase")
                      ).length
                    }
                  </div>
                  <div className="text-sm text-gray-600">Paraphrase</div>
                </div>
              </div>
            </div>
          </div>
        );

      case "task": {
        const { detail: taskData, feedback: taskFeedback } =
          getCriterionBundle("task");
        const taskScore = apiResponse?.overall?.scores?.taskResponse ?? null;
        const primaryFeedback =
          taskData?.overallFeedback ||
          taskFeedback?.feedback ||
          "No task response feedback available.";
        const additionalFeedback =
          taskFeedback?.feedback && taskFeedback.feedback !== primaryFeedback
            ? taskFeedback.feedback
            : null;
        const taskIssues: any[] = taskData?.issues ?? [];
        return (
          <div className="space-y-4">
            {/* Band Score & Overall Feedback */}
            <div className="bg-white rounded-lg p-4 border border-gray-200">
              <div className="flex flex-wrap justify-between gap-3 items-start mb-3">
                <div>
                  <h3 className="text-lg font-semibold text-gray-800">
                    Task Response
                  </h3>
                  {taskFeedback?.score && (
                    <div className="text-sm text-gray-500">
                      {taskFeedback.score}
                    </div>
                  )}
                </div>
              </div>
              <div className="space-y-3 text-gray-700 leading-relaxed">
                <p>{primaryFeedback}</p>
                {additionalFeedback && (
                  <div className="p-3 bg-blue-50 border border-blue-100 rounded text-sm">
                    {additionalFeedback}
                  </div>
                )}
              </div>
            </div>

            {/* Prefer Sentence Analysis (Lexical-style); fallback to Issues */}
            <SentenceAnalysis
              analysis={taskData?.sentenceAnalysis}
              accent="blue"
              selectedIssueId={selectedIssueId}
              onSelectIssue={handleSentenceSelect}
            />
            {(!taskData?.sentenceAnalysis ||
              taskData.sentenceAnalysis.length === 0) &&
              taskIssues.length > 0 && (
                <div className="bg-white rounded-lg p-4 border border-gray-200">
                  <h4 className="text-lg font-semibold text-gray-800 mb-3">
                    🔍 Specific Issues
                  </h4>
                  <div className="space-y-4">
                    {mergeIssuesBySentence(taskIssues, currentAnswer, getSentenceRangeForIssue).map(
                      (group: any, index: number) => {
                        const first = group.issues[0];
                        const isSelectedGroup = group.issues.some(
                          (i: any) => i.id === selectedIssueId
                        );
                        return (
                          <div
                            key={index}
                            data-issue-id={first.id}
                            className={`bg-gradient-to-r from-blue-50 to-white border-l-4 border-blue-400 p-4 rounded-lg cursor-pointer transition-all duration-200 shadow-sm ${
                              isSelectedGroup
                                ? "bg-gradient-to-r from-blue-100 to-blue-50 ring-2 ring-blue-300 shadow-md"
                                : "hover:bg-gradient-to-r hover:from-blue-100 hover:to-blue-50 hover:shadow-md"
                            }`}
                            onClick={() => selectIssueAndSentence(first)}
                          >
                            <div className="flex flex-wrap gap-2 items-center mb-3">
                              {group.issues.map((it: any) => (
                                <React.Fragment key={it.id}>
                                  <span
                                    className="text-white px-3 py-1 rounded text-xs font-bold"
                                    style={{
                                      backgroundColor: getIssueTypeColor(
                                        it.type
                                      ),
                                    }}
                                  >
                                    {it.metadata?.category || it.type}
                                  </span>
                                  {it.qualityLevel && (
                                    <QualityLevelBadge
                                      level={it.qualityLevel}
                                      size="sm"
                                    />
                                  )}
                                </React.Fragment>
                              ))}
                            </div>
                            <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm">
                              <div className="text-gray-700 leading-relaxed text-sm">
                                {first.metadata?.originalSentence &&
                                first.metadata?.correctedSentence
                                  ? renderTextComparison(
                                      first.metadata.originalSentence,
                                      first.metadata.correctedSentence
                                    )
                                  : renderTextComparison(
                                      first.position.text,
                                      first.correction.suggestedText
                                    )}
                              </div>
                            </div>
                            {isSelectedGroup && (
                              <div className="space-y-4 mt-3 transition-opacity duration-300">
                                {group.issues.map((issue: Issue) => (
                                  <IssueDetails key={issue.id} issue={issue} />
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      }
                    )}
                  </div>
                </div>
              )}

            {/* Strengths */}
            {taskData?.strengths && taskData.strengths.length > 0 && (
              <div className="bg-white rounded-lg p-4 border border-gray-200">
                <h4 className="text-lg font-semibold mb-3 text-green-700">
                  ✅ Strengths
                </h4>
                <ul className="space-y-2">
                  {taskData.strengths.map((strength: string, index: number) => (
                    <li key={index} className="flex items-start gap-2">
                      <span className="text-green-500 mt-1">•</span>
                      <span className="text-gray-700">{strength}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Weaknesses */}
            {taskData?.weaknesses && taskData.weaknesses.length > 0 && (
              <div className="bg-white rounded-lg p-4 border border-gray-200">
                <h4 className="text-lg font-semibold mb-3 text-red-700">
                  ❌ Weaknesses
                </h4>
                <ul className="space-y-2">
                  {taskData.weaknesses.map(
                    (weakness: string, index: number) => (
                      <li key={index} className="flex items-start gap-2">
                        <span className="text-red-500 mt-1">•</span>
                        <span className="text-gray-700">{weakness}</span>
                      </li>
                    )
                  )}
                </ul>
              </div>
            )}

            <StatsSection
              stats={taskData?.stats}
              title="📊 Thống kê Task Response"
              emptyFallback="Không có thống kê chi tiết cho tiêu chí này."
            />
          </div>
        );
      }

      case "coherence": {
        const { detail: coherenceData, feedback: coherenceFeedback } =
          getCriterionBundle("coherence");
        const coherenceScore =
          apiResponse?.overall?.scores?.coherenceCohesion ?? null;
        const primaryFeedback =
          coherenceData?.overallFeedback ||
          coherenceFeedback?.feedback ||
          "No coherence feedback available.";
        const additionalFeedback =
          coherenceFeedback?.feedback &&
          coherenceFeedback.feedback !== primaryFeedback
            ? coherenceFeedback.feedback
            : null;
        const coherenceIssues: any[] = coherenceData?.issues ?? [];
        return (
          <div className="space-y-4">
            {/* Band Score & Overall Feedback */}
            <div className="bg-white rounded-lg p-4 border border-gray-200">
              <div className="flex flex-wrap justify-between gap-3 items-start mb-3">
                <div>
                  <h3 className="text-lg font-semibold text-gray-800">
                    Coherence & Cohesion
                  </h3>
                  {coherenceFeedback?.score && (
                    <div className="text-sm text-gray-500">
                      {coherenceFeedback.score}
                    </div>
                  )}
                </div>
              </div>
              <div className="space-y-3 text-gray-700 leading-relaxed">
                <p>{primaryFeedback}</p>
                {additionalFeedback && (
                  <div className="p-3 bg-blue-50 border border-blue-100 rounded text-sm">
                    {additionalFeedback}
                  </div>
                )}
              </div>
            </div>

            {/* Prefer Sentence Analysis (Lexical-style); fallback to Issues */}
            <SentenceAnalysis
              analysis={coherenceData?.sentenceAnalysis}
              accent="green"
              selectedIssueId={selectedIssueId}
              onSelectIssue={handleSentenceSelect}
            />
            {(!coherenceData?.sentenceAnalysis ||
              coherenceData.sentenceAnalysis.length === 0) &&
              coherenceIssues.length > 0 && (
                <div className="bg-white rounded-lg p-4 border border-gray-200">
                  <h4 className="text-lg font-semibold text-gray-800 mb-3">
                    🔍 Specific Issues
                  </h4>
                  <div className="space-y-4">
                    {mergeIssuesBySentence(coherenceIssues, currentAnswer, getSentenceRangeForIssue).map(
                      (group: any, index: number) => {
                        const first = group.issues[0];
                        const isSelectedGroup = group.issues.some(
                          (i: any) => i.id === selectedIssueId
                        );
                        return (
                          <div
                            key={index}
                            data-issue-id={first.id}
                            className={`bg-green-50 border-l-4 border-green-500 p-4 rounded cursor-pointer transition-colors transform duration-200 ${
                              isSelectedGroup
                                ? "bg-green-100 ring-2 ring-green-300 shadow-sm scale-[1.01]"
                                : "hover:bg-green-100"
                            }`}
                            onClick={() => selectIssueAndSentence(first)}
                          >
                            <div className="flex flex-wrap gap-2 items-center mb-3">
                              {group.issues.map((it: any) => (
                                <React.Fragment key={it.id}>
                                  <span
                                    className="text-white px-3 py-1 rounded text-xs font-bold"
                                    style={{
                                      backgroundColor: getIssueTypeColor(
                                        it.type
                                      ),
                                    }}
                                  >
                                    {it.metadata?.category || it.type}
                                  </span>
                                  {it.qualityLevel && (
                                    <QualityLevelBadge
                                      level={it.qualityLevel}
                                      size="sm"
                                    />
                                  )}
                                </React.Fragment>
                              ))}
                            </div>
                            <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm">
                              <div className="text-gray-700 leading-relaxed text-sm">
                                {first.metadata?.originalSentence &&
                                first.metadata?.correctedSentence
                                  ? renderTextComparison(
                                      first.metadata.originalSentence,
                                      first.metadata.correctedSentence
                                    )
                                  : renderTextComparison(
                                      first.position.text,
                                      first.correction.suggestedText
                                    )}
                              </div>
                            </div>
                            {isSelectedGroup && (
                              <div className="space-y-4 mt-3 transition-opacity duration-300">
                                {group.issues.map((issue: Issue) => (
                                  <IssueDetails key={issue.id} issue={issue} />
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      }
                    )}
                  </div>
                </div>
              )}

            {/* Strengths */}
            {coherenceData?.strengths && coherenceData.strengths.length > 0 && (
              <div className="bg-white rounded-lg p-4 border border-gray-200">
                <h4 className="text-lg font-semibold mb-3 text-green-700">
                  ✅ Strengths
                </h4>
                <ul className="space-y-2">
                  {coherenceData.strengths.map(
                    (strength: string, index: number) => (
                      <li key={index} className="flex items-start gap-2">
                        <span className="text-green-500 mt-1">•</span>
                        <span className="text-gray-700">{strength}</span>
                      </li>
                    )
                  )}
                </ul>
              </div>
            )}

            {/* Weaknesses */}
            {coherenceData?.weaknesses &&
              coherenceData.weaknesses.length > 0 && (
                <div className="bg-white rounded-lg p-4 border border-gray-200">
                  <h4 className="text-lg font-semibold mb-3 text-red-700">
                    ❌ Weaknesses
                  </h4>
                  <ul className="space-y-2">
                    {coherenceData.weaknesses.map(
                      (weakness: string, index: number) => (
                        <li key={index} className="flex items-start gap-2">
                          <span className="text-red-500 mt-1">•</span>
                          <span className="text-gray-700">{weakness}</span>
                        </li>
                      )
                    )}
                  </ul>
                </div>
              )}
            <StatsSection
              stats={coherenceData?.stats}
              title="📊 Thống kê Coherence & Cohesion"
              emptyFallback="Không có thống kê chi tiết cho tiêu chí này."
            />
          </div>
        );
      }

      case "lexical": {
        const { detail: lexicalData, feedback: lexicalFeedback } =
          getCriterionBundle("lexical");
        const lexicalScore =
          apiResponse?.overall?.scores?.lexicalResource ?? null;
        const primaryFeedback =
          lexicalData?.overallFeedback ||
          lexicalFeedback?.feedback ||
          "No lexical resource feedback available.";
        const additionalFeedback =
          lexicalFeedback?.feedback &&
          lexicalFeedback.feedback !== primaryFeedback
            ? lexicalFeedback.feedback
            : null;
        return (
          <div className="space-y-4">
            {/* Band Score & Overall Feedback */}
            <div className="bg-white rounded-lg p-4 border border-gray-200">
              <div className="flex flex-wrap justify-between gap-3 items-start mb-3">
                <div>
                  <h3 className="text-lg font-semibold text-gray-800">
                    Lexical Resource
                  </h3>
                  {lexicalFeedback?.score && (
                    <div className="text-sm text-gray-500">
                      {lexicalFeedback.score}
                    </div>
                  )}
                </div>
              </div>
              <div className="space-y-3 text-gray-700 leading-relaxed">
                <p>{primaryFeedback}</p>
                {additionalFeedback && (
                  <div className="p-3 bg-blue-50 border border-blue-100 rounded text-sm">
                    {additionalFeedback}
                  </div>
                )}
              </div>
            </div>

            {/* Sentence Analysis */}
            <div className="bg-white rounded-lg p-4 border border-gray-200">
              <h4 className="text-lg font-semibold text-gray-800 mb-3">
                🔍 Sentence Analysis
              </h4>
              <div className="space-y-4">
                {(lexicalData?.sentenceAnalysis || []).map(
                  (sa: any, index: number) => {
                    // Include index in key to ensure uniqueness even if positions overlap
                    const sid = `sa-lexical-${index}-${sa?.position?.start ?? index}-${
                      sa?.position?.end ?? index
                    }`;
                    const isSelected = selectedIssueId === sid;
                    return (
                      <div
                        key={sid}
                        data-issue-id={sid}
                        className={`bg-gradient-to-r from-orange-50 to-white border-l-4 border-orange-400 p-4 rounded-lg cursor-pointer transition-all duration-200 shadow-sm ${
                          isSelected
                            ? "bg-gradient-to-r from-orange-100 to-orange-50 ring-2 ring-orange-300 shadow-md"
                            : "hover:bg-gradient-to-r hover:from-orange-100 hover:to-orange-50 hover:shadow-md"
                        }`}
                        onClick={() => {
                          const next = selectedIssueId === sid ? null : sid;
                          setSelectedIssueId(next);
                          if (next === null) {
                            setSelectedSentenceRange(null);
                          } else if (sa?.position) {
                            setSelectedSentenceRange({
                              start: sa.position.start,
                              end: sa.position.end,
                              text: sa.position.text || "",
                            });
                          }
                        }}
                      >
                        <div className="flex justify-between items-center mb-3">
                          <span className="bg-gradient-to-r from-orange-500 to-orange-600 text-white px-3 py-1 rounded-md text-xs font-semibold shadow-sm">
                            Sentence {index + 1}
                          </span>
                          <div className="flex items-center gap-2">
                            {sa?.qualityLevel != null && (
                              <SeverityBadge
                                severity={getQualitySeverity(sa.qualityLevel)}
                                size="sm"
                              />
                            )}
                            {typeof sa?.qualityScore === "number" && (
                              <span className="px-3 py-1 rounded text-sm font-bold bg-blue-100 text-blue-800">
                                Score {sa.qualityScore.toFixed(2)}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="mb-3">
                          <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm">
                            <div className="text-gray-700 leading-relaxed text-sm">
                              {sa?.originalSentence && sa?.improvedSentence
                                ? renderTextComparison(
                                    sa.originalSentence,
                                    sa.improvedSentence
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
                                        <li
                                          key={i}
                                          className="text-sm text-gray-700"
                                        >
                                          <div className="flex flex-wrap gap-2 items-center">
                                            <span className="bg-gray-100 text-gray-800 px-2 py-0.5 rounded text-xs">
                                              {p.originalPhrase}
                                            </span>
                                            <span className="text-gray-500">
                                              →
                                            </span>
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

                            {sa?.wordChoiceErrors &&
                              sa.wordChoiceErrors.length > 0 && (
                                <div className="mb-3">
                                  <div className="text-sm font-semibold text-gray-600 mb-1">
                                    Word Choice:
                                  </div>
                                  <ul className="space-y-1">
                                    {sa.wordChoiceErrors.map(
                                      (w: any, wi: number) => (
                                        <li
                                          key={wi}
                                          className="text-sm text-gray-700"
                                        >
                                          <span className="bg-red-100 text-red-800 px-2 py-0.5 rounded text-xs mr-2">
                                            {w.incorrectWord}
                                          </span>
                                          <span className="text-gray-500">
                                            →
                                          </span>
                                          <span className="bg-green-100 text-green-800 px-2 py-0.5 rounded text-xs ml-2">
                                            {w.correctWord}
                                          </span>
                                          {w.explanation && (
                                            <div className="text-xs text-gray-500 mt-1">
                                              {w.explanation}
                                            </div>
                                          )}
                                        </li>
                                      )
                                    )}
                                  </ul>
                                </div>
                              )}

                            {sa?.collocationImprovements &&
                              sa.collocationImprovements.length > 0 && (
                                <div className="mb-3">
                                  <div className="text-sm font-semibold text-gray-600 mb-1">
                                    Collocation Improvements:
                                  </div>
                                  <ul className="space-y-1">
                                    {sa.collocationImprovements.map(
                                      (c: any, ci: number) => (
                                        <li
                                          key={ci}
                                          className="text-sm text-gray-700"
                                        >
                                          <span className="bg-yellow-100 text-yellow-800 px-2 py-0.5 rounded text-xs mr-2">
                                            {c.weakCollocation}
                                          </span>
                                          <span className="text-gray-500">
                                            →
                                          </span>
                                          <span className="bg-blue-100 text-blue-800 px-2 py-0.5 rounded text-xs ml-2">
                                            {c.strongCollocation}
                                          </span>
                                          {c.explanation && (
                                            <div className="text-xs text-gray-500 mt-1">
                                              {c.explanation}
                                            </div>
                                          )}
                                        </li>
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
                  }
                )}
              </div>
            </div>

            {/* Strengths */}
            {lexicalData?.strengths && lexicalData.strengths.length > 0 && (
              <div className="bg-white rounded-lg p-4 border border-gray-200">
                <h4 className="text-lg font-semibold mb-3 text-green-700">
                  ✅ Strengths
                </h4>
                <ul className="space-y-2">
                  {lexicalData.strengths.map(
                    (strength: string, index: number) => (
                      <li key={index} className="flex items-start gap-2">
                        <span className="text-green-500 mt-1">•</span>
                        <span className="text-gray-700">{strength}</span>
                      </li>
                    )
                  )}
                </ul>
              </div>
            )}

            {/* Weaknesses */}
            {lexicalData?.weaknesses && lexicalData.weaknesses.length > 0 && (
              <div className="bg-white rounded-lg p-4 border border-gray-200">
                <h4 className="text-lg font-semibold mb-3 text-red-700">
                  ❌ Weaknesses
                </h4>
                <ul className="space-y-2">
                  {lexicalData.weaknesses.map(
                    (weakness: string, index: number) => (
                      <li key={index} className="flex items-start gap-2">
                        <span className="text-red-500 mt-1">•</span>
                        <span className="text-gray-700">{weakness}</span>
                      </li>
                    )
                  )}
                </ul>
              </div>
            )}

            <StatsSection
              stats={lexicalData?.stats}
              title="📊 Thống kê Lexical Resource"
              emptyFallback="Không có thống kê chi tiết cho tiêu chí này."
            />
          </div>
        );
      }

      case "grammar": {
        const { detail: grammarData, feedback: grammarFeedback } =
          getCriterionBundle("grammar");
        const grammarScore =
          apiResponse?.overall?.scores?.grammarAccuracy ?? null;
        const primaryFeedback =
          grammarData?.overallFeedback ||
          grammarFeedback?.feedback ||
          "No grammar feedback available.";
        const additionalFeedback =
          grammarFeedback?.feedback &&
          grammarFeedback.feedback !== primaryFeedback
            ? grammarFeedback.feedback
            : null;
        return (
          <div className="space-y-4">
            {/* Band Score & Overall Feedback */}
            <div className="bg-white rounded-lg p-4 border border-gray-200">
              <div className="flex flex-wrap justify-between gap-3 items-start mb-3">
                <div>
                  <h3 className="text-lg font-semibold text-gray-800">
                    Grammatical Range & Accuracy
                  </h3>
                  {grammarFeedback?.score && (
                    <div className="text-sm text-gray-500">
                      {grammarFeedback.score}
                    </div>
                  )}
                </div>
              </div>
              <div className="space-y-3 text-gray-700 leading-relaxed">
                <p>{primaryFeedback}</p>
                {additionalFeedback && (
                  <div className="p-3 bg-blue-50 border border-blue-100 rounded text-sm">
                    {additionalFeedback}
                  </div>
                )}
              </div>
            </div>

            {/* Sentence Analysis (Lexical-style) */}
            <SentenceAnalysis
              analysis={grammarData?.sentenceAnalysis}
              accent="red"
              showQualityScore={false}
              selectedIssueId={selectedIssueId}
              onSelectIssue={handleSentenceSelect}
            />

            {/* Strengths */}
            {grammarData?.strengths && grammarData.strengths.length > 0 && (
              <div className="bg-white rounded-lg p-4 border border-gray-200">
                <h4 className="text-lg font-semibold mb-3 text-green-700">
                  ✅ Strengths
                </h4>
                <ul className="space-y-2">
                  {grammarData.strengths.map(
                    (strength: string, index: number) => (
                      <li key={index} className="flex items-start gap-2">
                        <span className="text-green-500 mt-1">•</span>
                        <span className="text-gray-700">{strength}</span>
                      </li>
                    )
                  )}
                </ul>
              </div>
            )}

            {/* Weaknesses */}
            {grammarData?.weaknesses && grammarData.weaknesses.length > 0 && (
              <div className="bg-white rounded-lg p-4 border border-gray-200">
                <h4 className="text-lg font-semibold mb-3 text-red-700">
                  ❌ Weaknesses
                </h4>
                <ul className="space-y-2">
                  {grammarData.weaknesses.map(
                    (weakness: string, index: number) => (
                      <li key={index} className="flex items-start gap-2">
                        <span className="text-red-500 mt-1">•</span>
                        <span className="text-gray-700">{weakness}</span>
                      </li>
                    )
                  )}
                </ul>
              </div>
            )}

            {/* Grammar Stats */}
            {grammarData?.stats && (
              <div className="bg-white rounded-lg p-4 border border-gray-200">
                <h4 className="text-lg font-semibold text-gray-800 mb-3">
                  📊 Grammar Statistics
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Total Sentences:</span>
                      <span className="font-semibold">
                        {grammarData.stats.totalSentences}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Complex Sentences:</span>
                      <span className="font-semibold">
                        {grammarData.stats.complexSentences}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Error Rate:</span>
                      <span className="font-semibold">
                        {grammarData.stats.errorRate}%
                      </span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-gray-600">
                        Avg Sentence Length:
                      </span>
                      <span className="font-semibold">
                        {grammarData.stats.averageSentenceLength}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Total Errors:</span>
                      <span className="font-semibold">
                        {grammarData.stats.totalErrors}
                      </span>
                    </div>
                  </div>
                </div>

                {grammarData.stats.structureTypes &&
                  grammarData.stats.structureTypes.length > 0 && (
                    <div className="mt-4">
                      <div className="text-sm font-semibold text-gray-600 mb-2">
                        Structure Types Used:
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {grammarData.stats.structureTypes.map(
                          (type: string, index: number) => (
                            <span
                              key={index}
                              className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs"
                            >
                              {type}
                            </span>
                          )
                        )}
                      </div>
                    </div>
                  )}

                {grammarData.stats.tenseVariety &&
                  grammarData.stats.tenseVariety.length > 0 && (
                    <div className="mt-4">
                      <div className="text-sm font-semibold text-gray-600 mb-2">
                        Tense Variety:
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {grammarData.stats.tenseVariety.map(
                          (tense: string, index: number) => (
                            <span
                              key={index}
                              className="bg-green-100 text-green-800 px-2 py-1 rounded text-xs"
                            >
                              {tense}
                            </span>
                          )
                        )}
                      </div>
                    </div>
                  )}
              </div>
            )}
          </div>
        );
      }

      default:
        return <div>Select a tab to view analysis</div>;
    }
  };

  return (
    <div className="fixed inset-0 bg-gray-100 flex flex-col">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4 flex-shrink-0">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 text-xl font-bold text-gray-800">
              <span className="text-blue-600">Writing</span>
              <span className="text-gray-400">/</span>
              <span>{title}</span>
            </div>
            <div className="text-sm text-gray-600">
              {lessonName} - {testName}
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Overall Score Display */}
            <div className="flex items-center gap-3 bg-gray-50 px-4 py-2 rounded-lg">
              <div
                className="relative w-12 h-12 rounded-full flex items-center justify-center"
                style={{
                  background: `conic-gradient(#3B82F6 0deg, #3B82F6 ${
                    (overallScore / 9) * 360
                  }deg, #E5E7EB ${
                    (overallScore / 9) * 360
                  }deg, #E5E7EB 360deg)`,
                }}
              >
                <div className="absolute w-8 h-8 bg-white rounded-full flex items-center justify-center">
                  <span className="text-sm font-bold text-gray-800">
                    {overallScore.toFixed(1)}
                  </span>
                </div>
              </div>
              <div>
                <div className="text-sm font-semibold text-gray-800">
                  Overall
                </div>
                <div className="text-xs text-gray-500">Band Score</div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                if (typeof window !== "undefined" && window.parent) {
                  window.parent.postMessage({ type: "BACK_TO_FORM" }, "*");
                } else {
                  window.history.back();
                }
              }}
              className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors flex items-center gap-2"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M10 19l-7-7m0 0l7-7m-7 7h18"
                />
              </svg>
              Quay lại
            </button>

            <button
              type="button"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors flex items-center gap-2"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
              Export
            </button>
          </div>
        </div>
      </div>

      {/* Main Content - Two Column Layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Column - Essay Content */}
        <div className="w-1/2 bg-white border-r border-gray-200 flex flex-col">
          {/* Essay Header */}
          <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
            <h2 className="text-lg font-semibold text-gray-800">
              Bài làm của bạn
            </h2>
          </div>

          {/* Essay Content */}
          <div className="flex-1 overflow-y-auto p-6">
            <div className="prose max-w-none">
              {currentAnswer ? (
                selectedSentenceRange ? (
                  <div className="text-base whitespace-pre-wrap">
                    <span className="bg-gray-50 text-gray-500 transition-colors duration-300">
                      {currentAnswer.slice(0, selectedSentenceRange.start)}
                    </span>
                    <span className="bg-white text-gray-800 transition-colors duration-300">
                      {renderTextWithIssuesWithinRange(
                        currentAnswer,
                        {
                          start: selectedSentenceRange.start,
                          end: selectedSentenceRange.end,
                        },
                        getFilteredIssuesForActiveTab(),
                        selectedIssueId
                      )}
                    </span>
                    <span className="bg-gray-50 text-gray-500 transition-colors duration-300">
                      {currentAnswer.slice(selectedSentenceRange.end)}
                    </span>
                  </div>
                ) : (
                  <div className="text-gray-800 leading-relaxed text-base whitespace-pre-wrap transition-colors duration-300">
                    {highlightTextWithIssuesWithHandlers(
                      currentAnswer,
                      getFilteredIssuesForActiveTab()
                    )}
                  </div>
                )
              ) : (
                <div className="text-gray-500">Chưa có bài làm</div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column - Analysis & Feedback */}
        <div className="w-1/2 bg-gray-50 flex flex-col">
          {/* Analysis Header */}
          <div className="px-6 py-4 border-b border-gray-200 bg-white">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-gray-800">
                  Phân tích chi tiết
                </h2>
                {/* <div className="text-sm text-gray-600 mt-1">
                  {apiResponse?.overall?.stats?.totalIssues || 0} lỗi được phát
                  hiện
                </div> */}
              </div>
              <button
                onClick={() => setShowAnalysis(!showAnalysis)}
                className="px-3 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors flex items-center gap-2 text-sm"
              >
                <svg
                  className={`w-4 h-4 transition-transform ${
                    showAnalysis ? "rotate-180" : ""
                  }`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
                {showAnalysis ? "Ẩn" : "Hiện"}
              </button>
            </div>
          </div>

          {showAnalysis && (
            <>
              {/* Score Cards */}
              <div className="px-6 py-4 bg-white border-b border-gray-200">
                <div className="grid grid-cols-4 gap-4">
                  <div className="text-center">
                    <div
                      className="relative w-16 h-16 mx-auto mb-2 rounded-full flex items-center justify-center"
                      style={{
                        background: `conic-gradient(#10B981 0deg, #10B981 ${
                          (apiResponse?.overall?.scores?.taskResponse / 9) * 360
                        }deg, #E5E7EB ${
                          (apiResponse?.overall?.scores?.taskResponse / 9) * 360
                        }deg, #E5E7EB 360deg)`,
                      }}
                    >
                      <div className="absolute w-12 h-12 bg-white rounded-full flex items-center justify-center">
                        <span className="text-sm font-bold text-gray-800">
                          {apiResponse?.overall?.scores?.taskResponse?.toFixed(
                            1
                          ) || "6.5"}
                        </span>
                      </div>
                    </div>
                    <div className="text-sm font-medium text-gray-800">
                      Task Response
                    </div>
                  </div>
                  <div className="text-center">
                    <div
                      className="relative w-16 h-16 mx-auto mb-2 rounded-full flex items-center justify-center"
                      style={{
                        background: `conic-gradient(#8B5CF6 0deg, #8B5CF6 ${
                          (apiResponse?.overall?.scores?.coherenceCohesion /
                            9) *
                          360
                        }deg, #E5E7EB ${
                          (apiResponse?.overall?.scores?.coherenceCohesion /
                            9) *
                          360
                        }deg, #E5E7EB 360deg)`,
                      }}
                    >
                      <div className="absolute w-12 h-12 bg-white rounded-full flex items-center justify-center">
                        <span className="text-sm font-bold text-gray-800">
                          {apiResponse?.overall?.scores?.coherenceCohesion?.toFixed(
                            1
                          ) || "7.5"}
                        </span>
                      </div>
                    </div>
                    <div className="text-sm font-medium text-gray-800">
                      Coherence
                    </div>
                  </div>
                  <div className="text-center">
                    <div
                      className="relative w-16 h-16 mx-auto mb-2 rounded-full flex items-center justify-center"
                      style={{
                        background: `conic-gradient(#F59E0B 0deg, #F59E0B ${
                          (apiResponse?.overall?.scores?.lexicalResource / 9) *
                          360
                        }deg, #E5E7EB ${
                          (apiResponse?.overall?.scores?.lexicalResource / 9) *
                          360
                        }deg, #E5E7EB 360deg)`,
                      }}
                    >
                      <div className="absolute w-12 h-12 bg-white rounded-full flex items-center justify-center">
                        <span className="text-sm font-bold text-gray-800">
                          {apiResponse?.overall?.scores?.lexicalResource?.toFixed(
                            1
                          ) || "6.5"}
                        </span>
                      </div>
                    </div>
                    <div className="text-sm font-medium text-gray-800">
                      Lexical
                    </div>
                  </div>
                  <div className="text-center">
                    <div
                      className="relative w-16 h-16 mx-auto mb-2 rounded-full flex items-center justify-center"
                      style={{
                        background: `conic-gradient(#EF4444 0deg, #EF4444 ${
                          (apiResponse?.overall?.scores?.grammarAccuracy / 9) *
                          360
                        }deg, #E5E7EB ${
                          (apiResponse?.overall?.scores?.grammarAccuracy / 9) *
                          360
                        }deg, #E5E7EB 360deg)`,
                      }}
                    >
                      <div className="absolute w-12 h-12 bg-white rounded-full flex items-center justify-center">
                        <span className="text-sm font-bold text-gray-800">
                          {apiResponse?.overall?.scores?.grammarAccuracy?.toFixed(
                            1
                          ) || "8.0"}
                        </span>
                      </div>
                    </div>
                    <div className="text-sm font-medium text-gray-800">
                      Grammar
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* Tabs */}
          <div className="px-6 py-4 bg-white border-b border-gray-200">
            <div className="flex space-x-1 bg-gray-100 rounded-lg p-1">
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`flex-1 px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                    activeTab === tab.key
                      ? "bg-white text-gray-900 shadow-sm"
                      : "text-gray-600 hover:text-gray-900"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Tab Content */}
          <div ref={tabContentRef} className="flex-1 overflow-y-auto p-6">
            {renderTabContent()}
          </div>
        </div>
      </div>
      {hoveredIssue && (
        <div
          className="fixed z-50 max-w-md pointer-events-none"
          style={{ left: tooltipPos.x, top: tooltipPos.y }}
        >
          <div className="bg-white shadow-lg border border-gray-200 rounded-lg p-4">
            <div className="flex justify-between items-center gap-2 mb-2">
              <span
                className="px-2 py-0.5 rounded text-xs font-bold text-white"
                style={{
                  backgroundColor: getIssueTypeColor(hoveredIssue.type),
                }}
              >
                {hoveredIssue.metadata?.category || hoveredIssue.type}
              </span>
              {/* Only show SeverityBadge - QualityLevelBadge is redundant as severity is derived from qualityLevel */}
              {hoveredIssue.severity && (
                <SeverityBadge severity={hoveredIssue.severity} size="sm" />
              )}
            </div>
            <div className="text-sm text-gray-700 leading-relaxed">
              {hoveredIssue.correction?.explanation}
            </div>
            {hoveredIssue.correction?.examples &&
              hoveredIssue.correction.examples.length > 0 && (
                <div className="mt-2">
                  <div className="text-xs font-semibold text-gray-600 mb-1">
                    Examples:
                  </div>
                  <ul className="space-y-1">
                    {hoveredIssue.correction.examples
                      .slice(0, 3)
                      .map((example: string, exIndex: number) => (
                        <li
                          key={exIndex}
                          className="flex items-start gap-2 text-xs text-gray-600"
                        >
                          <span className="text-gray-400 mt-0.5">•</span>
                          <span>{example}</span>
                        </li>
                      ))}
                  </ul>
                </div>
              )}
          </div>
        </div>
      )}
    </div>
  );
};

export default WritingResutlDemo;
