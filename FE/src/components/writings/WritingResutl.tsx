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

type Suggestion = {
  id: string;
  type: string;
  text: string;
  content: string;
  time: number;
};

type Issue = {
  id: string;
  type: string;
  severity: string;
  position: {
    start: number;
    end: number;
    text: string;
  };
  correction: {
    suggestedText: string;
    alternatives?: string[];
    explanation: string;
    rule?: string;
    examples?: string[];
  };
  metadata: {
    canAutoFix: boolean;
    highlightColor: string;
    category: string;
    originalSentence?: string;
    correctedSentence?: string;
    bandLevel?: string;
  };
};

interface WritingResultProps {
  apiResponse?: any;
  submittedEssay?: string;
  title?: string;
  lessonName?: string;
  testName?: string;
}

const WritingResutl: React.FC<WritingResultProps> = ({
  apiResponse,
  submittedEssay = "",
  title = "Writing Result",
  lessonName = "Lesson",
  testName = "Test",
}) => {
  const [listComment, setListComment] = React.useState<Suggestion[]>([]);
  const [currentAnswer, setCurrentAnswer] = React.useState<string>("");
  const [showPrompt, setShowPrompt] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState("lexical");
  const [selectedIssueId, setSelectedIssueId] = React.useState<string | null>(
    null
  );
  const [hoveredIssue, setHoveredIssue] = React.useState<any | null>(null);
  const [tooltipPos, setTooltipPos] = React.useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });
  const [allIssues, setAllIssues] = React.useState<any[]>([]);
  const [essayIssues, setEssayIssues] = React.useState<any[]>([]);
  const [criteriaIssues, setCriteriaIssues] = React.useState<any[]>([]);
  const [showAnalysis, setShowAnalysis] = React.useState(true);
  const tabContentRef = React.useRef<HTMLDivElement>(null);

  // Track selected sentence range for left-side focus
  const [selectedSentenceRange, setSelectedSentenceRange] = React.useState<{
    start: number;
    end: number;
    text: string;
  } | null>(null);

  const sentenceBoundaryPattern = /[\.\!\?\n]/;

  const getSentenceRangeForIssue = (
    issue: any,
    fullText: string
  ): { start: number; end: number; text: string } | null => {
    if (!issue) return null;
    // Prefer API-provided original sentence when available
    const originalSentence: string | undefined =
      issue?.metadata?.originalSentence;
    if (originalSentence && typeof originalSentence === "string") {
      const idx = fullText.indexOf(originalSentence);
      if (idx !== -1) {
        return {
          start: idx,
          end: idx + originalSentence.length,
          text: originalSentence,
        };
      }
    }
    // Fallback: expand from issue.position using simple punctuation boundaries
    const startPos = Math.max(0, issue?.position?.start ?? 0);
    const endPos = Math.min(fullText.length, issue?.position?.end ?? startPos);
    let s = startPos;
    while (s > 0 && !sentenceBoundaryPattern.test(fullText[s - 1])) {
      s--;
    }
    let e = endPos;
    while (e < fullText.length && !sentenceBoundaryPattern.test(fullText[e])) {
      e++;
    }
    const text = fullText.slice(s, e);
    return { start: s, end: e, text };
  };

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

  const getSentenceKey = (issue: any, fullText: string): string => {
    const r = getSentenceRangeForIssue(issue, fullText);
    if (!r) return issue?.id ?? Math.random().toString(36);
    return `${r.start}-${r.end}`;
  };

  const mergeIssuesBySentence = (issues: any[], fullText: string) => {
    const map = new Map<
      string,
      {
        key: string;
        range: { start: number; end: number; text: string } | null;
        issues: any[];
      }
    >();
    for (const iss of issues) {
      const key = getSentenceKey(iss, fullText);
      const existing = map.get(key);
      if (existing) {
        existing.issues.push(iss);
      } else {
        map.set(key, {
          key,
          range: getSentenceRangeForIssue(iss, fullText),
          issues: [iss],
        });
      }
    }
    return Array.from(map.values());
  };

  React.useEffect(() => {
    if (apiResponse) {
      setCurrentAnswer(
        apiResponse?.essayStructure?.originalText || submittedEssay
      );

      // Extract issues from essayStructure for highlighting
      const essayIssues: any[] = [];
      if (apiResponse?.essayStructure?.paragraphs) {
        apiResponse.essayStructure.paragraphs.forEach(
          (paragraph: any, pIndex: number) => {
            paragraph.sentences?.forEach((sentence: any, sIndex: number) => {
              sentence.issues?.forEach((issue: any, iIndex: number) => {
                essayIssues.push({
                  ...issue,
                  id: issue.id || `${pIndex}-${sIndex}-${iIndex}`,
                  paragraphIndex: pIndex,
                  sentenceIndex: sIndex,
                  issueIndex: iIndex,
                });
              });
            });
          }
        );
      }

      // Extract issues from criteriaDetails for tab display
      const criteriaIssues: any[] = [];
      if (apiResponse?.criteriaDetails) {
        Object.keys(apiResponse.criteriaDetails).forEach((criteria) => {
          const criteriaData = apiResponse.criteriaDetails[criteria];
          if (criteriaData?.issues) {
            criteriaData.issues.forEach((issue: any, index: number) => {
              criteriaIssues.push({
                ...issue,
                id: issue.id || `criteria-${criteria}-${index}`,
                source: "criteriaDetails",
                criteria: criteria,
              });
            });
          }
        });
      }

      // Combine both for allIssues (used in tabs)
      setAllIssues([...essayIssues, ...criteriaIssues]);
      setEssayIssues(essayIssues);
      setCriteriaIssues(criteriaIssues);

      // Extract vocabulary suggestions from essayStructure issues only
      const vocabularySuggestions: Suggestion[] = [];
      essayIssues.forEach((issue) => {
        if (issue.type === "vocabulary") {
          vocabularySuggestions.push({
            id: issue.id,
            type: "vocabulary",
            text: issue.position.text || "",
            content: issue.correction.explanation || "",
            time: Date.now() - Math.random() * 10000, // Random time for sorting
          });
        }
      });
      setListComment(vocabularySuggestions);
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

  const overallScore = React.useMemo(() => {
    return apiResponse?.overall?.scores?.overall || 6.0;
  }, [apiResponse]);

  const tabs = [
    // { key: "overview", label: "Overview" },
    { key: "lexical", label: "Lexical" },
    { key: "grammar", label: "Grammar" },
    { key: "task", label: "Task" },
    { key: "coherence", label: "Coherence & Cohesion" },
  ];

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

  const renderTextComparison = (
    originalText: string,
    suggestedText: string
  ) => {
    // Improved diff algorithm using LCS (Longest Common Subsequence)
    const originalWords = originalText.split(/\s+/).filter((w) => w.length > 0);
    const suggestedWords = suggestedText
      .split(/\s+/)
      .filter((w) => w.length > 0);

    // Build LCS matrix
    const m = originalWords.length;
    const n = suggestedWords.length;
    const lcs: number[][] = Array(m + 1)
      .fill(null)
      .map(() => Array(n + 1).fill(0));

    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        if (originalWords[i - 1] === suggestedWords[j - 1]) {
          lcs[i][j] = lcs[i - 1][j - 1] + 1;
        } else {
          lcs[i][j] = Math.max(lcs[i - 1][j], lcs[i][j - 1]);
        }
      }
    }

    // Backtrack to build diff
    const result: (string | React.ReactElement)[] = [];
    let i = m;
    let j = n;
    let keyCounter = 0;

    const diffs: Array<{
      type: "same" | "removed" | "added";
      word: string;
      index: number;
    }> = [];

    while (i > 0 || j > 0) {
      if (i > 0 && j > 0 && originalWords[i - 1] === suggestedWords[j - 1]) {
        diffs.unshift({
          type: "same",
          word: originalWords[i - 1],
          index: i - 1,
        });
        i--;
        j--;
      } else if (j > 0 && (i === 0 || lcs[i][j - 1] >= lcs[i - 1][j])) {
        diffs.unshift({
          type: "added",
          word: suggestedWords[j - 1],
          index: j - 1,
        });
        j--;
      } else if (i > 0) {
        diffs.unshift({
          type: "removed",
          word: originalWords[i - 1],
          index: i - 1,
        });
        i--;
      }
    }

    // Render diffs
    diffs.forEach((diff, idx) => {
      if (diff.type === "same") {
        result.push(diff.word + " ");
      } else if (diff.type === "removed") {
        result.push(
          <span
            key={`removed-${keyCounter++}`}
            className="text-red-600 line-through bg-red-100 px-1 rounded"
          >
            {diff.word}
          </span>
        );
        result.push(" ");
      } else if (diff.type === "added") {
        result.push(
          <span
            key={`added-${keyCounter++}`}
            className="text-green-600 font-medium bg-green-100 px-1 rounded underline decoration-2"
          >
            {diff.word}
          </span>
        );
        result.push(" ");
      }
    });

    return result;
  };

  // Get filtered issues based on active tab
  const getFilteredIssuesForActiveTab = () => {
    // For overview, show all issues
    if (activeTab === "overview") {
      const uniqueIssues = new Map();
      essayIssues.forEach((issue) => uniqueIssues.set(issue.id, issue));
      criteriaIssues.forEach((issue) => {
        if (issue.position && !uniqueIssues.has(issue.id)) {
          uniqueIssues.set(issue.id, issue);
        }
      });
      return Array.from(uniqueIssues.values());
    }

    // For specific tabs, get issues from criteriaDetails
    const tabCriteriaMap: Record<string, string> = {
      task: "taskResponse",
      coherence: "coherenceCohesion",
      lexical: "lexicalResource",
      grammar: "grammarAccuracy",
    };

    const criteriaKey = tabCriteriaMap[activeTab];
    if (!criteriaKey) return [];

    // Get issues from the specific criteria
    const criteriaData = apiResponse?.criteriaDetails?.[criteriaKey];
    const criteriaTabIssues = criteriaData?.issues || [];

    // Combine with essayIssues that match the tab type
    const typeMapping: Record<string, string[]> = {
      task: ["task-response"],
      coherence: ["coherence-cohesion", "coherence"],
      lexical: ["vocabulary", "lexical-resource", "paraphrase"],
      grammar: ["grammar-accuracy", "grammar"],
    };

    const allowedTypes = typeMapping[activeTab] || [];
    const matchingEssayIssues = essayIssues.filter((issue) =>
      allowedTypes.some((type) => issue.type.includes(type))
    );

    // Combine and remove duplicates by ID
    const uniqueIssues = new Map();
    matchingEssayIssues.forEach((issue) => uniqueIssues.set(issue.id, issue));
    criteriaTabIssues.forEach((issue) => {
      if (issue.position && !uniqueIssues.has(issue.id)) {
        uniqueIssues.set(issue.id, issue);
      }
    });

    return Array.from(uniqueIssues.values());
  };

  const highlightTextWithIssues = (text: string, issues: any[]) => {
    if (!issues || issues.length === 0) return text;

    // Remove overlapping issues and keep only the last one in each position
    const sortedIssues = [...issues]
      .sort((a, b) => {
        // Sort by start position, then by end position
        if (a.position.start !== b.position.start) {
          return a.position.start - b.position.start;
        }
        return a.position.end - b.position.end;
      })
      .filter((issue, index, array) => {
        // Remove issues that are completely overlapped by previous issues
        if (index === 0) return true;
        const prevIssue = array[index - 1];
        return !(
          prevIssue.position.start <= issue.position.start &&
          prevIssue.position.end >= issue.position.end
        );
      });

    const result: (string | React.ReactElement)[] = [];
    let lastIndex = 0;

    sortedIssues.forEach((issue, index) => {
      const { start, end } = issue.position;

      // Skip if this issue is completely within a previously processed issue
      if (start < lastIndex && end <= lastIndex) {
        return;
      }

      // Add text before this issue
      if (start > lastIndex) {
        result.push(text.slice(lastIndex, start));
      }

      // Extract the text from the issue position
      const issueText = text.slice(Math.max(start, lastIndex), end);

      // Use qualityLevel to determine color
      const qualityLevel = issue.qualityLevel?.toLowerCase() || "medium";
      const severity = getQualitySeverity(qualityLevel);

      // Map severity to border color
      const severityColor =
        severity === "high" || severity === "medium-high"
          ? "border-b-4 border-red-500"
          : severity === "medium"
          ? "border-b-4 border-yellow-500"
          : "border-b-4 border-blue-500";

      const isSelected = selectedIssueId === issue.id;

      result.push(
        <span
          key={`issue-${issue.id}-${index}`}
          className={`${severityColor} cursor-pointer transition-colors duration-200 ${
            isSelected ? "ring-2 ring-gray-400" : ""
          }`}
          onClick={() => {
            console.log("Clicked issue:", issue.id, issue.type);
            selectIssueAndSentence(issue);
          }}
          onMouseEnter={(e) => {
            setHoveredIssue(issue);
            setTooltipPos({ x: e.clientX + 12, y: e.clientY + 12 });
          }}
          onMouseMove={(e) => {
            setTooltipPos({ x: e.clientX + 12, y: e.clientY + 12 });
          }}
          onMouseLeave={() => setHoveredIssue(null)}
        >
          {issueText}
        </span>
      );

      lastIndex = Math.max(lastIndex, end);
    });

    if (lastIndex < text.length) {
      result.push(text.slice(lastIndex));
    }

    return result;
  };

  // Render a subsection of the essay with only issues that intersect the range, adjusting offsets
  const renderTextWithIssuesWithinRange = (
    fullText: string,
    range: { start: number; end: number },
    issues: any[]
  ) => {
    const sliceText = fullText.slice(range.start, range.end);
    const intersecting = (issues || [])
      .filter(
        (iss) =>
          iss.position &&
          iss.position.end > range.start &&
          iss.position.start < range.end
      )
      .map((iss) => ({
        ...iss,
        position: {
          ...iss.position,
          start: Math.max(0, iss.position.start - range.start),
          end: Math.min(
            range.end - range.start,
            iss.position.end - range.start
          ),
        },
      }));
    return highlightTextWithIssues(sliceText, intersecting);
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

      case "task":
        const taskData = apiResponse?.criteriaDetails?.taskResponse;
        return (
          <div className="space-y-4">
            {/* Band Score & Overall Feedback */}
            <div className="bg-white rounded-lg p-4 border border-gray-200">
              <div className="flex justify-between items-center mb-3">
                <h3 className="text-lg font-semibold text-gray-800">
                  Task Response
                </h3>
              </div>
              <div className="text-gray-700 leading-relaxed">
                {taskData?.overallFeedback ||
                  "No task response feedback available."}
              </div>
            </div>

            {/* Issues */}
            {taskData?.issues && taskData.issues.length > 0 && (
              <div className="bg-white rounded-lg p-4 border border-gray-200">
                <h4 className="text-lg font-semibold text-gray-800 mb-3">
                  🔍 Specific Issues
                </h4>
                <div className="space-y-4">
                  {mergeIssuesBySentence(taskData.issues, currentAnswer).map(
                    (group: any, index: number) => {
                      const first = group.issues[0];
                      const isSelectedGroup = group.issues.some(
                        (i: any) => i.id === selectedIssueId
                      );
                      return (
                        <div
                          key={index}
                          data-issue-id={first.id}
                          className={`bg-blue-50 border-l-4 border-blue-500 p-4 rounded cursor-pointer transition-colors transform duration-200 ${
                            isSelectedGroup
                              ? "bg-blue-100 ring-2 ring-blue-300 shadow-sm scale-[1.01]"
                              : "hover:bg-blue-100"
                          }`}
                          onClick={() => selectIssueAndSentence(first)}
                        >
                          <div className="flex flex-wrap gap-2 items-center mb-3">
                            {group.issues.map((it: any) => (
                              <React.Fragment key={it.id}>
                                <span
                                  className="text-white px-3 py-1 rounded text-xs font-bold"
                                  style={{
                                    backgroundColor: getIssueTypeColor(it.type),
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

                          <div className="mb-3">
                            {/* <div className="text-sm font-semibold text-gray-600 mb-2">
                          Text Comparison:
                        </div> */}
                            <div className="bg-gray-50 p-4 rounded border">
                              <div className="text-gray-800 leading-relaxed">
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
                            {/* <div className="mt-2 text-xs text-gray-500">
                          <span className="text-yellow-600 line-through bg-yellow-100">
                            Strikethrough
                          </span>{" "}
                          = Original text •
                          <span className="text-green-600 underline bg-green-100">
                            Underline
                          </span>{" "}
                          = Suggested improvement
                        </div> */}
                          </div>

                          {isSelectedGroup && (
                            <div className="space-y-4 mt-3 transition-opacity duration-300">
                              {group.issues.map((it: any) => (
                                <div key={`detail-${it.id}`}>
                                  <div className="flex items-center gap-2 mb-1">
                                    <span
                                      className="text-white px-2 py-0.5 rounded text-xs font-bold"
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
                                    {it.severity && (
                                      <SeverityBadge
                                        severity={it.severity}
                                        size="sm"
                                      />
                                    )}
                                  </div>
                                  <div className="text-sm font-semibold text-gray-600 mb-1">
                                    Explanation:
                                  </div>
                                  <div className="text-gray-700 leading-relaxed mb-2">
                                    {it.correction.explanation}
                                  </div>
                                  {it.correction.examples &&
                                    it.correction.examples.length > 0 && (
                                      <div className="mb-2">
                                        <div className="text-sm font-semibold text-gray-600 mb-1">
                                          Examples:
                                        </div>
                                        <ul className="space-y-1">
                                          {it.correction.examples.map(
                                            (
                                              example: string,
                                              exIndex: number
                                            ) => (
                                              <li
                                                key={exIndex}
                                                className="flex items-start gap-2 text-sm text-gray-600"
                                              >
                                                <span className="text-blue-500 mt-1">
                                                  •
                                                </span>
                                                <span>{example}</span>
                                              </li>
                                            )
                                          )}
                                        </ul>
                                      </div>
                                    )}
                                  {it.correction.alternatives &&
                                    it.correction.alternatives.length > 0 && (
                                      <div>
                                        <div className="text-sm font-semibold text-gray-600 mb-1">
                                          Alternatives:
                                        </div>
                                        <div className="flex flex-wrap gap-2">
                                          {it.correction.alternatives.map(
                                            (alt: string, aIdx: number) => (
                                              <span
                                                key={aIdx}
                                                className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs"
                                              >
                                                {alt}
                                              </span>
                                            )
                                          )}
                                        </div>
                                      </div>
                                    )}
                                </div>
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
          </div>
        );

      case "coherence":
        const coherenceData = apiResponse?.criteriaDetails?.coherenceCohesion;
        return (
          <div className="space-y-4">
            {/* Band Score & Overall Feedback */}
            <div className="bg-white rounded-lg p-4 border border-gray-200">
              <div className="flex justify-between items-center mb-3">
                <h3 className="text-lg font-semibold text-gray-800">
                  Coherence & Cohesion
                </h3>
              </div>
              <div className="text-gray-700 leading-relaxed">
                {coherenceData?.overallFeedback ||
                  "No coherence feedback available."}
              </div>
            </div>

            {/* Issues */}
            {coherenceData?.issues && coherenceData.issues.length > 0 && (
              <div className="bg-white rounded-lg p-4 border border-gray-200">
                <h4 className="text-lg font-semibold text-gray-800 mb-3">
                  🔍 Specific Issues
                </h4>
                <div className="space-y-4">
                  {mergeIssuesBySentence(
                    coherenceData.issues,
                    currentAnswer
                  ).map((group: any, index: number) => {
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
                                  backgroundColor: getIssueTypeColor(it.type),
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

                        <div className="mb-3">
                          {/* <div className="text-sm font-semibold text-gray-600 mb-2">
                          Text Comparison:
                        </div> */}
                          <div className="bg-gray-50 p-4 rounded border">
                            <div className="text-gray-800 leading-relaxed">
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
                          {/* <div className="mt-2 text-xs text-gray-500">
                          <span className="text-yellow-600 line-through bg-yellow-100">
                            Strikethrough
                          </span>{" "}
                          = Original text •
                          <span className="text-green-600 underline bg-green-100">
                            Underline
                          </span>{" "}
                          = Suggested improvement
                        </div> */}
                        </div>

                        {isSelectedGroup && (
                          <div className="space-y-4 mt-3 transition-opacity duration-300">
                            {group.issues.map((it: any) => (
                              <div key={`detail-${it.id}`}>
                                <div className="flex items-center gap-2 mb-1">
                                  <span
                                    className="text-white px-2 py-0.5 rounded text-xs font-bold"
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
                                  {it.severity && (
                                    <SeverityBadge
                                      severity={it.severity}
                                      size="sm"
                                    />
                                  )}
                                </div>
                                <div className="text-sm font-semibold text-gray-600 mb-1">
                                  Explanation:
                                </div>
                                <div className="text-gray-700 leading-relaxed mb-2">
                                  {it.correction.explanation}
                                </div>
                                {it.correction.examples &&
                                  it.correction.examples.length > 0 && (
                                    <div className="mb-2">
                                      <div className="text-sm font-semibold text-gray-600 mb-1">
                                        Examples:
                                      </div>
                                      <ul className="space-y-1">
                                        {it.correction.examples.map(
                                          (
                                            example: string,
                                            exIndex: number
                                          ) => (
                                            <li
                                              key={exIndex}
                                              className="flex items-start gap-2 text-sm text-gray-600"
                                            >
                                              <span className="text-green-500 mt-1">
                                                •
                                              </span>
                                              <span>{example}</span>
                                            </li>
                                          )
                                        )}
                                      </ul>
                                    </div>
                                  )}
                                {it.correction.alternatives &&
                                  it.correction.alternatives.length > 0 && (
                                    <div>
                                      <div className="text-sm font-semibold text-gray-600 mb-1">
                                        Alternatives:
                                      </div>
                                      <div className="flex flex-wrap gap-2">
                                        {it.correction.alternatives.map(
                                          (alt: string, aIdx: number) => (
                                            <span
                                              key={aIdx}
                                              className="bg-green-100 text-green-800 px-2 py-1 rounded text-xs"
                                            >
                                              {alt}
                                            </span>
                                          )
                                        )}
                                      </div>
                                    </div>
                                  )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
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
          </div>
        );

      case "lexical":
        const lexicalData = apiResponse?.criteriaDetails?.lexicalResource;
        return (
          <div className="space-y-4">
            {/* Band Score & Overall Feedback */}
            <div className="bg-white rounded-lg p-4 border border-gray-200">
              <div className="flex justify-between items-center mb-3">
                <h3 className="text-lg font-semibold text-gray-800">
                  Lexical Resource
                </h3>
              </div>
              <div className="text-gray-700 leading-relaxed">
                {lexicalData?.overallFeedback ||
                  "No lexical resource feedback available."}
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
                    const sid = `${sa?.position?.start ?? index}-${
                      sa?.position?.end ?? index
                    }`;
                    const isSelected = selectedIssueId === sid;
                    return (
                      <div
                        key={sid}
                        data-issue-id={sid}
                        className={`bg-orange-50 border-l-4 border-orange-500 p-4 rounded cursor-pointer transition-colors ${
                          isSelected
                            ? "bg-orange-100 ring-2 ring-orange-300"
                            : "hover:bg-orange-100"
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
                          <span className="bg-orange-500 text-white px-3 py-1 rounded text-sm font-bold">
                            Sentence {index + 1}
                          </span>
                          {typeof sa?.qualityScore === "number" && (
                            <span className="px-3 py-1 rounded text-sm font-bold bg-blue-100 text-blue-800">
                              Score {sa.qualityScore.toFixed(2)}
                            </span>
                          )}
                        </div>

                        <div className="mb-3">
                          <div className="bg-gray-50 p-4 rounded border">
                            <div className="text-gray-800 leading-relaxed">
                              {sa?.originalSentence && sa?.improvedSentence
                                ? renderTextComparison(
                                    sa.originalSentence,
                                    sa.improvedSentence
                                  )
                                : sa?.originalSentence || sa?.position?.text}
                            </div>
                          </div>
                        </div>

                        {isSelected &&
                          sa?.paraphraseSuggestions &&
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

                        {isSelected &&
                          sa?.wordChoiceErrors &&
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
                                  )
                                )}
                              </ul>
                            </div>
                          )}

                        {isSelected &&
                          sa?.collocationImprovements &&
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
                                      <span className="text-gray-500">→</span>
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

                        {isSelected && sa?.explanation && (
                          <div className="mb-1">
                            <div className="text-sm font-semibold text-gray-600 mb-1">
                              Explanation:
                            </div>
                            <div className="text-gray-700 text-sm leading-relaxed">
                              {sa.explanation}
                            </div>
                          </div>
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
          </div>
        );

      case "grammar":
        const grammarData = apiResponse?.criteriaDetails?.grammarAccuracy;
        return (
          <div className="space-y-4">
            {/* Band Score & Overall Feedback */}
            <div className="bg-white rounded-lg p-4 border border-gray-200">
              <div className="flex justify-between items-center mb-3">
                <h3 className="text-lg font-semibold text-gray-800">
                  Grammatical Range & Accuracy
                </h3>
              </div>
              <div className="text-gray-700 leading-relaxed">
                {grammarData?.overallFeedback ||
                  "No grammar feedback available."}
              </div>
            </div>

            {/* Sentence Analysis (preferred) or fallback to issues */}
            {grammarData?.sentenceAnalysis &&
            grammarData.sentenceAnalysis.length > 0 ? (
              <div className="bg-white rounded-lg p-4 border border-gray-200">
                <h4 className="text-lg font-semibold text-gray-800 mb-3">
                  🔍 Sentence Analysis
                </h4>
                <div className="space-y-4">
                  {grammarData.sentenceAnalysis.map(
                    (sa: any, index: number) => {
                      const sid = `${sa?.position?.start ?? index}-${
                        sa?.position?.end ?? index
                      }`;
                      const isSelected = selectedIssueId === sid;
                      return (
                        <div
                          key={sid}
                          data-issue-id={sid}
                          className={`bg-red-50 border-l-4 border-red-500 p-4 rounded cursor-pointer transition-colors ${
                            isSelected
                              ? "bg-red-100 ring-2 ring-red-300"
                              : "hover:bg-red-100"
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
                            <span className="bg-red-500 text-white px-3 py-1 rounded text-sm font-bold">
                              Sentence {index + 1}
                            </span>
                          </div>

                          <div className="mb-3">
                            <div className="bg-gray-50 p-4 rounded border">
                              <div className="text-gray-800 leading-relaxed">
                                {sa?.originalSentence && sa?.correctedSentence
                                  ? renderTextComparison(
                                      sa.originalSentence,
                                      sa.correctedSentence
                                    )
                                  : sa?.originalSentence || sa?.position?.text}
                              </div>
                            </div>
                            <div className="mt-2 text-xs text-gray-500">
                              <span className="text-yellow-600 line-through bg-yellow-100">
                                Strikethrough
                              </span>{" "}
                              = Original text •
                              <span className="text-green-600 underline bg-green-100">
                                Underline
                              </span>{" "}
                              = Suggested improvement
                            </div>
                          </div>

                          {isSelected &&
                            sa?.grammarErrors &&
                            sa.grammarErrors.length > 0 && (
                              <div className="mb-3">
                                <div className="text-sm font-semibold text-gray-600 mb-1">
                                  Grammar Errors:
                                </div>
                                <ul className="space-y-1">
                                  {sa.grammarErrors.map(
                                    (g: any, gi: number) => (
                                      <li
                                        key={gi}
                                        className="text-sm text-gray-700"
                                      >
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
                                    )
                                  )}
                                </ul>
                              </div>
                            )}

                          {isSelected &&
                            sa?.structureImprovements &&
                            sa.structureImprovements.length > 0 && (
                              <div className="mb-3">
                                <div className="text-sm font-semibold text-gray-600 mb-1">
                                  Structure Improvements:
                                </div>
                                <ul className="space-y-1">
                                  {sa.structureImprovements.map(
                                    (s: any, si: number) => (
                                      <li
                                        key={si}
                                        className="text-sm text-gray-700"
                                      >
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

                          {isSelected &&
                            sa?.punctuationErrors &&
                            sa.punctuationErrors.length > 0 && (
                              <div className="mb-3">
                                <div className="text-sm font-semibold text-gray-600 mb-1">
                                  Punctuation:
                                </div>
                                <ul className="space-y-1">
                                  {sa.punctuationErrors.map(
                                    (p: any, pi: number) => (
                                      <li
                                        key={pi}
                                        className="text-sm text-gray-700"
                                      >
                                        {p.explanation && (
                                          <div className="text-gray-700">
                                            {p.explanation}
                                          </div>
                                        )}
                                      </li>
                                    )
                                  )}
                                </ul>
                              </div>
                            )}

                          {isSelected &&
                            sa?.correctionsApplied &&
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

                          {isSelected && sa?.explanation && (
                            <div className="mb-1">
                              <div className="text-sm font-semibold text-gray-600 mb-1">
                                Explanation:
                              </div>
                              <div className="text-gray-700 text-sm leading-relaxed">
                                {sa.explanation}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    }
                  )}
                </div>
              </div>
            ) : null}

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
                        getFilteredIssuesForActiveTab()
                      )}
                    </span>
                    <span className="bg-gray-50 text-gray-500 transition-colors duration-300">
                      {currentAnswer.slice(selectedSentenceRange.end)}
                    </span>
                  </div>
                ) : (
                  <div className="text-gray-800 leading-relaxed text-base whitespace-pre-wrap transition-colors duration-300">
                    {highlightTextWithIssues(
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
                <div className="text-sm text-gray-600 mt-1">
                  {apiResponse?.overall?.stats?.totalIssues || 0} lỗi được phát
                  hiện
                </div>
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
                <div className="grid grid-cols-2 gap-4">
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
              {hoveredIssue.qualityLevel && (
                <QualityLevelBadge
                  level={hoveredIssue.qualityLevel}
                  size="sm"
                />
              )}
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

export default WritingResutl;
